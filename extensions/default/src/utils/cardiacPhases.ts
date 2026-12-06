const phaseOf = instance =>
  instance.CardiacSynchronizationSequence?.[0]?.NominalPercentageOfCardiacPhase ??
  instance.NominalPercentageOfCardiacPhase;

/**
 * Fork: coronary and angio CT series arrive with images sent twice (new UID, same position,
 * instance number, times and pixels; vessel screenshots too), and with all cardiac phases in one series. Drop
 * the copies and give each phase its own series, so each builds a volume for MPR.
 */
export default function splitCardiacPhases<T>(
  instances: T[]
): { phase?: number; instances: T[] }[] {
  const seen = new Set<string>();
  const phases = new Map<number | undefined, T[]>();
  instances.forEach((instance: any) => {
    const phase = phaseOf(instance);
    const key = [
      instance.ImagePositionPatient,
      instance.InstanceNumber,
      instance.AcquisitionDateTime,
      instance.ContentTime,
      instance.ImageType,
      phase,
    ].join('|');
    // A screenshot (vessel view) has no position: its number and times must say it is a copy.
    const identifiable =
      instance.ImagePositionPatient ||
      (instance.InstanceNumber != null && (instance.AcquisitionDateTime || instance.ContentTime));
    if (identifiable && seen.has(key)) {
      return;
    }
    seen.add(key);
    phases.set(phase, [...(phases.get(phase) ?? []), instance]);
  });
  return phases.size > 1
    ? [...phases].sort(([a], [b]) => a - b).map(([phase, instances]) => ({ phase, instances }))
    : [{ instances: [...phases.values()][0] ?? [] }];
}
