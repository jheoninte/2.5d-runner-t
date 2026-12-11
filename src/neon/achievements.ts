export interface AchievementAttempt {
  spring: boolean;
  key: boolean;
  gravity: boolean;
  portal: boolean;
  fleeingExit: boolean;
  fakeExit: boolean;
}

export function earnedAchievements(
  bestDeaths: Readonly<Record<number, number>>,
  previous: readonly string[],
  attempt?: AchievementAttempt,
): string[] {
  const earned = new Set(previous);
  const clears = Object.entries(bestDeaths).filter(([index, deaths]) =>
    /^(0|[1-9]\d*)$/.test(index) && Number(index) < 150 && Number.isInteger(deaths) && deaths >= 0);
  const clean = clears.filter(([, deaths]) => deaths === 0).length;
  for (const target of [5, 50, 100, 150]) {
    if (clears.length >= target) earned.add(`clear_${target}`);
  }
  for (const target of [25, 150]) {
    if (clean >= target) earned.add(`clean_${target}`);
  }
  if (attempt) {
    for (const [kind, id] of [
      ['spring', 'spring_escape'], ['key', 'key_escape'], ['gravity', 'gravity_escape'],
      ['portal', 'portal_escape'], ['fleeingExit', 'catch_exit'], ['fakeExit', 'see_through_exit'],
    ] as const) {
      if (attempt[kind]) earned.add(id);
    }
  }
  return [...earned].sort();
}
