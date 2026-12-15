/** Organization calendars use JavaScript weekday numbers: Sunday = 0 through Saturday = 6. */
export function isCalendarWeekend(date: string, workingDays: readonly number[]): boolean {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && !workingDays.includes(parsed.getUTCDay());
}

export function shouldShowProjectWork(date: string, workingDays: readonly number[]): boolean {
  return !isCalendarWeekend(date, workingDays);
}
