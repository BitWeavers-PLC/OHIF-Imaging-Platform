import splitCardiacPhases from './cardiacPhases';

const image = (z: number, n: number, phase?: number, time = 't') => ({
  ImagePositionPatient: [0, 0, z],
  InstanceNumber: n,
  AcquisitionDateTime: time,
  ...(phase !== undefined && {
    CardiacSynchronizationSequence: [{ NominalPercentageOfCardiacPhase: phase }],
  }),
});

describe('splitCardiacPhases', () => {
  it('drops images sent twice and keeps a single-phase series whole', () => {
    const series = [image(0, 1, 75), image(-1, 2, 75), image(-1, 2, 75), image(-2, 3, 75)];
    const [only, ...rest] = splitCardiacPhases(series);
    expect(rest).toEqual([]);
    expect(only.phase).toBeUndefined();
    expect(only.instances.map(i => i.InstanceNumber)).toEqual([1, 2, 3]);
  });

  it('gives each cardiac phase its own group, in phase order', () => {
    const series = [image(0, 1, 70), image(-1, 2, 70), image(0, 3, 10), image(-1, 4, 10)];
    expect(splitCardiacPhases(series).map(g => [g.phase, g.instances.length])).toEqual([
      [10, 2],
      [70, 2],
    ]);
  });

  it('drops a copied screenshot, but keeps images it cannot tell apart', () => {
    const shot = { InstanceNumber: 1, AcquisitionDateTime: 't', ContentTime: '171301' };
    expect(splitCardiacPhases([shot, { ...shot }])[0].instances).toHaveLength(1);
    const unknown = [{ InstanceNumber: 1 }, { InstanceNumber: 1 }];
    expect(splitCardiacPhases(unknown)[0].instances).toHaveLength(2);
  });
});
