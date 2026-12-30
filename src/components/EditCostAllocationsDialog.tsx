import { useState } from "react";
import { monthlyCostAllocations, monthlyProjectAllocations } from "@/lib/employee-finance";
import type { Employee } from "@/lib/employees-store";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { dollars } from "@/lib/money";
import { AllocationSplitSlider, SplitShareInputs } from "@/components/AllocationSplitSlider";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useCalendars } from "@/lib/projects-store";
import { employeeMonth } from "@/lib/employee-finance";

export type MonthShareKind = "cost" | "capacity";
const T = {
  en: {
    cost: { title: "Edit cost allocation", bulkTitle: "Bulk edit cost allocation", total: "Total cost allocation", unallocated: "Not charged", split: "Cost split between projects", over: "Total cost allocation can't exceed 100%." },
    capacity: { title: "Edit capacity & allocation", bulkTitle: "Bulk edit capacity & allocation", total: "Total allocation", unallocated: "Unallocated", split: "Capacity split between projects", over: "Capacity allocation can't exceed 100%." },
    hint: "Changes apply to this month only. The total can't exceed 100%.", bulkHint: (n: number) => `The same shares apply to all ${n} selected months. The total can't exceed 100%.`, groupsHint: (n: number) => `The selected months run different projects, so they are split into ${n} groups. Each group has its own split; the total can't exceed 100%.`, monthsCount: (n: number) => `${n} months selected`, projectsCount: (n: number) => n === 1 ? "1 project" : `${n} projects`, emptyMonths: "No projects, skipped", projects: "Projects & allocation", amount: "Charged to projects", error: "Enter a whole share between 0 and 100 for each project.", hoursPerDay: "Capacity (hours/day)", workingDays: "Working days in month", follows: "Follows organization calendar", capacityError: "Enter daily hours above 0 and up to 24, and working days from 1 to 31.", save: "Save", cancel: "Cancel", none: "No projects in the selected months.",
  },
  ar: {
    cost: { title: "تعديل تخصيص التكلفة", bulkTitle: "تعديل جماعي لتخصيص التكلفة", total: "إجمالي تخصيص التكلفة", unallocated: "غير محمّل", split: "توزيع التكلفة على المشاريع", over: "لا يمكن أن يتجاوز إجمالي تخصيص التكلفة 100%." },
    capacity: { title: "تعديل السعة والتخصيص", bulkTitle: "تعديل جماعي للسعة والتخصيص", total: "إجمالي التخصيص", unallocated: "غير مخصص", split: "توزيع السعة على المشاريع", over: "لا يمكن أن يتجاوز تخصيص السعة 100%." },
    hint: "تسري التغييرات على هذا الشهر فقط، ولا يتجاوز الإجمالي 100%.", bulkHint: (n: number) => `تُطبق نفس النسب على ${n} أشهر محددة، ولا يتجاوز الإجمالي 100%.`, groupsHint: (n: number) => `الأشهر المحددة بها مشاريع مختلفة، لذلك قُسمت إلى ${n} مجموعات لكل منها توزيعها، ولا يتجاوز الإجمالي 100%.`, monthsCount: (n: number) => `${n} أشهر محددة`, projectsCount: (n: number) => n === 1 ? "مشروع واحد" : `${n} مشاريع`, emptyMonths: "بدون مشاريع، تم تخطيها", projects: "المشاريع والتخصيص", amount: "المحمّل على المشاريع", error: "أدخل نسبة صحيحة بين 0 و100 لكل مشروع.", hoursPerDay: "السعة (ساعات/اليوم)", workingDays: "أيام العمل في الشهر", follows: "يتبع تقويم المؤسسة", capacityError: "أدخل ساعات يومية أكبر من صفر وحتى ٢٤، وأيام عمل من ١ إلى ٣١.", save: "حفظ", cancel: "إلغاء", none: "لا توجد مشاريع في الأشهر المحددة.",
  },
};

const monthName = (month: string, lang: string) => new Date(`${month}-01T12:00:00`).toLocaleDateString(lang, { month: "short", year: "numeric" });

