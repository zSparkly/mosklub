// Announcement only: this schedule never closes a season or changes points.
export const SEASON_ENDS: Readonly<Record<number, number>> = {
  1: Date.parse("2026-11-09T20:00:00-03:00"),
};

export function seasonRemaining(end: number, now: number) {
  const seconds = Math.max(0, Math.ceil((end - now) / 1000));
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
  };
}
