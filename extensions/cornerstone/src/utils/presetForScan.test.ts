import { presetShift, shiftPreset, softTissueSpread } from './presetForScan';

// Soft tissue as a triangle-ish peak at `peak` with the given spread, plus some bone at 1500.
function scan(peak: number, spread: number) {
  const values = [];
  for (let d = -spread; d <= spread; d += 2) {
    for (let n = 0; n < spread - Math.abs(d) + 1; n++) {
      values.push(peak + d);
    }
  }
  for (let n = 0; n < 50; n++) {
    values.push(1500);
  }
  return values;
}

const bone = {
  name: 'CT-Bone',
  scalarOpacity: '10 -3024 0 120 0 300 0.85 450 1 3071 1',
  colorTransfer: '12 -3024 0 0 0 300 0.9 0.6 0.3 3071 1 1 1',
};

describe('presetForScan', () => {
  it('measures the soft-tissue peak and its half-width', () => {
    const { peak, halfWidth } = softTissueSpread(scan(40, 60));
    expect(Math.abs(peak - 40)).toBeLessThanOrEqual(10);
    expect(halfWidth).toBeGreaterThan(20);
    expect(halfWidth).toBeLessThan(45);
  });

  it('leaves calibrated CT alone and moves a noisy CBCT up to past its soft tissue', () => {
    expect(presetShift({ peak: 60, halfWidth: 25 })).toBe(0);
    expect(presetShift({ peak: 40, halfWidth: 45 })).toBe(0);
    expect(presetShift({ peak: -30, halfWidth: 170 })).toBe(-30 + 7 * 170 - 120);
  });

  it('shifts bone presets but not the -3024 anchor, and not skin or lung presets', () => {
    const shifted = shiftPreset(bone, 1000);
    expect(shifted.scalarOpacity).toBe('10 -3024 0 1120 0 1300 0.85 1450 1 4071 1');
    expect(shifted.colorTransfer).toBe('12 -3024 0 0 0 1300 0.9 0.6 0.3 4071 1 1 1');
    expect(shiftPreset(shifted, 1000)).toBe(shifted); // never twice
    const skin = { ...bone, scalarOpacity: '8 -3024 0 -500 0 -300 0.9 3071 0.9' };
    expect(shiftPreset(skin, 1000)).toBe(skin);
    expect(shiftPreset(bone, 0)).toBe(bone);
  });
});
