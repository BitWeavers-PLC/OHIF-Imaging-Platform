import { cache, eventTarget, imageLoader, imageLoadPoolManager, Enums } from '@cornerstonejs/core';
import dicomImageLoader from '@cornerstonejs/dicom-image-loader';

/**
 * Fork: downloads the study's image series in the background, one series after another.
 * The series on screen comes first, from the slice being read outwards (so switching series
 * moves the download there); then series of a few images (scouts); then axials thickest first,
 * sagittals, the rest. Only while the viewer's own loads are idle.
 * The series on screen is decoded into memory for scrolling; the others only go to the disk
 * cache (service worker, platform/app/src/service-worker.js) undecoded, which spares memory and
 * CPU. Without the disk cache (plain http) everything loads into memory as before.
 */

// As many as a browser opens per host; it only runs while the viewer's own loads are idle.
const CONCURRENCY = 6;
const IDLE_WAIT_MS = 200;
// ponytail: memory loads stop at 80% of the image cache so they never evict what was loaded
// first; without the disk cache a study bigger than that gets its axials, not every reformat.
const CACHE_LIMIT = 0.8;

const firstInstance = ds => ds.instances?.[0] ?? ds.images?.[0] ?? {};

type PlaneOf = (imageOrientationPatient) => string | undefined;

// A scout or a few key images: fetched first, it costs seconds at most and finishes its tile.
const TINY_SERIES = 5;

function rank(ds, planeOf: PlaneOf): [number, number] {
  if ((ds.numImageFrames ?? Infinity) <= TINY_SERIES) {
    return [-0.5, 0];
  }
  const instance = firstInstance(ds);
  const plane = planeOf(instance.ImageOrientationPatient);
  if (plane === 'axial') {
    return [0, -(Number(instance.SliceThickness) || 0)];
  }
  return [plane === 'sagittal' ? 1 : 2, 0];
}

/** Download order: series on screen > tiny series (scouts) > thick axial > thin axial > sagittal > others. */
export function downloadOrder<T>(
  displaySets: T[],
  planeOf: PlaneOf,
  isShown = (_ds: T) => false
): T[] {
  return displaySets
    .map((ds, index) => ({ ds, index, key: isShown(ds) ? [-1, 0] : rank(ds, planeOf) }))
    .sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.index - b.index)
    .map(({ ds }) => ds);
}

/** imageIds from `index` outwards (index, index+1, index-1, index+2, ...). */
export function outwardFrom(imageIds: string[], index: number): string[] {
  const start = Math.min(Math.max(0, index || 0), Math.max(0, imageIds.length - 1));
  const out: string[] = [];
  for (let d = 0; out.length < imageIds.length; d++) {
    if (start + d < imageIds.length) {
      out.push(imageIds[start + d]);
    }
    if (d > 0 && start - d >= 0) {
      out.push(imageIds[start - d]);
    }
  }
  return out;
}

/** displaySetInstanceUID -> slice index being read, for every series on screen. */
function shownSeries({ viewportGridService, cornerstoneViewportService }): Map<string, number> {
  const shown = new Map<string, number>();
  for (const { viewportId, displaySetInstanceUIDs = [] } of viewportGridService
    .getState()
    .viewports.values()) {
    let index = 0;
    try {
      index =
        cornerstoneViewportService.getCornerstoneViewport(viewportId)?.getCurrentImageIdIndex?.() ??
        0;
    } catch {
      // Volume viewports throw until their first render.
    }
    displaySetInstanceUIDs.forEach(uid => shown.has(uid) || shown.set(uid, index));
  }
  return shown;
}

const { RequestType } = Enums;
const viewerBusy = () => {
  const n = (imageLoadPoolManager as any).numRequests ?? {};
  return n[RequestType.Interaction] > 0 || n[RequestType.Prefetch] > 0;
};
const cacheFull = () => cache.getCacheSize() > CACHE_LIMIT * cache.getMaxCacheSize();

// The viewer's own frame request (dicom-image-loader wadors/loadImage), so disk entries match.
const FRAME_ACCEPT = 'multipart/related; type=application/octet-stream; transfer-syntax=*';
const WADORS = 'wadors:';
const diskCacheActive = () =>
  typeof navigator !== 'undefined' &&
  Boolean(navigator.serviceWorker?.controller) &&
  typeof caches !== 'undefined';

/** Fetches a frame through the service worker (which stores it) without decoding it. */
async function saveToDisk(imageId: string): Promise<unknown> {
  const url = imageId.slice(WADORS.length);
  if (await caches.match(url, { ignoreVary: true })) {
    return;
  }
  await dicomImageLoader.wadors.getPixelData(url, imageId, FRAME_ACCEPT, { retrieveOptions: {} });
}
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Per-series download progress for the series strip, sent as a window event (the strip lives
 * in another extension): detail is { [displaySetInstanceUID]: { done, total } } for the series
 * that changed. Counts images in memory or on disk, whoever loaded them.
 */
export const PROGRESS_EVENT = 'axialscope:series-download-progress';
const PROGRESS_FLUSH_MS = 300;
const progress = new Map<string, { done: number; total: number }>();
const seriesOf = new Map<string, string>(); // imageId -> displaySetInstanceUID
const doneImageIds = new Set<string>();
const changed = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | undefined;

