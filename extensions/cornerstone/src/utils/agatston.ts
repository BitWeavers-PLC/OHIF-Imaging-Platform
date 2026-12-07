/**
 * Fork: coronary calcium (Agatston 1990). A lesion is an 8-connected spot of ≥130 HU and ≥1 mm²
 * on one slice; its score is area × weight of its peak HU; volume is area × slice increment.
 */
export const CALCIUM_HU = 130;
export const MIN_AREA_MM2 = 1;

export function weightOf(peak: number): number {
  return peak >= 400 ? 4 : peak >= 300 ? 3 : peak >= 200 ? 2 : peak >= CALCIUM_HU ? 1 : 0;
}

export type Lesion = { pixels: number[]; areaMm2: number; peak: number };

/** Spots on one slice where `include(i)` holds (default: ≥130 HU), at least 1 mm². */
export function lesionsOnSlice(
  hu: ArrayLike<number>,
  width: number,
  height: number,
  pixelAreaMm2: number,
  include = (i: number) => hu[i] >= CALCIUM_HU
): Lesion[] {
  const seen = new Uint8Array(width * height);
  const lesions: Lesion[] = [];
  for (let start = 0; start < width * height; start++) {
    if (seen[start] || !include(start)) {
      continue;
    }
    seen[start] = 1;
    const pixels = [start];
    let peak = -Infinity;
    for (let k = 0; k < pixels.length; k++) {
      const p = pixels[k];
      peak = Math.max(peak, hu[p]);
      const [x, y] = [p % width, Math.floor(p / width)];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          const n = nx + ny * width;
          if (nx >= 0 && ny >= 0 && nx < width && ny < height && !seen[n] && include(n)) {
            seen[n] = 1;
            pixels.push(n);
          }
        }
      }
    }
    const areaMm2 = pixels.length * pixelAreaMm2;
    if (areaMm2 >= MIN_AREA_MM2) {
      lesions.push({ pixels, areaMm2, peak });
    }
  }
  return lesions;
}

export function scoreLesions(lesions: Lesion[], sliceIncrementMm: number) {
  return lesions.reduce(
    (total, { areaMm2, peak }) => ({
      agatston: total.agatston + areaMm2 * weightOf(peak),
      volumeMm3: total.volumeMm3 + areaMm2 * sliceIncrementMm,
      lesions: total.lesions + 1,
    }),
    { agatston: 0, volumeMm3: 0, lesions: 0 }
  );
}
