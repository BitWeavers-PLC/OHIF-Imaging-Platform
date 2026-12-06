/** Fork: the cardiac phases (display sets split from one series) that `current` belongs to, in order. */
export function phasesOf<T extends { SeriesInstanceUID?: string; CardiacPhase?: number }>(
  displaySets: T[],
  current: T
): T[] {
  if (current?.CardiacPhase == null) {
    return [];
  }
  return displaySets
    .filter(ds => ds.SeriesInstanceUID === current.SeriesInstanceUID && ds.CardiacPhase != null)
    .sort((a, b) => a.CardiacPhase - b.CardiacPhase);
}

/** The phase closest to each target %, no phase twice: systole 30/40 and diastole 70/80 by default. */
export function pickPhases<T extends { CardiacPhase?: number }>(
  phases: T[],
  targets = [30, 40, 70, 80]
): T[] {
  const left = [...phases];
  return targets
    .map(target => {
      const best = left.reduce(
        (a, b) =>
          !a || Math.abs(b.CardiacPhase - target) < Math.abs(a.CardiacPhase - target) ? b : a,
        undefined
      );
      left.splice(left.indexOf(best), 1);
      return best;
    })
    .filter(Boolean)
    .sort((a, b) => a.CardiacPhase - b.CardiacPhase);
}
