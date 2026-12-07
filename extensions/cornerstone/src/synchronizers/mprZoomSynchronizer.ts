import { SynchronizerManager, type Synchronizer } from '@cornerstonejs/tools';
import { EVENTS, getRenderingEngine, utilities } from '@cornerstonejs/core';
import { vec3 } from 'gl-matrix';
import { isShowingImage } from '../utils/imageSliceSync/autoLinkSameScan';

/** Camera zoomed by `ratio` about `centre`: that point stays where it is on screen. */
export function zoomAbout(
  focalPoint: number[],
  position: number[],
  centre: number[],
  ratio: number
) {
  const focal = vec3.scaleAndAdd(
    vec3.create(),
    centre as vec3,
    vec3.sub(vec3.create(), focalPoint as vec3, centre as vec3),
    ratio
  );
  const offset = vec3.sub(vec3.create(), position as vec3, focalPoint as vec3);
  return { focalPoint: [...focal], position: [...vec3.add(vec3.create(), focal, offset)] };
}

/** One step of a zoom drag or wheel notch. */
export const isZoomStep = (ratio: number) =>
  Number.isFinite(ratio) && Math.abs(ratio - 1) > 1e-3 && ratio > 0.5 && ratio < 2;

// A layout change resizes and re-fits each view, which also changes its zoom: only a zoom the
// reader makes (wheel or drag, just now) is copied to the other views.
let lastGesture = -Infinity;
if (typeof window !== 'undefined') {
  const mark = () => (lastGesture = performance.now());
  window.addEventListener('wheel', mark, { capture: true, passive: true });
  window.addEventListener('pointermove', e => e.buttons && mark(), {
    capture: true,
    passive: true,
  });
}
export const isReaderZoom = (now = performance.now()) => now - lastGesture < 300;

/** Where the planes of three views meet (the crosshair centre), if they do. */
function crosshairCentre(viewports): number[] | undefined {
  const planes = viewports.map(viewport => {
    const { viewPlaneNormal, focalPoint } = viewport.getCamera();
    return utilities.planar.planeEquation(viewPlaneNormal, focalPoint);
  });
  if (planes.length !== 3) {
    return;
  }
  const centre = utilities.planar.threePlaneIntersection(planes[0], planes[1], planes[2]);
  return centre?.every(Number.isFinite) ? centre : undefined;
}

/**
 * Fork: zooming one MPR view zooms the others of the layout by the same factor, about the
 * crosshair centre (RadiAnt keeps the planes at one scale; they were zoomed one by one).
 */
function zoomCallback(synchronizer: Synchronizer, source, target, event) {
  const { camera, previousCamera } = event.detail;
  const ratio = camera.parallelScale / previousCamera?.parallelScale;
  // Not 1: a pan, scroll or rotation. A big jump: a view settling on its first image (from a
  // placeholder camera) or a reset, which the others must not copy.
  if (!isZoomStep(ratio) || !isReaderZoom()) {
    return;
  }
  const engine = getRenderingEngine(target.renderingEngineId);
  const viewport = engine?.getViewport(target.viewportId);
  if (!isShowingImage(viewport) || !isShowingImage(engine.getViewport(source.viewportId))) {
    return;
  }
  const views = synchronizer
    .getSourceViewports()
    .map(({ viewportId }) => engine.getViewport(viewportId))
    .filter(Boolean);
  const before = viewport.getCamera();
  const centre = crosshairCentre(views) ?? before.focalPoint;
  viewport.setCamera({
    parallelScale: before.parallelScale * ratio,
    ...zoomAbout(before.focalPoint, before.position, centre, ratio),
  });
  viewport.render();
}

export const createMprZoomSynchronizer = (id: string): Synchronizer =>
  SynchronizerManager.createSynchronizer(id, EVENTS.CAMERA_MODIFIED, zoomCallback);
