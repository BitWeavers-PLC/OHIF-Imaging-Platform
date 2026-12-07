import { cache, metaData, utilities } from '@cornerstonejs/core';
import { Enums as csToolsEnums } from '@cornerstonejs/tools';
import i18n from '@ohif/i18n';
import { growConnected } from './boneMask';
import { lesionsOnSlice, scoreLesions } from './agatston';
import { labelmapSlices, paintLabelmap, voxelsUnder } from './measureRegion';

/** Labelmap segments: every spot that could count, then one per artery. */
export const CANDIDATE = 1;
export const ARTERIES = [
  { segmentIndex: 2, label: 'LM', color: [255, 210, 0, 255] },
  { segmentIndex: 3, label: 'LAD', color: [255, 70, 70, 255] },
  { segmentIndex: 4, label: 'LCx', color: [70, 150, 255, 255] },
  { segmentIndex: 5, label: 'RCA', color: [60, 220, 110, 255] },
];
const CANDIDATE_COLOR = [255, 105, 180, 110];
// A click within this many pixels of a spot takes it.
const SNAP_PX = 3;

const displaySetOf = (viewport, { displaySetService, viewportGridService }) =>
  displaySetService.getDisplaySetByUID(
    viewportGridService.getDisplaySetsUIDsForViewport(viewport.id)[0]
  );
export const calciumSegmentationId = displaySetUID => `calcium-${displaySetUID}`;

const pixelAreaMm2 = imageId => {
  const plane = metaData.get('imagePlaneModule', imageId) ?? {};
  return (plane.rowPixelSpacing ?? 1) * (plane.columnPixelSpacing ?? 1);
};

/**
 * Fork: calcium scoring, step 1. Marks every spot of ≥130 HU and ≥1 mm² on the series as a
 * candidate (pink), so the reader sees what can count; nothing is scored until assigned.
 */
export async function showCalciumCandidates(viewport, services) {
  const { segmentationService } = services;
  const displaySet = displaySetOf(viewport, services);
  const segmentationId = calciumSegmentationId(displaySet.displaySetInstanceUID);
  if (!segmentationService.getSegmentation(segmentationId)) {
    const { imageIds, images, dims } = await voxelsUnder(viewport, viewport.getCamera().focalPoint);
    await segmentationService.createLabelmapForDisplaySet(displaySet, {
      segmentationId,
      label: i18n.t('Messages:Calcium score'),
      segments: Object.fromEntries([
        [CANDIDATE, { label: i18n.t('Messages:Not coronary'), active: false }],
        ...ARTERIES.map(({ segmentIndex, label }) => [segmentIndex, { label }]),
      ]),
    });
    const sliceSize = dims[0] * dims[1];
    const area = pixelAreaMm2(imageIds[0]);
    const voxels = images.flatMap((image, z) =>
      lesionsOnSlice(image.voxelManager.getScalarData(), dims[0], dims[1], area).flatMap(
        ({ pixels }) => pixels.map(p => p + z * sliceSize)
      )
    );
    paintLabelmap(segmentationService, segmentationId, imageIds, dims, voxels, CANDIDATE);
  }
  if (!segmentationService.getSegmentationRepresentations(viewport.id, { segmentationId }).length) {
    await segmentationService.addSegmentationRepresentation(viewport.id, {
      segmentationId,
      type: csToolsEnums.SegmentationRepresentations.Labelmap,
    });
  }
  [[CANDIDATE, CANDIDATE_COLOR], ...ARTERIES.map(a => [a.segmentIndex, a.color])].forEach(
    ([index, color]) =>
      segmentationService.setSegmentColor(viewport.id, segmentationId, index, color)
  );
  return segmentationId;
}

/**
 * Step 2: a click on a spot gives it (and every marked spot it touches in 3D) to `segmentIndex`:
 * an artery, or CANDIDATE to take it back.
 */
