import { useState } from "react";
import { monthlyCostAllocations, monthlyProjectAllocations } from "@/lib/employee-finance";
import type { Employee } from "@/lib/employees-store";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { dollars } from "@/lib/money";
import { AllocationSplitSlider, SplitShareInputs } from "@/components/AllocationSplitSlider";

export type MonthShareKind = "cost" | "capacity";
const T = {
  en: {
    cost: { title: "Edit cost allocation", bulkTitle: "Bulk edit cost allocation", total: "Total cost allocation", unallocated: "Not charged", split: "Cost split between projects", over: "Total cost allocation can't exceed 100%." },
    capacity: { title: "Edit capacity & allocation", bulkTitle: "Bulk edit capacity & allocation", total: "Total allocation", unallocated: "Unallocated", split: "Capacity split between projects", over: "Capacity allocation can't exceed 100%." },
    hint: "Changes apply to this month only. The total can't exceed 100%.", bulkHint: (n: number) => `The same shares apply to all ${n} selected months. The total can't exceed 100%.`, skipped: "A project that doesn't run in a month is skipped there.", projects: "Projects & allocation", amount: "Charged to projects", error: "Enter a whole share between 0 and 100 for each project.", save: "Save", cancel: "Cancel", none: "No projects in the selected months.",
  },
  ar: {
    cost: { title: "تعديل تخصيص التكلفة", bulkTitle: "تعديل جماعي لتخصيص التكلفة", total: "إجمالي تخصيص التكلفة", unallocated: "غير محمّل", split: "توزيع التكلفة على المشاريع", over: "لا يمكن أن يتجاوز إجمالي تخصيص التكلفة 100%." },
    capacity: { title: "تعديل السعة والتخصيص", bulkTitle: "تعديل جماعي للسعة والتخصيص", total: "إجمالي التخصيص", unallocated: "غير مخصص", split: "توزيع السعة على المشاريع", over: "لا يمكن أن يتجاوز تخصيص السعة 100%." },
    hint: "تسري التغييرات على هذا الشهر فقط، ولا يتجاوز الإجمالي 100%.", bulkHint: (n: number) => `تُطبق نفس النسب على ${n} أشهر محددة، ولا يتجاوز الإجمالي 100%.`, skipped: "المشروع الذي لا يعمل في شهر ما يُتخطى فيه.", projects: "المشاريع والتخصيص", amount: "المحمّل على المشاريع", error: "أدخل نسبة صحيحة بين 0 و100 لكل مشروع.", save: "حفظ", cancel: "إلغاء", none: "لا توجد مشاريع في الأشهر المحددة.",
  },
};

const monthName = (month: string, lang: string) => new Date(`${month}-01T12:00:00`).toLocaleDateString(lang, { month: "short", year: "numeric" });

/** Project shares for one month or several at once (bulk edit): cost = share of salary, capacity = share of working time. */
export function EditMonthSharesDialog({ employee, months, kind, onClose, onSave, lang = "en" }: { employee: Employee; months: string[]; kind: MonthShareKind; onClose: () => void; onSave: (values: Record<string, number>) => void; lang?: "en" | "ar" }) {
  const t = T[lang]; const k = t[kind];
  const first = months[0];
  const sharesOf = (m: string) => kind === "cost" ? monthlyCostAllocations(employee, m).projects : monthlyProjectAllocations(employee, m).projects;
  // Projects with capacity in any selected month stay editable even when their share is 0.
  const names = [...new Set(months.flatMap((m) => [...sharesOf(m).map((p) => p.project), ...monthlyProjectAllocations(employee, m).projects.map((p) => p.project), ...(kind === "cost" ? Object.keys(employee.costMonthly?.[m] ?? {}) : [])]))];
  const [values, setValues] = useState<Record<string, string>>(Object.fromEntries(names.map((name) => [name, String(sharesOf(first).find((p) => p.project === name)?.percent ?? 0)])));
  const [error, setError] = useState(false);
  const salary = kind === "cost" ? monthlyCostAllocations(employee, first).salary : 0;
  const total = Math.round(Object.values(values).reduce((sum, v) => sum + (Number(v) || 0), 0) * 100) / 100;
  const invalid = Object.values(values).some((v) => v === "" || Number(v) < 0 || Number(v) > 100 || !Number.isFinite(Number(v)) || (kind === "capacity" && !Number.isInteger(Number(v))));
  const bulk = months.length > 1;
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto" dir={lang === "ar" ? "rtl" : "ltr"}>
    <DialogHeader><DialogTitle>{bulk ? k.bulkTitle : k.title}</DialogTitle><DialogDescription>{months.map((m) => monthName(m, lang)).join(", ")}</DialogDescription></DialogHeader>
    <p className="text-sm text-muted-foreground">{bulk ? `${t.bulkHint(months.length)} ${t.skipped}` : t.hint}</p>
    {names.length ? <>
      <h3 className="text-sm font-semibold">{t.projects}</h3>
      <AllocationSplitSlider legend={false} ariaLabel={k.split} unallocatedLabel={k.unallocated} items={names.map((name) => ({ key: name, label: name, value: Number(values[name]) || 0 }))} onChange={(next) => { setValues(Object.fromEntries(Object.entries(next).map(([key, v]) => [key, String(Math.round(v))]))); setError(false); }} />
      <SplitShareInputs idPrefix={`${kind}-share`} items={names.map((name) => ({ key: name, label: name, value: values[name] ?? "" }))} onChange={(name, value) => { setValues((prev) => ({ ...prev, [name]: value })); setError(false); }} note={kind === "cost" && !bulk ? (name) => dollars(salary * (Number(values[name]) || 0) / 100) : undefined} />
      <div className="space-y-1 text-sm">
        <div className="flex justify-between"><span>{k.total}</span><span className={`num-mono ${total > 100 ? "text-rag-red" : "text-foreground"}`}>{total}%</span></div>
        {kind === "cost" && !bulk && <div className="flex justify-between text-muted-foreground"><span>{t.amount}</span><span className="num-mono">{dollars(salary * Math.min(total, 100) / 100)}</span></div>}
      </div>
      {total > 100 && <p className="text-xs text-rag-red">{k.over}</p>}
    </> : <p className="text-sm text-muted-foreground">{t.none}</p>}
    {error && <p className="text-sm text-destructive" role="alert">{t.error}</p>}
    <DialogFooter className="gap-2">
      <Button variant="secondary" onClick={onClose}>{t.cancel}</Button>
      <Button variant="primary" disabled={total > 100 || !names.length} onClick={() => {
        if (invalid) { setError(true); return; }
        onSave(Object.fromEntries(Object.entries(values).map(([name, value]) => [name, Number(value)])));
      }}>{t.save}</Button>
    </DialogFooter>
  </DialogContent></Dialog>;
}
