import { measureLumen, stenosis } from './lumen';

// A contrast tube along z: 400 HU inside `radius`, fat (-100) outside, centred at (cx, cy).
const tube =
  (radius: number, cx = 0, cy = 0) =>
  ([x, y]: number[]) =>
    Math.hypot(x - cx, y - cy) <= radius ? 400 : -100;

describe('measureLumen', () => {
  const [u, v] = [
    [1, 0, 0],
    [0, 1, 0],
  ];

  it('measures a 3 mm radius lumen, also from an off-centre centreline point', () => {
    const lumen = measureLumen(tube(3, 0.8, -0.5), [0, 0, 10], u, v);
    expect(Math.abs(lumen.areaMm2 - Math.PI * 9) / (Math.PI * 9)).toBeLessThan(0.05);
    expect(lumen.minDiameterMm).toBeGreaterThan(5.7);
    expect(lumen.maxDiameterMm).toBeLessThan(6.3);
  });

  it('measures a 21 mm aorta too (the reference ring widens past the lumen)', () => {
    const lumen = measureLumen(tube(10.5), [0, 0, 0], u, v);
    expect(Math.abs(lumen.minDiameterMm - 21)).toBeLessThan(0.3);
  });

  it('gives about 50% diameter and 75% area stenosis for half the radius', () => {
    const reference = measureLumen(tube(3), [0, 0, 0], u, v);
    const lesion = measureLumen(tube(1.5), [0, 0, 0], u, v);
    const { diameter, area } = stenosis(reference, lesion);
    expect(diameter).toBeGreaterThan(45);
    expect(diameter).toBeLessThan(55);
    expect(area).toBeGreaterThan(70);
    expect(area).toBeLessThan(80);
  });
});
