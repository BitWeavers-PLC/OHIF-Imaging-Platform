import isReformatPlane from './isReformatPlane';

describe('isReformatPlane', () => {
  it('is true for sagittal and coronal, false for axial (incl. tilted) and missing data', () => {
    expect(isReformatPlane([0, 1, 0], [0, 0, -1])).toBe(true); // sagittal
    expect(isReformatPlane([1, 0, 0], [0, 0, -1])).toBe(true); // coronal
    expect(isReformatPlane([1, 0, 0], [0, 1, 0])).toBe(false); // axial
    expect(isReformatPlane([1, 0, 0], [0, 0.94, -0.34])).toBe(false); // gantry-tilted axial
    expect(isReformatPlane(undefined, [0, 1, 0])).toBe(false);
  });
});
