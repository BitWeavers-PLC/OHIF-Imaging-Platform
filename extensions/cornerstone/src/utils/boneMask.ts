/** 6-connected neighbours of voxel `i` (in-plane only with `inPlane`). */
export function forNeighbours(
  i: number,
  [width, height, depth]: number[],
  visit: (n: number) => void,
  inPlane = false
) {
  const sliceSize = width * height;
  const x = i % width;
  const y = Math.floor(i / width) % height;
  const z = Math.floor(i / sliceSize);
  x > 0 && visit(i - 1);
  x < width - 1 && visit(i + 1);
  y > 0 && visit(i - width);
  y < height - 1 && visit(i + width);
  if (!inPlane) {
    z > 0 && visit(i - sliceSize);
    z < depth - 1 && visit(i + sliceSize);
  }
}

/**
 * Fork: every voxel 6-connected to `seed` whose value `accept`s (seed included), breadth first.
 * Stops at `maxVoxels` (then `leaked` is true). `taken` marks what was grown.
 */
export function growConnected(
  slices: ArrayLike<number>[],
  dims: number[],
  seed: number,
  accept: (value: number, index: number) => boolean,
  maxVoxels = Infinity,
  taken = new Uint8Array(dims[0] * dims[1] * dims[2])
): { voxels: number[]; leaked: boolean; taken: Uint8Array } {
  const sliceSize = dims[0] * dims[1];
  const value = (i: number) => slices[Math.floor(i / sliceSize)]?.[i % sliceSize] ?? -Infinity;
  const voxels = [seed];
  taken[seed] = 1;
  for (let next = 0; next < voxels.length && voxels.length < maxVoxels; next++) {
    forNeighbours(voxels[next], dims, n => {
      if (!taken[n] && accept(value(n), n)) {
        taken[n] = 1;
        voxels.push(n);
      }
    });
  }
  return { voxels, leaked: voxels.length >= maxVoxels, taken };
}

/**
 * Fork: voxels of the bone at `seed` for CTA bone removal.
 * 0. The seed must be at least `seedHU`: the brightest point under a click on bone is cortex
 *    (well over 1000 HU); under a contrast-filled artery (up to ~600 HU in a run-off) it is not,
 *    so a click on a vessel removes nothing.
 * 1. Everything 6-connected to it at or above `minHU`: cortical bone. Contrast-filled arteries
 *    (~250-550 HU) mostly stay below it, so the growth does not run into them.
 * 2. On each slice, what the cortex encloses (marrow, cancellous bone).
 * 3. `shell` voxels around that, the partial-volume rim that would stay as a ghost outline.
 * `slices[z][x + y * width]` are the volume's slices, read in place (no full copy).
 * ponytail: a vessel touching cortex above minHU, or inside the shell, goes with it; the reader
 * undoes that click. Seeded region growing is the ceiling; ML bone masks are the upgrade.
 */
export function growBone(
  slices: ArrayLike<number>[],
  [width, height, depth]: number[],
  seed: number,
  { minHU = 500, seedHU = 900, shell = 2 } = {}
): Uint32Array {
  const sliceSize = width * height;
  const value = (i: number) => slices[Math.floor(i / sliceSize)]?.[i % sliceSize] ?? -Infinity;
  if (!(value(seed) >= seedHU)) {
    return new Uint32Array(0);
  }
  const dims = [width, height, depth];
  const neighbours = (i: number, visit: (n: number) => void) => forNeighbours(i, dims, visit);

  // 1. Cortex.
  const { voxels: mask, taken } = growConnected(slices, dims, seed, v => v >= minHU);

  // 2. Per slice, within the mask's box (plus a border), whatever the outside can't reach.
  const boxes = new Map<number, number[]>();
  mask.forEach(i => {
    const x = i % width;
    const y = Math.floor(i / width) % height;
    const z = Math.floor(i / sliceSize);
    const box = boxes.get(z) ?? [x, y, x, y];
    boxes.set(z, [
      Math.min(box[0], x),
      Math.min(box[1], y),
      Math.max(box[2], x),
      Math.max(box[3], y),
    ]);
  });
  boxes.forEach(([x0, y0, x1, y1], z) => {
    const [left, top] = [Math.max(x0 - 1, 0), Math.max(y0 - 1, 0)];
    const [right, bottom] = [Math.min(x1 + 1, width - 1), Math.min(y1 + 1, height - 1)];
    const boxWidth = right - left + 1;
    const outside = new Uint8Array(boxWidth * (bottom - top + 1));
    const at = (x: number, y: number) => z * sliceSize + y * width + x;
    const stack: number[][] = [];
    const reach = (x: number, y: number) => {
      const k = (y - top) * boxWidth + (x - left);
      if (x >= left && x <= right && y >= top && y <= bottom && !outside[k] && !taken[at(x, y)]) {
        outside[k] = 1;
        stack.push([x, y]);
      }
    };
    for (let x = left; x <= right; x++) {
      reach(x, top);
      reach(x, bottom);
    }
    for (let y = top; y <= bottom; y++) {
      reach(left, y);
      reach(right, y);
    }
    while (stack.length) {
      const [x, y] = stack.pop();
      reach(x - 1, y);
      reach(x + 1, y);
      reach(x, y - 1);
      reach(x, y + 1);
    }
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const i = at(x, y);
        if (!outside[(y - top) * boxWidth + (x - left)] && !taken[i]) {
          taken[i] = 1;
          mask.push(i);
        }
      }
    }
  });

  // 3. Rim.
  let layer = mask.slice();
  for (let ring = 0; ring < shell; ring++) {
    const next: number[] = [];
    layer.forEach(i =>
      neighbours(i, n => {
        if (!taken[n]) {
          taken[n] = 1;
          next.push(n);
        }
      })
    );
    next.forEach(i => mask.push(i));
    layer = next;
  }
  return Uint32Array.from(mask);
}
