import type { WorkCalendar } from './mock-data';
import type { EmployeeMonthPlan } from './employees-store';
import { monthRange } from './employees-store';

export type CapacityPlan = { start: string; count: number; hoursPerDay: number; mode: 'fixed' | 'calendar'; fixedDays: number; calendarId: string };
export function capacityMonthCount(start: string, end: string): number {
  if (!/^\d{4}-\d{2}$/.test(start) || !/^\d{4}-\d{2}$/.test(end) || end < start) return 0;
  return (Number(end.slice(0, 4)) - Number(start.slice(0, 4))) * 12 + Number(end.slice(5)) - Number(start.slice(5)) + 1;
}
export function calendarWorkingDays(month: string, calendar: Pick<WorkCalendar, 'workingDays' | 'holidays'>): number {
  const date = new Date(`${month}-01T00:00:00Z`);
  let count = 0;
  while (date.toISOString().startsWith(month)) {
    if (calendar.workingDays.includes(date.getUTCDay()) && !calendar.holidays.some((h) => h.date === date.toISOString().slice(0, 10))) count++;
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return count;
}
export function capacityPlanMonths(plan: CapacityPlan, calendar?: WorkCalendar): Record<string, EmployeeMonthPlan> {
  return Object.fromEntries(monthRange(plan.start, plan.count).map((month) => {
    const workingDays = plan.mode === 'calendar' && calendar ? calendarWorkingDays(month, calendar) : plan.fixedDays;
    return [month, { capacity: Math.round(plan.hoursPerDay * workingDays * 100) / 100, hoursPerDay: plan.hoursPerDay, workingDays,
      ...(plan.mode === 'calendar' && calendar ? { calendarId: calendar.id, workingWeekdays: [...calendar.workingDays], holidays: calendar.holidays.map((h) => h.date) } : { calendarId: '', workingWeekdays: undefined, holidays: undefined }) }];
  }));
}
export function projectChargePercent(projectCost: number, salary: number) { return salary > 0 ? Math.round(projectCost / salary * 1000) / 10 : 0; }
