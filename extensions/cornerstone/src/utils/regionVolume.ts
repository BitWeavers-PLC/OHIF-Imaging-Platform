import { forNeighbours, growConnected } from './boneMask';

/**
 * Fork: the structure under a click (lesion, haematoma, chamber, organ): every voxel connected to
 * the seed within its own density: mean ± max(20 HU, 2.5·SD, 20% of the mean) of the 3×3×3 around it. `leaked`: it ran
 * past `maxVoxels`, i.e. into a neighbour of the same density.
 * ponytail: one HU window leaks where two structures of the same density touch (LV into aorta);
 * a tighter window on Shift+click or paint/erase in Segmentation are the upgrade.
 */
export function regionAt(
  slices: ArrayLike<number>[],
  dims: number[],
  seed: number,
  maxVoxels: number
): { voxels: number[]; leaked: boolean; range: [number, number] } {
  const [width, height, depth] = dims;
  const x = seed % width;
  const y = Math.floor(seed / width) % height;
  const z = Math.floor(seed / (width * height));
  const around: number[] = [];
  for (let dz = -1; dz <= 1; dz++) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const [i, j, k] = [x + dx, y + dy, z + dz];
        if (i >= 0 && j >= 0 && k >= 0 && i < width && j < height && k < depth) {
          around.push(slices[k][i + j * width]);
        }
      }
    }
  }
  const mean = around.reduce((a, b) => a + b, 0) / around.length;
  const sd = Math.sqrt(around.reduce((a, b) => a + (b - mean) ** 2, 0) / around.length);
  // 20% of the value too: a contrast lumen fades along the bolus and at its edges.
  const half = Math.max(20, 2.5 * sd, 0.2 * Math.abs(mean));
  const range: [number, number] = [mean - half, mean + half];
  const sliceSize = width * height;
  const inRange = (i: number) => {
    const v = slices[Math.floor(i / sliceSize)]?.[i % sliceSize];
    return v >= range[0] && v <= range[1];
  };
  // Grow through core voxels only (5 of 6 neighbours in range), so noise speckle and thin
  // bridges to a neighbour of the same density don't carry the growth; then add the rim.
  const isCore = (i: number) => {
    let n = 0;
    forNeighbours(i, dims, j => inRange(j) && n++);
    return n >= 5;
  };
  const { voxels, leaked, taken } = growConnected(
    slices,
    dims,
    seed,
    (v, i) => v >= range[0] && v <= range[1] && isCore(i),
    maxVoxels
  );
  const core = voxels.length;
  for (let k = 0; k < core; k++) {
    forNeighbours(voxels[k], dims, j => {
      if (!taken[j] && inRange(j)) {
        taken[j] = 1;
        voxels.push(j);
      }
    });
  }
  return { voxels, leaked, range };
}
