export function compareRuns(runs) {
  if (runs.length === 0) return [];
  const baseline = runs[0];
  return runs.map(run => ({
    ...run,
    deltaField: run.field.magnitude - baseline.field.magnitude,
    deltaPotential: run.potential - baseline.potential,
  }));
}
