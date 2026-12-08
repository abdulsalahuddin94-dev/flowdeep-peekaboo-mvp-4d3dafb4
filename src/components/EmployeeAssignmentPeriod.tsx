import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { formatDateWithYear } from '@/lib/date-format';
import { assignmentPeriodStats } from '@/lib/assignment-period';
import type { Employee } from '@/lib/employees-store';
import type { WorkCalendar } from '@/lib/mock-data';
const T = { en: { days: 'days', hours: 'Working hours', unavailable: 'Not recorded' }, ar: { days: 'أيام', hours: 'ساعات العمل', unavailable: 'غير مسجلة' } };
export function EmployeeAssignmentPeriod({ from, until, employee, calendar, recordedHours, percent }: { from: string; until: string; employee: Employee; calendar?: WorkCalendar; recordedHours?: number; percent?: number }) {
 const stats = assignmentPeriodStats(from, until, employee, calendar, recordedHours, percent); const t = T.en;
 if (!stats) return <span>—</span>;
 return <TooltipProvider delayDuration={150}><Tooltip><TooltipTrigger asChild><span tabIndex={0} className="inline-flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span dir="ltr">{formatDateWithYear(from)} → {formatDateWithYear(until)}</span><span className="whitespace-nowrap">· {stats.days} {t.days}</span></span></TooltipTrigger><TooltipContent>{t.hours}: {stats.hours === null ? t.unavailable : `${stats.hours}h`}</TooltipContent></Tooltip></TooltipProvider>;
}