export async function assignCalcium(viewport, world: number[], segmentIndex: number, services) {
  const segmentationId = await showCalciumCandidates(viewport, services);
  const { segmentationService } = services;
  const { imageIds, images, dims, seed } = await voxelsUnder(viewport, world);
  if (seed === undefined) {
    return;
  }
  const labels = labelmapSlices(segmentationService, segmentationId, imageIds).map(image =>
    image.voxelManager.getScalarData()
  );
  const sliceSize = dims[0] * dims[1];
  const labelAt = (i: number) => labels[Math.floor(i / sliceSize)]?.[i % sliceSize] ?? 0;
  const hu = images.map(image => image.voxelManager.getScalarData());
  // The brightest marked voxel near the click on its slice.
  const [x0, y0, z] = [
    seed % dims[0],
    Math.floor(seed / dims[0]) % dims[1],
    Math.floor(seed / sliceSize),
  ];
  let start: number;
  for (let dy = -SNAP_PX; dy <= SNAP_PX; dy++) {
    for (let dx = -SNAP_PX; dx <= SNAP_PX; dx++) {
      const [x, y] = [x0 + dx, y0 + dy];
      const i = x + y * dims[0] + z * sliceSize;
      if (x >= 0 && y >= 0 && x < dims[0] && y < dims[1] && labelAt(i)) {
        if (start === undefined || hu[z][i % sliceSize] > hu[z][start % sliceSize]) {
          start = i;
        }
      }
    }
  }
  if (start === undefined) {
    return;
  }
  const { voxels } = growConnected(hu, dims, start, (_, i) => labelAt(i) > 0);
  const before = Uint8Array.from(voxels, labelAt);
  const paint = (labelOf: (k: number) => number) =>
    [...new Set(before)].concat(segmentIndex).forEach(index => {
      const picked = voxels.filter((_, k) => labelOf(k) === index);
      paintLabelmap(segmentationService, segmentationId, imageIds, dims, picked, index);
    });
  paint(() => segmentIndex);
  // Ctrl+Z gives the spot back its earlier label (Ctrl+Y assigns it again).
  utilities.HistoryMemo.DefaultHistoryMemo.push({
    restoreMemo: (undo: boolean) => paint(k => (undo ? before[k] : segmentIndex)),
  });
}

/** Per artery and in total: Agatston, volume (mm³), spots; with warnings about the scan. */
export function calciumScores(segmentationService, segmentationId) {
  const segmentation = segmentationService.getSegmentation(segmentationId);
  const sourceIds: string[] = segmentation?.representationData.Labelmap.referencedImageIds;
  if (!sourceIds?.length) {
    return;
  }
  const images = sourceIds.map(id => cache.getImage(id));
  const labels = labelmapSlices(segmentationService, segmentationId, sourceIds).map(image =>
    image?.voxelManager.getScalarData()
  );
  const { columns: width, rows: height } = images[0];
  const area = pixelAreaMm2(sourceIds[0]);
  const plane = id => metaData.get('imagePlaneModule', id)?.imagePositionPatient ?? [0, 0, 0];
  const increment =
    sourceIds.length > 1
      ? Math.hypot(...plane(sourceIds[0]).map((v, k) => v - plane(sourceIds[1])[k]))
      : 3;
  const rows = ARTERIES.map(({ segmentIndex, label }) => ({
    label,
    ...scoreLesions(
      images.flatMap((image, z) =>
        labels[z]
          ? lesionsOnSlice(
              image.voxelManager.getScalarData(),
              width,
              height,
              area,
              i => labels[z][i] === segmentIndex
            )
          : []
      ),
      increment
    ),
  }));
  const total = rows.reduce(
    (sum, row) => ({
      agatston: sum.agatston + row.agatston,
      volumeMm3: sum.volumeMm3 + row.volumeMm3,
      lesions: sum.lesions + row.lesions,
    }),
    { agatston: 0, volumeMm3: 0, lesions: 0 }
  );
  const instance = metaData.get('instance', sourceIds[0]) ?? {};
  const thickness = Number(instance.SliceThickness);
  const warnings = [
    Number(instance.KVP) !== 120 &&
      i18n.t('Messages:Scored at {{kvp}} kVp; the score is defined at 120 kVp.', {
        kvp: instance.KVP ?? '?',
      }),
    !(thickness >= 2.5 && thickness <= 3) &&
      i18n.t('Messages:Slices are {{mm}} mm; the score is defined on 2.5–3 mm slices.', {
        mm: instance.SliceThickness ?? '?',
      }),
  ].filter(Boolean) as string[];
  return { rows, total, warnings };
}
