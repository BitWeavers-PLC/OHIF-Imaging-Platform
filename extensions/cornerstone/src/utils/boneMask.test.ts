import { growBone } from './boneMask';

const sorted = (mask: Uint32Array) => [...mask].sort((a, b) => a - b);

describe('growBone', () => {
  it('takes connected cortex and a rim, but not a contrast-filled vessel next to it', () => {
    // 6 x 1 x 1: cortex, cortex, artery (400 HU), gap, other bone, tissue.
    const slices = [Int16Array.from([900, 800, 400, 40, 900, 40])];
    expect(sorted(growBone(slices, [6, 1, 1], 0, { shell: 0 }))).toEqual([0, 1]);
    expect(sorted(growBone(slices, [6, 1, 1], 0, { shell: 1 }))).toEqual([0, 1, 2]);
  });

  it('fills the marrow the cortex encloses', () => {
    // 5 x 5 ring of cortex around marrow at 50 HU.
    const c = 900;
    // prettier-ignore
    const ring = Int16Array.from([
      0, 0, 0, 0, 0,
      0, c, c, c, 0,
      0, c, 50, c, 0,
      0, c, c, c, 0,
      0, 0, 0, 0, 0,
    ]);
    const mask = sorted(growBone([ring], [5, 5, 1], 6, { shell: 0 }));
    expect(mask).toEqual([6, 7, 8, 11, 12, 13, 16, 17, 18]);
  });

  it('grows across slices without wrapping row ends', () => {
    const slices = [Int16Array.from([0, 900, 900, 0]), Int16Array.from([0, 900, 0, 0])];
    // 1 (z0) and 5 (z1) are connected; 2 is the next row's first voxel, not a neighbour of 1.
    expect(sorted(growBone(slices, [2, 2, 2], 1, { shell: 0 }))).toEqual([1, 5]);
  });

  it('removes nothing when the click is not on bone', () => {
    expect(growBone([Int16Array.from([400, 900])], [2, 1, 1], 0)).toHaveLength(0);
    // A dense contrast bolus (600 HU) is above minHU but not bone: a click on the artery is ignored.
    expect(growBone([Int16Array.from([600, 900])], [2, 1, 1], 0)).toHaveLength(0);
  });
});
