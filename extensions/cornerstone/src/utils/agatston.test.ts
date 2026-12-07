import { lesionsOnSlice, scoreLesions, weightOf } from './agatston';

describe('Agatston', () => {
  it('weights by peak HU', () => {
    expect([129, 130, 199, 200, 299, 300, 399, 400, 1200].map(weightOf)).toEqual([
      0, 1, 1, 2, 2, 3, 3, 4, 4,
    ]);
  });

  it('scores a two-slice lesion and drops spots under 1 mm²', () => {
    const w = 10;
    const slice = (fill: [number, number][]) => {
      const hu = new Int16Array(w * w).fill(40);
      fill.forEach(([i, v]) => (hu[i] = v));
      return hu;
    };
    const px = 0.25; // 0.5 mm pixels
    // Slice 1: 3×2 pixels (1.5 mm²) peaking at 250 HU, plus 2 lone pixels (0.5 mm², dropped).
    const a = slice([
      [11, 150],
      [12, 180],
      [13, 250],
      [21, 140],
      [22, 160],
      [23, 170],
      [88, 500],
      [89, 500],
    ]);
    // Slice 2: 2×2 pixels (1 mm²) peaking at 420 HU; a diagonal neighbour joins (8-connected).
    const b = slice([
      [44, 420],
      [45, 300],
      [54, 200],
      [55, 131],
      [66, 135],
    ]);
    const lesions = [...lesionsOnSlice(a, w, w, px), ...lesionsOnSlice(b, w, w, px)];
    expect(lesions.map(l => [l.areaMm2, l.peak])).toEqual([
      [1.5, 250],
      [1.25, 420],
    ]);
    // 1.5 × 2 + 1.25 × 4 = 8; volume (2.5 mm slices) = (1.5 + 1.25) × 2.5.
    expect(scoreLesions(lesions, 2.5)).toEqual({ agatston: 8, volumeMm3: 6.875, lesions: 2 });
  });
});
