import { useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { PageToolbar, EmptyRow } from "@/components/ds/PageToolbar";
import { StyledTable, StyledTableBody, StyledTableCell, StyledTableHead, StyledTableHeader, StyledTableHeaderRow, StyledTableRow } from "@/components/StyledTable";
import { TablePagination, usePagination } from "@/components/TablePagination";
import { TableRowActions } from "@/components/TableRowActions";
import { RequestPeriod } from "@/components/RequestPeriod";
import { KpiCard } from "@/components/KpiCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { matchAnySelected } from "@/components/ds/filters";
import { CheckCircle2, XCircle } from "@/lib/icons";
import { dollars } from "@/lib/money";
import { formatDateWithYear } from "@/lib/date-format";
import { costApprovalAmount, type CostApproval, type CostApprovalStatus } from "@/lib/cost-approvals";
import type { Employee } from "@/lib/employees-store";

const T = {
  en: { search: "Search employee or project…", status: "Status", all: "All statuses", project: "Project", employee: "Employee name", period: "Period", percentage: "Percentage", amount: "Amount", submitted: "Submitted On", pending: "Pending approval", approvedTotal: "Approved amount", declined: "Declined", approve: "Approve cost allocation", decline: "Decline cost allocation", items: "cost allocations", Pending: "Pending", Approved: "Approved", Declined: "Declined", approveQ: "Approve this cost allocation?", approveD: (a: string) => `${a} will be charged to the project for this period.`, approveBtn: "Approve", declineTitle: "Decline cost allocation", reason: "Reason", reasonPh: "Why is this cost allocation declined? Resources will be notified.", reasonReq: "Reason is required.", declineBtn: "Decline", cancel: "Cancel", details: "Cost allocation", source: "Source", outcome: "Outcome", request: "Resource request", direct: "Direct allocation", monthly: "Monthly amount", submittedBy: "Submitted by", pendingNote: "No decision taken yet. Approve or decline.", approvedOn: "Approved on", declinedOn: "Declined on", declineReason: "Decline reason", drawerD: "Cost allocation details and decision." },
  ar: { search: "ابحث باسم الموظف أو المشروع…", status: "الحالة", all: "كل الحالات", project: "المشروع", employee: "اسم الموظف", period: "الفترة", percentage: "النسبة", amount: "المبلغ", submitted: "تاريخ الإرسال", pending: "بانتظار الاعتماد", approvedTotal: "المبلغ المعتمد", declined: "مرفوضة", approve: "اعتماد تخصيص التكلفة", decline: "رفض تخصيص التكلفة", items: "تخصيصات تكلفة", Pending: "قيد الانتظار", Approved: "معتمد", Declined: "مرفوض", approveQ: "اعتماد تخصيص التكلفة هذا؟", approveD: (a: string) => `سيُحمّل ${a} على المشروع خلال هذه الفترة.`, approveBtn: "اعتماد", declineTitle: "رفض تخصيص التكلفة", reason: "السبب", reasonPh: "لماذا رُفض تخصيص التكلفة؟ سيتم إبلاغ الموارد.", reasonReq: "السبب مطلوب.", declineBtn: "رفض", cancel: "إلغاء", details: "تخصيص التكلفة", source: "المصدر", outcome: "النتيجة", request: "طلب موارد", direct: "تخصيص مباشر", monthly: "المبلغ الشهري", submittedBy: "أرسله", pendingNote: "لم يُتخذ قرار بعد. اعتمد أو ارفض.", approvedOn: "اعتُمد في", declinedOn: "رُفض في", declineReason: "سبب الرفض", drawerD: "تفاصيل تخصيص التكلفة والقرار." },
};
const TONE: Record<CostApprovalStatus, string> = {
  Pending: "border-rag-amber/50 bg-rag-amber/10 text-rag-amber",
  Approved: "border-rag-green/50 bg-rag-green/10 text-rag-green",
  Declined: "border-rag-red/50 bg-rag-red/10 text-rag-red",
};

/** Finance reviews the cost shares proposed when resource requests are fulfilled. */
export function CostApprovalsTable({ approvals, pool, onDecide, lang = "en" }: { approvals: CostApproval[]; pool: Employee[]; onDecide: (approval: CostApproval, status: Exclude<CostApprovalStatus, "Pending">, reason?: string) => void; lang?: "en" | "ar" }) {
  const t = T[lang];
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [projects, setProjects] = useState<string[]>([]);
  const amountOf = (a: CostApproval) => costApprovalAmount(pool.find((p) => p.id === a.employeeId), a);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return approvals.filter((a) => (!q || a.employeeName.toLowerCase().includes(q) || a.project.toLowerCase().includes(q)) && (status === "all" || a.status === status) && matchAnySelected(projects, [a.project]));
  }, [approvals, query, status, projects]);
  const pagination = usePagination(filtered, 10);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<CostApproval | null>(null);
  const [declining, setDeclining] = useState<CostApproval | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const selected = approvals.find((a) => a.id === openId) ?? null;
  const startDecline = (a: CostApproval) => { setDeclining(a); setReason(""); setReasonError(""); };
  const actionButtons = (a: CostApproval, labels = false) => <>
    <Button size={labels ? "sm" : "icon"} variant="secondary" data-ds-size={labels ? undefined : "auto"} aria-label={t.approve} title={t.approve} className={labels ? "text-rag-green" : "h-9 w-9 rounded-full border border-border/60 text-rag-green"} onClick={(e) => { e.stopPropagation(); setConfirming(a); }}><CheckCircle2 className={labels ? "mr-1 h-3.5 w-3.5" : "h-4 w-4"} />{labels ? t.approveBtn : null}</Button>
    <Button size={labels ? "sm" : "icon"} variant="secondary" data-ds-size={labels ? undefined : "auto"} aria-label={t.decline} title={t.decline} className={labels ? "text-rag-red" : "h-9 w-9 rounded-full border border-border/60 text-rag-red"} onClick={(e) => { e.stopPropagation(); startDecline(a); }}><XCircle className={labels ? "mr-1 h-3.5 w-3.5" : "h-4 w-4"} />{labels ? t.declineBtn : null}</Button>
  </>;
  const pending = approvals.filter((a) => a.status === "Pending");
  const approvedAmount = approvals.filter((a) => a.status === "Approved").reduce((sum, a) => sum + amountOf(a), 0);

  return <>
    <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
      <KpiCard label={t.pending} value={pending.length} accent={pending.length ? "amber" : undefined} className="p-4" />
      <KpiCard label={t.approvedTotal} value={dollars(approvedAmount)} accent="green" className="p-4" />
      <KpiCard label={t.declined} value={approvals.filter((a) => a.status === "Declined").length} className="p-4" />
    </div>
    <PageToolbar query={query} onQueryChange={setQuery} placeholder={t.search} filterGroups={[
      { key: "status", label: t.status, value: status, onChange: setStatus, options: [{ value: "all", label: t.all }, ...(["Pending", "Approved", "Declined"] as const).map((v) => ({ value: v, label: t[v] }))] },
      { key: "project", label: t.project, mode: "multi", searchable: true, showAll: true, value: projects, onChange: setProjects, options: [...new Set(approvals.map((a) => a.project))].sort().map((name) => ({ value: name, label: name })) },
    ]} />
    <StyledTable wrapperClassName="">
      <StyledTableHeader><StyledTableHeaderRow>
        <StyledTableHead>{t.employee}</StyledTableHead><StyledTableHead>{t.project}</StyledTableHead><StyledTableHead>{t.period}</StyledTableHead>
        <StyledTableHead>{t.percentage}</StyledTableHead><StyledTableHead>{t.amount}</StyledTableHead><StyledTableHead>{t.submitted}</StyledTableHead>
        <StyledTableHead className="w-44 text-center">{t.status}</StyledTableHead>
      </StyledTableHeaderRow></StyledTableHeader>
      <StyledTableBody>
        {pagination.pageItems.length === 0 ? <EmptyRow colSpan={7} /> : pagination.pageItems.map((a) => {
          const badge = <Badge variant="outline" className={TONE[a.status]}>{t[a.status]}</Badge>;
          return <StyledTableRow key={a.id} className="group cursor-pointer" onClick={() => setOpenId(a.id)}>
            <StyledTableCell className="font-medium text-foreground">{a.employeeName}</StyledTableCell>
            <StyledTableCell>{a.project}</StyledTableCell>
            <StyledTableCell><RequestPeriod from={a.from} until={a.until} /></StyledTableCell>
            <StyledTableCell className="num-mono">{a.percent}%</StyledTableCell>
            <StyledTableCell className="num-mono">{dollars(amountOf(a))}</StyledTableCell>
            <StyledTableCell><div>{a.submittedBy}</div><div className="text-xs text-muted-foreground">{formatDateWithYear(a.submittedOn)}</div></StyledTableCell>
            <StyledTableCell onClick={(e) => e.stopPropagation()}>
              {a.status === "Pending" ? <TableRowActions alwaysVisible={false} statusNode={badge} extraActions={actionButtons(a)} /> : <div className="flex h-9 items-center justify-center">{badge}</div>}
            </StyledTableCell>
          </StyledTableRow>;
        })}
      </StyledTableBody>
    </StyledTable>
    <TablePagination {...pagination} itemLabel={t.items} demoPages={1} />

    <ConfirmDialog open={!!confirming} onOpenChange={(o) => { if (!o) setConfirming(null); }} tone="success" title={t.approveQ}
      description={confirming ? `${confirming.employeeName} · ${confirming.project} · ${confirming.percent}%. ${t.approveD(dollars(amountOf(confirming)))}` : undefined}
      confirmLabel={t.approveBtn} cancelLabel={t.cancel} onConfirm={() => { if (confirming) onDecide(confirming, "Approved"); setConfirming(null); }} />

    <Dialog open={!!declining} onOpenChange={(o) => { if (!o) setDeclining(null); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>{t.declineTitle}</DialogTitle></DialogHeader>
        {declining && <div className="rounded-md border border-border bg-secondary/30 p-3 text-sm">
          <div className="font-medium text-foreground">{declining.employeeName} — {declining.project}</div>
          <div className="mt-0.5 text-xs text-muted-foreground"><span className="num-mono">{declining.percent}%</span> · {dollars(amountOf(declining))} · {t.submittedBy} {declining.submittedBy}</div>
        </div>}
        <Field label={t.reason} htmlFor="cost-decline-reason" required error={reasonError}>
          <Textarea id="cost-decline-reason" placeholder={t.reasonPh} value={reason} rows={3} onChange={(e) => { setReason(e.target.value); setReasonError(""); }} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDeclining(null)}>{t.cancel}</Button>
          <Button variant="danger" onClick={() => { if (!reason.trim()) { setReasonError(t.reasonReq); return; } if (declining) onDecide(declining, "Declined", reason.trim()); setDeclining(null); }}>{t.declineBtn}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Sheet open={!!selected} onOpenChange={(o) => { if (!o) setOpenId(null); }}>
      <SheetContent side="right" className="flex w-[480px] max-w-full flex-col rounded-l-lg border-l border-border bg-drawer p-0 sm:max-w-[480px]">
        {selected && <>
          <SheetHeader className="border-b border-border px-6 pb-4 pt-6 text-left">
            <div className="flex items-center gap-2"><Badge variant="outline" className={TONE[selected.status]}>{t[selected.status]}</Badge></div>
            <SheetTitle className="mt-2 text-lg">{selected.employeeName}</SheetTitle>
            <SheetDescription className="sr-only">{t.drawerD}</SheetDescription>
          </SheetHeader>
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground">{t.details}</h4>
              <DrawerRow label={t.project} value={selected.project} />
              <DrawerRow label={t.period} value={<RequestPeriod from={selected.from} until={selected.until} inline />} />
              <DrawerRow label={t.percentage} value={`${selected.percent}%`} mono />
              <DrawerRow label={t.monthly} value={dollars((pool.find((p) => p.id === selected.employeeId)?.salary ?? 0) * selected.percent / 100)} mono />
              <DrawerRow label={t.amount} value={dollars(amountOf(selected))} mono />
            </section>
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground">{t.source}</h4>
              <DrawerRow label={selected.requestId ? t.request : t.direct} value={selected.requestId || "—"} mono />
              <DrawerRow label={t.submittedBy} value={selected.submittedBy} />
              <DrawerRow label={t.submitted} value={formatDateWithYear(selected.submittedOn)} />
            </section>
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground">{t.outcome}</h4>
              {selected.status === "Pending" && <p className="text-sm text-muted-foreground">{t.pendingNote}</p>}
              {selected.status === "Approved" && selected.decidedOn && <DrawerRow label={t.approvedOn} value={formatDateWithYear(selected.decidedOn)} />}
              {selected.status === "Declined" && <>
                {selected.decidedOn && <DrawerRow label={t.declinedOn} value={formatDateWithYear(selected.decidedOn)} />}
                <div className="rounded-md border border-rag-red/40 bg-rag-red/10 p-3">
                  <div className="text-xs font-medium text-rag-red">{t.declineReason}</div>
                  <p className="mt-1 text-sm text-foreground">{selected.declineReason ?? "—"}</p>
                </div>
              </>}
            </section>
          </div>
          {selected.status === "Pending" && <div className="flex justify-end gap-2 border-t border-border px-6 py-4">{actionButtons(selected, true)}</div>}
        </>}
      </SheetContent>
    </Sheet>
  </>;
}

function DrawerRow({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return <div className="flex items-start justify-between gap-4 text-sm"><span className="text-muted-foreground">{label}</span><span className={`text-right text-foreground ${mono ? "num-mono" : ""}`}>{value}</span></div>;
}
