import { useEffect, useState } from 'react';
import { useCalendars } from '@/lib/projects-store';
import { monthRange, type Employee } from '@/lib/employees-store';
import { capacityMonthCount, capacityPlanMonths, type CapacityPlan } from '@/lib/capacity-plan';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
const T = {
 en: { title: 'Set capacity', start: 'Start month', end: 'End month', months: 'Number of months', fixed: 'Fixed days', calendar: 'Organization calendar', employeeCalendar: 'Employee calendar', hours: 'Capacity (hours/day)', days: 'Working days in month', capacity: 'Capacity / month', month: 'Month', apply: 'Apply', cancel: 'Cancel', invalid: 'Select a valid period (1–60 months), daily hours (more than 0, up to 24), and working days (1–31) or an available calendar.' },
 ar: { title: 'إعداد السعة', start: 'شهر البداية', end: 'شهر النهاية', months: 'عدد الأشهر', fixed: 'أيام ثابتة', calendar: 'تقويم المؤسسة', employeeCalendar: 'تقويم الموظف', hours: 'السعة (ساعات/اليوم)', days: 'أيام العمل في الشهر', capacity: 'السعة الشهرية', month: 'الشهر', apply: 'تطبيق', cancel: 'إلغاء', invalid: 'اختر فترة صحيحة (١–٦٠ شهرًا) وساعات يومية (أكثر من صفر وحتى ٢٤) وأيام عمل (١–٣١) أو تقويمًا متاحًا.' },
};
export function CapacityPlanDialog({ open, employee, defaultStart, onClose, onApply, multiple = false, defaultCount = 12 }: { open: boolean; employee?: Employee; defaultStart: string; onClose: () => void; onApply: (plan: CapacityPlan) => void; multiple?: boolean; defaultCount?: number }) {
 const t = T.en; const { calendars } = useCalendars();
 const [start, setStart] = useState(defaultStart); const [count, setCount] = useState('12'); const [end, setEnd] = useState('');
 const [hours, setHours] = useState('8'); const [days, setDays] = useState('22'); const [mode, setMode] = useState<'fixed' | 'calendar'>('calendar'); const [calendarId, setCalendarId] = useState(''); const [error, setError] = useState(false);
 useEffect(() => { if (!open) return; setStart(defaultStart); setCount(String(defaultCount)); setEnd(monthRange(defaultStart, defaultCount).at(-1) ?? defaultStart); setHours(String(employee?.monthly[defaultStart]?.hoursPerDay ?? calendars.find((c) => c.id === employee?.calendarId)?.hoursPerDay ?? 8)); setDays(String(employee?.monthly[defaultStart]?.workingDays ?? 22)); setMode(defaultCount === 1 && employee?.monthly[defaultStart]?.calendarId === '' ? 'fixed' : 'calendar'); setCalendarId(multiple ? 'employee' : employee?.monthly[defaultStart]?.calendarId || employee?.calendarId || calendars.find((c) => c.active !== false)?.id || ''); setError(false); }, [open, defaultStart, employee?.id, defaultCount]);
 const selectedCalendar = calendars.find((c) => c.id === (calendarId === 'employee' ? employee?.calendarId ?? 'cal-eg' : calendarId));
 const plan: CapacityPlan = { start, count: Number(count), hoursPerDay: Number(hours), mode, fixedDays: Number(days), calendarId };
 const valid = capacityMonthCount(start, end) === Number(count) && Number(count) >= 1 && Number(count) <= 60 && Number(hours) > 0 && Number(hours) <= 24 && (mode === 'fixed' ? Number.isInteger(Number(days)) && Number(days) >= 1 && Number(days) <= 31 : !!selectedCalendar && selectedCalendar.active !== false);
 const preview = valid ? Object.entries(capacityPlanMonths(plan, selectedCalendar)) : [];
 return <Dialog open={open} onOpenChange={(value) => { if (!value) onClose(); }}><DialogContent className="max-w-lg"><DialogHeader><DialogTitle>{t.title}</DialogTitle></DialogHeader>
 <div className="grid gap-4 sm:grid-cols-2">
 <Field label={t.start} htmlFor="capacity-start" required><Input id="capacity-start" type="month" value={start} onChange={(e) => { const v = e.target.value; setStart(v); if (v) setEnd(monthRange(v, Math.max(1, Number(count) || 1)).at(-1) ?? v); }} /></Field>
 <Field label={t.end} htmlFor="capacity-end" required><Input id="capacity-end" type="month" value={end} min={start} onChange={(e) => { setEnd(e.target.value); setCount(String(capacityMonthCount(start, e.target.value))); }} /></Field>
 <Field label={t.months} htmlFor="capacity-months" required><Input id="capacity-months" type="number" min={1} max={60} value={count} onChange={(e) => { setCount(e.target.value); if (start && Number(e.target.value) > 0 && Number(e.target.value) <= 60) setEnd(monthRange(start, Number(e.target.value)).at(-1) ?? start); }} /></Field>
 <Field label={t.hours} htmlFor="capacity-daily-hours" required><Input id="capacity-daily-hours" type="number" min={0.1} max={24} step="any" value={hours} onChange={(e) => setHours(e.target.value)} /></Field>
 <RadioGroup value={mode} onValueChange={(v) => setMode(v === 'fixed' ? 'fixed' : 'calendar')} className="flex flex-wrap gap-5 sm:col-span-2" aria-label={t.title}><label className="flex items-center gap-2 text-sm"><RadioGroupItem value="fixed" />{t.fixed}</label><label className="flex items-center gap-2 text-sm"><RadioGroupItem value="calendar" />{t.calendar}</label></RadioGroup>
 <div className="sm:col-span-2">{mode === 'fixed' ? <Field label={t.days} htmlFor="capacity-fixed-days"><Input id="capacity-fixed-days" type="number" min={1} max={31} value={days} onChange={(e) => setDays(e.target.value)} /></Field> : <Field label={t.calendar} htmlFor="capacity-calendar"><Select value={calendarId} displayValue={calendarId === "employee" ? t.employeeCalendar : selectedCalendar?.name} onValueChange={setCalendarId}><SelectTrigger id="capacity-calendar"><SelectValue /></SelectTrigger><SelectContent>{multiple && <SelectItem value="employee">{t.employeeCalendar}</SelectItem>}{calendars.filter((c) => c.active !== false || c.id === calendarId).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></Field>}</div>
 </div>
 {preview.length > 0 && <div className="max-h-40 overflow-y-auto rounded-lg border border-border text-xs"><table className="w-full text-start"><thead className="bg-muted"><tr><th className="p-2 text-start">{t.month}</th><th>{t.days}</th><th>{t.capacity}</th></tr></thead><tbody>{preview.map(([month, values]) => <tr key={month} className="border-t border-border"><td className="p-2">{month}</td><td className="text-center">{values.workingDays}</td><td className="text-center">{values.capacity}h</td></tr>)}</tbody></table></div>}
 {error && <p className="text-sm text-destructive" role="alert">{t.invalid}</p>}
 <DialogFooter><Button variant="secondary" onClick={onClose}>{t.cancel}</Button><Button variant="primary" onClick={() => { if (!valid) { setError(true); return; } onApply(plan); }}>{t.apply}</Button></DialogFooter></DialogContent></Dialog>;
}
