import type { WorkCalendar } from './mock-data';
import type { Employee } from './employees-store';
export function assignmentPeriodStats(from: string, until: string, employee: Employee, calendar?: WorkCalendar, recordedHours?: number, percent = 100) {
  if (!from || !until || from.length < 10 || until.length < 10) return null;
  const start = new Date(`${from.slice(0, 10)}T00:00:00Z`); const end = new Date(`${until.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end < start) return null;
  const days = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  let hours = 0;
  for (const date = new Date(start); date <= end; date.setUTCDate(date.getUTCDate() + 1)) {
    const day = date.toISOString().slice(0, 10); const override = employee.monthly[day.slice(0, 7)];
    const weekdays = override?.workingWeekdays ?? calendar?.workingDays;
    const holiday = (override?.holidays ?? calendar?.holidays.map((h) => h.date) ?? []).includes(day);
    if (weekdays?.includes(date.getUTCDay()) && !holiday) hours += (override?.hoursPerDay ?? calendar?.hoursPerDay ?? 0) * percent / 100;
  }
  return { days, hours: recordedHours ?? (calendar ? Math.round(hours * 100) / 100 : null) };
}
