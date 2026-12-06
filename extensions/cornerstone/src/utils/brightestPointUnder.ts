import { utilities } from '@cornerstonejs/tools';
import type { Types } from '@cornerstonejs/core';
import { vec3 } from 'gl-matrix';

/**
 * Fork: the brightest point along the line of sight through a click on a MIP (as jump-to-click).
 * With `radiusPx`, the lines of sight within that many screen pixels are searched too: on a
 * whole-body MIP a pixel is several mm, so a click just beside a bone still finds it.
 * With `near`, only points within `maxDepth` mm of its depth count (the vessel being traced,
 * not a brighter leg support or table behind a faint segment), unless none is found there.
 */
export default function brightestPointUnder(
  viewport: Types.IVolumeViewport,
  world: Types.Point3,
  radiusPx = 0,
  near?: Types.Point3,
  maxDepth = 60
): Types.Point3 | undefined {
  const normal = viewport.getCamera().viewPlaneNormal;
  const depth = (p: Types.Point3) =>
    Math.abs(p.reduce((sum, v, i) => sum + (v - near[i]) * normal[i], 0));
  const canvas = viewport.worldToCanvas(world);
  let brightest = -Infinity;
  let best: Types.Point3 | undefined;
  const step = Math.max(1, radiusPx / 3);
  for (let dx = -radiusPx; dx <= radiusPx; dx += step) {
    for (let dy = -radiusPx; dy <= radiusPx; dy += step) {
      if (dx * dx + dy * dy > radiusPx * radiusPx) {
        continue;
      }
      const start = radiusPx ? viewport.canvasToWorld([canvas[0] + dx, canvas[1] + dy]) : world;
      utilities.planar.getPointInLineOfSightWithCriteria(
        viewport,
        start,
        viewport.getVolumeId(),
        (intensity, candidate) => {
          if (intensity > brightest && (!near || depth(candidate) <= maxDepth)) {
            brightest = intensity;
            best = candidate;
          }
        }
      );
    }
  }
  return best ?? (near ? brightestPointUnder(viewport, world, radiusPx) : undefined);
}

/**
 * Fork: the brightest point near a click on a MIP slab: within `halfDepth` mm of the plane (the
 * slab) and `radius` mm of the click on screen, so a click just beside a small vessel still
 * lands in its lumen.
 */
export function brightestPointNear(
  viewport: Types.IVolumeViewport,
  world: Types.Point3,
  halfDepth: number,
  radius = 2
): Types.Point3 {
  const { viewPlaneNormal: normal, viewUp } = viewport.getCamera();
  const right = vec3.cross(vec3.create(), viewUp as vec3, normal as vec3);
  let brightest = -Infinity;
  let best = world;
  for (let u = -radius; u <= radius; u += 0.5) {
    for (let v = -radius; v <= radius; v += 0.5) {
      if (u * u + v * v > radius * radius) {
        continue;
      }
      for (let d = -halfDepth; d <= halfDepth; d += 0.25) {
        const point = world.map(
          (w, i) => w + u * right[i] + v * viewUp[i] + d * normal[i]
        ) as Types.Point3;
        const intensity = viewport.getIntensityFromWorld(point);
        if (intensity > brightest) {
          brightest = intensity;
          best = point;
        }
      }
    }
  }
  return best;
}
