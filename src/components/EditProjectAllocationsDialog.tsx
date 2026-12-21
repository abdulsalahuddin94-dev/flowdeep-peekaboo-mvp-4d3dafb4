import { useState } from "react";
import { monthlyProjectAllocations } from "@/lib/employee-finance";
import type { Employee } from "@/lib/employees-store";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const T = {
  en: { title: "Edit project allocations", hint: "Changes apply to this month only.", total: "Total allocation", error: "Enter a whole allocation between 0 and 100 for each project.", over: "Total allocation exceeds 100%.", save: "Save", cancel: "Cancel" },
  ar: { title: "تعديل تخصيص المشاريع", hint: "تسري التغييرات على هذا الشهر فقط.", total: "إجمالي التخصيص", error: "أدخل نسبة صحيحة بين 0 و100 لكل مشروع.", over: "إجمالي التخصيص يتجاوز 100%.", save: "حفظ", cancel: "إلغاء" },
};
export function EditProjectAllocationsDialog({ employee, month, onClose, onSave, lang = "en" }: { employee: Employee; month: string; onClose: () => void; onSave: (values: Record<string, number>) => void; lang?: "en" | "ar" }) {
  const t = T[lang];
  const projects = monthlyProjectAllocations(employee, month).projects;
  const [values, setValues] = useState<Record<string, string>>(Object.fromEntries(projects.map((p) => [p.project, String(p.percent)])));
  const [error, setError] = useState(false);
  const total = Object.values(values).reduce((sum, v) => sum + Number(v), 0);
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir={lang === "ar" ? "rtl" : "ltr"}>
    <DialogHeader><DialogTitle>{t.title}</DialogTitle></DialogHeader>
    <p className="text-sm text-muted-foreground">{new Date(`${month}-01T12:00:00`).toLocaleDateString(lang, { month: "long", year: "numeric" })} · {t.hint}</p>
    <div className="space-y-4">{projects.map((p, index) => <Field key={p.project} label={p.project} htmlFor={`project-allocation-${index}`}><Input id={`project-allocation-${index}`} type="number" min={0} max={100} value={values[p.project] ?? ""} onChange={(e) => { setValues((prev) => ({ ...prev, [p.project]: e.target.value })); setError(false); }} /></Field>)}</div>
    <div className="flex justify-between text-sm"><span>{t.total}</span><span className={`num-mono ${total > 100 ? "text-rag-red" : "text-foreground"}`}>{total}%</span></div>
    {total > 100 && <p className="text-xs text-rag-red">{t.over}</p>}
    {error && <p className="text-sm text-destructive" role="alert">{t.error}</p>}
    <DialogFooter><Button variant="secondary" onClick={onClose}>{t.cancel}</Button><Button variant="primary" onClick={() => {
      if (Object.values(values).some((v) => v === "" || !Number.isInteger(Number(v)) || Number(v) < 0 || Number(v) > 100)) { setError(true); return; }
      onSave(Object.fromEntries(Object.entries(values).map(([name, value]) => [name, Number(value)])));
    }}>{t.save}</Button></DialogFooter>
  </DialogContent></Dialog>;
}