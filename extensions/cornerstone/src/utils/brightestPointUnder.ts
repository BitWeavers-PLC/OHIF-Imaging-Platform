import { utilities } from '@cornerstonejs/tools';
import type { Types } from '@cornerstonejs/core';
import { vec3 } from 'gl-matrix';

/** Fork: the brightest point along the line of sight through a click on a MIP (as jump-to-click). */
export default function brightestPointUnder(
  viewport: Types.IVolumeViewport,
  world: Types.Point3
): Types.Point3 | undefined {
  let brightest = -Infinity;
  const point = utilities.planar.getPointInLineOfSightWithCriteria(
    viewport,
    world,
    viewport.getVolumeId(),
    (intensity, candidate) => {
      if (intensity > brightest) {
        brightest = intensity;
        return candidate;
      }
    }
  );
  return point?.length ? point : undefined;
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
