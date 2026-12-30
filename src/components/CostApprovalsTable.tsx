import { useMemo, useState } from "react";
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
  en: { search: "Search employee or project…", status: "Status", all: "All statuses", project: "Project", employee: "Employee name", period: "Period", percentage: "Percentage", amount: "Amount", submitted: "Submitted On", pending: "Pending approval", approvedTotal: "Approved amount", declined: "Declined", approve: "Approve cost allocation", decline: "Decline cost allocation", items: "cost allocations", Pending: "Pending", Approved: "Approved", Declined: "Declined" },
  ar: { search: "ابحث باسم الموظف أو المشروع…", status: "الحالة", all: "كل الحالات", project: "المشروع", employee: "اسم الموظف", period: "الفترة", percentage: "النسبة", amount: "المبلغ", submitted: "تاريخ الإرسال", pending: "بانتظار الاعتماد", approvedTotal: "المبلغ المعتمد", declined: "مرفوضة", approve: "اعتماد تخصيص التكلفة", decline: "رفض تخصيص التكلفة", items: "تخصيصات تكلفة", Pending: "قيد الانتظار", Approved: "معتمد", Declined: "مرفوض" },
};
const TONE: Record<CostApprovalStatus, string> = {
  Pending: "border-rag-amber/50 bg-rag-amber/10 text-rag-amber",
  Approved: "border-rag-green/50 bg-rag-green/10 text-rag-green",
  Declined: "border-rag-red/50 bg-rag-red/10 text-rag-red",
};

/** Finance reviews the cost shares proposed when resource requests are fulfilled. */
export function CostApprovalsTable({ approvals, pool, onDecide, lang = "en" }: { approvals: CostApproval[]; pool: Employee[]; onDecide: (approval: CostApproval, status: Exclude<CostApprovalStatus, "Pending">) => void; lang?: "en" | "ar" }) {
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
          return <StyledTableRow key={a.id} className="group">
            <StyledTableCell className="font-medium text-foreground">{a.employeeName}</StyledTableCell>
            <StyledTableCell>{a.project}</StyledTableCell>
            <StyledTableCell><RequestPeriod from={a.from} until={a.until} /></StyledTableCell>
            <StyledTableCell className="num-mono">{a.percent}%</StyledTableCell>
            <StyledTableCell className="num-mono">{dollars(amountOf(a))}</StyledTableCell>
            <StyledTableCell><div>{a.submittedBy}</div><div className="text-xs text-muted-foreground">{formatDateWithYear(a.submittedOn)}</div></StyledTableCell>
            <StyledTableCell>
              {a.status === "Pending" ? <TableRowActions alwaysVisible={false} statusNode={badge} extraActions={<>
                <Button size="icon" variant="secondary" data-ds-size="auto" aria-label={t.approve} title={t.approve} className="h-9 w-9 rounded-full border border-border/60 text-rag-green" onClick={() => onDecide(a, "Approved")}><CheckCircle2 className="h-4 w-4" /></Button>
                <Button size="icon" variant="secondary" data-ds-size="auto" aria-label={t.decline} title={t.decline} className="h-9 w-9 rounded-full border border-border/60 text-rag-red" onClick={() => onDecide(a, "Declined")}><XCircle className="h-4 w-4" /></Button>
              </>} /> : <div className="flex h-9 items-center justify-center">{badge}</div>}
            </StyledTableCell>
          </StyledTableRow>;
        })}
      </StyledTableBody>
    </StyledTable>
    <TablePagination {...pagination} itemLabel={t.items} demoPages={1} />
  </>;
}
