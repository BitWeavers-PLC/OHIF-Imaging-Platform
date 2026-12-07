import { quat, vec3 } from 'gl-matrix';

/**
 * Fork: a smooth vessel centreline through the clicked points (centripetal Catmull-Rom, which
 * does not overshoot or loop between unevenly spaced points), sampled every `stepMm`.
 */
export function resampleCentripetal(points: number[][], stepMm = 0.5): number[][] {
  if (points.length < 2) {
    return points.map(p => [...p]);
  }
  // End points repeated past each end, so the curve runs through the first and last clicks.
  const p = [points[0], ...points, points[points.length - 1]].map(q => q as vec3);
  const out: number[][] = [];
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const knot = (a: vec3, b: vec3) => Math.sqrt(vec3.distance(a, b)) || 1e-4;
    const t1 = knot(p0, p1);
    const t2 = t1 + knot(p1, p2);
    const t3 = t2 + knot(p2, p3);
    const steps = Math.max(1, Math.ceil(vec3.distance(p1, p2) / stepMm));
    for (let s = 0; s < steps; s++) {
      const t = t1 + ((t2 - t1) * s) / steps;
      const mix = (a: vec3, b: vec3, ta: number, tb: number) =>
        vec3.lerp(vec3.create(), a, b, (t - ta) / (tb - ta || 1));
      const a1 = mix(p0, p1, 0, t1);
      const a2 = mix(p1, p2, t1, t2);
      const a3 = mix(p2, p3, t2, t3);
      const b1 = mix(a1, a2, 0, t2);
      const b2 = mix(a2, a3, t1, t3);
      out.push([...mix(b1, b2, t1, t2)]);
    }
  }
  out.push([...points[points.length - 1]]);
  return out;
}

/**
 * Fork: the curved-MPR mapper's uniform orientation that samples across the curve along `across`
 * (the mapper's width axis is its local x): the vessel's side-to-side, or head-to-foot for a
 * dental panoramic.
 */
export function acrossOrientation(across: number[]): number[] {
  const unit = vec3.normalize(vec3.create(), across as vec3);
  return [...quat.rotationTo(quat.create(), [1, 0, 0], unit)];
}
