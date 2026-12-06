import { reformatPlane } from './viewportOverlayCustomization';

const AXIAL_IOP = [1, 0, 0, 0, 1, 0];

it('names the plane of a reformat, nothing for the acquired plane', () => {
  expect(reformatPlane([0, 0, -1], AXIAL_IOP)).toBeUndefined();
  expect(reformatPlane([0, -1, 0], AXIAL_IOP)).toBe('Coronal');
  expect(reformatPlane([1, 0, 0], AXIAL_IOP)).toBe('Sagittal');
  expect(reformatPlane([0.7, 0.7, 0.14], AXIAL_IOP)).toBe('Oblique');
  expect(reformatPlane([0, -1, 0], undefined)).toBeUndefined();
});
