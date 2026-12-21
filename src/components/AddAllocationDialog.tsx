import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { useProjects } from "@/lib/projects-store";
import { employeeShortTitle, periodUtilization, type Employee } from "@/lib/employees-store";
import { isEmployeeAvailable } from "@/lib/employee-links";
import { allocationImpact, validateDirectAllocation, type DirectAllocationErrors, type DirectAllocationInput } from "@/lib/direct-allocation";

const T = {
  en: { title: "Add allocation", desc: "Place an employee on a project for a period and a share of their capacity.", project: "Project", selectProject: "Select a project", employee: "Employee", selectEmployee: "Select an employee", noEmployees: "No active employees.", start: "Start date", end: "End date", percent: "Allocation (%)", before: "Peak utilization in this period", after: "After this allocation", over: (name: string, by: number) => `This will over-allocate ${name} by ${by}%`, cancel: "Cancel", save: "Add allocation" },
  ar: { title: "إضافة تخصيص", desc: "عيّن موظفًا على مشروع لفترة محددة وبنسبة من سعته.", project: "المشروع", selectProject: "اختر مشروعًا", employee: "الموظف", selectEmployee: "اختر موظفًا", noEmployees: "لا يوجد موظفون نشطون.", start: "تاريخ البداية", end: "تاريخ النهاية", percent: "نسبة التخصيص (%)", before: "أعلى استغلال في هذه الفترة", after: "بعد هذا التخصيص", over: (name: string, by: number) => `سيتجاوز ${name} السعة بنسبة ${by}%`, cancel: "إلغاء", save: "إضافة تخصيص" },
};
const tone = (v: number) => (v > 100 ? "text-rag-red" : v > 80 ? "text-rag-amber" : "text-rag-green");

/** Resources places someone on a project in four steps: project, employee, period, allocation. */
export function AddAllocationDialog({ open, onOpenChange, pool, onAdd, employeeId, lang = "en" }: { open: boolean; onOpenChange: (open: boolean) => void; pool: Employee[]; onAdd: (input: DirectAllocationInput) => void; employeeId?: string; lang?: "en" | "ar" }) {
  const t = T[lang];
  const { projects } = useProjects();
  const blank = { project: "", employeeId: employeeId ?? "", from: "", until: "", percent: 100 };
  const [v, setV] = useState<DirectAllocationInput>(blank);
  const [errors, setErrors] = useState<DirectAllocationErrors>({});
  const candidates = pool.filter(isEmployeeAvailable);
  const employee = candidates.find((e) => e.id === v.employeeId);
  const hasPeriod = !!v.from && !!v.until && v.until >= v.from;
  const utilOf = (e: Employee) => (hasPeriod ? periodUtilization(e.allocations, v.from.slice(0, 7), v.until.slice(0, 7)).peak : e.util);
  const impact = employee && hasPeriod && Number.isFinite(v.percent) ? allocationImpact(employee, v.from, v.until, v.percent) : null;
  const set = (patch: Partial<DirectAllocationInput>, cleared: keyof DirectAllocationErrors) => { setV((cur) => ({ ...cur, ...patch })); setErrors((cur) => ({ ...cur, [cleared]: undefined })); };
  const close = (next: boolean) => { if (!next) { setV(blank); setErrors({}); } onOpenChange(next); };
  const submit = () => {
    const found = validateDirectAllocation(v);
    if (Object.keys(found).length) { setErrors(found); return; }
    onAdd(v); close(false);
  };
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{t.title}</DialogTitle><DialogDescription>{t.desc}</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <Field label={t.project} htmlFor="allocation-project" required error={errors.project}>
            <Select value={v.project} onValueChange={(project) => set({ project }, "project")}>
              <SelectTrigger id="allocation-project"><SelectValue placeholder={t.selectProject} /></SelectTrigger>
              <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label={t.employee} htmlFor="allocation-employee" required error={errors.employee}>
            {employeeId ? <Input id="allocation-employee" value={employee?.name ?? ""} readOnly /> : <Select value={v.employeeId} onValueChange={(employeeId) => set({ employeeId }, "employee")}>
              <SelectTrigger id="allocation-employee"><SelectValue placeholder={t.selectEmployee} /></SelectTrigger>
              <SelectContent>
                {candidates.length === 0 ? <div className="px-3 py-2 text-sm text-muted-foreground">{t.noEmployees}</div> : candidates.map((e) => (
                  <SelectItem key={e.id} value={e.id}>{e.name} - {employeeShortTitle(e)} <span className={`num-mono ${tone(utilOf(e))}`}>{utilOf(e)}%</span></SelectItem>
                ))}
              </SelectContent>
            </Select>}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t.start} required error={errors.period}>
              <DatePicker value={v.from} onChange={(from) => set({ from }, "period")} max={v.until || undefined} placeholder={t.start} />
            </Field>
            <Field label={t.end} required>
              <DatePicker value={v.until} onChange={(until) => set({ until }, "period")} min={v.from || undefined} placeholder={t.end} />
            </Field>
          </div>
          <Field label={t.percent} htmlFor="allocation-percent" required error={errors.percent}>
            <Input id="allocation-percent" type="number" inputMode="numeric" min={1} max={100} step={1} value={Number.isFinite(v.percent) ? v.percent : ""} onChange={(e) => set({ percent: e.target.value === "" ? Number.NaN : Number(e.target.value) }, "percent")} />
          </Field>
          {impact && employee && (
            <div className="space-y-2 rounded-md border border-border bg-background/30 p-3 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">{t.before}</span><span className={`num-mono font-medium ${tone(impact.before)}`}>{impact.before}%</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{t.after}</span><span className={`num-mono font-medium ${tone(impact.after)}`}>{impact.after}%</span></div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary/50"><div className={`h-full rounded-full ${impact.after > 100 ? "bg-rag-red" : impact.after > 80 ? "bg-rag-amber" : "bg-accent"}`} style={{ width: `${Math.min(impact.after, 100)}%` }} /></div>
              {impact.after > 100 && <p className="text-rag-red">{t.over(employee.name, impact.after - 100)}</p>}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>{t.cancel}</Button>
          <Button variant="primary" onClick={submit}>{t.save}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
