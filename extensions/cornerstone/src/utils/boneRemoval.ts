import { cache, Enums, utilities, volumeLoader, type Types } from '@cornerstonejs/core';
import { growBone } from './boneMask';

const AIR = -1000;
type Session = { sourceId: string; derived: Types.IImageVolume; clicks: Uint32Array[] };
// Per rotating-MIP viewport: the bone-free copy it shows and what each click took away.
const sessions = new Map<string, Session>();

const slicesOf = (volume: Types.IImageVolume) =>
  volume.imageIds.map(id => cache.getImage(id)?.voxelManager?.getScalarData());

/** Show another volume in the MIP, keeping its view (rotation, zoom) and window. */
function showVolume(viewport: Types.IVolumeViewport, volumeId: string) {
  const camera = viewport.getCamera();
  const { voiRange } = viewport.getProperties();
  const slabThickness = viewport.getSlabThickness();
  viewport
    .setVolumes([{ volumeId, blendMode: Enums.BlendModes.MAXIMUM_INTENSITY_BLEND }])
    .then(() => {
      viewport.setSlabThickness(slabThickness);
      viewport.setCamera(camera);
      viewport.setProperties({ voiRange });
      viewport.render();
    });
}

/** Mark the slices that changed so they go to the GPU again. */
function refresh(volume: Types.IImageVolume, indices: Uint32Array) {
  const sliceSize = volume.dimensions[0] * volume.dimensions[1];
  new Set(Array.from(indices, i => Math.floor(i / sliceSize))).forEach(z =>
    volume.vtkOpenGLTexture.setUpdatedFrame(z)
  );
  volume.imageData.modified();
}

/** The first removal makes a copy of the CT for the MIP; the MPR views keep the original. */
function sessionFor(viewport: Types.IVolumeViewport): Session {
  const existing = sessions.get(viewport.id);
  if (existing) {
    return existing;
  }
  const source = cache.getVolume(viewport.getVolumeId());
  const derived = volumeLoader.createAndCacheDerivedVolume(source.volumeId, {
    volumeId: `boneFree:${source.volumeId}`,
    targetBuffer: { type: source.dataType as any },
  });
  const from = slicesOf(source);
  slicesOf(derived).forEach((slice, z) => from[z] && slice?.set(from[z]));
  derived.invalidate();
  const session = { sourceId: source.volumeId, derived, clicks: [] };
  sessions.set(viewport.id, session);
  showVolume(viewport, derived.volumeId);
  return session;
}

/**
 * Fork: remove the bone at a world point (the brightest point under a click on the MIP).
 * Returns the number of voxels removed, 0 when the point is not bone.
 */
export function removeBoneAt(viewport: Types.IVolumeViewport, worldPoint: Types.Point3): number {
  const source = cache.getVolume(sessions.get(viewport.id)?.sourceId ?? viewport.getVolumeId());
  const [x, y, z] = utilities.transformWorldToIndex(source.imageData, worldPoint);
  const [width, height] = source.dimensions;
  const started = performance.now();
  const mask = growBone(slicesOf(source), source.dimensions, x + y * width + z * width * height);
  if (!mask.length) {
    return 0;
  }
  const session = sessionFor(viewport);
  const slices = slicesOf(session.derived);
  const sliceSize = width * height;
  mask.forEach(i => {
    const slice = slices[Math.floor(i / sliceSize)];
    slice && (slice[i % sliceSize] = AIR);
  });
  session.clicks.push(mask);
  refresh(session.derived, mask);
  viewport.render();
  console.debug(
    `Bone removal: ${mask.length} voxels in ${Math.round(performance.now() - started)} ms`
  );
  return mask.length;
}

/** Put back what the last click removed. */
export function undoBoneRemoval(viewport: Types.IVolumeViewport) {
  const session = sessions.get(viewport.id);
  const mask = session?.clicks.pop();
  if (!mask) {
    return;
  }
  const from = slicesOf(cache.getVolume(session.sourceId));
  const to = slicesOf(session.derived);
  const sliceSize = session.derived.dimensions[0] * session.derived.dimensions[1];
  mask.forEach(i => {
    const z = Math.floor(i / sliceSize);
    to[z] && from[z] && (to[z][i % sliceSize] = from[z][i % sliceSize]);
  });
  refresh(session.derived, mask);
  viewport.render();
}

/** Back to the original CT, and free the copy. */
export function restoreBone(viewport: Types.IVolumeViewport) {
  const session = sessions.get(viewport.id);
  if (!session) {
    return;
  }
  sessions.delete(viewport.id);
  showVolume(viewport, session.sourceId);
  cache.removeVolumeLoadObject(session.derived.volumeId);
}

export const hasBoneRemoval = (viewportId: string) => sessions.has(viewportId);
