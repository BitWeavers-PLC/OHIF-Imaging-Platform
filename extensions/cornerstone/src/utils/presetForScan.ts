import { cache, eventTarget, Enums, getEnabledElement } from '@cornerstonejs/core';

// Calibrated CT measured 20-50 HU half-width (coronary CTA 25, sharp-kernel HRCT 45); a dental
// CBCT 170. Wider than this, the grey values are not HU to rely on.
const NOISY_HALF_WIDTH = 100;
// The bone presets turn opaque this far above soft tissue (in half-widths).
const HALF_WIDTHS_TO_BONE = 7;
// Bone-type presets: opacity starts at or above this HU (CT-Bone starts at 120).
const BONE_PRESET_START = 100;

/** The soft-tissue peak (HU) and its half-width at half maximum, from a sample of voxel values. */
export function softTissueSpread(values: ArrayLike<number>) {
  const bins = new Map<number, number>();
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v > -500 && v < 3000) {
      const bin = Math.floor(v / 10) * 10;
      bins.set(bin, (bins.get(bin) ?? 0) + 1);
    }
  }
  let peak = 0;
  let top = 0;
  bins.forEach((count, bin) => {
    if (bin >= -200 && bin <= 300 && count > top) {
      [peak, top] = [bin, count];
    }
  });
  let left = peak;
  let right = peak;
  while ((bins.get(left) ?? 0) > top / 2) {
    left -= 10;
  }
  while ((bins.get(right) ?? 0) > top / 2) {
    right += 10;
  }
  return { peak, halfWidth: (right - left) / 2 };
}

/** HU to move a bone preset up by: 0 for calibrated CT, so soft tissue noise stays clear on CBCT. */
export function presetShift({ peak, halfWidth }: { peak: number; halfWidth: number }) {
  if (halfWidth <= NOISY_HALF_WIDTH) {
    return 0;
  }
  return Math.max(0, Math.round(peak + HALF_WIDTHS_TO_BONE * halfWidth - 120));
}

const parse = (text: string) => text.trim().split(/\s+/).map(Number);

/** The preset with its transfer functions moved up by `shift` HU, if it is a bone-type preset. */
export function shiftPreset(preset, shift: number) {
  const opacity = parse(preset.scalarOpacity);
  // [count, HU, opacity, HU, opacity, ...]: the HU where it first shows.
  const first = opacity.findIndex((v, i) => i > 0 && i % 2 === 0 && v > 0);
  if (!shift || preset.shiftedForScan || first < 0 || opacity[first - 1] < BONE_PRESET_START) {
    return preset;
  }
  // Leave the -3024 anchor; move every other node.
  const move = (values: number[], stride: number) =>
    values.map((v, i) => (i > 1 && (i - 1) % stride === 0 ? v + shift : v)).join(' ');
  return {
    ...preset,
    scalarOpacity: move(opacity, 2),
    colorTransfer: move(parse(preset.colorTransfer), 4),
    shiftedForScan: true,
  };
}

const shifts = new Map<string, number>();

function shiftFor(volumeId: string) {
  if (!shifts.has(volumeId)) {
    const volume = cache.getVolume(volumeId) as any;
    const [w, h, d] = volume.dimensions;
    const sample = [];
    for (let k = 0; k < d; k += 2) {
      for (let j = 0; j < h; j += 4) {
        for (let i = 0; i < w; i += 4) {
          sample.push(volume.voxelManager.getAtIJK(i, j, k));
        }
      }
    }
    shifts.set(volumeId, presetShift(softTissueSpread(sample)));
  }
  return shifts.get(volumeId);
}

/**
 * Fork: 3D presets assume calibrated HU. On a scan whose soft tissue is spread far wider (dental
 * CBCT), a bone preset shows the skin as a shell; it is moved up once the volume has loaded.
 * ponytail: one global noise rule from four scans; the 3D menu's shift slider fine-tunes.
 */
export function fitPresetToScan(evt) {
  const { viewportId, volumeId } = evt.detail;
  const element = evt.target as HTMLDivElement;
  const apply = () => {
    const viewport = getEnabledElement(element)?.viewport as any;
    const preset = viewport?.id === viewportId && viewport.getProperties().preset;
    const shifted = preset && shiftPreset(preset, shiftFor(volumeId));
    if (shifted && shifted !== preset) {
      viewport.setPreset(shifted, volumeId, true);
    }
  };
  if ((cache.getVolume(volumeId) as any)?.loadStatus?.loaded) {
    apply();
    return;
  }
  const onLoaded = loaded => {
    if (loaded.detail?.volumeId === volumeId) {
      eventTarget.removeEventListener(Enums.Events.IMAGE_VOLUME_LOADING_COMPLETED, onLoaded);
      apply();
    }
  };
  eventTarget.addEventListener(Enums.Events.IMAGE_VOLUME_LOADING_COMPLETED, onLoaded);
}
