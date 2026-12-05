/**
 * Fork: index of the slice nearest to `point` along `normal`, so a series of the same scan
 * dropped on a viewport opens at the level the reader was on.
 */
export default function nearestSliceIndex(
  point: number[],
  normal: number[],
  positions: number[][]
): number {
  const depth = (p: number[]) => p[0] * normal[0] + p[1] * normal[1] + p[2] * normal[2];
  const target = depth(point);
  let best = 0;
  positions.forEach((position, index) => {
    if (Math.abs(depth(position) - target) < Math.abs(depth(positions[best]) - target)) {
      best = index;
    }
  });
  return best;
}
