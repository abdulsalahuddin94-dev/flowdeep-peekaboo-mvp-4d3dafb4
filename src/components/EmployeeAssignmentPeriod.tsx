import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { formatDateWithYear } from '@/lib/date-format';
import { assignmentPeriodStats } from '@/lib/assignment-period';
import type { Employee } from '@/lib/employees-store';
import type { WorkCalendar } from '@/lib/mock-data';
const T = { en: { days: 'days', hours: 'Working hours', unavailable: 'Not recorded' }, ar: { days: 'أيام', hours: 'ساعات العمل', unavailable: 'غير مسجلة' } };
type AssignmentPeriodProps = { from: string; until: string; employee: Employee; calendar?: WorkCalendar; recordedHours?: number; percent?: number };
export function EmployeeAssignmentPeriod({ from, until }: AssignmentPeriodProps) {
 if (!from || !until) return <span>—</span>;
 return <span dir="ltr" className="text-xs text-muted-foreground">{formatDateWithYear(from)} → {formatDateWithYear(until)}</span>;
}
export function EmployeeAssignmentDuration({ from, until, employee, calendar, recordedHours, percent }: AssignmentPeriodProps) {
 const stats = assignmentPeriodStats(from, until, employee, calendar, recordedHours, percent); const t = T.en;
 if (!stats) return <span>—</span>;
 return <TooltipProvider delayDuration={150}><Tooltip><TooltipTrigger asChild><span tabIndex={0} className="cursor-help whitespace-nowrap text-xs text-muted-foreground">{stats.days} {t.days}</span></TooltipTrigger><TooltipContent>{t.hours}: {stats.hours === null ? t.unavailable : `${stats.hours}h`}</TooltipContent></Tooltip></TooltipProvider>;
}
