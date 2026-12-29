import { useState } from "react";
import { monthlyCostAllocations, monthlyProjectAllocations } from "@/lib/employee-finance";
import type { Employee } from "@/lib/employees-store";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { dollars } from "@/lib/money";
import { AllocationSplitSlider, splitColor } from "@/components/AllocationSplitSlider";
import { cn } from "@/lib/utils";

const T = {
  en: { title: "Edit cost allocation", hint: "Changes apply to this month only. The total can't exceed 100%.", linked: "Linked to the capacity allocation", custom: "Custom cost allocation", total: "Total cost allocation", amount: "Charged to projects", error: "Enter a whole share between 0 and 100 for each project.", over: "Total cost allocation can't exceed 100%.", relink: "Link to capacity", unallocated: "Not charged", split: "Cost split between projects", save: "Save", cancel: "Cancel" },
  ar: { title: "تعديل تخصيص التكلفة", hint: "تسري التغييرات على هذا الشهر فقط، ولا يتجاوز الإجمالي 100%.", linked: "مرتبط بتخصيص السعة", custom: "تخصيص تكلفة مخصص", total: "إجمالي تخصيص التكلفة", amount: "المحمّل على المشاريع", error: "أدخل نسبة صحيحة بين 0 و100 لكل مشروع.", over: "لا يمكن أن يتجاوز إجمالي تخصيص التكلفة 100%.", relink: "ربط بالسعة", unallocated: "غير محمّل", split: "توزيع التكلفة على المشاريع", save: "حفظ", cancel: "إلغاء" },
};

/** One month of cost allocation: the share of the salary charged to each project. Saving unlinks the month from capacity. */
export function EditCostAllocationsDialog({ employee, month, onClose, onSave, onRelink, lang = "en" }: { employee: Employee; month: string; onClose: () => void; onSave: (values: Record<string, number>) => void; onRelink: () => void; lang?: "en" | "ar" }) {
  const t = T[lang];
  const cost = monthlyCostAllocations(employee, month);
  // Projects with capacity this month stay editable even when their cost share was set to 0.
  const names = [...new Set([...cost.projects.map((p) => p.project), ...monthlyProjectAllocations(employee, month).projects.map((p) => p.project), ...Object.keys(employee.costMonthly?.[month] ?? {})])];
  const [values, setValues] = useState<Record<string, string>>(Object.fromEntries(names.map((name) => [name, String(cost.projects.find((p) => p.project === name)?.percent ?? 0)])));
  const [error, setError] = useState(false);
  const total = Math.round(Object.values(values).reduce((sum, v) => sum + (Number(v) || 0), 0) * 100) / 100;
  const invalid = Object.values(values).some((v) => v === "" || Number(v) < 0 || Number(v) > 100 || !Number.isFinite(Number(v)));
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto" dir={lang === "ar" ? "rtl" : "ltr"}>
    <DialogHeader><DialogTitle>{t.title}</DialogTitle><DialogDescription>{new Date(`${month}-01T12:00:00`).toLocaleDateString(lang, { month: "long", year: "numeric" })} · {cost.linked ? t.linked : t.custom}</DialogDescription></DialogHeader>
    <p className="text-sm text-muted-foreground">{t.hint}</p>
    <AllocationSplitSlider ariaLabel={t.split} unallocatedLabel={t.unallocated} items={names.map((name) => ({ key: name, label: name, value: Number(values[name]) || 0 }))} onChange={(next) => { setValues(Object.fromEntries(Object.entries(next).map(([k, v]) => [k, String(v)]))); setError(false); }} />
    <div className="space-y-4">{names.map((name, index) => <Field key={name} label={name} htmlFor={`cost-allocation-${index}`}>
      <div className="flex items-center gap-3"><span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", splitColor(index))} aria-hidden /><Input id={`cost-allocation-${index}`} type="number" min={0} max={100} value={values[name] ?? ""} onChange={(e) => { setValues((prev) => ({ ...prev, [name]: e.target.value })); setError(false); }} /><span className="num-mono w-28 shrink-0 text-end text-sm text-muted-foreground">{dollars(cost.salary * (Number(values[name]) || 0) / 100)}</span></div>
    </Field>)}</div>
    <div className="space-y-1 text-sm">
      <div className="flex justify-between"><span>{t.total}</span><span className={`num-mono ${total > 100 ? "text-rag-red" : "text-foreground"}`}>{total}%</span></div>
      <div className="flex justify-between text-muted-foreground"><span>{t.amount}</span><span className="num-mono">{dollars(cost.salary * Math.min(total, 100) / 100)}</span></div>
    </div>
    {total > 100 && <p className="text-xs text-rag-red">{t.over}</p>}
    {error && <p className="text-sm text-destructive" role="alert">{t.error}</p>}
    <DialogFooter className="gap-2 sm:justify-between">
      {!cost.linked ? <Button variant="ghost" onClick={onRelink}>{t.relink}</Button> : <span />}
      <div className="flex gap-2"><Button variant="secondary" onClick={onClose}>{t.cancel}</Button><Button variant="primary" disabled={total > 100} onClick={() => {
        if (invalid) { setError(true); return; }
        onSave(Object.fromEntries(Object.entries(values).map(([name, value]) => [name, Number(value)])));
      }}>{t.save}</Button></div>
    </DialogFooter>
  </DialogContent></Dialog>;
}
