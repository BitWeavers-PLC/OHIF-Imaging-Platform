const RAYS = 36;
const STEP_MM = 0.1;
const RING_MM = 4;
const MAX_RING_MM = 32;

const at = (c: number[], u: number[], v: number[], r: number, a: number) =>
  c.map((ci, k) => ci + r * (Math.cos(a) * u[k] + Math.sin(a) * v[k]));

/**
 * Fork: the vessel lumen in a cross-section (plane through `centre` spanned by unit vectors u, v).
 * On each of 36 rays the edge is where the value first drops below half-way between the lumen
 * (centre) and its surroundings (median on a ring 4 mm out, widened while still in the lumen). Re-centred once on the edges' centroid, as the
 * centreline is seldom in the middle. Area by the shoelace formula, diameters across opposite rays.
 * ponytail: calcified plaque blooms and narrows the measured lumen; half-maximum edges are the
 * usual CT approximation, an ML lumen the upgrade.
 */
export function measureLumen(
  sample: (point: number[]) => number,
  centre: number[],
  u: number[],
  v: number[]
): { areaMm2: number; minDiameterMm: number; maxDiameterMm: number; centre: number[] } {
  const once = (c: number[]) => {
    const ringAt = (radius: number) =>
      Array.from({ length: RAYS }, (_, i) =>
        sample(at(c, u, v, radius, (2 * Math.PI * i) / RAYS))
      ).sort((a, b) => a - b)[RAYS / 2];
    // The surroundings: 4 mm out for a coronary, further while still in the lumen (aorta).
    const inside = sample(c);
    let ring = RING_MM;
    let outside = ringAt(ring);
    while (ring < MAX_RING_MM && outside > inside - 0.25 * Math.abs(inside)) {
      ring *= 2;
      outside = ringAt(ring);
    }
    const half = (inside + outside) / 2;
    return Array.from({ length: RAYS }, (_, i) => {
      const a = (2 * Math.PI * i) / RAYS;
      let r = STEP_MM;
      while (r < ring * 2 && sample(at(c, u, v, r, a)) >= half) {
        r += STEP_MM;
      }
      return r - STEP_MM / 2;
    });
  };
  let c = centre;
  let radii = once(c);
  const centroid = radii.reduce(
    (sum, r, i) => sum.map((s, k) => s + at(c, u, v, r, (2 * Math.PI * i) / RAYS)[k] / RAYS),
    [0, 0, 0]
  );
  c = centroid;
  radii = once(c);
  const angle = (2 * Math.PI) / RAYS;
  const areaMm2 = radii.reduce(
    (sum, r, i) => sum + 0.5 * r * radii[(i + 1) % RAYS] * Math.sin(angle),
    0
  );
  const diameters = radii.slice(0, RAYS / 2).map((r, i) => r + radii[i + RAYS / 2]);
  return {
    areaMm2,
    minDiameterMm: Math.min(...diameters),
    maxDiameterMm: Math.max(...diameters),
    centre: c,
  };
}

/** % stenosis of the lesion against the reference, by diameter and by area (0 when wider). */
export function stenosis(reference, lesion) {
  return {
    diameter: Math.max(0, 100 * (1 - lesion.minDiameterMm / reference.minDiameterMm)),
    area: Math.max(0, 100 * (1 - lesion.areaMm2 / reference.areaMm2)),
  };
}
