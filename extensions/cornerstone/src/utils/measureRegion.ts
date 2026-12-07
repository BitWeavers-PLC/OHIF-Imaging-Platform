import { cache, imageLoader, metaData, utilities } from '@cornerstonejs/core';
import { Enums as csToolsEnums, segmentation as cstSegmentation } from '@cornerstonejs/tools';
import i18n from '@ohif/i18n';
import { regionAt } from './regionVolume';

// Bigger than this is a leak: bleeds, nodules, cysts, chambers and vessel segments are well under.
// ponytail: so whole organs (liver ~1.5 L) can't be measured this way; Segmentation can.
const MAX_ML = 500;

/** The viewport's images as slices of one volume, and the voxel under `world`. */
export async function voxelsUnder(viewport, world: number[]) {
  let imageIds: string[];
  let ijk: number[];
  const volume = viewport.getVolumeId?.() && cache.getVolume(viewport.getVolumeId());
  if (volume) {
    imageIds = volume.imageIds;
    ijk = utilities.transformWorldToIndex(volume.imageData, world as any);
  } else {
    imageIds = viewport.getImageIds();
    const [i, j] = utilities.transformWorldToIndex(viewport.getImageData().imageData, world as any);
    ijk = [i, j, viewport.getCurrentImageIdIndex()];
  }
  await Promise.all(imageIds.map(id => imageLoader.loadAndCacheImage(id)));
  const images = imageIds.map(id => cache.getImage(id));
  const { columns: width, rows: height } = images[0];
  const dims = [width, height, images.length];
  const plane = id => metaData.get('imagePlaneModule', id) ?? {};
  const [first, second] = [plane(imageIds[0]), plane(imageIds[1] ?? imageIds[0])];
  const gap =
    Math.hypot(
      ...(first.imagePositionPatient ?? [0, 0, 0]).map(
        (v, k) => v - (second.imagePositionPatient?.[k] ?? v)
      )
    ) ||
    Number(first.sliceThickness) ||
    1;
  const voxelMm3 = (first.rowPixelSpacing ?? 1) * (first.columnPixelSpacing ?? 1) * gap;
  const [i, j, k] = ijk.map(Math.round);
  const inside = [i, j, k].every((v, n) => v >= 0 && v < dims[n]);
  return {
    imageIds,
    images,
    dims,
    voxelMm3,
    seed: inside ? i + j * width + k * width * height : undefined,
  };
}

/** The labelmap's slices (scalar arrays), in the order of the source `sourceImageIds`. */
export function labelmapSlices(segmentationService, segmentationId, sourceImageIds: string[]) {
  const labelmap = segmentationService.getSegmentation(segmentationId);
  const bySource = new Map(
    labelmap.representationData.Labelmap.imageIds.map(id => {
      const image = cache.getImage(id);
      return [image.referencedImageId, image];
    })
  );
  return sourceImageIds.map(id => bySource.get(id) as any);
}

/** Writes `segmentIndex` into a labelmap of `segmentationId` at flat voxel indices. */
export function paintLabelmap(
  segmentationService,
  segmentationId,
  sourceImageIds,
  dims,
  voxels,
  segmentIndex
) {
  const slices = labelmapSlices(segmentationService, segmentationId, sourceImageIds);
  const sliceSize = dims[0] * dims[1];
  const touched = new Set<number>();
  voxels.forEach(v => {
    const z = Math.floor(v / sliceSize);
    const image = slices[z];
    if (image) {
      image.voxelManager.getScalarData()[v % sliceSize] = segmentIndex;
      image.imageFrame?.pixelData && (image.imageFrame.pixelData[v % sliceSize] = segmentIndex);
      touched.add(z);
    }
  });
  cstSegmentation.triggerSegmentationEvents.triggerSegmentationDataModified(segmentationId, [
    ...touched,
  ]);
}

/**
 * Fork: click-to-volume. Grows the structure under the click (regionAt) into a "Volumes"
 * labelmap of the series, one segment per click; the Segmentation panel shows its volume (mL)
 * and HU. A region that runs into its surroundings is not kept.
 */
export default async function measureRegionAt(viewport, world: number[], services) {
  const { segmentationService, displaySetService, viewportGridService, uiNotificationService } =
    services;
  const { imageIds, images, dims, voxelMm3, seed } = await voxelsUnder(viewport, world);
  if (seed === undefined) {
    return;
  }
  const slices = images.map(image => image.voxelManager.getScalarData());
  const started = performance.now();
  const { voxels, leaked } = regionAt(slices, dims, seed, (MAX_ML * 1000) / voxelMm3);
  console.debug(`Volume: ${voxels.length} voxels in ${Math.round(performance.now() - started)} ms`);
  if (leaked) {
    uiNotificationService.show({
      title: i18n.t('Messages:Volume'),
      message: i18n.t('Messages:The region ran into its surroundings, so it was not kept.'),
      type: 'warning',
    });
    return;
  }

  const viewportId = viewport.id;
  const displaySet = displaySetService.getDisplaySetByUID(
    viewportGridService.getDisplaySetsUIDsForViewport(viewportId)[0]
  );
  const segmentationId = `volumes-${displaySet.displaySetInstanceUID}`;
  let segmentIndex = 1;
  if (!segmentationService.getSegmentation(segmentationId)) {
    await segmentationService.createLabelmapForDisplaySet(displaySet, {
      segmentationId,
      label: i18n.t('Messages:Volumes'),
      segments: { 1: { label: `${i18n.t('Messages:Volume')} 1`, active: true } },
    });
  } else {
    segmentIndex = segmentationService.getNextAvailableSegmentIndex(segmentationId);
    segmentationService.addSegment(segmentationId, {
      segmentIndex,
      label: `${i18n.t('Messages:Volume')} ${segmentIndex}`,
    });
  }
  paintLabelmap(segmentationService, segmentationId, imageIds, dims, voxels, segmentIndex);
  if (!segmentationService.getSegmentationRepresentations(viewportId, { segmentationId }).length) {
    await segmentationService.addSegmentationRepresentation(viewportId, {
      segmentationId,
      type: csToolsEnums.SegmentationRepresentations.Labelmap,
    });
  }
  uiNotificationService.show({
    title: i18n.t('Messages:Volume'),
    message: `${i18n.t('Messages:Volume')} ${segmentIndex}: ${((voxels.length * voxelMm3) / 1000).toFixed(1)} mL`,
    type: 'success',
  });
}
