import { regionAt } from './regionVolume';

// 40³ voxels: 20 HU tissue, a 60 HU sphere (r = 8) at the centre, 300 HU bone touching it.
function phantom() {
  const n = 40;
  const slices = Array.from({ length: n }, (_, z) => {
    const slice = new Int16Array(n * n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const r = Math.hypot(x - 20, y - 20, z - 20);
        slice[x + y * n] = x >= 28 ? 300 : r <= 8 ? 60 : 20;
      }
    }
    return slice;
  });
  return { slices, dims: [n, n, n], seed: 20 + 20 * n + 20 * n * n };
}

describe('regionAt', () => {
  it('grows the sphere under the click, not the tissue or bone around it', () => {
    const { slices, dims, seed } = phantom();
    const { voxels, leaked } = regionAt(slices, dims, seed, 1e6);
    expect(leaked).toBe(false);
    const sphere = (4 / 3) * Math.PI * 8 ** 3;
    expect(voxels.length / sphere).toBeGreaterThan(0.9);
    expect(voxels.length / sphere).toBeLessThan(1.1);
    expect(voxels.every(i => slices[Math.floor(i / 1600)][i % 1600] === 60)).toBe(true);
  });

  it('does not cross a one-voxel bridge or noise speckle to a neighbour of the same density', () => {
    const { slices, dims, seed } = phantom();
    const n = 40;
    // A second 60 HU block in the corner, joined to the sphere by a 1-voxel line.
    for (let z = 0; z < 6; z++) {
      for (let y = 0; y < 6; y++) {
        for (let x = 0; x < 6; x++) {
          slices[z][x + y * n] = 60;
        }
      }
    }
    for (let k = 5; k <= 13; k++) {
      slices[k][k + k * n] = 60;
    }
    const { voxels } = regionAt(slices, dims, seed, 1e6);
    expect(voxels.length / ((4 / 3) * Math.PI * 8 ** 3)).toBeLessThan(1.1);
  });

  it('reports a leak when the region runs past the cap', () => {
    const { slices, dims } = phantom();
    expect(regionAt(slices, dims, 5 + 5 * 40 + 5 * 1600, 500).leaked).toBe(true); // tissue: the whole box
  });
});
