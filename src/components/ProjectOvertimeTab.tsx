import { Fragment, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useEmployees, type EmployeeOvertime } from "@/lib/employees-store";
import { useResourceRequests } from "@/lib/projects-store";
import { projectTeam } from "@/components/ProjectTeamTab";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CollapseAllToggle } from "@/components/CollapseAllToggle";
import { TableRowActions } from "@/components/TableRowActions";
import { PageToolbar } from "@/components/ds/PageToolbar";
import { EmptyState } from "@/components/ds/EmptyState";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { ChevronDown, ChevronUp, Plus } from "@/lib/icons";
import { overtimeDays, overtimePeriodLabel } from "@/lib/overtime";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const T = {
  en: { title: "Overtime", add: "Add overtime", edit: "Edit overtime", addFor: (n: string) => `Add overtime for ${n}`, employee: "Employee", selectEmployee: "Select an employee from the team", totalHours: "Total hours", records: "Records", period: "Date", days: "Number of days", hoursPerDay: "Hours/day", hours: "Hours", remark: "Remark", start: "Start date", end: "End date", search: "Search employee", emptyT: "No overtime yet", emptyD: "Record overtime worked by the project team. Each employee's records add up to their total hours.", noMatch: "No employee matches this search", noTeamT: "No team members yet", noTeamD: "Overtime can be added once employees join the project team.", invalid: "Pick an employee, a start date and hours per day between 0 and 24.", saved: "Overtime added", updated: "Overtime updated", removed: "Overtime removed", deleteT: "Delete this overtime record?", deleteD: "The employee's total overtime hours on this project will be recalculated.", total: "Total", cancel: "Cancel", save: "Save", del: "Delete", expand: "Expand records", collapse: "Collapse records" },
  ar: { title: "العمل الإضافي", add: "إضافة عمل إضافي", edit: "تعديل العمل الإضافي", addFor: (n: string) => `إضافة عمل إضافي لـ ${n}`, employee: "الموظف", selectEmployee: "اختر موظفًا من الفريق", totalHours: "إجمالي الساعات", records: "السجلات", period: "التاريخ", days: "عدد الأيام", hoursPerDay: "ساعات/اليوم", hours: "الساعات", remark: "ملاحظة", start: "تاريخ البداية", end: "تاريخ النهاية", search: "ابحث باسم الموظف", emptyT: "لا يوجد عمل إضافي بعد", emptyD: "سجّل العمل الإضافي لفريق المشروع. تُجمع سجلات كل موظف في إجمالي ساعاته.", noMatch: "لا يوجد موظف مطابق", noTeamT: "لا يوجد أعضاء في الفريق بعد", noTeamD: "يمكن إضافة العمل الإضافي بعد انضمام الموظفين لفريق المشروع.", invalid: "اختر موظفًا وتاريخ بداية وساعات يومية بين 0 و24.", saved: "تمت إضافة العمل الإضافي", updated: "تم تحديث العمل الإضافي", removed: "تم حذف العمل الإضافي", deleteT: "حذف سجل العمل الإضافي؟", deleteD: "سيُعاد حساب إجمالي ساعات الموظف على هذا المشروع.", total: "الإجمالي", cancel: "إلغاء", save: "حفظ", del: "حذف", expand: "عرض السجلات", collapse: "إخفاء السجلات" },
};
const t = T.en;
const round = (n: number) => Math.round(n * 100) / 100;
type Editing = { employeeId: string; record?: EmployeeOvertime };

