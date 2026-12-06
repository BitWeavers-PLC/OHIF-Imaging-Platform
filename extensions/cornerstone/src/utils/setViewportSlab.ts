import { Enums } from '@cornerstonejs/core';
import getCornerstoneBlendMode from './getCornerstoneBlendMode';

type Volume = { dimensions: number[]; spacing: number[] };

/** Diagonal of the volume in mm: a slab this thick covers the whole volume. */
export function getFullVolumeSlabThickness({ dimensions, spacing }: Volume): number {
  return Math.sqrt(
    Math.pow(dimensions[0] * spacing[0], 2) +
      Math.pow(dimensions[1] * spacing[1], 2) +
      Math.pow(dimensions[2] * spacing[2], 2)
  );
}

// Fork: a CT MinIP reads in a narrow air window (emphysema, air trapping, airways: L -800,
// W 500); the window before it comes back when the MinIP ends.
export const MINIP_RANGE = { lower: -1050, upper: -550 };
// By viewport id: a layout restored in MinIP has new viewport objects.
const windowBeforeMinIP = new Map<string, { lower: number; upper: number }>();

function minipWindow(viewport, blendMode?: string) {
  const isMinIP = blendMode === 'minip';
  const wasMinIP = viewport.getBlendMode?.() === Enums.BlendModes.MINIMUM_INTENSITY_BLEND;
  if (isMinIP && !wasMinIP && viewport.getImageData?.()?.metadata?.Modality === 'CT') {
    const before = viewport.getProperties().voiRange;
    // A view already given the air window by the layout's window sync keeps no "before": the
    // first view's restore reaches it the same way.
    if (before?.lower !== MINIP_RANGE.lower || before?.upper !== MINIP_RANGE.upper) {
      windowBeforeMinIP.set(viewport.id, before);
    } else {
      windowBeforeMinIP.delete(viewport.id);
    }
    viewport.setProperties({ voiRange: MINIP_RANGE });
  } else if (!isMinIP && wasMinIP && windowBeforeMinIP.has(viewport.id)) {
    viewport.setProperties({ voiRange: windowBeforeMinIP.get(viewport.id) });
    windowBeforeMinIP.delete(viewport.id);
  }
}

/**
 * Applies a MIP / MinIP / AvgIP slab to a volume viewport.
 * blendMode: 'mip' | 'minip' | 'avg'; falsy resets to a normal (composite) thin slice.
 * slabThickness: mm, or 'fullVolume'.
 */
export default function setViewportSlab(
  viewport,
  blendMode?: string,
  slabThickness?: number | 'fullVolume',
  getVolume?: (volumeId: string) => Volume
) {
  minipWindow(viewport, blendMode);
  if (!blendMode) {
    viewport.setBlendMode(Enums.BlendModes.COMPOSITE);
    viewport.resetSlabThickness();
    viewport.render();
    return;
  }

  const thickness =
    slabThickness === 'fullVolume'
      ? getFullVolumeSlabThickness(getVolume(viewport.getVolumeId()))
      : slabThickness;

  viewport.setBlendMode(getCornerstoneBlendMode(blendMode));
  if (thickness) {
    viewport.setSlabThickness(thickness);
  }
  viewport.render();
}
