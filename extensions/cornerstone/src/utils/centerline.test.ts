import { quat, vec3 } from 'gl-matrix';
import { acrossOrientation, resampleCentripetal } from './centerline';

const distance = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));

describe('resampleCentripetal', () => {
  it('two points give a straight line sampled every step, ends kept', () => {
    const line = resampleCentripetal(
      [
        [0, 0, 0],
        [0, 0, 10],
      ],
      0.5
    );
    expect(line).toHaveLength(21);
    expect(line[0]).toEqual([0, 0, 0]);
    expect(line[20]).toEqual([0, 0, 10]);
    line.forEach(([x, y]) => expect([x, y]).toEqual([0, 0]));
  });

  it('passes through every clicked point with even spacing', () => {
    const clicks = [
      [0, 0, 0],
      [10, 0, 0],
      [10, 10, 0],
      [20, 12, 3],
    ];
    const curve = resampleCentripetal(clicks, 0.5);
    clicks.forEach(click =>
      expect(Math.min(...curve.map(p => distance(p, click)))).toBeLessThan(1e-6)
    );
    curve.slice(1).forEach((p, i) => expect(distance(p, curve[i])).toBeLessThan(0.8));
  });
});

describe('acrossOrientation', () => {
  it('turns the width axis onto the given direction (head-foot for a panoramic)', () => {
    [
      [0, 0, 1],
      [0, 0, -2],
      [0, 1, 0],
    ].forEach(across => {
      const q = acrossOrientation(across) as unknown as quat;
      const width = vec3.transformQuat(vec3.create(), [1, 0, 0], q);
      const unit = vec3.normalize(vec3.create(), across as vec3);
      expect(vec3.distance(width, unit)).toBeLessThan(1e-6);
    });
  });
});