/** Project overtime: one row per team member with their total hours; the row expands to the dated records behind it. */
export function ProjectOvertimeTab({ project }: { project: string }) {
  const { employees, updateEmployee } = useEmployees();
  const { resourceRequests } = useResourceRequests();
  const team = useMemo(() => {
    const names = new Set(projectTeam(project, resourceRequests).map((m) => m.name));
    return employees.filter((e) => !e.deleted && (names.has(e.name) || (e.overtime ?? []).some((o) => o.project === project)));
  }, [employees, project, resourceRequests]);
  const rows = useMemo(() => team.map((e) => {
    const records = (e.overtime ?? []).filter((o) => o.project === project).sort((a, b) => b.date.localeCompare(a.date));
    return { employee: e, records, total: round(records.reduce((sum, o) => sum + o.hours, 0)) };
  }).filter((r) => r.records.length > 0), [team, project]);
  const [query, setQuery] = useState("");
  const visible = rows.filter((r) => r.employee.name.toLowerCase().includes(query.trim().toLowerCase()));
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setExpanded((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<{ employeeId: string; record: EmployeeOvertime } | null>(null);
  const grand = round(visible.reduce((sum, r) => sum + r.total, 0));

  const save = (employeeId: string, record: Omit<EmployeeOvertime, "id">) => {
    const old = editing?.record;
    updateEmployee(employeeId, (e) => ({ overtime: old ? (e.overtime ?? []).map((o) => o.id === old.id ? { ...record, id: o.id } : o) : [...(e.overtime ?? []), { ...record, id: crypto.randomUUID() }] }));
    setExpanded((prev) => new Set(prev).add(employeeId));
    toast.success(old ? t.updated : t.saved, { description: `${employees.find((e) => e.id === employeeId)?.name ?? ""} · ${record.hours}h` });
    setEditing(null);
  };

  return <section className="space-y-4">
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold">{t.title}</h2>
      {rows.length > 0 && <Button size="sm" variant="primary" onClick={() => setEditing({ employeeId: "" })}><Plus className="me-1 h-4 w-4" />{t.add}</Button>}
    </div>
    {!rows.length ? (team.length ? <EmptyState art="calendar" title={t.emptyT} description={t.emptyD} ctaLabel={t.add} onCta={() => setEditing({ employeeId: "" })} /> : <EmptyState art="calendar" title={t.noTeamT} description={t.noTeamD} />) : <>
      <PageToolbar query={query} onQueryChange={setQuery} placeholder={t.search} />
      {!visible.length ? <EmptyState art="search" title={t.noMatch} /> : <Table>
        <TableHeader>
          <TableRow className="border-0 bg-transparent hover:bg-transparent">
            <TableHead className="w-8"><CollapseAllToggle anyExpanded={visible.some((r) => expanded.has(r.employee.id))} onCollapseAll={() => setExpanded(new Set())} onExpandAll={() => setExpanded(new Set(visible.map((r) => r.employee.id)))} /></TableHead>
            <TableHead>{t.employee}</TableHead>
            <TableHead className="text-right">{t.records}</TableHead>
            <TableHead className="text-right">{t.totalHours}</TableHead>
            <TableHead className="w-40"><span className="sr-only">{t.add}</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map(({ employee, records, total }) => {
            const open = expanded.has(employee.id);
            return <Fragment key={employee.id}>
              <TableRow className="group cursor-pointer border-0 bg-table-row-bg" data-state={open ? "selected" : undefined} onClick={() => toggle(employee.id)}>
                <TableCell onClick={(ev) => ev.stopPropagation()}>
                  <Button type="button" variant="ghost" size="icon" aria-label={open ? t.collapse : t.expand} aria-expanded={open} onClick={() => toggle(employee.id)} className="h-7 w-7 rounded-md text-muted-foreground hover:bg-transparent hover:text-muted-foreground">{open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</Button>
                </TableCell>
                <TableCell onClick={(ev) => ev.stopPropagation()}>
                  <Link to="/resources/employees/$employeeId" params={{ employeeId: employee.id }} className="font-medium text-foreground hover:text-accent hover:underline">{employee.name}</Link>
                  <div className="text-xs text-muted-foreground">{employee.role}</div>
                </TableCell>
                <TableCell className="num-mono text-right text-muted-foreground">{records.length}</TableCell>
                <TableCell className="num-mono text-right font-medium">{total}h</TableCell>
                <TableCell onClick={(ev) => ev.stopPropagation()}>
                  <TableRowActions extraActions={<Button type="button" size="icon" variant="secondary" data-ds-size="auto" aria-label={t.addFor(employee.name)} title={t.addFor(employee.name)} onClick={() => setEditing({ employeeId: employee.id })} className="h-9 w-9 shrink-0 rounded-full border border-border/60 !bg-[var(--btn-secondary-bg)] text-accent-secondary hover:!bg-[var(--btn-secondary-bg-hover)]"><Plus size={16} /></Button>} />
                </TableCell>
              </TableRow>
              {open && <TableRow className="border-0 bg-transparent hover:bg-transparent [&>td]:!bg-transparent hover:[&>td]:!bg-transparent">
                <TableCell colSpan={5} className="px-4 pb-3 pt-1">
                  <div className="ml-4 border-l border-border pl-3">
                    <div className="overflow-hidden rounded-lg bg-p-charcoal-800">
                      <div className="grid grid-cols-[minmax(220px,1fr)_110px_110px_110px_minmax(140px,1fr)_108px] items-center border-b border-border px-5 py-3 text-xs font-medium text-foreground">
                        <span>{t.period}</span><span className="text-right">{t.days}</span><span className="text-right">{t.hoursPerDay}</span><span className="text-right">{t.hours}</span><span className="ps-6">{t.remark}</span><span className="sr-only">{t.edit}</span>
                      </div>
                      {records.map((o) => {
                        const days = overtimeDays(o.date, o.until);
                        return <div key={o.id} className="group grid grid-cols-[minmax(220px,1fr)_110px_110px_110px_minmax(140px,1fr)_108px] items-center px-5 py-3 text-xs text-muted-foreground transition-colors hover:bg-p-charcoal-400">
                          <span className="text-foreground">{overtimePeriodLabel(o)}</span>
                          <span className="num-mono text-right">{days}</span>
                          <span className="num-mono text-right">{o.hoursPerDay ?? round(o.hours / days)}h</span>
                          <span className="num-mono text-right text-foreground">{o.hours}h</span>
                          <span className="truncate ps-6">{o.remark || "—"}</span>
                          <span className="flex justify-end"><TableRowActions editLabel={t.edit} deleteLabel={t.deleteT} onEdit={() => setEditing({ employeeId: employee.id, record: o })} onDelete={() => setDeleting({ employeeId: employee.id, record: o })} /></span>
                        </div>;
                      })}
                    </div>
                  </div>
                </TableCell>
              </TableRow>}
            </Fragment>;
          })}
          <TableRow className="border-0 bg-transparent hover:bg-transparent">
            <TableCell />
            <TableCell className="text-xs uppercase tracking-wide text-muted-foreground">{t.total}</TableCell>
            <TableCell />
            <TableCell className="num-mono text-right font-medium">{grand}h</TableCell>
            <TableCell />
          </TableRow>
        </TableBody>
      </Table>}
    </>}
    <OvertimeEntryDialog project={project} key={editing ? `${editing.employeeId}-${editing.record?.id ?? "new"}` : "closed"} editing={editing} team={team.map((e) => ({ id: e.id, name: e.name }))} onClose={() => setEditing(null)} onSave={save} />
    <ConfirmDialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }} tone="danger" title={t.deleteT} description={t.deleteD} cancelLabel={t.cancel} confirmLabel={t.del} onConfirm={() => {
      if (!deleting) return;
      updateEmployee(deleting.employeeId, (e) => ({ overtime: (e.overtime ?? []).filter((o) => o.id !== deleting.record.id) }));
      setDeleting(null); toast.success(t.removed);
    }}>{deleting && <p className="text-sm">{overtimePeriodLabel(deleting.record)} · {deleting.record.hours}h</p>}</ConfirmDialog>
  </section>;

}