function flushProgress() {
  flushTimer = undefined;
  const detail = Object.fromEntries([...changed].map(uid => [uid, { ...progress.get(uid) }]));
  changed.clear();
  window.dispatchEvent(new CustomEvent(PROGRESS_EVENT, { detail }));
}
function reportProgress(uid: string) {
  changed.add(uid);
  flushTimer ??= setTimeout(flushProgress, PROGRESS_FLUSH_MS);
}

/** Counts an image once, for the series it belongs to. */
function markDone(imageId: string) {
  const uid = seriesOf.get(imageId);
  if (!uid || doneImageIds.has(imageId)) {
    return;
  }
  doneImageIds.add(imageId);
  progress.get(uid).done++;
  reportProgress(uid);
}

let listening = false;
const onImageLoaded = evt => markDone(evt.detail?.image?.imageId);

const frameUrl = (imageId: string) => new URL(imageId.slice(WADORS.length), location.href).href;

/** Frame URLs already in the disk cache (empty without it). */
async function urlsOnDisk(): Promise<Set<string>> {
  if (!diskCacheActive()) {
    return new Set();
  }
  const keys = await (await caches.open('axialscope-images')).keys();
  return new Set(keys.map(request => request.url));
}

/** Registers each series' images and counts those already in memory or on disk. */
async function trackProgress(idsBySeries: Map<string, string[]>) {
  if (!listening) {
    eventTarget.addEventListener(Enums.Events.IMAGE_LOADED, onImageLoaded);
    listening = true;
  }
  const onDisk = await urlsOnDisk().catch(() => new Set<string>());
  idsBySeries.forEach((ids, uid) => {
    if (!progress.has(uid)) {
      progress.set(uid, { done: 0, total: ids.length });
    }
    ids.forEach(imageId => {
      seriesOf.set(imageId, uid);
      const ready =
        cache.getImageLoadObject(imageId) ||
        (imageId.startsWith(WADORS) && onDisk.has(frameUrl(imageId)));
      if (ready) {
        markDone(imageId);
      }
    });
    reportProgress(uid);
  });
}

let run = 0;

/** (Re)starts the background download; call again when series arrive or the shown series change. */
export function startSeriesDownload(services, dataSource, planeOf: PlaneOf): void {
  const current = ++run;
  const { displaySetService } = services;
  const shown = shownSeries(services);
  const imageSeries = displaySetService
    .getActiveDisplaySets()
    .filter(ds => String(ds.SOPClassHandlerId ?? '').endsWith('.stack') && !ds.isDerivedDisplaySet);
  const isShown = ds => shown.has(ds.displaySetInstanceUID);
  const shownImageIds = new Set<string>();
  const idsBySeries = new Map<string, string[]>();
  const imageIds: string[] = downloadOrder(imageSeries, planeOf, isShown).flatMap(ds => {
    try {
      const ids = dataSource.getImageIdsForDisplaySet(ds) ?? [];
      idsBySeries.set(ds.displaySetInstanceUID, ids);
      if (!isShown(ds)) {
        return ids;
      }
      ids.forEach(id => shownImageIds.add(id));
      return outwardFrom(ids, shown.get(ds.displaySetInstanceUID));
    } catch {
      return [];
    }
  });
  // A series switched away from keeps its queued prefetches (Cornerstone clears them only on
  // the next slice change), which would hold up the new one: drop them.
  if (shownImageIds.size) {
    imageLoadPoolManager.filterRequests(
      ({ type, additionalDetails }) =>
        type !== RequestType.Prefetch ||
        !additionalDetails?.imageId ||
        shownImageIds.has(additionalDetails.imageId)
    );
  }

  trackProgress(idsBySeries);

  let next = 0;
  const retried = new Set<string>();
  const toDisk = diskCacheActive();
  const worker = async () => {
    while (current === run && next < imageIds.length) {
      if (viewerBusy()) {
        await sleep(IDLE_WAIT_MS);
        continue;
      }
      const imageId = imageIds[next++];
      if (cache.getImageLoadObject(imageId)) {
        continue;
      }
      const diskOnly =
        toDisk &&
        !shownImageIds.has(imageId) &&
        imageId.startsWith(WADORS) &&
        imageId.includes('/frames/');
      if (!diskOnly && cacheFull()) {
        continue;
      }
      const load = diskOnly ? saveToDisk(imageId) : imageLoader.loadAndCacheImage(imageId);
      // A failed frame (timeout on a slow link) is tried once more at the end of the queue.
      await load
        .then(() => markDone(imageId))
        .catch(() => {
          if (!retried.has(imageId)) {
            retried.add(imageId);
            imageIds.push(imageId);
          }
        });
    }
  };
  for (let i = 0; i < CONCURRENCY; i++) {
    worker();
  }
}

export function stopSeriesDownload(): void {
  run++;
  clearTimeout(flushTimer);
  flushTimer = undefined;
  [progress, seriesOf, doneImageIds, changed].forEach(collection => collection.clear());
  if (listening) {
    eventTarget.removeEventListener(Enums.Events.IMAGE_LOADED, onImageLoaded);
    listening = false;
  }
}