type Group = { key: string; months: string[]; names: string[] };

/**
 * Project shares for one month or several at once (bulk edit): cost = share of salary, capacity = share of working time.
 * Selected months are grouped by the projects they run, so each slider only splits projects those months share.
 */
export type MonthCapacityEdit = { hoursPerDay: number; workingDays: number; /** Calendar the month still follows; empty when the user overrode its hours or days. */ calendarId: string };

export function EditMonthSharesDialog({ employee, months, kind, onClose, onSave, lang = "en" }: { employee: Employee; months: string[]; kind: MonthShareKind; onClose: () => void; onSave: (values: Record<string, Record<string, number>>, capacity?: MonthCapacityEdit) => void; lang?: "en" | "ar" }) {
  const t = T[lang]; const k = t[kind];
  const { calendars } = useCalendars();
  // Editing one month's capacity: hours/day and working days start from the month's plan. A month that follows an
  // organization calendar shows its name; changing either value overrides the calendar for that month.
  const capEdit = kind === "capacity" && months.length === 1;
  const monthPlan = employee.monthly[months[0]] ?? {};
  const followed = capEdit && monthPlan.calendarId ? calendars.find((c) => c.id === monthPlan.calendarId) : undefined;
  const startHours = String(monthPlan.hoursPerDay ?? followed?.hoursPerDay ?? 8);
  const startDays = String(monthPlan.workingDays ?? employeeMonth(employee, months[0]).workingDays ?? 22);
  const [hours, setHours] = useState(startHours);
  const [days, setDays] = useState(startDays);
  const follows = !!followed && hours === startHours && days === startDays;
  const capInvalid = capEdit && !(Number(hours) > 0 && Number(hours) <= 24 && Number.isInteger(Number(days)) && Number(days) >= 1 && Number(days) <= 31);
  const sharesOf = (m: string) => kind === "cost" ? monthlyCostAllocations(employee, m).projects : monthlyProjectAllocations(employee, m).projects;
  // Projects with capacity in a month stay editable even when their share is 0.
  const namesOf = (m: string) => [...new Set([...sharesOf(m).map((p) => p.project), ...monthlyProjectAllocations(employee, m).projects.map((p) => p.project), ...(kind === "cost" ? Object.keys(employee.costMonthly?.[m] ?? {}) : [])])].sort();
  const groups: Group[] = [];
  const empty: string[] = [];
  for (const m of months) {
    const names = namesOf(m);
    if (!names.length) { empty.push(m); continue; }
    const key = names.join("|");
    const found = groups.find((g) => g.key === key);
    if (found) found.months.push(m); else groups.push({ key, months: [m], names });
  }
  // One color per project across every group.
  const palette = [...new Set(groups.flatMap((g) => g.names))].sort();
  const [values, setValues] = useState<Record<string, Record<string, string>>>(() => Object.fromEntries(groups.map((g) => [g.key, Object.fromEntries(g.names.map((name) => [name, String(sharesOf(g.months[0]).find((p) => p.project === name)?.percent ?? 0)]))])));
  const [error, setError] = useState(false);
  const totalOf = (key: string) => Math.round(Object.values(values[key] ?? {}).reduce((sum, v) => sum + (Number(v) || 0), 0) * 100) / 100;
  const anyOver = groups.some((g) => totalOf(g.key) > 100);
  const invalid = groups.some((g) => Object.values(values[g.key] ?? {}).some((v) => v === "" || Number(v) < 0 || Number(v) > 100 || !Number.isFinite(Number(v)) || (kind === "capacity" && !Number.isInteger(Number(v)))));
  const bulk = months.length > 1;
  const salary = (m: string) => kind === "cost" ? monthlyCostAllocations(employee, m).salary : 0;
  const setGroup = (key: string, next: Record<string, string>) => { setValues((cur) => ({ ...cur, [key]: next })); setError(false); };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto" dir={lang === "ar" ? "rtl" : "ltr"}>
    <DialogHeader><DialogTitle>{bulk ? k.bulkTitle : k.title}</DialogTitle><DialogDescription>{bulk ? t.monthsCount(months.length) : monthName(months[0], lang)}</DialogDescription></DialogHeader>
    {capEdit && <section className="space-y-2">
      {follows && <p className="text-sm text-muted-foreground">{t.follows}: <span className="font-medium text-foreground">{followed?.name}</span></p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.hoursPerDay} htmlFor="month-capacity-hours" required><Input id="month-capacity-hours" type="number" min={0.1} max={24} step="any" value={hours} onChange={(e) => { setHours(e.target.value); setError(false); }} /></Field>
        <Field label={t.workingDays} htmlFor="month-capacity-days" required><Input id="month-capacity-days" type="number" min={1} max={31} value={days} onChange={(e) => { setDays(e.target.value); setError(false); }} /></Field>
      </div>
    </section>}
    <p className="text-sm text-muted-foreground">{bulk && groups.length > 1 ? t.groupsHint(groups.length) : bulk ? t.bulkHint(months.length) : t.hint}</p>
    {groups.map((g) => { const v = values[g.key] ?? {}; const total = totalOf(g.key); const single = g.months.length === 1 && !bulk; return <section key={g.key} className={groups.length > 1 || bulk ? "space-y-3 rounded-lg border border-border bg-background/30 p-3" : "space-y-3"}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold">{groups.length > 1 || bulk ? g.months.map((m) => monthName(m, lang)).join(", ") : t.projects}</h3>
        {(groups.length > 1 || bulk) && <span className="shrink-0 text-xs text-muted-foreground">{t.projectsCount(g.names.length)}</span>}
      </div>
      <AllocationSplitSlider legend={false} ariaLabel={k.split} unallocatedLabel={k.unallocated} items={g.names.map((name) => ({ key: name, label: name, value: Number(v[name]) || 0, colorIndex: palette.indexOf(name) }))} onChange={(next) => setGroup(g.key, Object.fromEntries(Object.entries(next).map(([key, n]) => [key, String(Math.round(n))])))} />
      <SplitShareInputs idPrefix={`${kind}-share-${groups.indexOf(g)}`} items={g.names.map((name) => ({ key: name, label: name, value: v[name] ?? "", colorIndex: palette.indexOf(name) }))} onChange={(name, value) => setGroup(g.key, { ...v, [name]: value })} note={kind === "cost" && single ? (name) => dollars(salary(g.months[0]) * (Number(v[name]) || 0) / 100) : undefined} />
      <div className="space-y-1 text-sm">
        <div className="flex justify-between"><span>{k.total}</span><span className={`num-mono ${total > 100 ? "text-rag-red" : "text-foreground"}`}>{total}%</span></div>
        {kind === "cost" && single && <div className="flex justify-between text-muted-foreground"><span>{t.amount}</span><span className="num-mono">{dollars(salary(g.months[0]) * Math.min(total, 100) / 100)}</span></div>}
      </div>
      {total > 100 && <p className="text-xs text-rag-red">{k.over}</p>}
    </section>; })}
    {!groups.length && <p className="text-sm text-muted-foreground">{t.none}</p>}
    {groups.length > 0 && empty.length > 0 && <p className="text-xs text-muted-foreground">{t.emptyMonths}: {empty.map((m) => monthName(m, lang)).join(", ")}</p>}
    {error && <p className="text-sm text-destructive" role="alert">{capInvalid ? t.capacityError : t.error}</p>}
    <DialogFooter className="gap-2">
      <Button variant="secondary" onClick={onClose}>{t.cancel}</Button>
      <Button variant="primary" disabled={anyOver || (!groups.length && !capEdit)} onClick={() => {
        if (invalid || capInvalid) { setError(true); return; }
        onSave(Object.fromEntries(groups.flatMap((g) => g.months.map((m) => [m, Object.fromEntries(Object.entries(values[g.key] ?? {}).map(([name, value]) => [name, Number(value)]))]))), capEdit ? { hoursPerDay: Number(hours), workingDays: Number(days), calendarId: follows ? followed?.id ?? "" : "" } : undefined);
      }}>{t.save}</Button>
    </DialogFooter>
  </DialogContent></Dialog>;
}
