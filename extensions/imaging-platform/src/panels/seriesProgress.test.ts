import { PROGRESS_EVENT, applyProgress, seriesFraction } from './seriesProgress';

describe('seriesProgress', () => {
  it('turns done/total into a fraction, unknown until a total arrives', () => {
    expect(seriesFraction('a')).toBeUndefined();
    applyProgress({ a: { done: 0, total: 0 } });
    expect(seriesFraction('a')).toBeUndefined();
    applyProgress({ a: { done: 40, total: 160 } });
    expect(seriesFraction('a')).toBe(0.25);
  });

  it('follows the download event and never passes 1', () => {
    window.dispatchEvent(new CustomEvent(PROGRESS_EVENT, { detail: { b: { done: 9, total: 8 } } }));
    expect(seriesFraction('b')).toBe(1);
  });
});
