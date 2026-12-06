import { BaseVolumeViewport, cache, metaData } from '@cornerstonejs/core';

// Thicker than this is a MIP view, not an MPR slice.
const MIP_SLAB_MM = 10;
// ct-angio preset: soft tissue over a whole-body slab is almost all white.
const CT_ANGIO_RANGE = { lower: 0, upper: 600 };
const PLAIN_CT_MIP_SLAB_MM = 20;

/** Thick-slab (MIP) views keep their slab; MPR views jump to the reading level. */
export function isMipView(viewport): boolean {
  return (viewport.getSlabThickness?.() ?? 0) > MIP_SLAB_MM;
}

/**
 * Fork: MPR / MIP layouts open at the level and in the window being read (RadiAnt), not the
 * middle of the volume, and a contrast CT MIP opens in the angio window (a plain CT keeps the window being
 * read, e.g. lung, and its MIP is a 20 mm slab at the level). Call before switching layout: it reads the position now and applies it
 * once the new layout's viewports have their volume. keepWindow: a layout reopened with its
 * remembered window keeps it.
 */
export default async function openAtReadingPosition({
  servicesManager,
  commandsManager,
  keepWindow = false,
}) {
  const { viewportGridService, cornerstoneViewportService } = servicesManager.services;
  const ids = () => [...viewportGridService.getState().viewports.keys()];
  const viewports = () => ids().map(id => cornerstoneViewportService.getCornerstoneViewport(id));
  const before = ids().join();
  const active: any = viewports().find(
    (_, i) => ids()[i] === viewportGridService.getActiveViewportId()
  );
  const point = active?.getCamera().focalPoint;
  const readingRange = active?.getProperties?.().voiRange;
  if (!point) {
    return;
  }
  const ready = () =>
    ids().join() !== before &&
    viewports().every(vp => vp instanceof BaseVolumeViewport && vp.getActors().length);
  for (let tries = 0; tries < 80 && !ready(); tries++) {
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  if (!ready()) {
    return; // not a volume layout (or it never loaded): nothing to place
  }
  viewports().forEach((viewport: any) => {
    if (!isMipView(viewport)) {
      viewport.jumpToWorld?.(point);
    }
  });
  const mip: any = viewports().find(isMipView);
  if (!keepWindow) {
    // The window being read (e.g. lung), also when no presentation carries it over.
    let voiRange = readingRange;
    if (mip?.getImageData()?.metadata?.Modality === 'CT') {
      const contrast = metaData.get(
        'instance',
        cache.getVolume(mip.getVolumeId())?.imageIds?.[0]
      )?.ContrastBolusAgent;
      if (contrast) {
        voiRange = CT_ANGIO_RANGE;
      } else {
        // In a lung or soft-tissue window a whole-volume MIP is all white: a slab at the level.
        mip.setSlabThickness(PLAIN_CT_MIP_SLAB_MM);
        mip.jumpToWorld?.(point);
      }
    }
    viewports().forEach((viewport: any) => {
      voiRange && viewport.setProperties({ voiRange });
      viewport.render();
    });
  }
  // Crosshairs centre on the new planes.
  commandsManager.runCommand('resetCrosshairs', {});
}