function OvertimeEntryDialog({ project, editing, team, onClose, onSave }: { project: string; editing: Editing | null; team: { id: string; name: string }[]; onClose: () => void; onSave: (employeeId: string, record: Omit<EmployeeOvertime, "id">) => void }) {
    const record = editing?.record;
    const [employeeId, setEmployeeId] = useState(editing?.employeeId ?? "");
    const [from, setFrom] = useState(record?.date ?? "");
    const [until, setUntil] = useState(record?.until ?? record?.date ?? "");
    const [hours, setHours] = useState(record ? String(record.hoursPerDay ?? round(record.hours / overtimeDays(record.date, record.until))) : "");
    const [remark, setRemark] = useState(record?.remark ?? "");
    const [error, setError] = useState(false);
    useEffect(() => setError(false), [employeeId, from, until, hours]);
    const days = overtimeDays(from, until);
    const total = round(days * (Number(hours) || 0));
    return <Dialog open={!!editing} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{record ? t.edit : t.add}</DialogTitle><DialogDescription>{project}</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <Field label={t.employee} htmlFor="project-overtime-employee" required>
            <Select value={employeeId} onValueChange={setEmployeeId} disabled={!!record}>
              <SelectTrigger id="project-overtime-employee"><SelectValue placeholder={t.selectEmployee} /></SelectTrigger>
              <SelectContent>{team.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t.start} required><DatePicker value={from} onChange={(v) => { setFrom(v); if (!until || until < v) setUntil(v); }} placeholder={t.start} /></Field>
            <Field label={t.end} required><DatePicker value={until} onChange={setUntil} min={from || undefined} placeholder={t.end} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t.days} htmlFor="project-overtime-days"><Input id="project-overtime-days" value={from ? days : ""} readOnly /></Field>
            <Field label={t.hoursPerDay} htmlFor="project-overtime-hours" required><Input id="project-overtime-hours" type="number" min={0.1} max={24} step="any" value={hours} onChange={(e) => setHours(e.target.value)} /></Field>
          </div>
          <div className={cn("flex justify-between rounded-md border border-border bg-background/30 p-3 text-sm", !from && "opacity-60")}><span className="text-muted-foreground">{t.totalHours}</span><span className="num-mono font-medium text-foreground">{from ? total : 0}h</span></div>
          <Field label={t.remark} htmlFor="project-overtime-remark"><Textarea id="project-overtime-remark" value={remark} onChange={(e) => setRemark(e.target.value)} /></Field>
          {error && <p className="text-sm text-destructive" role="alert">{t.invalid}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t.cancel}</Button>
          <Button variant="primary" onClick={() => {
            if (!employeeId || !from || (until && until < from) || !(Number(hours) > 0) || Number(hours) > 24) { setError(true); return; }
            onSave(employeeId, { date: from, ...(until && until !== from ? { until } : {}), hoursPerDay: Number(hours), hours: total, project, ...(remark.trim() ? { remark: remark.trim() } : {}) });
          }}>{t.save}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>;
  }
