import nearestSliceIndex from './nearestSliceIndex';

describe('nearestSliceIndex', () => {
  const axial = [0, 0, 1];
  const headFirst = [0, -1, -2, -3, -4].map(z => [5, 5, z]);

  it('picks the slice at the same level, whatever the order or in-plane offset', () => {
    expect(nearestSliceIndex([100, -40, -2.2], axial, headFirst)).toBe(2);
    expect(nearestSliceIndex([0, 0, -2.8], axial, [...headFirst].reverse())).toBe(1);
  });

  it('clamps a point outside the stack to its nearest end', () => {
    expect(nearestSliceIndex([0, 0, 50], axial, headFirst)).toBe(0);
    expect(nearestSliceIndex([0, 0, -50], axial, headFirst)).toBe(4);
  });
});
