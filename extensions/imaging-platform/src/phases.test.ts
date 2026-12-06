import { phasesOf, pickPhases } from './phases';

const ds = (CardiacPhase?: number, SeriesInstanceUID = 's') => ({
  SeriesInstanceUID,
  CardiacPhase,
});

describe('cardiac phases', () => {
  const phases = [100, 10, 50, 30, 70, 20, 40, 60, 80, 90].map(p => ds(p));
  const all = [ds(undefined, 'other'), ds(30, 'other'), ...phases];

  it('lists the phases of the same series in order, nothing for a plain series', () => {
    expect(phasesOf(all, phases[0]).map(d => d.CardiacPhase)).toEqual([
      10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
    ]);
    expect(phasesOf(all, all[0])).toEqual([]);
  });

  it('picks the phases closest to 30/40/70/80, each once', () => {
    expect(pickPhases(phases).map(d => d.CardiacPhase)).toEqual([30, 40, 70, 80]);
    expect(pickPhases([ds(35), ds(75)]).map(d => d.CardiacPhase)).toEqual([35, 75]);
    expect(pickPhases([0, 25, 50, 75].map(p => ds(p))).map(d => d.CardiacPhase)).toEqual([
      0, 25, 50, 75,
    ]);
  });
});
