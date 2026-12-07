import { Cell, Pie, PieChart, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { createFileRoute, Link, useNavigate, useBlocker } from "@tanstack/react-router";
import { useState, useMemo, useEffect, useCallback, useRef, Fragment } from "react";
import { PageHeader } from "@/components/PageHeader";
import { PlanChangesTable } from "@/components/PlanChangesTable";
import { ProjectFormPage } from "@/components/project/ProjectFormPage";
import { ProjectCashFlowChart } from "@/components/project/ProjectCashFlowChart";
import { projectCashEvents } from "@/lib/project-cash-flow";
import { EmptyRegion, useEmptyPreview } from "@/lib/empty-preview";

import { RagBadge } from "@/components/RagBadge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollableTabs } from "@/components/ds/ScrollableTabs";
import { RiskRegisterTab, IssuesLogTab } from "@/components/risk/RiskIssues";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableRowActions } from "@/components/TableRowActions";
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Label } from "@/components/ui/label";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronLeft, FileText, MessageSquare, Paperclip, Download, UserPlus, ChevronDown, ChevronRight, ChevronUp, Send, CheckCircle2, XCircle, X, Plus, AlertTriangle, ShieldAlert, Upload, FileUp, Pencil, MoreHorizontal, DeleteAction, ArrowUpRight, Clock, Check, Calendar, ClipboardCheck, Lock, Link2 } from "@/lib/icons";
import type { Rag, Project } from "@/lib/mock-data";
import { findCircularItems, findItemsOutsideProject } from "@/lib/schedule-validation";
import { projects, vendors as vendorList, resources as resourcePool, parseLabelDate, projectDurationDays } from "@/lib/mock-data";
import { useProjects, useNotifications, useRfps, useResourceRequests, useCalendars, useJobRoles, useApprovals, type RfpEntry, type ResourceRequest } from "@/lib/projects-store";
import { FINANCIAL_CATALOG, findFinancialItem, useFinanceLinks } from "@/lib/finance-links";
import { FinancialLinkField } from "@/components/schedule/FinancialLinkField";
import { DEFAULT_COST_CATEGORIES } from "@/lib/org-cost-categories";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useRiskRegister } from "@/lib/risk-store";
import { ApprovalOutcomeBanner } from "@/components/ApprovalOutcome";
import { EmptyState } from "@/components/ds/EmptyState";
import { PageToolbar } from "@/components/ds/PageToolbar";
import { capexOpexGroup } from "@/components/ds/filters";
import { ProjectGantt } from "@/components/ProjectGantt";
import { ActionTrackerTab } from "@/components/actions/ActionTracker";
import { MeetingsTab } from "@/components/actions/Meetings";
import { RecentActivityTab } from "@/components/project/RecentActivityTab";
import { ProjectSchedule, computePlannedProgress, depLag, depLabel, scheduleItemHealth } from "@/components/ProjectSchedule";
import { useOrgRules } from "@/lib/org-rules";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatDateForDisplay, formatDateWithYear } from "@/lib/date-format";
import { logActivity, useLogListChanges } from "@/lib/activity-store";
import {
  useTabBaseline,
  BaselineHeader,
  TabChangeRequestDialog,
  TabApprovalDialog,
  DEFAULT_PROJECT_APPROVERS,
  defaultDiff,
  type TabChange,
} from "@/components/TabBaseline";
void ProjectGantt;

export const Route = createFileRoute("/portfolio/$projectId")({
  component: ProjectDetail,
  validateSearch: (search: Record<string, unknown>): { tab?: string; actionRef?: string; riskTab?: string; stageGates?: number } => ({
    tab: typeof search.tab === "string" ? search.tab : undefined,
    actionRef: typeof search.actionRef === "string" ? search.actionRef : undefined,
    riskTab: typeof search.riskTab === "string" ? search.riskTab : undefined,
    stageGates: search.stageGates === undefined || search.stageGates === null || search.stageGates === "" || Number.isNaN(Number(search.stageGates)) ? undefined : Number(search.stageGates),
  }),
  loader: ({ params }) => {
    const p = projects.find((x) => x.id === params.projectId);
    // The static seed only covers demo projects — anything created at runtime (via the New Project
    // form) lives in the live ProjectsProvider context instead, which loaders can't reach (no hooks).
    // A same-id placeholder lets the component's `liveProjects.find(...) ?? loaderProject` fallback
    // resolve to the real live project on first render, without ever rendering placeholder fields.
    const placeholder: Project = {
      id: params.projectId, code: "", name: "Project", businessLine: "", department: [],
      pm: "", pmAvatar: "", progress: 0, budgetUsed: 0, budgetTotal: 0,
      startDate: "—", endDate: "—", rag: "blue", risks: 0, issues: 0,
      stage: "Initiation", tags: [],
    };
    return { project: p ?? placeholder };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.project.name ?? "Project"} — Nexus PMO` },
      { name: "description", content: `Full project workspace: planning, milestones, RAID, financials, team & status reporting for ${loaderData?.project.name}.` },
      { property: "og:title", content: `${loaderData?.project.name ?? "Project"} — Nexus PMO` },
      { property: "og:description", content: `Full project workspace: planning, milestones, financials, team and status reporting for ${loaderData?.project.name}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const TABS = [
  "Overview", "Project Schedule", "Cost Breakdown", "Revenue Breakdown", "Team", "Risk & Issues", "Action Tracker", "Meetings", "Trips", "Recent Activity", "Status Reports",
];
/** Tabs covered by the baseline — the only ones shown while in Change Plan. */
const FOCUS_TABS = ["Basic info", "Project Schedule", "Cost Breakdown", "Revenue Breakdown"];
const T = {
  en: {
    basicInfo: "Basic info",
    completeStageTitle: "Complete this stage?",
    completeStageDescription: "All remaining checklist items will be checked and saved. This stage will become read-only, and the next stage will unlock if available.",
    cancelCompletion: "Cancel",
    confirmCompletion: "Complete stage",
    addChecklistItem: "Add checklist item",
    editChecklistItem: "Edit checklist item",
    checklistPlaceholder: "Add checklist item…",
    assignChecklistItem: "Assign",
    applyChecklistEdit: "Apply checklist changes",
    cancelChecklistEdit: "Cancel item edit",
    editGateItem: "Edit item",
    deleteGateItem: "Delete item",
    saveChecklistTitle: "Save checklist changes?",
    deletedChecklistDescription: (count: number) => `${count} checklist ${count === 1 ? "item has" : "items have"} been deleted. Save to confirm these deletions and your other changes.`,
    saveChecklist: "Save",
    checklistAssignee: "Assignee",
  },
  ar: {
    basicInfo: "البيانات الأساسية",
    completeStageTitle: "إكمال هذه المرحلة؟",
    completeStageDescription: "سيتم تعليم جميع بنود القائمة المتبقية وحفظها. ستصبح هذه المرحلة للعرض فقط، وستُفتح المرحلة التالية إن وجدت.",
    cancelCompletion: "إلغاء",
    confirmCompletion: "إكمال المرحلة",
    addChecklistItem: "إضافة بند للقائمة",
    editChecklistItem: "تعديل بند القائمة",
    checklistPlaceholder: "إضافة بند للقائمة…",
    assignChecklistItem: "تعيين مسؤول",
    applyChecklistEdit: "تطبيق تعديلات البند",
    cancelChecklistEdit: "إلغاء تعديل البند",
    editGateItem: "تعديل البند",
    deleteGateItem: "حذف البند",
    saveChecklistTitle: "حفظ تغييرات القائمة؟",
    deletedChecklistDescription: (count: number) => `تم حذف ${count} من بنود القائمة. اضغط حفظ لتأكيد الحذف وباقي التغييرات.`,
    saveChecklist: "حفظ",
    checklistAssignee: "المسؤول",
  },
};
/** In-memory plan state per project, so it survives visits to Approvals / Edit project. */
import { PLAN_CACHE } from "@/lib/plan-cache";
import { ProjectTripsTab } from "@/components/ProjectTripsTab";
import { ProjectTeamTab, projectTeam } from "@/components/ProjectTeamTab";
import { seedMilestones, initialCostEntries, initialRevEntries } from "@/lib/plan-seeds";
import { CollapseAllToggle } from "@/components/CollapseAllToggle";
import { useEmployees } from "@/lib/employees-store";
import { EmployeeSingleSelect } from "@/components/actions/EmployeePickers";
import { isEmployeeAvailable, taskDateBlocked } from "@/lib/employee-links";
import { closureIssues, completeGateStage, currentStageIndex, stageComplete, stageUnlocked, editGateChecklistItem, deleteGateChecklistItem, canCompleteSavedGate, type ClosureTask, type ClosureTrip } from "@/lib/stage-gates";
import { EditAction } from "@/lib/icons";
import { Select as BlockSelect, SelectContent as BlockSelectContent, SelectItem as BlockSelectItem, SelectTrigger as BlockSelectTrigger, SelectValue as BlockSelectValue } from "@/components/ui/select";
import { money, toDollarInput, fromDollarInput } from "@/lib/money";

const PLANNING_STAGES = [
  { n: 1, name: "Initiation", state: "done" as const },
  { n: 2, name: "Planning",   state: "active" as const },
  { n: 3, name: "Execution",  state: "todo" as const },
  { n: 4, name: "Monitoring", state: "todo" as const },
  { n: 5, name: "Closure",    state: "todo" as const },
];

const PLANNING_CHECKLIST = [
  { label: "Objectives & scope defined", done: true },
  { label: "Milestone schedule created", done: true },
  { label: "Manpower requirements submitted", done: true },
  { label: "Business trips planned", done: false },
  { label: "Budget plan approved", done: false },
  { label: "Charter approved", done: false },
];

const INITIAL_GATE_DATA: GateStage[] = [
  { name: "Initiation", completed: true, items: [
    { task: "Define project objectives & scope", role: "John Smith", done: true },
    { task: "Identify key stakeholders", role: "John Smith", done: true },
    { task: "Obtain project charter approval", role: "Laila Hassan", done: true },
    { task: "Business case reviewed by sponsor", role: "Laila Hassan", done: true },
    { task: "Project manager formally assigned", role: "Omar Haddad", done: true },
    { task: "High-level timeline agreed", role: "John Smith", done: true },
    { task: "Initial risk register created", role: "Priya Iyer", done: true },
  ]},
  { name: "Planning", completed: false, items: [
    { task: "Develop project management plan", role: "John Smith", done: true },
    { task: "Estimate resources and budget", role: "Priya Iyer", done: true },
    { task: "Risk assessment completed", role: "John Smith", done: false },
    { task: "Procurement plan approved", role: "Omar Haddad", done: false },
    { task: "Communication plan published", role: "Nadia Farouk", done: false },
    { task: "Work breakdown structure baselined", role: "John Smith", done: false },
    { task: "Quality management plan approved", role: "Mei Chen", done: false },
    { task: "Resource requests submitted", role: "Priya Iyer", done: false },
    { task: "Schedule baseline approved", role: "Laila Hassan", done: false },
  ]},
  { name: "Execution", completed: false, items: [
    { task: "Kick-off meeting conducted", role: "John Smith", done: false },
    { task: "All team members onboarded", role: "Nadia Farouk", done: false },
    { task: "First sprint review completed", role: "Mei Chen", done: false },
    { task: "Vendor contracts signed", role: "Omar Haddad", done: false },
    { task: "Development environment ready", role: "Mei Chen", done: false },
    { task: "Change control board established", role: "John Smith", done: false },
    { task: "Mid-point deliverables accepted", role: "Laila Hassan", done: false },
    { task: "Integration testing completed", role: "Mei Chen", done: false },
  ]},
  { name: "Monitoring", completed: false, items: [
    { task: "Weekly status reports submitted", role: "John Smith", done: false },
    { task: "Budget variance within 5%", role: "Priya Iyer", done: false },
    { task: "RAID log up to date", role: "John Smith", done: false },
    { task: "Milestone dates tracked against baseline", role: "John Smith", done: false },
    { task: "Resource utilization reviewed monthly", role: "Nadia Farouk", done: false },
    { task: "Quality audit completed", role: "Mei Chen", done: false },
    { task: "Steering committee review held", role: "Laila Hassan", done: false },
  ]},
  { name: "Closure", completed: false, items: [
    { task: "All deliverables accepted by client / sponsor", role: "Laila Hassan", done: false },
    { task: "Project documentation complete and filed", role: "John Smith", done: false },
    { task: "Lessons learned documented", role: "John Smith", done: false },
    { task: "Final financial report approved", role: "Priya Iyer", done: false },
    { task: "Stakeholder sign-off obtained", role: "Laila Hassan", done: false },
    { task: "All contracts closed and vendors notified", role: "Omar Haddad", done: false },
    { task: "Project archived in system", role: "John Smith", done: false },
  ]},
];

function ProjectDetail() {
  const { project: loaderProject } = Route.useLoaderData();
  const { projects: liveProjects, updateProject, removeProject } = useProjects();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { calendars } = useCalendars();
  const projectCalendar = calendars.find((c) => c.id === (liveProjects.find((p) => p.id === loaderProject.id)?.calendarId ?? loaderProject.calendarId));
  const { addNotification } = useNotifications();
  const { addRfp } = useRfps();
  const { addResourceRequest, resourceRequests } = useResourceRequests();
  const { addApprovalRequest: addProjectApproval, currentUser: approvalUser, approvals: centralApprovals, withdrawApproval } = useApprovals();
  const [pendingCrViewOpen, setPendingCrViewOpen] = useState(false);
  const { jobRoles } = useJobRoles();
  const navigate = useNavigate();
  const project = liveProjects.find((p) => p.id === loaderProject.id) ?? loaderProject;
  const isInternalProject = project.client === "Internal";
  const [reportOpen, setReportOpen] = useState(false);

  /** A project fresh out of the creation form — its tabs show guided empty states instead of demo content. */
  const isNewProject = project.ragNote === "New";
  function clearNewFlag() {
    if (project.ragNote === "New") updateProject(project.id, { ragNote: undefined });
  }
  const { tab: initialTab, actionRef, riskTab, stageGates } = Route.useSearch();
  const [activeTab, setActiveTab] = useState<string>(() => (initialTab && TABS.includes(initialTab) ? initialTab : TABS[0]));
  useEffect(() => {
    if (initialTab && TABS.includes(initialTab)) setActiveTab(initialTab);
  }, [initialTab, actionRef]);
  const [overviewRiskId, setOverviewRiskId] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cached = PLAN_CACHE.get(loaderProject.id) as any;
  
  const [addFirstMilestoneOpen, setAddFirstMilestoneOpen] = useState(false);
  const [teamMembers, setTeamMembers] = useState([
    { n: project.pm, r: "PM", a: 80, p: "Apr–Sep", s: "green" as Rag },
    { n: "Mei Chen", r: "Security Lead", a: 40, p: "May–Aug", s: "green" as Rag },
    { n: "Priya Iyer", r: "Tech Lead", a: 100, p: "Jun–Sep", s: "amber" as Rag },
    { n: "Diego Ortiz", r: "BI Engineer", a: 30, p: "Jul–Aug", s: "blue" as Rag },
  ]);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [reqResourceOpen, setReqResourceOpen] = useState(false);
  const [ctxDialog, setCtxDialog] = useState<
    | { mode: "subtask"; parent: string }
    | { mode: "edit"; name: string }
    | null
  >(null);
  const [projectBaseline, setProjectBaseline] = useState<{
    version: number;
    createdAt: string;
    isLocked: boolean;
    snapshot: Milestone[];
  } | null>(cached?.baseline ?? null);

  // Initialize with sample baseline versions for demo
  const initializeBaselineVersions = (): Array<{
    version: number;
    createdAt: string;
    snapshot: Milestone[];
  }> => {
    const sampleVersions = [
      { version: 1, createdAt: "2025-04-15", daysShift: 0 },
      { version: 2, createdAt: "2025-05-01", daysShift: 16 },
      { version: 3, createdAt: "2025-05-20", daysShift: 35 },
      { version: 4, createdAt: "2025-06-10", daysShift: 56 },
    ];

    // Will be populated after milestones are initialized
    return [];
  };

  const [projectBaselineVersions, setProjectBaselineVersions] = useState<Array<{
    version: number;
    createdAt: string;
    snapshot: Milestone[];
    financials?: FinancialPlan;
  }>>(cached?.versions ?? []);
  // Cost & revenue plans are part of the project baseline, alongside the schedule.
  const [costEntries, setCostEntries] = useState<CostEntry[]>(() => cached?.costEntries ?? initialCostEntries(isNewProject));
  const [revEntries, setRevEntries] = useState<RevEntry[]>(() => cached?.revEntries ?? initialRevEntries(project, isNewProject));
  const [editFinSnapshot, setEditFinSnapshot] = useState<FinancialPlan | null>(cached?.editFinSnapshot ?? null);
  /* Save-baseline reconciliations: Project budget ↔ planned cost total and
   * Project revenue ↔ planned revenue total are both validated in the same
   * step, so every mismatch is surfaced together instead of one at a time. */
  const [baselineValidationOpen, setBaselineValidationOpen] = useState(false);
  const [validationIssues, setValidationIssues] = useState<Array<{ key: "schedule" | "budget" | "revenue" | "changes" | "circular" | "dates"; title: string; project: number; plan: number; diff: number; items?: string[] }>>([]);
  const [milestones, setMilestones] = useState<Milestone[]>(() => cached?.milestones ?? (isNewProject ? [] : seedMilestones(project)));
  const baselineIssues = useMemo(() => {
    const issues: Array<{ key: "schedule" | "budget" | "revenue" | "circular" | "dates"; title: string; project: number; plan: number; diff: number; items?: string[] }> = [];
    const EPS = 0.0001;
    if (milestones.length === 0) {
      issues.push({ key: "schedule", title: "The project schedule has no items yet", project: 0, plan: 0, diff: 0 });
    }
    const loop = findCircularItems(milestones as any);
    if (loop.length) issues.push({ key: "circular", title: "Schedule has circular dependencies", project: 0, plan: 0, diff: 0, items: loop });
    const outside = findItemsOutsideProject(milestones, project.startDate, project.endDate);
    if (outside.length) issues.push({ key: "dates", title: "Some items fall outside the project's start and end dates", project: 0, plan: 0, diff: 0, items: outside });
    const planCostTotal = costEntries.reduce((s, e) => s + e.b, 0);
    if (Math.abs(project.budgetTotal - planCostTotal) > EPS) {
      issues.push({
        key: "budget",
        title: "Project budget doesn't equal the planned cost total",
        project: project.budgetTotal,
        plan: planCostTotal,
        diff: Math.abs(project.budgetTotal - planCostTotal),
      });
    }
    if (!isInternalProject) {
      const expected = project.expectedRevenue ?? 0;
      const planRevTotal = revEntries.reduce((s, e) => s + e.plan, 0);
      if (Math.abs(expected - planRevTotal) > EPS) {
        issues.push({
          key: "revenue",
          title: "Project revenue doesn't equal the planned revenue total",
          project: expected,
          plan: planRevTotal,
          diff: Math.abs(expected - planRevTotal),
        });
      }
    }
    return issues;
  }, [milestones, costEntries, revEntries, isInternalProject, project.budgetTotal, project.expectedRevenue, project.startDate, project.endDate]);
  const [reports, setReports] = useState<StatusReport[]>(() => isNewProject ? [] : [
    { week: 18, by: project.pm, when: "3 days ago", rag: project.rag, text: "Integration layer testing delayed by 1 week. Fallback plan in review with IT Director. No impact on go-live yet." },
    { week: 17, by: project.pm, when: "10 days ago", rag: "amber", text: "Vendor SOW reviewed. Two open RAID items remain; mitigations scheduled this sprint." },
    { week: 16, by: project.pm, when: "17 days ago", rag: "green", text: "Discovery completed and signed off. Build phase 1 kicked off on plan." },
  ]);
  const [planningProgressOpen, setPlanningProgressOpen] = useState(false);
  const [progressInitial, setProgressInitial] = useState<string | undefined>(undefined);
  const [progressScope, setProgressScope] = useState<string | undefined>(undefined);
  // Stage gates open as a full page inside this route so the in-memory checklist state is shared with the overview.
  const openStageGates = (idx?: number) => {
    void navigate({ to: "/portfolio/$projectId", params: { projectId: project.id }, search: (prev) => ({ ...prev, stageGates: idx ?? currentStageIndex(gateData) }) });
  };
  const closeStageGates = () => {
    void navigate({ to: "/portfolio/$projectId", params: { projectId: project.id }, search: (prev) => ({ ...prev, stageGates: undefined }) });
  };
  const [dependencyOpen, setDependencyOpen] = useState(false);
  const [createDependencyOpen, setCreateDependencyOpen] = useState(false);
  const [selectedItemForDep, setSelectedItemForDep] = useState<string | undefined>(undefined);
  const [finLinkItem, setFinLinkItem] = useState<string | undefined>(undefined);
  const [gateData, setGateData] = useState<GateStage[]>(() =>
    // Demo: ERP System Upgrade starts at Closure so the unresolved-items check can be shown.
    project.name === "ERP System Upgrade"
      ? INITIAL_GATE_DATA.map((g, i) => (i < INITIAL_GATE_DATA.length - 1 ? { ...g, completed: true, items: g.items.map((it) => ({ ...it, done: true })) } : g))
      : INITIAL_GATE_DATA);
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>(cached?.changeRequests ?? []);
  const [crApprovalDialogOpen, setCrApprovalDialogOpen] = useState(false);
  const [selectedCrForApproval, setSelectedCrForApproval] = useState<string | undefined>(undefined);
  const [selectedBaselineVersion, setSelectedBaselineVersion] = useState<string>("latest");
  const [planEditMode, setPlanEditMode] = useState<"view" | "editing" | "pending">(cached?.planEditMode ?? "view");
  /** Reviewed change request awaiting the "Save a new baseline?" confirmation before it is sent for approval. */
  const [pendingCrConfirm, setPendingCrConfirm] = useState<ChangeRequest | null>(null);
  const isViewingCurrent = selectedBaselineVersion === "latest";
  const isBaselineLocked = project.baselineLocked === true;
  /** Completing Closure (cleanly or "anyway") closes the project and freezes every plan edit. */
  const projectClosed = gateData.length > 0 && stageComplete(gateData[gateData.length - 1]);
  const isEditingAllowed = !projectClosed && isViewingCurrent && (!isBaselineLocked || planEditMode === "editing");
  /** Financial plan of the version picked in the header; null = live plan. */
  const viewedFin = isViewingCurrent ? null : (projectBaselineVersions.find((v) => `v${v.version}` === selectedBaselineVersion)?.financials ?? null);
  // Cross-tab navigation: clicking a milestone-linked cost/revenue row jumps to
  // the Project Schedule tab and flashes that milestone row in the WBS.
  const [scheduleHighlight, setScheduleHighlight] = useState<string | null>(null);
  const { employees: allEmployees, updateEmployee: updateEmp } = useEmployees();
  /** Finished task whose assignee was deactivated: dates stay locked until the person is restored or replaced. */
  const [dateBlock, setDateBlock] = useState<{ task: string; assignee: string } | null>(null);
  const [replacement, setReplacement] = useState("");
  useLogListChanges(milestones, { project: project.name, kind: "Schedule", by: approvalUser.name, ref: "WBS", key: (m) => m.name, label: (m) => m.name, noun: "Schedule item" });
  useLogListChanges(changeRequests, { project: project.name, kind: "Schedule", by: approvalUser.name, ref: "Change", key: (c) => String((c as { id?: string }).id ?? JSON.stringify(c)), label: (c) => String((c as { title?: string }).title ?? "Change request"), noun: "Change request" });
  const goToMilestone = useCallback(
    (name: string) => {
      if (!milestones.some((m) => m.kind === "Milestone" && m.name === name)) return;
      setActiveTab("Project Schedule");
      setScheduleHighlight(name);
    },
    [milestones],
  );
  const [cancelEditDialogOpen, setCancelEditDialogOpen] = useState(false);
  const [editBaselineSnapshot, setEditBaselineSnapshot] = useState<Milestone[] | null>(cached?.editBaselineSnapshot ?? null);
  const [editInfoSnapshot, setEditInfoSnapshot] = useState<Project | null>((cached as any)?.editInfoSnapshot ?? null);
  const infoChanges = useMemo(() => (editInfoSnapshot ? diffProjectInfo(editInfoSnapshot, project) : []), [editInfoSnapshot, project]);
  const [compareVersionOpen, setCompareVersionOpen] = useState(false);

  // Demo version authors (in a real app, comes from CR history)
  const versionAuthors: Record<number, string> = {
    1: "Sara Al-Rashid",
    2: "Mei Chen",
    3: "Sara Al-Rashid",
    4: "John Smith",
  };

  const planChangeCount = useMemo(() => {
    if (!editBaselineSnapshot) return 0;
    const baseByName = new Map(editBaselineSnapshot.map((m) => [m.name, m]));
    const curByName = new Map(milestones.map((m) => [m.name, m]));
    const fields: Array<keyof Milestone> = [
      "name", "kind", "startDate", "endDate", "owner", "assignee", "dep",
      "rag", "milestoneType", "lagDays", "durationValue", "durationUnit",
      "isParallel", "weightScore", "parent", "requiresApproval",
      "roles", "approvers", "payment",
    ];
    let count = 0;
    for (const cur of milestones) {
      const base = baseByName.get(cur.name);
      if (!base) { count++; continue; }
      for (const f of fields) {
        const a = (base as any)[f];
        const b = (cur as any)[f];
        if (JSON.stringify(a ?? null) !== JSON.stringify(b ?? null)) count++;
      }
    }
    for (const b of editBaselineSnapshot) if (!curByName.has(b.name)) count++;
    if (editFinSnapshot) count += diffFinancialPlan(editFinSnapshot, { cost: costEntries, rev: revEntries }).length;
    return count + infoChanges.length;
  }, [editBaselineSnapshot, milestones, editFinSnapshot, costEntries, revEntries, infoChanges]);

  const hasPlanChanges = useMemo(() => {
    if (!editBaselineSnapshot) return false;
    const baseByName = new Map(editBaselineSnapshot.map((m) => [m.name, m]));
    const curByName = new Map(milestones.map((m) => [m.name, m]));
    const fields: Array<keyof Milestone> = [
      "name", "kind", "startDate", "endDate", "owner", "assignee", "dep",
      "rag", "milestoneType", "lagDays", "durationValue", "durationUnit",
      "isParallel", "weightScore", "parent", "requiresApproval",
      "roles", "approvers", "payment",
    ];
    for (const cur of milestones) {
      const base = baseByName.get(cur.name);
      if (!base) return true;
      for (const f of fields) {
        const a = (base as any)[f];
        const b = (cur as any)[f];
        if (JSON.stringify(a ?? null) !== JSON.stringify(b ?? null)) return true;
      }
    }
    for (const b of editBaselineSnapshot) if (!curByName.has(b.name)) return true;
    if (editFinSnapshot && diffFinancialPlan(editFinSnapshot, { cost: costEntries, rev: revEntries }).length > 0) return true;
    return infoChanges.length > 0;
  }, [editBaselineSnapshot, milestones, editFinSnapshot, costEntries, revEntries, infoChanges]);

  function enterEditMode() {
    setEditBaselineSnapshot(milestones.map((m) => ({ ...m })));
    setEditFinSnapshot({ cost: costEntries.map((e) => ({ ...e })), rev: revEntries.map((e) => ({ ...e })) });
    setEditInfoSnapshot({ ...project });
    setPlanEditMode("editing");
    // Stay put when the PM is already on one of the baselined tabs; otherwise land on Basic info.
    // Updater form so the keyboard shortcut (registered once) reads the live tab.
    setActiveTab((cur) => (FOCUS_TABS.includes(cur) ? cur : "Basic info"));
  }

  /** Change Plan focus mode: only the baselined tabs stay visible. */
  const focusMode = isBaselineLocked && isViewingCurrent && planEditMode === "editing";
  // Leaving the page mid-edit asks first; the basic-info edit page is part of the flow.
  const blocker = useBlocker({
    shouldBlockFn: ({ next }) => focusMode && !next.pathname.endsWith("/edit"),
    withResolver: true,
    enableBeforeUnload: false,
  });

  // Keep the plan state alive while the PM visits Approvals or Edit project.
  useEffect(() => {
    PLAN_CACHE.set(project.id, { milestones, costEntries, revEntries, versions: projectBaselineVersions, baseline: projectBaseline, changeRequests, planEditMode, editBaselineSnapshot, editFinSnapshot, editInfoSnapshot } as any);
  }, [project.id, milestones, costEntries, revEntries, projectBaselineVersions, projectBaseline, changeRequests, planEditMode, editBaselineSnapshot, editFinSnapshot, editInfoSnapshot]);

  function requestExitEditMode() {
    if (hasPlanChanges) {
      setCancelEditDialogOpen(true);
    } else {
      setEditBaselineSnapshot(null);
      setEditFinSnapshot(null);
      setEditInfoSnapshot(null);
      setPlanEditMode("view");
    }
  }

  function discardAndExit() {
    if (editBaselineSnapshot) {
      setMilestones(editBaselineSnapshot.map((m) => ({ ...m })));
    }
    if (editFinSnapshot) {
      // Restore planned fields only; actuals logged meanwhile are kept.
      const actualsByCost = new Map(costEntries.map((e) => [`${e.c}|${e.desc ?? ""}`, e]));
      const actualsByRev = new Map(revEntries.map((e) => [`${e.ms}|${e.evt}`, e]));
      setCostEntries(editFinSnapshot.cost.map((e) => { const cur = actualsByCost.get(`${e.c}|${e.desc ?? ""}`); return cur ? { ...e, a: cur.a, actuals: cur.actuals } : e; }));
      setRevEntries(editFinSnapshot.rev.map((e) => { const cur = actualsByRev.get(`${e.ms}|${e.evt}`); return cur ? { ...e, act: cur.act, actuals: cur.actuals, s: cur.s, sl: cur.sl } : e; }));
    }
    if (editInfoSnapshot && infoChanges.length > 0) {
      const { id: _id, ...rest } = editInfoSnapshot;
      updateProject(project.id, rest);
    }
    setEditInfoSnapshot(null);
    setEditFinSnapshot(null);
    setEditBaselineSnapshot(null);
    setCancelEditDialogOpen(false);
    setPlanEditMode("view");
  }

  // Keyboard shortcuts for Change Plan mode (E / Esc / Cmd+S)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return;
      if (!isViewingCurrent || !isBaselineLocked) return;
      // Cmd/Ctrl + S — submit change request
      if ((e.metaKey || e.ctrlKey) && (e.key === "s" || e.key === "S")) {
        if (planEditMode === "editing" && hasPlanChanges) {
          e.preventDefault();
          requestSaveBaselineChange();
        }
        return;
      }
      // Esc — cancel edit
      if (e.key === "Escape" && planEditMode === "editing") {
        e.preventDefault();
        requestExitEditMode();
        return;
      }
      // E — enter change plan mode
      if ((e.key === "e" || e.key === "E") && planEditMode === "view") {
        e.preventDefault();
        enterEditMode();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planEditMode, isViewingCurrent, isBaselineLocked, hasPlanChanges]);

  // ── Reflect central Approvals Inbox decisions back onto this project ────────

  // 1) Milestone gates: approve → milestone completed (100%) & gate closed.
  useEffect(() => {
    const decisions: Array<{ name: string; status: "approved" | "rejected" }> = [];
    for (const m of milestones) {
      if (m.kind !== "Milestone" || !m.requiresApproval) continue;
      if (m.approvalStatus === "approved" || m.approvalStatus === "rejected") continue;
      const central = centralApprovals.find(
        (a) => a.type === "milestone-gate" && a.projectId === project.id && a.ref === m.name,
      );
      if (!central || central.status === "pending") continue;
      decisions.push({ name: m.name, status: central.status });
    }
    if (!decisions.length) return;
    setMilestones((prev) => {
      let next = prev.map((m) => {
        const d = decisions.find((x) => x.name === m.name);
        if (!d) return m;
        return d.status === "approved"
          ? { ...m, approvalStatus: "approved" as const, progress: 100 }
          : { ...m, approvalStatus: "rejected" as const };
      });
      for (const d of decisions) if (d.status === "approved") next = completeMilestoneSubtree(next, d.name);
      return next;
    });
    for (const d of decisions) {
      if (d.status === "approved") toast.success(`✅ ${d.name} approved — milestone completed (100%)`);
      else toast.error(`${d.name} approval rejected`);
    }
  }, [centralApprovals, milestones, project.id]);

  // 2) Schedule change requests: approve → new baseline version created.
  useEffect(() => {
    const pending = changeRequests.filter((cr) => cr.status === "pending" && cr.approvalId);
    if (!pending.length) return;
    for (const cr of pending) {
      const central = centralApprovals.find((a) => a.id === cr.approvalId);
      if (!central || central.status === "pending") continue;
      const reason = central.approvers.find((a) => a.comment)?.comment;
      if (central.status === "approved") {
        setChangeRequests((prev) =>
          prev.map((c) =>
            c.id === cr.id
              ? { ...c, status: "approved" as const, approvedAt: new Date().toISOString().split("T")[0], approvedBy: central.approvers.map((a) => a.name).join(", "), approvalReason: reason }
              : c,
          ),
        );
        // The user already confirmed when sending — approval activates the new baseline.
        activateBaseline(milestones.map((m) => ({ ...m })), { cost: costEntries.map((e) => ({ ...e })), rev: revEntries.map((e) => ({ ...e })) });
      } else {
        setChangeRequests((prev) =>
          prev.map((c) =>
            c.id === cr.id
              ? { ...c, status: "rejected" as const, rejectedAt: new Date().toISOString().split("T")[0], rejectionReason: reason }
              : c,
          ),
        );
        setPlanEditMode("view");
        toast.error(`Change Request ${cr.id} rejected${reason ? ` — ${reason}` : ""}`);
      }
    }
  }, [centralApprovals, changeRequests, milestones, costEntries, revEntries]);

  // Initialize sample baseline versions on component mount
  useEffect(() => {
    if (isBaselineLocked && projectBaselineVersions.length === 0 && milestones.length > 0) {
      const versions = [
        {
          version: 1,
          createdAt: "2025-04-15",
          snapshot: milestones.map((m) => ({
            ...m,
            progress: m.kind === "Milestone" ? 0 : m.name.includes("Discovery") ? 100 : 0,
          })),
        },
        {
          version: 2,
          createdAt: "2025-05-01",
          snapshot: milestones.map((m) => ({
            ...m,
            progress:
              m.kind === "Milestone" ? 0 :
              m.name.includes("Discovery") ? 100 :
              m.name.includes("Design") ? 50 : 0,
          })),
        },
        {
          version: 3,
          createdAt: "2025-05-20",
          snapshot: milestones.map((m) => ({
            ...m,
            progress:
              m.kind === "Milestone" ? 0 :
              m.name.includes("Discovery") ? 100 :
              m.name.includes("Design") ? 100 :
              m.name.includes("Build") ? 30 : 0,
          })),
        },
        {
          version: 4,
          createdAt: "2025-06-10",
          snapshot: milestones.map((m) => ({
            ...m,
            progress:
              m.kind === "Milestone" ? 0 :
              m.name.includes("Discovery") ? 100 :
              m.name.includes("Design") ? 100 :
              m.name.includes("Build") ? 60 :
              m.name.includes("Testing") ? 10 : 0,
          })),
        },
      ];
      const curFin: FinancialPlan = { cost: costEntries, rev: revEntries };
      const factors = [0.8, 0.88, 0.94, 1];
      setProjectBaselineVersions(versions.map((v, i) => ({
        ...v,
        financials: i === 3 ? { cost: curFin.cost.map((e) => ({ ...e })), rev: curFin.rev.map((e) => ({ ...e })) } : demoFinancialVersion(curFin, factors[i], i < 2),
      })));
      setProjectBaseline({
        version: 4,
        createdAt: "2025-06-10",
        isLocked: true,
        snapshot: versions[3].snapshot,
      });
    }
  }, [isBaselineLocked, milestones, projectBaselineVersions.length]);

  function activateBaseline(snapshot: Milestone[], financials: FinancialPlan) {
    const createdAt = new Date().toISOString().split("T")[0];
    const version = projectBaselineVersions.length + 1;
    setProjectBaselineVersions((prev) => [...prev, { version, createdAt, snapshot, financials }]);
    setProjectBaseline((prev) => (prev ? { version, createdAt, isLocked: true, snapshot } : prev));
    setSelectedBaselineVersion("latest");
    setPlanEditMode("view");
    toast.success(`The changes you requested were approved. You are now on Version ${version}.`, { title: "Change Plan approved" });
  }

  function submitBaselineChange(cr: ChangeRequest) {
    setPendingCrConfirm(null);
    setPlanEditMode("pending");
    setEditBaselineSnapshot(null);
    setEditFinSnapshot(null);
    setEditInfoSnapshot(null);
    setMilestones((prev) => prev.map((m) => (m.depDateShift ? { ...m, depDateShift: undefined } : m)));
    const approvalId = addProjectApproval({
      type: "change-request",
      projectId: project.id,
      projectName: project.name,
      ref: cr.id,
      title: `Baseline change request ${cr.id} — Project plan`,
      requestedBy: approvalUser.name,
      summary: cr.changes.map((c) => ({ label: c.field, before: c.oldValue, after: c.newValue })),
      approvers: DEFAULT_PROJECT_APPROVERS.map((a) => ({
        id: a.id.startsWith("u-") ? a.id : `u-${a.id}`,
        name: a.name,
        role: a.role ?? "Approver",
        decision: "pending" as const,
      })),
    });
    setChangeRequests((prev) => [...prev, { ...cr, approvalId }]);
    toast.success(`New baseline sent for approval — track it in the Change Requests module`);
  }

  const pendingCr = changeRequests.find((cr) => cr.status === "pending" && cr.approvalId);

  /** Withdraw cancels the approval and reopens Change Plan with the same edits as a draft. */
  function withdrawPendingChange() {
    if (!pendingCr) return;
    if (pendingCr.approvalId) withdrawApproval(pendingCr.approvalId);
    setChangeRequests((prev) => prev.map((c) => (c.id === pendingCr.id ? { ...c, status: "withdrawn" as const } : c)));
    const latest = projectBaselineVersions[projectBaselineVersions.length - 1];
    setEditBaselineSnapshot(((latest?.snapshot as Milestone[] | undefined) ?? milestones).map((m) => ({ ...m })));
    const fin = latest?.financials ?? { cost: costEntries, rev: revEntries };
    setEditFinSnapshot({ cost: fin.cost.map((e) => ({ ...e })), rev: fin.rev.map((e) => ({ ...e })) });
    // Restore the pre-request basic info as the comparison point so info edits stay in the draft.
    const infoRows = (pendingCr.changes ?? []).filter((c) => c.field.startsWith("Info · "));
    if (infoRows.length) {
      const base: Project = { ...project };
      const map: Record<string, keyof Project> = { Name: "name", Code: "code", "Business line": "businessLine", "Project manager": "pm", Client: "client", Stage: "stage" };
      for (const r of infoRows) { const k = map[r.field.slice(r.field.lastIndexOf(" · ") + 3)]; if (k) (base as any)[k] = r.oldValue === "—" ? undefined : r.oldValue; }
      setEditInfoSnapshot(base);
    } else setEditInfoSnapshot({ ...project });
    setPlanEditMode("editing");
    setPendingCrViewOpen(false);
    if (!FOCUS_TABS.includes(activeTab)) setActiveTab("Project Schedule");
    logActivity({ project: project.name, kind: "Baseline", title: "Change request withdrawn", text: `${pendingCr.id} withdrawn — edits kept as a draft`, by: approvalUser.name });
    toast.success("Request withdrawn — your changes are back in Change Plan as a draft");
  }

  function saveProjectBaseline() {
    const snapshot = computeDerivedSchedule(milestones, resourceRequests).map((item) => ({ ...item }));
    const createdAt = new Date().toISOString().split("T")[0];
    const financials: FinancialPlan = { cost: costEntries.map((e) => ({ ...e })), rev: revEntries.map((e) => ({ ...e })) };
    const firstVersion = { version: 1, createdAt, snapshot, financials };
    setProjectBaseline({ ...firstVersion, isLocked: true });
    setProjectBaselineVersions([firstVersion]);
    setSelectedBaselineVersion("latest");
    setPlanEditMode("view");
    updateProject(project.id, { baselineLocked: true, ragNote: undefined });
    logActivity({ project: project.name, kind: "Baseline", title: "Project baseline", text: "Baseline saved and plan locked", by: project.pm });
    toast.success("Project baseline saved — Schedule and Financials are now locked");
  }

  /** Gated Save baseline (unlocked projects): reconciles both totals first. */
  function requestSaveBaseline() {
    if (baselineIssues.length > 0) { setValidationIssues(baselineIssues); setBaselineValidationOpen(true); return; }
    saveProjectBaseline();
  }

  /** Builds the change request from the plan edits — the detail lives in Change Requests, not in a pre-save review. */
  function buildBaselineChangeRequest(): ChangeRequest {
    const changes = computeBaselineChanges(
      projectBaselineVersions[projectBaselineVersions.length - 1]?.snapshot as Milestone[] | undefined,
      milestones,
      [...infoChanges, ...(editFinSnapshot ? diffFinancialPlan(editFinSnapshot, { cost: costEntries, rev: revEntries }) : [])],
    );
    const crId = `CR-${String(Date.now()).slice(-6)}`;
    return {
      id: crId,
      summary: `${changes.length} change${changes.length === 1 ? "" : "s"} to the project plan`,
      changes: changes.map((c) => ({ field: `${c.item} · ${c.field}`, oldValue: c.oldValue, newValue: c.newValue })),
      reason: "—",
      submittedBy: "Current User",
      createdAt: new Date().toISOString().split("T")[0],
      status: "pending",
    };
  }

  /** Gated Save baseline (Change Plan): reconciles both totals, then asks for confirmation. */
  function requestSaveBaselineChange() {
    const issues = planChangeCount === 0
      ? [{ key: "changes" as const, title: "No changes were made to the plan yet", project: 0, plan: 0, diff: 0 }, ...baselineIssues]
      : baselineIssues;
    if (issues.length > 0) { setValidationIssues(issues); setBaselineValidationOpen(true); return; }
    setPendingCrConfirm(buildBaselineChangeRequest());
  }

  // Publish this project's financial links so a linked item is excluded from
  // every other dropdown in the system (one item = one WBS element).
  const { setProjectLinks } = useFinanceLinks();
  useEffect(() => {
    const links: { itemId: string; wbsItem: string }[] = [];
    for (const m of milestones) {
      if (m.payment?.packageId) links.push({ itemId: m.payment.packageId, wbsItem: m.name });
      for (const ex of m.extraPayments ?? []) if (ex.packageId) links.push({ itemId: ex.packageId, wbsItem: m.name });
    }
    setProjectLinks(project.name, links);
  }, [milestones, project.name, setProjectLinks]);

  const currentStage = PLANNING_STAGES.find((s) => s.state === "active") ?? PLANNING_STAGES[0];
  const planningDone = PLANNING_CHECKLIST.filter((c) => c.done).length;
  const durationDays = projectDurationDays(project);
  const scheduleSummary = (() => {
    const derived = computeDerivedSchedule(milestones, resourceRequests);
    const leaves = derived.filter((item) => item.kind === "Task" && !derived.some((child) => child.parent === item.name));
    let totalWeight = 0;
    let weightedActual = 0;
    let weightedPlanned = 0;
    for (const task of leaves) {
      const weight = Math.max(0, task.weightScore ?? 1);
      totalWeight += weight;
      weightedActual += weight * (task.progress ?? 0);
      weightedPlanned += weight * computePlannedProgress(task.startDate, task.endDate);
    }
    return {
      actual: totalWeight ? Math.round(weightedActual / totalWeight) : project.progress,
      planned: totalWeight ? Math.round(weightedPlanned / totalWeight) : project.progress,
    };
  })();
  const budgetUsedPct = project.budgetTotal > 0
    ? Math.min(100, Math.round((project.budgetUsed / project.budgetTotal) * 100))
    : 0;
  const pendingApprovalCount = centralApprovals.filter(
    (approval) => approval.projectId === project.id && approval.status === "pending",
  ).length;
  /** Project-level plan version + Change Plan controls, shown in the project header. */
  const planVersionControls = isBaselineLocked ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {isViewingCurrent && planEditMode === "editing" && planChangeCount > 0 && (
                <Badge variant="outline" className="h-7 gap-1.5 border-rag-amber/40 bg-rag-amber/10 px-2.5 text-[11px] font-medium text-rag-amber">
                  <Clock className="h-3.5 w-3.5" />
                  {planChangeCount} pending
                </Badge>
              )}
              {isViewingCurrent && planEditMode === "pending" && (
                <button type="button" onClick={() => setPendingCrViewOpen(true)} className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Badge variant="outline" className="h-7 cursor-pointer gap-1.5 border-rag-blue/40 bg-rag-blue/10 px-2.5 text-[11px] font-medium text-rag-blue hover:bg-rag-blue/20">
                    <Clock className="h-3.5 w-3.5" />
                    Waiting for Approval
                  </Badge>
                </button>
              )}
              <Select value={selectedBaselineVersion} onValueChange={(v) => {
                setSelectedBaselineVersion(v);
                setPlanEditMode("view");
                setEditBaselineSnapshot(null);
                setEditFinSnapshot(null);
              }}>
                <SelectTrigger className="h-9 w-56 text-xs">
                  <span className="truncate">
                    {selectedBaselineVersion === "latest"
                      ? `Latest (v${projectBaselineVersions.length})`
                      : selectedBaselineVersion}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">
                    <div className="flex flex-col leading-tight">
                      <span>Latest (v{projectBaselineVersions.length})</span>
                      <span className="text-[10px] text-muted-foreground">
                        {formatDateWithYear(projectBaselineVersions[projectBaselineVersions.length - 1]?.createdAt)}
                        {" · by "}
                        {versionAuthors[projectBaselineVersions.length] ?? "—"}
                      </span>
                    </div>
                  </SelectItem>
                  {projectBaselineVersions.slice(0, -1).map((v) => (
                    <SelectItem key={v.version} value={`v${v.version}`}>
                      <div className="flex flex-col leading-tight">
                        <span>v{v.version}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatDateWithYear(v.createdAt)} · by {versionAuthors[v.version] ?? "—"}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isViewingCurrent && planEditMode === "editing" && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={requestSaveBaselineChange}
                    className="h-8 text-xs"
                  >
                    Save baseline
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={requestExitEditMode}
                    className="h-8 text-xs text-muted-foreground"
                  >
                    Cancel
                  </Button>
                </>
              )}
              {!isViewingCurrent && (
                <>
                  <Badge variant="outline" className="text-xs text-muted-foreground">📖 View Only</Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCompareVersionOpen(true)}
                    className="h-8 text-xs"
                  >
                    Compare with Current
                  </Button>
                </>
              )}
            </div>
  ) : null;
  // Rendered beside (not instead of) the detail tree: the detail JSX calls hooks inline, so it must keep rendering.
  const projectTrips: ClosureTrip[] = (() => {
    const groups = new Map<string, ClosureTrip>();
    allEmployees.forEach((e) => e.trips.filter((t) => t.project === project.name).forEach((t) => {
      const key = t.groupId ?? t.id;
      if (!groups.has(key)) groups.set(key, { key, city: t.city, country: t.country, from: t.from, until: t.until });
    }));
    return [...groups.values()].sort((a, b) => a.from.localeCompare(b.from));
  })();
  const stageGatesStart = stageGates === undefined ? undefined : Math.min(Math.max(Number(stageGates) || 0, 0), Math.max(gateData.length - 1, 0));
  const stageGatesView = stageGatesStart === undefined ? null : (
      <StageGatesPage
        projectName={project.name}
        onExit={closeStageGates}
        gateData={gateData}
        setGateData={setGateData}
        initialStage={stageGatesStart}
        readOnly={planEditMode === "editing"}
        tasks={milestones}
        trips={projectTrips}
      />
  );
  return (
    <>
    {stageGatesView}
    <div hidden={stageGatesView !== null}>
      <div className="mb-2">
        {focusMode ? (
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-breadcrumb-muted">
            <Link to="/portfolio" className="transition-colors hover:text-breadcrumb-hover">Portfolio</Link>
            <ChevronRight className="h-3.5 w-3.5 opacity-60 rtl:rotate-180" aria-hidden />
            <button type="button" onClick={requestExitEditMode} className="transition-colors hover:text-breadcrumb-hover">{project.name}</button>
            <ChevronRight className="h-3.5 w-3.5 opacity-60 rtl:rotate-180" aria-hidden />
            <span className="text-breadcrumb-current">Change Plan</span>
          </nav>
        ) : (
          <Link to="/portfolio" className="inline-flex items-center text-sm text-breadcrumb-current transition-colors hover:text-breadcrumb-hover">
            <ChevronLeft className="mr-1 h-3 w-3" />Back to Portfolio
          </Link>
        )}
      </div>
      <PageHeader
        title="Project Details"
        current={focusMode ? "Change Plan" : "Project Details"}
        actions={(() => {
          /**
           * Deletion rules: only administrative roles may delete, and never once
           * the project carries ANY recorded actual — schedule progress on a
           * task, reported project progress, or spend.
           */
          const ADMIN_ROLES = ["Director", "PMO Lead", "Portfolio Director", "Administrator", "System Admin"];
          const isAdmin =
            ADMIN_ROLES.some((r) => r.toLowerCase() === approvalUser.role.toLowerCase()) ||
            approvalUser.department === "PMO";
          const scheduleActuals = milestones.some((m) => (m.progress ?? 0) > 0);
          const hasActuals = project.progress > 0 || project.budgetUsed > 0 || scheduleActuals;
          const blockReason = !isAdmin
            ? `Deleting a project is restricted to administrators (you are signed in as ${approvalUser.role}).`
            : hasActuals
              ? "This project already has recorded actual progress or cost. It can no longer be deleted — close or cancel it instead."
              : null;
          return (
          <div className="flex items-center gap-2">
            {planVersionControls}
            {!focusMode && <Button size="sm" variant="primary" onClick={() => setReportOpen(true)}>Submit status</Button>}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Project actions"
                  className="h-9 w-9 rounded-lg border-border"
                >
                  <MoreHorizontal size={16} className="rotate-90" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {!isBaselineLocked && (
                  <>
                    <DropdownMenuItem onClick={() => navigate({ to: "/portfolio/$projectId/edit", params: { projectId: project.id } })}>
                      <Pencil size={14} className="mr-2" />Edit Basic Info
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={requestSaveBaseline}>
                      <Lock size={14} className="mr-2" />Save Baseline
                    </DropdownMenuItem>
                  </>
                )}
                {isBaselineLocked && isViewingCurrent && planEditMode === "view" && (
                  <DropdownMenuItem onClick={enterEditMode}>
                    <Pencil size={14} className="mr-2" />Change Plan
                  </DropdownMenuItem>
                )}
                {isBaselineLocked && isViewingCurrent && planEditMode === "editing" && (
                  <>
                    <DropdownMenuItem onClick={() => setActiveTab("Basic info")}>
                      <Pencil size={14} className="mr-2" />Edit project
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={requestSaveBaselineChange}>
                      <Lock size={14} className="mr-2" />Save baseline
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={requestExitEditMode}>
                      <Pencil size={14} className="mr-2" />Exit Change Plan
                    </DropdownMenuItem>
                  </>
                )}
                {isBaselineLocked && isViewingCurrent && planEditMode === "pending" && (
                  <DropdownMenuItem disabled>
                    <Pencil size={14} className="mr-2" />Change Plan — Waiting For Approval
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  disabled={isBaselineLocked}
                  className={isBaselineLocked || blockReason ? "text-muted-foreground" : "text-rag-red focus:text-rag-red"}
                  title={isBaselineLocked ? "A baselined project cannot be deleted." : blockReason ?? undefined}
                  onClick={() => { if (isBaselineLocked) return; if (blockReason) { toast.error(blockReason); return; } setDeleteOpen(true); }}
                >
                  <DeleteAction size={14} className="mr-2" />Delete Project
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <ConfirmDialog
              open={deleteOpen}
              onOpenChange={setDeleteOpen}
              tone="danger"
              title={`Delete “${project.name}”?`}
              description="This project will be removed from the portfolio. This action cannot be undone."
              cancelLabel="Cancel"
              confirmLabel="Delete"
              onConfirm={() => {
                if (blockReason) { toast.error(blockReason); return; }
                removeProject(project.id);
                toast.done("Project", "deleted");
                navigate({ to: "/portfolio" });
              }}
            />
          </div>
          );
        })()}

      />

      {!focusMode && <section className="mb-5 rounded-lg bg-card p-5" aria-label="Project overview information">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold text-foreground">{project.name}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
              {project.client && (
                <span className="inline-flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/20 text-[10px] font-semibold text-accent">
                    {project.client.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}
                  </span>
                  {project.client}
                </span>
              )}
              {projectCalendar && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={13} className="text-muted-foreground" />
                  {projectCalendar.name}
                </span>
              )}
              <span className="num-mono text-p-neutral-500"># {project.code}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {project.tags.slice(0, 1).map((tag) => <Badge key={tag} variant="secondary">{tag}</Badge>)}
            {pendingApprovalCount > 0 && (
              pendingCr ? (
                <button type="button" onClick={() => setPendingCrViewOpen(true)} className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Badge variant="outline" className="cursor-pointer border-rag-amber/30 bg-rag-amber/10 text-rag-amber hover:bg-rag-amber/20">{pendingApprovalCount} Pending Approvals</Badge>
                </button>
              ) : (
                <Link to="/change-requests" className="rounded-full">
                  <Badge variant="outline" className="cursor-pointer border-rag-amber/30 bg-rag-amber/10 text-rag-amber hover:bg-rag-amber/20">{pendingApprovalCount} Pending Approvals</Badge>
                </Link>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex h-16 flex-col justify-center gap-1.5 rounded-lg bg-[var(--field-bg-filled)] px-4">
            <div className="text-xs text-muted-foreground">Timeline</div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="num-mono text-sm font-medium text-accent">{durationDays != null ? `${durationDays}d` : "—"}</span>
              <span className="num-mono text-[10px] text-muted-foreground">({formatDateWithYear(project.startDate)} → {formatDateWithYear(project.endDate)})</span>
            </div>
          </div>

          <div className="flex h-16 flex-col justify-center gap-1.5 rounded-lg bg-[var(--field-bg-filled)] px-4">
            <div className="text-xs text-muted-foreground">Budget</div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="num-mono text-sm font-medium text-foreground">{money(project.budgetUsed)} / {money(project.budgetTotal)}</span>
              <span className="text-[10px] text-muted-foreground">{budgetUsedPct}% used</span>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            data-ds-size="auto"
            onClick={() => openStageGates()}
            className="group relative h-16 justify-center rounded-lg bg-[var(--field-bg-filled)] px-4 text-left hover:bg-[var(--field-bg-filled)]/80"
          >
            {/* Corner arrow: this card opens the Stage Gates page. */}
            <ArrowUpRight size={13} aria-hidden="true" className="absolute right-2 top-2 text-muted-foreground transition-colors group-hover:text-accent" />
            <div className="flex w-full min-w-0 flex-col gap-1.5">
              <div className="text-xs font-normal text-muted-foreground">Stage Gate</div>
              <div className="flex items-center gap-3">
                <span className="shrink-0 text-sm font-semibold text-foreground">{currentStage.name}</span>
                <div className="flex min-w-0 flex-1 items-center gap-1" aria-label={`Stage ${currentStage.n} of ${PLANNING_STAGES.length}`}>
                  {PLANNING_STAGES.map((stage) => (
                    <span key={stage.n} className={cn("h-1 flex-1 rounded-full", stage.state === "done" ? "bg-accent" : stage.state === "active" ? "bg-accent/60" : "bg-secondary")} />
                  ))}
                </div>
              </div>
            </div>
          </Button>

          <div className="flex h-16 flex-col justify-center gap-1.5 rounded-lg bg-[var(--field-bg-filled)] px-4">
            <div className="flex items-center justify-between">
              <div className="text-xs text-muted-foreground">Progress</div>
              <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] font-medium", scheduleSummary.actual >= scheduleSummary.planned ? "bg-rag-green/15 text-rag-green" : "bg-rag-amber/15 text-rag-amber")}>
                {scheduleSummary.actual >= scheduleSummary.planned ? "On plan" : `${scheduleSummary.planned - scheduleSummary.actual}% behind`}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Progress value={scheduleSummary.actual} className="h-1.5 flex-1" />
              <span className="num-mono text-lg font-semibold text-foreground">{scheduleSummary.actual}%</span>
              <span className="text-xs text-muted-foreground">/ {scheduleSummary.planned}%</span>
            </div>
          </div>

          <div className="flex h-16 items-center gap-3 rounded-lg bg-[var(--field-bg-filled)] px-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-rag-red/15 text-rag-red">
              <AlertTriangle size={18} />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">Issues</div>
              <div className="flex items-baseline gap-2">
                <span className="num-mono text-lg font-semibold text-rag-red">{String(project.issues).padStart(2, "0")}</span>
                <span className="text-xs text-muted-foreground">2 critical</span>
              </div>
            </div>
          </div>

          <div className="flex h-16 items-center gap-3 rounded-lg bg-[var(--field-bg-filled)] px-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-rag-amber/15 text-rag-amber">
              <ShieldAlert size={18} />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">Risks</div>
              <div className="flex items-baseline gap-2">
                <span className="num-mono text-lg font-semibold text-rag-amber">{String(project.risks).padStart(2, "0")}</span>
                <span className="text-xs text-muted-foreground">1 escalated</span>
              </div>
            </div>
          </div>
        </div>
      </section>}

      {focusMode && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-rag-amber/40 bg-rag-amber/10 px-4 py-3">
          <Pencil size={16} className="shrink-0 text-rag-amber" />
          <div className="min-w-0 flex-1 text-xs">
            <div className="font-medium text-rag-amber">Change Plan · Draft V{projectBaselineVersions.length + 1}</div>
            <div className="mt-0.5 text-muted-foreground">
              Edit the schedule, cost and revenue plan, then press Save baseline to send the changes for approval.
              <span className="ml-2 opacity-70">Esc = exit · ⌘/Ctrl+S = save</span>
            </div>
          </div>
        </div>
      )}
      <Tabs value={activeTab} onValueChange={(t) => setActiveTab(t)}>
        <ScrollableTabs>
        <TabsList className="min-w-full w-max whitespace-nowrap">
          {(focusMode ? FOCUS_TABS : TABS).filter((t) => t !== "Revenue Breakdown" || !isInternalProject).map((t) => (
            <TabsTrigger key={t} value={t}>{t === "Basic info" ? T.en.basicInfo : t}</TabsTrigger>
          ))}
        </TabsList>
        </ScrollableTabs>

        {focusMode && <TabsContent value="Basic info" forceMount className="mt-5 data-[state=inactive]:hidden">
          <ProjectFormPage project={project} embedded />
        </TabsContent>}

        <TabsContent value="Overview" className="mt-5">
          <OverviewTab
            project={project}
            isNew={isNewProject}
            cost={costEntries}
            revenue={revEntries}
            schedule={milestones}
            gateData={gateData}
            onCompleteStage={openStageGates}
            onRiskSelect={(riskId) => {
              setOverviewRiskId(riskId);
              setActiveTab("Risk & Issues");
            }}
          />
        </TabsContent>

        <TabsContent value="Project Schedule" className="mt-5">
          {isNewProject && (
            <EmptyState
              art="calendar"
              title="No schedule yet"
              description="Add your first milestone or task to start planning this project's timeline."
              ctaLabel="Add first milestone"
              onCta={() => setAddFirstMilestoneOpen(true)}
              className="mb-5"
            />
          )}
          {isBaselineLocked && planEditMode === "view" && isViewingCurrent && (
            <div className="mb-2 text-[11px] text-muted-foreground/70">
              📖 Baseline locked — press <kbd className="rounded border border-border bg-secondary/40 px-1">E</kbd> or click Change Plan to edit
            </div>
          )}
          {dateBlock && (() => {
            const emp = allEmployees.find((e) => e.name === dateBlock.assignee);
            const options = projectTeam(project.name, resourceRequests).filter((m) => m.name !== dateBlock.assignee && allEmployees.some((e) => e.name === m.name && isEmployeeAvailable(e)));
            return (
              <ConfirmDialog open onOpenChange={(o) => !o && setDateBlock(null)} tone="warning" cancelLabel="Cancel"
                title="Task dates are locked"
                description={`"${dateBlock.task}" is complete and its assignee ${dateBlock.assignee} is ${emp?.deleted ? "deleted" : "inactive"}. Activate the employee or reassign the task to someone else before changing its dates.`}
                confirmLabel="Reassign task"
                onConfirm={() => {
                  if (!replacement) { toast.error("Choose an employee to reassign the task to"); return; }
                  setMilestones((prev) => prev.map((m) => (m.name === dateBlock.task ? { ...m, assignee: replacement } as Milestone : m)));
                  toast.success(`${dateBlock.task} reassigned to ${replacement}`); setDateBlock(null);
                }}>
                <div className="space-y-3">
                  <BlockSelect value={replacement} onValueChange={setReplacement}>
                    <BlockSelectTrigger aria-label="Reassign to"><BlockSelectValue placeholder="Reassign to…" /></BlockSelectTrigger>
                    <BlockSelectContent>{options.length ? options.map((m) => <BlockSelectItem key={m.name} value={m.name}>{m.name} · {m.role}</BlockSelectItem>) : <div className="px-3 py-2 text-xs text-muted-foreground">No active team members</div>}</BlockSelectContent>
                  </BlockSelect>
                  {emp && !emp.deleted && <Button type="button" variant="outline" className="w-full" onClick={() => { updateEmp(emp.id, { active: true }); toast.done("Employee", "activated"); setDateBlock(null); }}>Activate {emp.name}</Button>}
                </div>
              </ConfirmDialog>
            );
          })()}
          <ProjectSchedule
            calendar={projectCalendar}
            items={useMemo(() => {
              if (!isViewingCurrent) {
                const vNum = parseInt(selectedBaselineVersion.slice(1));
                const v = projectBaselineVersions.find((x) => x.version === vNum);
                if (v) return computeDerivedSchedule(v.snapshot as Milestone[], resourceRequests);
              }
              return computeDerivedSchedule(milestones, resourceRequests);
            }, [milestones, resourceRequests, isViewingCurrent, selectedBaselineVersion, projectBaselineVersions])}
            resourceList={resourcePool}
            teamMembers={projectTeam(project.name, resourceRequests).filter((m) => { const e = allEmployees.find((x) => x.name === m.name); return !e || isEmployeeAvailable(e); })}
            restricted={!isEditingAllowed}
            jobRoles={jobRoles.map((r) => r.title)}
            onProgressClick={(name, kind) => {
              const derived = computeDerivedSchedule(milestones, resourceRequests);
              const hasChildren = derived.some((d) => d.parent === name);
              if (kind !== "Task" || hasChildren) return;
              setProgressScope(undefined);
              setProgressInitial(name);
              setPlanningProgressOpen(true);
            }}
            highlightItem={scheduleHighlight}
            onHighlightDone={() => setScheduleHighlight(null)}
            onItemPatch={(name, patch) => {
              // Only Progress Update and Assignee changes/swaps are allowed
              // without opening the Change Plan flow. Everything else needs approval.
              const keys = Object.keys(patch);
              const isAssigneeOnly = keys.length > 0 && keys.every((k) => k === "assignee" || k === "roles");
              const isProgressOnly = keys.length > 0 && keys.every((k) => k === "progress" || k === "approvalStatus");
              if (!isEditingAllowed && !isAssigneeOnly && !isProgressOnly) {
                toast.error("Locked — click 'Change Plan' to edit");
                return;
              }
              const current = milestones.find((m) => m.name === name);
              if (current && ("startDate" in patch || "endDate" in patch) && taskDateBlocked(current, allEmployees)) {
                setReplacement(""); setDateBlock({ task: name, assignee: current.assignee ?? "" });
                return;
              }
              setMilestones((prev) => prev.map((m) => (m.name === name ? { ...m, ...patch } as Milestone : m)));
            }}
            onRequestSkill={(name, role) => {
              const prevAssignee = milestones.find((m) => m.name === name)?.assignee;
              const taskItem = milestones.find((m) => m.name === name);
              const id = addResourceRequest({
                project: project.name,
                task: name,
                scope: "task",
                role: role.role,
                skill: role.skill,
                fte: role.employment === "Full time" ? 1 : 0.5,
                employment: role.employment,
                coverage: "task",
                quantity: role.quantity,
                from: (taskItem?.startDate ?? new Date().toISOString()).slice(0, 7),
                until: (taskItem?.endDate ?? new Date().toISOString()).slice(0, 7),
                periodStart: taskItem?.startDate,
                periodEnd: taskItem?.endDate,
                priority: role.priority,
                submittedBy: project.pm,
                notes: role.notes,
              });
              setMilestones((prev) =>
                prev.map((m) =>
                  m.name === name
                    ? { ...m, resourceRequestIds: [...(m.resourceRequestIds ?? []), id], assignee: "Waiting" }
                    : m,
                ),
              );
              toast.success("Skill request sent to Resources", {
                description: `${role.skill} ${role.role} · ${role.employment}`,
                action: {
                  label: "Undo",
                  onClick: () => {
                    setMilestones((prev) =>
                      prev.map((m) =>
                        m.name === name
                          ? {
                              ...m,
                              assignee: prevAssignee,
                              resourceRequestIds: (m.resourceRequestIds ?? []).filter((x) => x !== id),
                            }
                          : m,
                      ),
                    );
                    toast.success("Request cancelled — assignee restored");
                  },
                },
              });
            }}
            onDependencyClick={(name) => {
              setSelectedItemForDep(name);
              setDependencyOpen(true);
            }}
            onAddDependencyClick={(name) => {
              if (!isEditingAllowed) {
                toast.error("📖 View Only — Click 'Change Plan' to edit");
                return;
              }
              setSelectedItemForDep(name);
              setCreateDependencyOpen(true);
            }}
            onFinancialLinkClick={(name) => {
              setFinLinkItem(name);
            }}
            AddItemSlot={
              <AddMilestoneDialog
                defaultOwner={project.pm}
                packages={SEED_PACKAGES}
                items={milestones}
                projectName={project.name}
                addResourceRequest={addResourceRequest}
                onAdd={(newItems) => { setMilestones((prev) => [...prev, ...newItems]); clearNewFlag(); }}
                onUpdateExisting={(name, patch) =>
                  setMilestones((prev) => prev.map((m) => (m.name === name ? { ...m, ...patch } : m)))
                }
              />
            }
            onImport={(imported, mode) => {
              const asMilestones = imported.map((it) => ({ ...it }) as Milestone);
              setMilestones((prev) => (mode === "replace" ? asMilestones : [...prev, ...asMilestones]));
            }}
            onAddSubtask={(parentName) => {
              if (!isEditingAllowed) {
                toast.error("📖 View Only — Click 'Change Plan' to edit");
                return;
              }
              setCtxDialog({ mode: "subtask", parent: parentName });
            }}
            onEditItem={(name) => {
              if (!isEditingAllowed) {
                toast.error("📖 View Only — Click 'Change Plan' to edit");
                return;
              }
              const target = milestones.find((m) => m.name === name);
              if (target && taskDateBlocked(target, allEmployees)) { setReplacement(""); setDateBlock({ task: name, assignee: target.assignee ?? "" }); return; }
              setCtxDialog({ mode: "edit", name });
            }}
            onDeleteItem={(name) => {
              if (!isEditingAllowed) {
                toast.error("📖 View Only — Click 'Change Plan' to edit");
                return;
              }
              setMilestones((prev) => {
                // cascade-delete: remove the item and any descendant whose parent chain leads to it
                const toRemove = new Set<string>([name]);
                let changed = true;
                while (changed) {
                  changed = false;
                  for (const it of prev) {
                    if (it.parent && toRemove.has(it.parent) && !toRemove.has(it.name)) {
                      toRemove.add(it.name);
                      changed = true;
                    }
                  }
                }
                return prev.filter((m) => !toRemove.has(m.name));
              });
            }}
          />

          {/* Controlled dialog for row-menu "Add subtask" / "Edit" */}
          <AddMilestoneDialog
            defaultOwner={project.pm}
            packages={SEED_PACKAGES}
            items={milestones}
            projectName={project.name}
            addResourceRequest={addResourceRequest}
            onAdd={(newItems) => { setMilestones((prev) => [...prev, ...newItems]); clearNewFlag(); }}
            onUpdateExisting={(name, patch) =>
              setMilestones((prev) => prev.map((m) => (m.name === name ? { ...m, ...patch } : m)))
            }
            hideTrigger
            open={ctxDialog !== null}
            onOpenChange={(o) => { if (!o) setCtxDialog(null); }}
            initialParent={ctxDialog?.mode === "subtask" ? ctxDialog.parent : undefined}
            initialKind={ctxDialog?.mode === "subtask" ? "Task" : undefined}
            editingItem={ctxDialog?.mode === "edit" ? (milestones.find((m) => m.name === ctxDialog.name) ?? null) : null}
          />

          {/* Controlled dialog for the "Add first milestone" CTA in the new-project empty state */}
          <AddMilestoneDialog
            defaultOwner={project.pm}
            packages={SEED_PACKAGES}
            items={milestones}
            projectName={project.name}
            addResourceRequest={addResourceRequest}
            onAdd={(newItems) => { setMilestones((prev) => [...prev, ...newItems]); clearNewFlag(); }}
            onUpdateExisting={(name, patch) =>
              setMilestones((prev) => prev.map((m) => (m.name === name ? { ...m, ...patch } : m)))
            }
            hideTrigger
            open={addFirstMilestoneOpen}
            onOpenChange={setAddFirstMilestoneOpen}
          />

          {/* Compare versions Dialog */}
          <VersionCompareDialog
            open={compareVersionOpen}
            onOpenChange={setCompareVersionOpen}
            fromLabel={`v${parseInt(selectedBaselineVersion.replace(/^v/, "")) || projectBaselineVersions.length}`}
            toLabel={`Current (v${projectBaselineVersions.length})`}
            fromSnapshot={
              (projectBaselineVersions.find((v) => `v${v.version}` === selectedBaselineVersion)?.snapshot as Milestone[] | undefined) ??
              (projectBaselineVersions[projectBaselineVersions.length - 1]?.snapshot as Milestone[] | undefined)
            }
            toSnapshot={milestones}
          />


        </TabsContent>


        <TabsContent value="Cost Breakdown" className="mt-5">
          <EmptyRegion id="project-cost">
            <FinancialsTab mode="cost" project={project} milestones={milestones} isNew={isNewProject} onDataAdded={clearNewFlag} canEdit={isEditingAllowed} onMilestoneClick={goToMilestone} cost={viewedFin?.cost ?? costEntries} setCost={setCostEntries} rev={viewedFin?.rev ?? revEntries} setRev={setRevEntries} allowActuals={isViewingCurrent} />
          </EmptyRegion>
        </TabsContent>

        {!isInternalProject && (
          <TabsContent value="Revenue Breakdown" className="mt-5">
            <EmptyRegion id="project-revenue">
              <FinancialsTab mode="revenue" project={project} milestones={milestones} isNew={isNewProject} onDataAdded={clearNewFlag} canEdit={isEditingAllowed} onMilestoneClick={goToMilestone} cost={viewedFin?.cost ?? costEntries} setCost={setCostEntries} rev={viewedFin?.rev ?? revEntries} setRev={setRevEntries} allowActuals={isViewingCurrent} />
            </EmptyRegion>
          </TabsContent>
        )}


        <TabsContent value="Risk & Issues" className="mt-5">
          <ProjectRiskIssuesTab
            projectName={project.name}
            initialView={riskTab}
            milestoneOptions={milestones.filter((m) => m.kind === "Milestone").map((m) => m.name)}
            initialRiskId={overviewRiskId}
          />
        </TabsContent>

        <TabsContent value="Action Tracker" className="mt-5">
          <ActionTrackerTab key={actionRef ?? "all"} project={project.name} initialSourceRef={actionRef} />
        </TabsContent>

        <TabsContent value="Meetings" className="mt-5">
          <MeetingsTab project={project.name} />
        </TabsContent>
        <TabsContent value="Team" className="mt-5">
          <ProjectTeamTab project={project.name} projectId={project.id} pm={project.pm} items={milestones} onAssignTask={(tasks, m) => setMilestones((prev) => prev.map((x) => tasks.includes(x.name) ? { ...x, assignee: m.name, roles: [{ role: m.role, skill: "Mid", fte: m.employment === "Full time" ? 1 : 0.5 }] } as Milestone : x))} />
        </TabsContent>
        <TabsContent value="Trips" className="mt-5">
          <ProjectTripsTab project={project.name} projectId={project.id} />
        </TabsContent>
        <TabsContent value="Recent Activity" className="mt-5">
          <RecentActivityTab project={project.name} />
        </TabsContent>

        <TabsContent value="Status Reports" className="mt-5">
          <StatusReportsTab
            project={project}
            reports={reports}
            setReports={setReports}
            externalOpen={reportOpen}
            onExternalOpenChange={setReportOpen}
            onRagChange={(rag) => { updateProject(project.id, { rag }); clearNewFlag(); addNotification({ tone: rag === "red" ? "red" : rag === "amber" ? "amber" : "green", title: `${project.name} status updated to ${rag === "red" ? "Off-Track" : rag === "amber" ? "At Risk" : "On Track"}`, time: "Just now" }); }}
          />
        </TabsContent>

      </Tabs>
      {/* Mounted outside the tabs so Save baseline works from any baselined tab (Schedule, Cost, Revenue). */}
          <PendingChangeRequestDialog
            open={pendingCrViewOpen && !!pendingCr}
            onOpenChange={setPendingCrViewOpen}
            cr={pendingCr}
            otherPending={Math.max(0, pendingApprovalCount - (pendingCr ? 1 : 0))}
            onWithdraw={withdrawPendingChange}
          />

          {/* Save-baseline reconciliations — both totals are checked together so the user sees every mismatch in one step. */}
          <ConfirmDialog
            open={baselineValidationOpen}
            onOpenChange={setBaselineValidationOpen}
            tone="warning"
            title="Fix before saving the baseline"
            description="Resolve these items before the baseline can be saved."
            cancelLabel="Cancel"
            confirmLabel={`Go to ${["schedule", "circular", "dates"].includes(validationIssues.find((i) => i.key !== "changes")?.key ?? "schedule") ? "Project Schedule" : (validationIssues.find((i) => i.key !== "changes"))?.key === "revenue" ? "Revenue Breakdown" : "Cost Breakdown"}`}
            onConfirm={() => {
              setBaselineValidationOpen(false);
              setActiveTab(["schedule", "circular", "dates"].includes(validationIssues.find((i) => i.key !== "changes")?.key ?? "schedule") ? "Project Schedule" : (validationIssues.find((i) => i.key !== "changes"))?.key === "revenue" ? "Revenue Breakdown" : "Cost Breakdown");
            }}
          >
            <div className="space-y-2">
              {validationIssues.map((issue) => {
                const isBudget = issue.key === "budget";
                return (
                  <div key={issue.key} className="rounded-lg border border-border bg-muted/40 p-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <AlertTriangle size={14} className="shrink-0 text-rag-amber" />
                      {issue.title}
                    </div>
                    {issue.key === "changes" ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      How to fix: edit the schedule, cost, revenue or basic info before saving a new baseline.
                    </p>
                    ) : issue.key === "circular" || issue.key === "dates" ? (<>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Items: <span className="text-foreground">{(issue.items ?? []).join(", ")}</span>
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      How to fix: {issue.key === "circular"
                        ? "remove one of the dependencies that loops back to an earlier item"
                        : `move these items inside ${project.startDate} – ${project.endDate}`} on the{" "}
                      <span className="text-foreground">Project Schedule</span> tab.
                    </p>
                    </>) : issue.key === "schedule" ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      How to fix: create at least one milestone or task with{" "}
                      <span className="text-foreground">Add Item</span> on the{" "}
                      <span className="text-foreground">Project Schedule</span> tab.
                    </p>
                    ) : (<>
                    <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                      <span>Project {isBudget ? "budget" : "revenue"}: <span className="num-mono text-foreground">{money(issue.project)}</span></span>
                      <span>Planned total: <span className="num-mono text-foreground">{money(issue.plan)}</span></span>
                      <span>Difference: <span className="num-mono text-foreground">{money(issue.diff)}</span></span>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      How to fix: adjust the planned amounts on the{" "}
                      <span className="text-foreground">{isBudget ? "Cost Breakdown" : "Revenue Breakdown"}</span> tab.
                    </p>
                    </>)}
                  </div>
                );
              })}
            </div>
          </ConfirmDialog>

          {/* Baseline save confirmation — the only step between "Save baseline" and sending the request. */}
          <ConfirmDialog
            open={!!pendingCrConfirm}
            onOpenChange={(o) => { if (!o) setPendingCrConfirm(null); }}
            tone="info"
            title="Save a new baseline?"
            description="This will be the active baseline once it's approved. Current version will be the available version until approval."
            confirmLabel="Save baseline"
            cancelLabel="Cancel"
            onConfirm={() => { if (pendingCrConfirm) submitBaselineChange(pendingCrConfirm); }}
          />

          {/* Exit Change Plan — from Cancel, Esc, the breadcrumb, or any navigation away while editing. */}
          <ConfirmDialog
            open={cancelEditDialogOpen || blocker.status === "blocked"}
            onOpenChange={(o) => {
              if (!o) {
                setCancelEditDialogOpen(false);
                if (blocker.status === "blocked") blocker.reset?.();
              }
            }}
            tone="warning"
            title="Exit Change Plan?"
            description={
              hasPlanChanges
                ? `You'll lose ${planChangeCount} unsaved change${planChangeCount === 1 ? "" : "s"} to the plan. This cannot be undone.`
                : "You'll leave Change Plan mode and return to the normal project view."
            }
            confirmLabel={hasPlanChanges ? "Discard & Exit" : "Exit"}
            cancelLabel="Keep Editing"
            onConfirm={() => { const b = blocker; discardAndExit(); if (b.status === "blocked") b.proceed?.(); }}
          />




      <ProgressUpdateDialog
        open={planningProgressOpen}
        onOpenChange={(v) => { setPlanningProgressOpen(v); if (!v) { setProgressInitial(undefined); setProgressScope(undefined); } }}
        initialTaskName={progressInitial}
        scopeMilestone={progressScope}
        items={computeDerivedSchedule(milestones, resourceRequests)}
        projectBaseline={projectBaseline}
        setProjectBaseline={setProjectBaseline}
        projectBaselineVersions={projectBaselineVersions}
        setProjectBaselineVersions={setProjectBaselineVersions}
        milestones={milestones}
        resourceRequests={resourceRequests}
        onRequestBaselineChange={requestSaveBaselineChange}
        projectId={project.id}
        projectName={project.name}
        onSetProgress={(name, progress) =>
          setMilestones((prev) => {
            // Status follows progress: >0% ⇒ In Progress, 0% ⇒ Not Started, 100% ⇒ Completed.
            const syncRag = (m: Milestone): Rag => {
              if (progress >= 100) return "green";
              if (progress > 0) return m.rag === "red" ? "red" : "amber";
              return m.rag === "red" ? "red" : "blue";
            };
            let updated = prev.map((m) => (m.name === name ? { ...m, progress, rag: syncRag(m) } : m));


            // Auto-rollup: recalculate parent progress from children
            const byName = new Map(updated.map((i) => [i.name, i]));
            const changed = new Set<string>([name]);
            let hasChanges = true;
            while (hasChanges) {
              hasChanges = false;
              for (const m of updated) {
                if (m.kind === "Milestone" && !changed.has(m.name)) {
                  const children = updated.filter((c) => c.parent === m.name && c.kind === "Task");
                  if (children.length > 0) {
                    let totalW = 0, wa = 0;
                    for (const c of children) {
                      const w = Math.max(0, c.weightScore ?? 1);
                      totalW += w;
                      wa += w * (c.progress ?? 0);
                    }
                    const newProgress = totalW ? Math.round(wa / totalW) : 0;
                    if (newProgress !== m.progress) {
                      updated = updated.map((x) => (x.name === m.name ? { ...x, progress: newProgress } : x));
                      changed.add(m.name);
                      hasChanges = true;
                    }
                  }
                }
              }
            }

            if (progress >= 100) return updated;
            // If reducing a task below 100%, revert any approved/pending ancestor milestone.
            const seen = new Set<string>();
            let cur = byName.get(name);
            const toReset: string[] = [];
            while (cur?.parent && !seen.has(cur.parent)) {
              const p = byName.get(cur.parent);
              if (!p) break;
              if (p.requiresApproval && (p.approvalStatus === "approved" || p.approvalStatus === "pending")) {
                toReset.push(p.name);
              }
              seen.add(cur.parent);
              cur = p;
            }
            if (!toReset.length) return updated;
            return updated.map((m) => (toReset.includes(m.name) ? { ...m, approvalStatus: undefined } : m));
          })
        }
        onRequestApproval={(name) =>
          setMilestones((prev) => prev.map((m) => (m.name === name ? { ...m, approvalStatus: "pending" } : m)))
        }
        onApprove={(name) =>
          setMilestones((prev) =>
            completeMilestoneSubtree(
              prev.map((m) => (m.name === name ? { ...m, approvalStatus: "approved" as const, progress: 100 } : m)),
              name,
            ),
          )
        }
        onRejectApproval={(name) =>
          setMilestones((prev) => prev.map((m) => (m.name === name ? { ...m, approvalStatus: "rejected" } : m)))
        }
      />
      <ViewDependenciesDialog
        open={dependencyOpen}
        onOpenChange={setDependencyOpen}
        currentItem={selectedItemForDep ? milestones.find((m) => m.name === selectedItemForDep) : undefined}
        allItems={milestones}
        onSetDependencies={(name, dependencies, impacts) =>
          setMilestones((prev) =>
            prev.map((m) => {
              const moved = impacts.find((i) => i.name === m.name);
              let next = m.name === name ? { ...m, dependencies } : m;
              if (moved) next = { ...next, startDate: moved.start, endDate: moved.end, depDateShift: true };
              return next;
            }),
          )
        }
      />
      <CreateDependencyDialog
        open={createDependencyOpen}
        onOpenChange={setCreateDependencyOpen}
        currentItem={selectedItemForDep ? milestones.find((m) => m.name === selectedItemForDep) : undefined}
        allItems={milestones}
        onSetDependencies={(name, dependencies, impacts) =>
          setMilestones((prev) =>
            prev.map((m) => {
              const moved = impacts.find((i) => i.name === m.name);
              let next = m.name === name ? { ...m, dependencies } : m;
              if (moved) next = { ...next, startDate: moved.start, endDate: moved.end, depDateShift: true };
              return next;
            }),
          )
        }
      />
      <ScheduleFinancialLinkDialog
        open={finLinkItem !== undefined}
        onOpenChange={(v) => setFinLinkItem(v ? finLinkItem : undefined)}
        item={finLinkItem ? milestones.find((m) => m.name === finLinkItem) : undefined}
        items={milestones}
        projectName={project.name}
        readOnly={!isEditingAllowed || !!milestones.find((m) => m.name === finLinkItem)?.isApprovalTask}
        onSave={(name, payment, extras) =>
          setMilestones((prev) => prev.map((m) => (m.name === name ? { ...m, payment, extraPayments: extras } : m)))
        }
      />

    </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div><div className="label-eyebrow">{label}</div><div className="text-foreground">{value}</div></div>;
}

// ── Project Charter tab ───────────────────────────────────────────────────────
function CharterTab({ project }: { project: typeof projects[number] }) {
  const [approved, setApproved] = useState(project.stage !== "Initiation");

  const [fields, setFields] = useState({
    objective:   `Deliver ${project.name} on time and within budget, achieving the agreed scope for ${project.client ?? project.department.join(" / ")}.`,
    scope:       `In scope: full delivery of ${project.name} across all defined workstreams.\nOut of scope: ongoing operations, post-go-live support beyond 90 days.`,
    sponsor:     "Executive Director, " + project.department.join(" / "),
    pm:          project.pm,
    startDate:   "2026-04-01",
    endDate:     project.endDate,
    budget:      money(project.budgetTotal),
    constraints: "Must comply with procurement policy. Key milestones cannot slip beyond 30 days without board approval.",
    assumptions: "Stakeholder availability confirmed. No major regulatory changes expected during delivery.",
    risks:       `${project.risks} open risks logged in Project Risks tab. Top risk: vendor delivery delay.`,
    successCriteria: "Go-live achieved by target date. User acceptance ≥ 85%. Budget variance < 5%.",
  });

  const snapshot = useMemo(() => fields, [fields]);
  const baseline = useTabBaseline({
    scope: "charter",
    label: "Project Charter",
    current: snapshot,
    onCommit: (s) => setFields(s),
  });
  const displayFields = (baseline.viewedSnapshot as typeof fields | null) ?? fields;
  const editMode = baseline.canEdit;

  function patch(key: keyof typeof fields, val: string) {
    setFields((prev) => ({ ...prev, [key]: val }));
  }

  const renderField = (label: string, fieldKey: keyof typeof fields, multiline = false) => (
    <div key={fieldKey} className="space-y-1">
      <div className="label-eyebrow">{label}</div>
      {editMode ? (
        multiline
          ? <Textarea value={fields[fieldKey]} onChange={(e) => patch(fieldKey, e.target.value)} className="text-sm min-h-[64px]" rows={3} />
          : <Input value={fields[fieldKey]} onChange={(e) => patch(fieldKey, e.target.value)} className="text-sm" />
      ) : (
        <p className="text-sm text-foreground whitespace-pre-line">{displayFields[fieldKey]}</p>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <BaselineHeader state={baseline} />
      <TabChangeRequestDialog state={baseline} approverPool={DEFAULT_PROJECT_APPROVERS} />
      <TabApprovalDialog state={baseline} />
      {/* Header bar */}
      <div className="glass-card flex items-center justify-between px-5 py-4">
        <div>
          <h2 className="text-base font-medium text-foreground">Project Charter — {project.name}</h2>
          <p className="text-xs text-muted-foreground">Version 1.0 · {project.department.join(" · ")} · {project.businessLine}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
            approved
              ? "bg-rag-green/10 text-rag-green border border-rag-green/30"
              : "bg-rag-amber/10 text-rag-amber border border-rag-amber/30"
          }`}>
            <span className={`h-1.5 w-1.5 rounded-full ${approved ? "bg-rag-green" : "bg-rag-amber"}`} />
            {approved ? "Approved" : "Pending Approval"}
          </span>
          {!approved && (
            <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90 text-xs"
              onClick={() => { setApproved(true); toast.success("Charter approved"); }}>
              Approve Charter
            </Button>
          )}
        </div>
      </div>

      {/* Main content grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Left column */}
        <div className="space-y-4">
          <div className="glass-card p-5 space-y-4">
            <div className="label-eyebrow text-accent">Project Purpose</div>
            {renderField("Objective", "objective", true)}
            {renderField("Scope", "scope", true)}
          </div>

          <div className="glass-card p-5 space-y-4">
            <div className="label-eyebrow text-accent">Success Criteria</div>
            {renderField("Definition of success", "successCriteria", true)}
          </div>

          <div className="glass-card p-5 space-y-4">
            <div className="label-eyebrow text-accent">Constraints & Assumptions</div>
            {renderField("Constraints", "constraints", true)}
            {renderField("Assumptions", "assumptions", true)}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          <div className="glass-card p-5 space-y-4">
            <div className="label-eyebrow text-accent">Project Identity</div>
            <div className="grid grid-cols-2 gap-4">
              {renderField("Sponsor", "sponsor")}
              {renderField("Project Manager", "pm")}
              {renderField("Start Date", "startDate")}
              {renderField("End Date", "endDate")}
              {renderField("Approved Budget", "budget")}
              <div className="space-y-1">
                <div className="label-eyebrow">Client</div>
                <p className="text-sm text-foreground">{project.client ?? "Internal"}</p>
              </div>
            </div>
          </div>

          <div className="glass-card p-5 space-y-4">
            <div className="label-eyebrow text-accent">Risk Summary</div>
            {renderField("Key risks at charter stage", "risks", true)}
          </div>

          <div className="glass-card p-5 space-y-3">
            <div className="label-eyebrow text-accent">Approval Record</div>
            {[
              { role: "Executive Sponsor", name: "Ahmad Al-Farsi", date: approved ? "02 May, 2026" : "—", done: approved },
              { role: "Portfolio Director", name: "Aisha Khoury",  date: approved ? "04 May, 2026" : "—", done: approved },
              { role: "Project Manager",   name: project.pm,       date: approved ? "29 Apr, 2026" : "—", done: true },
              { role: "Finance Manager",   name: "John Smith",     date: approved ? "04 May, 2026" : "—", done: approved },
            ].map((a) => (
              <div key={a.role} className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-foreground">{a.name}</div>
                  <div className="text-xs text-muted-foreground">{a.role}</div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground">{formatDateWithYear(a.date)}</span>
                  <span className={`h-5 w-5 flex items-center justify-center rounded-full text-[10px] font-bold ${
                    a.done ? "bg-rag-green/10 text-rag-green" : "bg-rag-amber/10 text-rag-amber"
                  }`}>{a.done ? "✓" : "…"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


// Schedule health items donut chart (Unified: On Track / At Risk / Off-Track)
const HEALTH_COLORS = {
  "on-track": "#00ab8b", // rag-green
  "at-risk": "#d9a000",  // rag-amber
  "off-track": "#e5434a", // rag-red
};

interface HealthBreakdown {
  tasks: number;
  milestones: number;
  total: number;
}

function HealthDonutCard({
  itemHealth,
}: {
  itemHealth: { key: string; label: string; counts: { "on-track": number; "at-risk": number; "off-track": number } }[];
}) {
  const taskRow = itemHealth.find((h) => h.key === "Task");
  const msRow = itemHealth.find((h) => h.key === "Milestone");

  const onTrack: HealthBreakdown = {
    tasks: taskRow?.counts["on-track"] ?? 0,
    milestones: msRow?.counts["on-track"] ?? 0,
    total: (taskRow?.counts["on-track"] ?? 0) + (msRow?.counts["on-track"] ?? 0),
  };
  const atRisk: HealthBreakdown = {
    tasks: taskRow?.counts["at-risk"] ?? 0,
    milestones: msRow?.counts["at-risk"] ?? 0,
    total: (taskRow?.counts["at-risk"] ?? 0) + (msRow?.counts["at-risk"] ?? 0),
  };
  const offTrack: HealthBreakdown = {
    tasks: taskRow?.counts["off-track"] ?? 0,
    milestones: msRow?.counts["off-track"] ?? 0,
    total: (taskRow?.counts["off-track"] ?? 0) + (msRow?.counts["off-track"] ?? 0),
  };

  const grandTotal = onTrack.total + atRisk.total + offTrack.total;

  const data = [
    { name: "On Track", key: "on-track", value: onTrack.total, color: HEALTH_COLORS["on-track"] },
    { name: "At Risk", key: "at-risk", value: atRisk.total, color: HEALTH_COLORS["at-risk"] },
    { name: "Off-Track", key: "off-track", value: offTrack.total, color: HEALTH_COLORS["off-track"] },
  ].filter((d) => d.value > 0);

  const rows = [
    { label: "On Track", dot: "bg-rag-green", total: onTrack.total, ms: onTrack.milestones, task: onTrack.tasks },
    { label: "At Risk", dot: "bg-rag-amber", total: atRisk.total, ms: atRisk.milestones, task: atRisk.tasks },
    { label: "Off-Track", dot: "bg-rag-red", total: offTrack.total, ms: offTrack.milestones, task: offTrack.tasks },
  ];

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      {/* Left: Donut Chart with center total */}
      <div className="relative h-[120px] w-[120px] shrink-0">
        {grandTotal === 0 ? (
          <div className="flex h-full w-full items-center justify-center rounded-full border-4 border-dashed border-border/50 text-xs text-muted-foreground">
            0
          </div>
        ) : (
          <>
            <PieChart width={120} height={120}>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={38}
                outerRadius={56}
                paddingAngle={data.length > 1 ? 2 : 0}
                stroke="none"
                isAnimationActive={false}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold tabular-nums text-foreground">{grandTotal}</span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground leading-none">Items</span>
            </div>
          </>
        )}
      </div>

      {/* Right: Clean structured table with aligned columns */}
      <div className="flex-1 min-w-0 w-full overflow-hidden">
        <table className="w-full text-xs" aria-label="Schedule health breakdown">
          <thead>
            <tr className="text-[11px] text-muted-foreground/70 border-b border-border/40">
              <th className="pb-1.5 text-left font-normal">Status</th>
              <th className="pb-1.5 text-center font-normal">Milestones</th>
              <th className="pb-1.5 text-center font-normal">Tasks</th>
              <th className="pb-1.5 text-right font-normal">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/20">
            {rows.map((r) => (
              <tr key={r.label} className="group hover:bg-muted/10 transition-colors">
                <td className="py-2 text-left whitespace-nowrap">
                  <span className="inline-flex items-center gap-2 font-medium text-foreground">
                    <span className={`h-2 w-2 rounded-full shrink-0 ${r.dot}`} />
                    {r.label}
                  </span>
                </td>
                <td className="py-2 text-center num-mono text-muted-foreground font-medium">
                  {r.ms}
                </td>
                <td className="py-2 text-center num-mono text-muted-foreground font-medium">
                  {r.task}
                </td>
                <td className="py-2 text-right num-mono font-semibold text-foreground">
                  ({r.total})
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OverviewTab({
  project, isNew, gateData, onCompleteStage, onRiskSelect, cost, revenue, schedule,
}: {
  project: typeof projects[number]; isNew: boolean; gateData: GateStage[]; onCompleteStage: (idx?: number) => void; onRiskSelect: (riskId: string) => void;
  cost: CostEntry[]; revenue: RevEntry[]; schedule: Milestone[];
}) {
  const cashEvents = useMemo(() => projectCashEvents(cost, revenue, schedule, new Date().toISOString().slice(0, 10)), [cost, revenue, schedule]);
  const { enabled: emptyPreview } = useEmptyPreview();
  const showEmptyCards = isNew || emptyPreview;
  const { risks } = useRiskRegister();
  const projectRisks = useMemo(
    () => risks.filter((risk) => risk.project === project.name).sort((a, b) => b.score - a.score),
    [project.name, risks],
  );

  const orgRules = useOrgRules();
  // Item-level schedule health, counted separately from the project status: a few
  // at-risk items don't make the whole project At Risk.
  const itemHealth = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const rows = [
      { key: "Task", label: "Tasks", counts: { "on-track": 0, "at-risk": 0, "off-track": 0 } },
      { key: "Milestone", label: "Milestones", counts: { "on-track": 0, "at-risk": 0, "off-track": 0 } },
    ];
    for (const it of schedule) {
      const row = rows.find((r) => r.key === it.kind);
      if (row) row.counts[scheduleItemHealth(it, orgRules.rag.progressAmberPct, orgRules.rag.progressRedPct, today).status] += 1;
    }
    return rows;
  }, [schedule, orgRules]);

  const ragMap = {
    green: { label: "On Track", text: "text-rag-green", bg: "bg-rag-green/15", ring: "ring-rag-green/40" },
    amber: { label: "At Risk", text: "text-rag-amber", bg: "bg-rag-amber/15", ring: "ring-rag-amber/40" },
    red: { label: "Off-Track", text: "text-rag-red", bg: "bg-rag-red/15", ring: "ring-rag-red/40" },
    blue: { label: "Not Started", text: "text-rag-blue", bg: "bg-rag-blue/15", ring: "ring-rag-blue/40" },
    grey: { label: "On Hold", text: "text-muted-foreground", bg: "bg-muted/20", ring: "ring-muted/40" },
  } as const;
  const r = ragMap[project.rag];
  const spentPct = Math.round((project.budgetUsed / project.budgetTotal) * 100);
  const remaining = project.budgetTotal - project.budgetUsed;

  const stages = gateData.map((g, idx) => {
    const completed = g.items.filter((i) => i.done).length;
    const total = g.items.length;
    return { n: idx + 1, name: g.name, done: stageComplete(g), completed, total };
  });

  const milestones = [
    { name: "Requirements Sign-off", date: "2026-05-15", rag: "green" as const },
    { name: "Design Review", date: "2026-05-22", rag: "green" as const },
    { name: "UAT Completion", date: "2026-06-01", rag: "amber" as const },
  ];


  return (
    <div className="space-y-4">
      <div className="grid items-stretch gap-4 lg:grid-cols-2">
        {/* Left Column: Project Health */}
        <div className="glass-card flex flex-col justify-between p-5">
          <div>
            <div className="label-eyebrow mb-4">Project Health</div>
            <EmptyRegion id="project-overview-health" variant="card" force={isNew} className="min-h-[144px]">
              <div className="flex items-start gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-full ${r.bg} ring-2 ${r.ring}`}>
                  <span className={`text-lg ${r.text}`}>✓</span>
                </div>
                <div>
                  <div className={`text-base font-medium ${r.text}`}>{r.label}</div>
                  <div className="text-xs text-muted-foreground">Last updated: 2 hours ago</div>
                </div>
              </div>

              <div className="mt-6 border-t border-border/50 pt-5">
                <HealthDonutCard itemHealth={itemHealth} />
              </div>
            </EmptyRegion>
          </div>
        </div>

        {/* Right Column: Budget Status on top, Next Milestones below */}
        <div className="flex flex-col gap-4">
          <div className="glass-card flex-1 p-5">
            <div className="label-eyebrow mb-4">Budget Status</div>
            <EmptyRegion id="project-overview-budget" variant="card" force={isNew} className="min-h-[72px]">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Spent</span>
                <span className="num-mono font-medium text-foreground">{money(project.budgetUsed)} / {money(project.budgetTotal)}</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-secondary/50">
                <div className="h-full rounded-full bg-rag-green" style={{ width: `${spentPct}%` }} />
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>Remaining: {money(remaining)}</span>
                <span className="num-mono">{spentPct}% used</span>
              </div>
            </EmptyRegion>
          </div>

          <div className="glass-card flex-1 p-5">
            <div className="label-eyebrow mb-4">Next Milestones</div>
            <EmptyRegion id="project-overview-milestones" variant="card" force={isNew} className="min-h-[88px]">
              <ul className="space-y-3">
                {milestones.map((m) => (
                  <li key={m.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${m.rag === "green" ? "bg-rag-green" : "bg-rag-amber"}`} />
                      <span className="text-sm font-medium text-foreground">{m.name}</span>
                    </div>
                    <span className="num-mono text-xs text-muted-foreground">{formatDateWithYear(m.date)}</span>
                  </li>
                ))}
              </ul>
            </EmptyRegion>
          </div>
        </div>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <div className="glass-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="label-eyebrow">Risks Summary</div>
            {!showEmptyCards && <span className="num-mono text-xs text-muted-foreground">{projectRisks.length} risks</span>}
          </div>
          <EmptyRegion id="project-overview-risks" variant="card" force={isNew} className="min-h-[307px]">
            {projectRisks.length > 0 ? (
              <ul className="max-h-[307px] space-y-1 overflow-y-auto pr-2 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]">
                {projectRisks.map((risk) => {
                  const scoreTone = risk.score >= 15 ? "bg-rag-red/15 text-rag-red" : risk.score >= 9 ? "bg-rag-amber/15 text-rag-amber" : "bg-rag-green/15 text-rag-green";
                  return (
                    <li key={risk.id}>
                      <button type="button" onClick={() => onRiskSelect(risk.id)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-table-row-hover">
                        <span className={cn("num-mono flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium", scoreTone)}>{risk.score}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-foreground">{risk.title}</span>
                          <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground"><span>{risk.category}</span><span aria-hidden="true">·</span><span>{risk.status}</span></span>
                        </span>
                        <span className="num-mono shrink-0 text-xs text-muted-foreground">P{risk.prob} × I{risk.impact}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="text-sm text-muted-foreground">No risks logged for this project.</p>}
          </EmptyRegion>
        </div>
        <div className="glass-card relative cursor-pointer p-5" onClick={() => onCompleteStage()}>
          <div className="label-eyebrow mb-4 pr-7">Stage Gates</div>
          {/* Corner arrow: this card opens the Stage Gates page. */}
          <button
            type="button"
            aria-label="Open stage gates"
            onClick={(e) => { e.stopPropagation(); onCompleteStage(); }}
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent/10 hover:text-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>
          <EmptyRegion id="project-overview-gates" variant="card" force={isNew} className="min-h-[264px]">
            <ul className="space-y-4">
              {stages.map((s, i) => {
                const pct = s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0;
                // The current stage is the first one not yet done; later stages stay neutral.
                const current = !s.done && i === stages.findIndex((x) => !x.done);
                return (
                  <li key={s.n} aria-current={current ? "step" : undefined}>
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                          s.done && "bg-rag-green text-background",
                          current && "border-2 border-accent bg-accent/15 text-accent",
                          !s.done && !current && "border border-border bg-secondary/40 text-muted-foreground",
                        )}
                      >
                        {s.done ? <span className="text-sm font-semibold">✓</span> : <span className="num-mono text-xs font-medium">{s.n}</span>}
                      </div>
                      <span className={cn("flex-1 text-sm", s.done && "text-foreground", current && "font-medium text-accent", !s.done && !current && "text-muted-foreground")}>
                        {s.name}
                        {current && <span className="ml-2 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">In progress</span>}
                        {s.done && <span className="ml-2 rounded-full border border-rag-green/40 bg-rag-green/10 px-2 py-0.5 text-[10px] font-medium text-rag-green">Done</span>}
                      </span>
                      {current && (
                        <button type="button" onClick={(e) => { e.stopPropagation(); onCompleteStage(i); }} className="mr-2 inline-flex items-center gap-1 rounded-sm text-xs font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
                          Complete stage <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                        </button>
                      )}
                      <span className={cn("num-mono text-xs", s.done ? "text-rag-green" : current ? "text-accent" : "text-muted-foreground")}>{s.completed}/{s.total}</span>
                    </div>
                    <div className="mt-2 ml-11">
                      <Progress value={pct} className={cn("h-1.5", s.done && "[&>div]:bg-rag-green", current && "[&>div]:bg-accent")} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </EmptyRegion>
        </div>
      </div>
      <ProjectCashFlowChart key={project.id} events={cashEvents} startDate={project.startDate} endDate={project.endDate} isNew={isNew} />
    </div>
  );
}

// ── Add Team Member dialog ─────────────────────────────────────────────────────
type TeamMemberEntry = { n: string; r: string; a: number; p: string; s: Rag };

function AddTeamMemberDialog({
  open, onOpenChange, onAdd,
}: { open: boolean; onOpenChange: (o: boolean) => void; onAdd: (m: TeamMemberEntry) => void }) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [alloc, setAlloc] = useState("50");
  const [period, setPeriod] = useState("");

  function submit() {
    if (!name.trim() || !role.trim()) { toast.error("Name and role are required"); return; }
    onAdd({ n: name.trim(), r: role.trim(), a: parseInt(alloc) || 50, p: period || "TBD", s: "green" });
    onOpenChange(false); setName(""); setRole(""); setAlloc("50"); setPeriod("");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Add Team Member</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Name</Label>
            <Select onValueChange={setName}>
              <SelectTrigger><SelectValue placeholder="Select person" /></SelectTrigger>
              <SelectContent>
                {resourcePool.map((r) => (
                  <SelectItem key={r.name} value={r.name}>{r.name} — {r.role}</SelectItem>
                ))}
                <SelectItem value="__custom__">Enter manually…</SelectItem>
              </SelectContent>
            </Select>
            {name === "__custom__" && (
              <Input placeholder="Full name" onChange={(e) => setName(e.target.value)} className="mt-1 bg-secondary/40" />
            )}
          </div>
          <div className="space-y-1">
            <Label>Role on project</Label>
            <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Business Analyst" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Allocation %</Label>
              <Input type="number" min={10} max={100} value={alloc} onChange={(e) => setAlloc(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Period</Label>
              <Input value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="e.g. Jun–Sep" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" onClick={submit}>Add Member</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Request Resource dialog ───────────────────────────────────────────────────
function RequestResourceDialog({
  open, onOpenChange, project, onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  project: typeof projects[number];
  onSubmit: (r: Omit<ResourceRequest, "id" | "date" | "status">) => void;
}) {
  const [role, setRole] = useState("");
  const [skill, setSkill] = useState<"Junior" | "Mid" | "Senior" | "Lead">("Mid");
  const [fte, setFte] = useState("1.0");
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");
  const [priority, setPriority] = useState<"Critical" | "High" | "Medium" | "Low">("Medium");
  const [notes, setNotes] = useState("");

  function submit() {
    if (!role.trim() || !from || !until) { toast.error("Role and dates are required"); return; }
    onSubmit({ project: project.name, role: role.trim(), skill, fte: parseFloat(fte) || 1, from, until, priority, submittedBy: project.pm, notes });
    onOpenChange(false); setRole(""); setSkill("Mid"); setFte("1.0"); setFrom(""); setUntil(""); setPriority("Medium"); setNotes("");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Request Resource</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Role / Skill needed</Label>
            <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Data Engineer" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Skill level</Label>
              <Select value={skill} onValueChange={(v) => setSkill(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Junior", "Mid", "Senior", "Lead"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>FTE</Label>
              <Input type="number" min={0.5} max={3} step={0.5} value={fte} onChange={(e) => setFte(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>From (yyyy-mm)</Label>
              <Input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="2026-07" />
            </div>
            <div className="space-y-1">
              <Label>Until (yyyy-mm)</Label>
              <Input value={until} onChange={(e) => setUntil(e.target.value)} placeholder="2026-09" />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Priority</Label>
            <Select value={priority} onValueChange={(v) => setPriority(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Critical", "High", "Medium", "Low"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any special requirements…" className="text-sm" rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" onClick={submit}>Submit Request</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type TenderStatus = "Draft" | "Sent for Tendering" | "Proposals Received" | "Awarded" | "Cancelled";
type TenderProposal = { vendor: string; score: number; value: string };
type TenderPackage = {
  id: string; scope: string; est: string; status: TenderStatus;
  rfp?: string; issued?: string; closes?: string;
  proposals?: TenderProposal[];
  vendor?: string; contract?: string; awarded?: string;
};

const SEED_PACKAGES: TenderPackage[] = [
  { id: "PKG-001", scope: "Integration partner services", est: "$680K", status: "Awarded", rfp: "RFP-014", vendor: "Siemens MENA", contract: "CT-2026-038", awarded: "12 May" },
  { id: "PKG-002", scope: "Cybersecurity audit & pen-test", est: "$140K", status: "Proposals Received", rfp: "RFP-015", proposals: [
    { vendor: "CyberShield Arabia", score: 88, value: "$135K" },
    { vendor: "SecureIT MENA", score: 74, value: "$142K" },
  ]},
  { id: "PKG-003", scope: "Training services rollout", est: "$95K", status: "Sent for Tendering", rfp: "RFP-016", issued: "01 Jun", closes: "28 Jun" },
  { id: "PKG-004", scope: "Managed support (1 year)", est: "$285K", status: "Draft" },
];

/**
 * Financial items are DEFINED in the project Financials tab (see
 * `src/lib/finance-links.tsx`). The WBS only links tasks/milestones to those
 * predefined items — no amounts are entered here.
 */




// ── Progress Update dialog (shown when the Progress KPI is clicked) ─────────
function ProgressUpdateDialog({
  open, onOpenChange, items, onSetProgress, onRequestApproval, onApprove, onRejectApproval, initialTaskName, scopeMilestone,
  projectBaseline, setProjectBaseline, projectBaselineVersions, setProjectBaselineVersions,
  milestones, resourceRequests, onRequestBaselineChange, projectId, projectName,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  items: Milestone[];
  onSetProgress: (name: string, progress: number) => void;
  onRequestApproval: (name: string) => void;
  onApprove: (name: string) => void;
  onRejectApproval: (name: string) => void;
  initialTaskName?: string;
  scopeMilestone?: string;
  projectBaseline: { version: number; createdAt: string; isLocked: boolean; snapshot: Milestone[] } | null;
  setProjectBaseline: React.Dispatch<React.SetStateAction<{ version: number; createdAt: string; isLocked: boolean; snapshot: Milestone[] } | null>>;
  projectBaselineVersions: Array<{ version: number; createdAt: string; snapshot: Milestone[] }>;
  setProjectBaselineVersions: React.Dispatch<React.SetStateAction<Array<{ version: number; createdAt: string; snapshot: Milestone[] }>>>;
  milestones: Milestone[];
  resourceRequests: ResourceRequest[];
  onRequestBaselineChange: () => void;
  projectId: string;
  projectName: string;
}) {
  // All leaf tasks (no children)
  const allLeaves = useMemo(
    () => items.filter((m) => m.kind === "Task" && !m.isApprovalTask && !items.some((c) => c.parent === m.name)),
    [items],
  );
  // When scoped to a milestone, only include leaves whose ancestor chain reaches that milestone.
  const leaves = useMemo(() => {
    if (!scopeMilestone) return allLeaves;
    const byName = new Map(items.map((i) => [i.name, i]));
    const isDescendant = (name: string): boolean => {
      let cur = byName.get(name);
      const seen = new Set<string>();
      while (cur?.parent && !seen.has(cur.parent)) {
        if (cur.parent === scopeMilestone) return true;
        seen.add(cur.parent);
        cur = byName.get(cur.parent);
      }
      return false;
    };
    return allLeaves.filter((l) => isDescendant(l.name));
  }, [allLeaves, items, scopeMilestone]);
  const milestoneItems = useMemo(() => items.filter((m) => m.kind === "Milestone"), [items]);
  const scopeKind = useMemo(() => items.find((i) => i.name === scopeMilestone)?.kind, [items, scopeMilestone]);
  const scopeLabel = scopeKind === "Task" ? "Task" : "Milestone";

  // Project-wide weighted actual vs planned (based on leaf-task weightScore).
  const { actualPct, plannedPct } = useMemo(() => {
    let totalW = 0, wa = 0, wp = 0;
    for (const t of leaves) {
      const w = Math.max(0, t.weightScore ?? 1);
      totalW += w;
      wa += w * (t.progress ?? 0);
      wp += w * computePlannedProgress(t.startDate, t.endDate);
    }
    return {
      actualPct: totalW ? Math.round(wa / totalW) : 0,
      plannedPct: totalW ? Math.round(wp / totalW) : 0,
    };
  }, [leaves]);

  const [selected, setSelected] = useState<string>("");
  const [draftPct, setDraftPct] = useState<number>(0);
  // Only tasks that are still open are offered — completed ones are out of the picker
  // so the list stays short even on projects with thousands of tasks.
  const openLeaves = useMemo(
    () => leaves.filter((l) => (l.progress ?? 0) < 100 || l.name === initialTaskName),
    [leaves, initialTaskName],
  );
  useEffect(() => {
    if (!open) return;
    const pre = initialTaskName ? leaves.find((l) => l.name === initialTaskName) : undefined;
    const first = pre ?? openLeaves[0];
    setSelected(first?.name ?? "");
    setDraftPct(first?.progress ?? 0);
  }, [open, leaves, openLeaves, initialTaskName]);


  const current = leaves.find((t) => t.name === selected);
  const currentPlanned = current ? computePlannedProgress(current.startDate, current.endDate) : 0;
  const currentDependencies = current?.dependencies ?? [];
  // Find the ancestor milestone (if any) that requires approval for `current`.
  const approvalMilestone = useMemo(() => {
    const byName = new Map(items.map((i) => [i.name, i]));
    if (!current) {
      const scoped = scopeMilestone ? byName.get(scopeMilestone) : undefined;
      return scoped?.requiresApproval ? scoped : (null as Milestone | null);
    }
    let cur: Milestone | undefined = current;
    const seen = new Set<string>();
    while (cur?.parent && !seen.has(cur.parent)) {
      const p = byName.get(cur.parent);
      if (!p) break;
      if (p.requiresApproval) return p;
      seen.add(cur.parent);
      cur = p;
    }
    const scoped = scopeMilestone ? byName.get(scopeMilestone) : undefined;
    return scoped?.requiresApproval ? scoped : null;
  }, [current, items, scopeMilestone]);


  // Every leaf task that rolls up into that milestone.
  const approvalLeaves = useMemo(() => {
    if (!approvalMilestone) return [] as Milestone[];
    const byName = new Map(items.map((i) => [i.name, i]));
    const isDesc = (name: string) => {
      let c = byName.get(name);
      const seen = new Set<string>();
      while (c?.parent && !seen.has(c.parent)) {
        if (c.parent === approvalMilestone.name) return true;
        seen.add(c.parent);
        c = byName.get(c.parent);
      }
      return false;
    };
    return allLeaves.filter((l) => isDesc(l.name));
  }, [approvalMilestone, items, allLeaves]);

  // Would every child task be at 100% once we save the current draft?
  const allChildrenAt100 = useMemo(() => {
    if (!approvalMilestone || !current || approvalLeaves.length === 0) return false;
    return approvalLeaves.every((l) => {
      const p = l.name === current.name ? draftPct : (l.progress ?? 0);
      return p >= 100;
    });
  }, [approvalMilestone, approvalLeaves, current, draftPct]);

  const msApproved = approvalMilestone?.approvalStatus === "approved";
  // Decisions live in the central Approvals inbox — this panel is read-only here.
  const { approvals, addApprovalRequest, currentUser } = useApprovals();
  const gateRequest = useMemo(
    () => approvals.find(
      (a) => a.type === "milestone-gate" && a.projectId === projectId && a.ref === approvalMilestone?.name,
    ) ?? null,
    [approvals, projectId, approvalMilestone?.name],
  );
  const approvedBy = (gateRequest?.approvers ?? []).filter((a) => a.decision === "approved").map((a) => a.id);

  // Reflect the inbox decision back onto the milestone.
  useEffect(() => {
    if (gateRequest?.status === "approved" && approvalMilestone && approvalMilestone.approvalStatus !== "approved") {
      onApprove(approvalMilestone.name);
    }
    if (gateRequest?.status === "rejected" && approvalMilestone && approvalMilestone.approvalStatus !== "rejected") {
      onRejectApproval(approvalMilestone.name);
    }
  }, [gateRequest?.status, approvalMilestone?.name, approvalMilestone?.approvalStatus]);

  function save() {
    if (!current) return;
    onSetProgress(current.name, draftPct);
    toast.success(`Progress updated — ${current.name} → ${draftPct}%`);
  }

  function saveAndRequestApproval() {
    if (!approvalMilestone) return;
    if (current) onSetProgress(current.name, draftPct);
    onRequestApproval(approvalMilestone.name);
    addApprovalRequest({
      type: "milestone-gate",
      projectId,
      projectName,
      ref: approvalMilestone.name,
      title: `Milestone completion — ${approvalMilestone.name}`,
      requestedBy: currentUser.name,
      summary: [
        { label: "Milestone", after: approvalMilestone.name },
        { label: "Tasks complete", after: `${approvalLeaves.length}/${approvalLeaves.length} at 100%` },
        { label: "Planned finish", after: approvalMilestone.endDate ?? "—" },
      ],
      approvers: (approvalMilestone.approvers ?? []).map((a) => ({
        id: a.id, name: a.name, role: a.role, department: a.department, decision: "pending" as const,
      })),
    });
    toast.success(`Approval requests sent for ${approvalMilestone.name}`);
  }

  function createProjectBaseline() {
    const derived = computeDerivedSchedule(milestones, resourceRequests);
    const versionNumber = projectBaselineVersions.length + 1;

    const newVersion = {
      version: versionNumber,
      createdAt: new Date().toISOString().split('T')[0],
      snapshot: derived,
    };

    setProjectBaseline({
      version: versionNumber,
      createdAt: new Date().toISOString().split('T')[0],
      isLocked: true,
      snapshot: derived,
    });

    setProjectBaselineVersions((prev) => [...prev, newVersion]);
    toast.success(`🔒 Project Baseline v${versionNumber} created & locked — all schedule changes now require Change Requests`);
  }

  function requestChangeRequest() {
    if (!projectBaseline || !projectBaseline.isLocked) return;
    onRequestBaselineChange();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle className="text-lg">
            {current ? `Progress Update — ${current.name}` : "Progress Update"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Update task completion and review the milestone approval gate.
          </DialogDescription>
        </DialogHeader>

        {/* Overall planned vs actual (scoped when applicable) */}
        <div className="mx-6 mt-6 rounded-lg border border-border bg-secondary/20 px-5 py-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="label-eyebrow">{scopeMilestone ?? current?.parent ?? "Overall project"}</span>
            <span className={actualPct >= plannedPct ? "text-rag-green" : "text-rag-amber"}>
              {actualPct >= plannedPct ? "On / ahead of plan" : `${plannedPct - actualPct}% behind plan`}
            </span>
          </div>
          <PlanVsActualBar actual={actualPct} planned={plannedPct} />
          <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Actual <span className="num-mono text-foreground">{actualPct}%</span></span>
            <span>Planned <span className="num-mono text-foreground">{plannedPct}%</span></span>
          </div>
        </div>

        <div className="min-h-0 px-6 py-5">
          <section className="min-w-0 space-y-4 rounded-lg border border-border bg-secondary/10 p-5">
            <div className="grid grid-cols-[minmax(0,1fr)_112px] items-center gap-3">
              <div className="min-w-0 space-y-1.5">
                <div className="truncate text-sm font-medium text-foreground">
                  {current?.name ?? initialTaskName}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="relative">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    className="pr-7 text-right num-mono"
                    value={draftPct}
                    onChange={(e) => setDraftPct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                </div>
              </div>
            </div>

            {current && (
              <div className="space-y-3">
                <PlanVsActualBar actual={current.progress ?? 0} planned={currentPlanned} />
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Actual <span className="num-mono text-foreground">{current.progress ?? 0}%</span></span>
                  <span>Planned <span className="num-mono text-foreground">{currentPlanned}%</span></span>
                </div>
                <Collapsible>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-7 w-full justify-between border-t border-border/50 px-0 pt-2 text-[11px] text-muted-foreground hover:bg-transparent hover:text-foreground">
                      Task details
                      <ChevronDown className="h-3.5 w-3.5" />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pt-2">
                    <dl className="grid grid-cols-2 gap-x-5 gap-y-2 text-[11px]">
                      <div><dt className="text-muted-foreground">Start</dt><dd className="mt-0.5 text-foreground">{formatDateWithYear(current.startDate)}</dd></div>
                      <div><dt className="text-muted-foreground">End</dt><dd className="mt-0.5 text-foreground">{formatDateWithYear(current.endDate)}</dd></div>
                      <div><dt className="text-muted-foreground">Weight score</dt><dd className="mt-0.5 text-foreground">{current.weightScore ?? 1}</dd></div>
                      <div><dt className="text-muted-foreground">Parent</dt><dd className="mt-0.5 truncate text-foreground">{current.parent || "—"}</dd></div>
                      <div className="col-span-2">
                        <dt className="flex items-center justify-between gap-3 text-muted-foreground">
                          <span>Depends on</span>
                          {currentDependencies.length > 0 && <span>{currentDependencies.length} dependencies</span>}
                        </dt>
                        <dd className="mt-1.5">
                          {currentDependencies.length > 0 ? (
                            <div className="max-h-28 space-y-1 overflow-y-auto pr-1" aria-label={`${currentDependencies.length} dependencies`}>
                              {currentDependencies.map((dependency) => (
                                <div key={`${dependency.predecessor}-${dependency.relation}`} className="flex min-h-7 items-center justify-between gap-3 rounded-md border border-border bg-secondary/30 px-2.5 py-1.5">
                                  <span className="min-w-0 truncate text-foreground" title={dependency.predecessor}>{dependency.predecessor}</span>
                                  <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{depLabel(dependency)}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-foreground">{current.dep || "—"}</span>
                          )}
                        </dd>
                      </div>
                    </dl>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            )}

          </section>
        </div>

        <div className="flex items-center justify-between gap-3 px-6 pb-6">
          <p className="text-[11px] leading-tight text-muted-foreground">
            Progress rolls up from child tasks by weight.
          </p>
          <Button
            onClick={allChildrenAt100 && !msApproved ? saveAndRequestApproval : save}
            disabled={!current || (allChildrenAt100 && approvalMilestone?.approvalStatus === "pending")}
            variant="primary"
            className="shrink-0 px-5"
          >
            {allChildrenAt100 && !msApproved
              ? approvalMilestone?.approvalStatus === "pending"
                ? "Waiting for Approval"
                : approvalMilestone?.approvalStatus === "rejected"
                  ? "Re-send Approval Request"
                  : "Send Approval Request"
              : "Save update"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PlanVsActualBar({ actual, planned }: { actual: number; planned: number }) {
  const a = Math.max(0, Math.min(100, actual));
  const p = Math.max(0, Math.min(100, planned));
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <span className="w-3 text-[9px] uppercase tracking-wide text-accent">A</span>
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-secondary/60">
          <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${a}%` }} />
        </div>
        <span className="num-mono w-8 shrink-0 text-right text-[10px] text-accent">{a}%</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="w-3 text-[9px] uppercase tracking-wide text-rag-blue">P</span>
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-secondary/40">
          <div className="absolute inset-y-0 left-0 bg-rag-blue" style={{ width: `${p}%` }} />
        </div>
        <span className="num-mono w-8 shrink-0 text-right text-[10px] text-rag-blue">{p}%</span>
      </div>
    </div>
  );
}


// ── Business Trips tab ───────────────────────────────────────────────────────
function BusinessTripsTab({ pm }: { pm: string }) {
  const [trips, setTrips] = useState<Trip[]>([
    { id: "T-01", purpose: "Site survey", dest: "Dubai, UAE", dates: "12 Jun – 15 Jun", travelers: "Sara, Mei", cost: "$5.2K", rag: "green", status: "Completed" },
    { id: "T-02", purpose: "Vendor workshop", dest: "Munich, DE", dates: "08 Jul – 11 Jul", travelers: "K. Bauer", cost: "$3.0K", rag: "green", status: "Completed" },
    { id: "T-03", purpose: "User training", dest: "Riyadh, KSA", dates: "18 Aug – 22 Aug", travelers: "H. Tanaka, Priya, +2", cost: "$9.8K", rag: "amber", status: "Booked" },
    { id: "T-04", purpose: "Go-live support", dest: "Doha, QA", dates: "14 Sep – 28 Sep", travelers: "John, Mei, +2", cost: "$6.5K", rag: "blue", status: "Planned" },
  ]);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-4">
        {[
          { l: "Trips Planned", v: String(trips.length) },
          { l: "Travelers", v: "9" },
          { l: "Total Budget", v: "$24.5K" },
          { l: "Spent", v: "$8.2K", c: "text-rag-green" },
        ].map((k) => (
          <div key={k.l} className="glass-card p-4">
            <div className="label-eyebrow">{k.l}</div>
            <div className={`mt-1 text-lg font-medium num-mono ${k.c ?? "text-foreground"}`}>{k.v}</div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <div className="label-eyebrow">Trips</div>
        <LogTripDialog
          teamMembers={[pm, "Mei Chen", "Priya Iyer", "Diego Ortiz", "K. Bauer", "H. Tanaka"]}
          onAdd={(t) => setTrips((prev) => [...prev, { ...t, id: `T-${String(prev.length + 1).padStart(2, "0")}` }])}
        />
      </div>
      <div className="">
        <Table>
          <TableHeader><TableRow className="hover:bg-transparent bg-transparent border-0"><TableHead>Trip</TableHead><TableHead>Purpose</TableHead><TableHead>Destination</TableHead><TableHead>Dates</TableHead><TableHead>Travelers</TableHead><TableHead>Cost</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{trips.map((r) => (
            <TableRow key={r.id} className="bg-table-row-bg hover:bg-table-row-hover border-0">
              <TableCell className="font-medium text-foreground">{r.id}</TableCell>
              <TableCell>{r.purpose}</TableCell>
              <TableCell>{r.dest}</TableCell>
              <TableCell className="text-xs text-muted-foreground">{r.dates}</TableCell>
              <TableCell className="text-xs">{r.travelers}</TableCell>
              <TableCell className="num-mono">{r.cost}</TableCell>
              <TableCell><RagBadge rag={r.rag} label={r.status} /></TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
      </div>
    </div>
  );
}

/**
 * Logging an actual is bookkeeping, not re-planning: it stays available after the
 * baseline is locked so no Change Plan is needed to record a payment or expense.
 */
function AddActualDialog({ title, onAdd, validateAmount }: { title: string; onAdd: (a: ActualEntry) => void; validateAmount?: (amount: number) => string | null }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState("");

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) { setName(""); setDate(""); setAmount(""); } }}>
      <DialogTrigger asChild>
        <Button
          size="icon"
          variant="secondary"
          data-ds-size="auto"
          className="h-9 w-9 shrink-0 rounded-full border border-border/60 !bg-[var(--btn-secondary-bg)] text-accent-secondary hover:!bg-[var(--btn-secondary-bg-hover)]"
          title={title}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Recorded against the planned line — no change request required.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Invoice INV-0021" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Date</Label>
              <DatePicker value={date} onChange={setDate} placeholder="Pick a date" />
            </div>
            <div className="grid gap-1.5">
              <Label>Amount ($)</Label>
              <Input type="number" min={0} step={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            onClick={() => {
              const amt = fromDollarInput(amount);
              if (!name.trim() || !date.trim() || isNaN(amt)) { toast.error("Name, date and amount are required"); return; }
              // Actuals can never exceed the planned amount — utilization is capped at 100%.
              const err = validateAmount?.(amt);
              if (err) { toast.error(err, { title: "Actual exceeds the planned amount" }); return; }
              onAdd({ name: name.trim(), date: date.trim(), amount: amt, note: name.trim() });
              setOpen(false);
              toast.done("Actual", "added");
            }}
          >
            Add actual spend
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function actualDatePickerValue(value?: string) {
  if (!value || value === "—") return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parsed = new Date(`${value}, 2026`);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
}

/**
 * Edit an already-logged actual (payment/expense) — bookkeeping, not re-planning,
 * so this stays available regardless of baseline lock, same as AddActualDialog.
 */
function EditActualDialog({
  entry, onOpenChange, onSave, validateAmount,
}: {
  entry: ActualEntry | null;
  onOpenChange: (open: boolean) => void;
  onSave: (patch: ActualEntry) => void;
  validateAmount?: (amount: number) => string | null;
}) {
  const [name, setName] = useState(entry?.name ?? entry?.note ?? "");
  const [date, setDate] = useState(actualDatePickerValue(entry?.date));
  const [amount, setAmount] = useState(entry ? toDollarInput(entry.amount) : "");

  useEffect(() => {
    if (!entry) return;
    setName(entry.name ?? entry.note ?? "");
    setDate(actualDatePickerValue(entry.date));
    setAmount(toDollarInput(entry.amount));
  }, [entry]);

  return (
    <Dialog open={!!entry} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Edit actual spend</DialogTitle>
          <DialogDescription>Recorded against the planned line — no change request required.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Invoice INV-0021" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Date</Label>
              <DatePicker value={date} onChange={setDate} placeholder="Pick a date" />
            </div>
            <div className="grid gap-1.5">
              <Label>Amount ($)</Label>
              <Input type="number" min={0} step={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={() => {
              const amt = fromDollarInput(amount);
              if (!name.trim() || !date.trim() || isNaN(amt)) { toast.error("Name, date and amount are required"); return; }
              const err = validateAmount?.(amt);
              if (err) { toast.error(err, { title: "Actual exceeds the planned amount" }); return; }
              onSave({ name: name.trim(), date: date.trim(), amount: amt, note: name.trim() });
              onOpenChange(false);
              toast.done("Actual", "updated");
            }}
          >
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Edit dialog for a planned cost line (mirrors the revenue line editor). */
function EditCostRowDialog({
  entry, categories, milestoneNames, onOpenChange, onSave,
}: {
  entry: CostEntry | null;
  categories: string[];
  milestoneNames: string[];
  onOpenChange: (open: boolean) => void;
  onSave: (patch: Partial<CostEntry>) => void;
}) {
  const [cat, setCat] = useState(entry?.cat ?? "");
  const [desc, setDesc] = useState(entry?.desc ?? "");
  const [plan, setPlan] = useState(entry ? toDollarInput(entry.b) : "");
  const [linkKind, setLinkKind] = useState<"fixed" | "milestone">(entry?.linkKind === "milestone" ? "milestone" : "fixed");
  const [linkRef, setLinkRef] = useState(entry?.linkRef ?? "");

  useEffect(() => {
    if (!entry) return;
    setCat(entry.cat ?? ""); setDesc(entry.desc ?? "");
    setPlan(toDollarInput(entry.b));
    setLinkKind(entry.linkKind === "milestone" ? "milestone" : "fixed");
    setLinkRef(entry.linkRef ?? "");
  }, [entry]);

  const catOptions = Array.from(new Set([...categories, entry?.cat ?? ""].filter(Boolean)));
  const msOptions = Array.from(new Set([...milestoneNames, entry?.linkKind === "milestone" ? (entry?.linkRef ?? "") : ""].filter(Boolean)));

  return (
    <Dialog open={!!entry} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit cost line</DialogTitle>
          <DialogDescription>Update the category, planned amount, and whether the line is tied to a milestone or a fixed date.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Name</Label>
            <Input value={desc} onChange={(e) => setDesc(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label>Category</Label>
            <Select value={cat} onValueChange={setCat}>
              <SelectTrigger><SelectValue placeholder="Select category…" /></SelectTrigger>
              <SelectContent>
                {catOptions.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Planned ($)</Label>
              <Input type="number" min={0} step={1} value={plan} onChange={(e) => setPlan(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label>Linked to</Label>
              <RadioGroup
                value={linkKind}
                onValueChange={(v) => { setLinkKind(v as "fixed" | "milestone"); setLinkRef(""); }}
                className="flex items-center gap-5"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="fixed" id="edit-cost-link-fixed" />
                  <Label htmlFor="edit-cost-link-fixed" className="cursor-pointer text-sm font-normal text-muted-foreground">Fixed date</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="milestone" id="edit-cost-link-milestone" />
                  <Label htmlFor="edit-cost-link-milestone" className="cursor-pointer text-sm font-normal text-muted-foreground">Milestone</Label>
                </div>
              </RadioGroup>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>{linkKind === "milestone" ? "Milestone" : "Date"}</Label>
            {linkKind === "milestone" ? (
              <Select value={linkRef} onValueChange={setLinkRef}>
                <SelectTrigger><SelectValue placeholder="Select milestone…" /></SelectTrigger>
                <SelectContent>
                  {msOptions.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                </SelectContent>
              </Select>
            ) : (
              <Input type="date" value={linkRef} onChange={(e) => setLinkRef(e.target.value)} placeholder="e.g. 2025-06-15" />
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={() => {
              const p = fromDollarInput(plan);
              if (isNaN(p)) { toast.error("Planned amount is required"); return; }
              // The plan must still cover everything already logged as actual (utilization caps at 100%).
              const loggedActual = (entry?.actuals ?? (entry && entry.a > 0 ? [{ amount: entry.a, date: "—" }] : [])).reduce((s, a) => s + a.amount, 0);
              if (p < loggedActual - 0.0001) {
                toast.error(`This line already has ${money(loggedActual)} logged as actual. The planned amount can't be lower than that.`, { title: "Planned amount too low" });
                return;
              }
              if (linkKind === "milestone" && !linkRef) { toast.error("Please pick a milestone"); return; }
              onSave({ cat: cat || undefined, desc: desc.trim() || undefined, b: p, linkKind, linkRef });
              onOpenChange(false);
              toast.done("Cost line", "updated");
            }}
          >
            Save changes
          </Button>
        </DialogFooter>

      </DialogContent>
    </Dialog>
  );
}

// ── Financial plan baseline helpers ─────────────────────────────────────────
type FinancialPlan = { cost: CostEntry[]; rev: RevEntry[] };
/** Planned (baselined) fields only — logged actuals are bookkeeping and never need a Change Plan. */
const COST_PLAN_FIELDS: Array<{ key: keyof CostEntry; label: string }> = [
  { key: "c", label: "Cost item" }, { key: "cat", label: "Category" }, { key: "desc", label: "Description" },
  { key: "b", label: "Planned amount" }, { key: "classification", label: "CapEx/OpEx" }, { key: "ctype", label: "Type" },
  { key: "linkKind", label: "Date link" }, { key: "linkRef", label: "Date / milestone" }, { key: "breakdown", label: "Breakdown" },
];
const REV_PLAN_FIELDS: Array<{ key: keyof RevEntry; label: string }> = [
  { key: "ms", label: "Milestone" }, { key: "evt", label: "Event" }, { key: "plan", label: "Planned amount" },
  { key: "date", label: "Date" }, { key: "linkKind", label: "Date link" },
];
function fmtPlanValue(v: unknown, isAmount = false): string {
  if (v == null || v === "") return "—";
  if (isAmount && typeof v === "number") return money(v);
  if (Array.isArray(v)) return v.length ? `${v.length} line${v.length === 1 ? "" : "s"}` : "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}
/** Basic-info edits made during Change Plan; item labels use the "Info · " section prefix. */
function diffProjectInfo(base: Project, cur: Project) {
  const moneyOrDash = (v?: number) => (v == null ? "—" : money(v));
  const list = (v?: string[]) => (v && v.length ? v.join(", ") : "—");
  const fields: Array<{ label: string; get: (p: Project) => string }> = [
    { label: "Name", get: (p) => p.name || "—" },
    { label: "Code", get: (p) => p.code || "—" },
    { label: "Business line", get: (p) => p.businessLine || "—" },
    { label: "Departments", get: (p) => list(p.department) },
    { label: "Project manager", get: (p) => p.pm || "—" },
    { label: "Client", get: (p) => p.client || "—" },
    { label: "Start date", get: (p) => (p.startDate ? formatDateWithYear(p.startDate) : "—") },
    { label: "End date", get: (p) => (p.endDate ? formatDateWithYear(p.endDate) : "—") },
    { label: "Budget", get: (p) => moneyOrDash(p.budgetTotal) },
    { label: "Expected revenue", get: (p) => moneyOrDash(p.expectedRevenue) },
    { label: "Stage", get: (p) => p.stage || "—" },
    { label: "Tags", get: (p) => list(p.tags) },
    { label: "Calendar", get: (p) => p.calendarId || "—" },
  ];
  const out: Array<{ item: string; field: string; oldValue: string; newValue: string }> = [];
  for (const f of fields) {
    const o = f.get(base);
    const n = f.get(cur);
    if (o !== n) out.push({ item: `Info · ${base.name || cur.name}`, field: f.label, oldValue: o, newValue: n });
  }
  return out;
}
function diffFinancialPlan(base: FinancialPlan, cur: FinancialPlan) {
  const out: Array<{ item: string; field: string; oldValue: string; newValue: string }> = [];
  const run = <T,>(baseList: T[], curList: T[], keyOf: (e: T, i: number) => string, labelOf: (e: T) => string, fields: Array<{ key: keyof T; label: string }>, prefix: string) => {
    const baseBy = new Map(baseList.map((e, i) => [keyOf(e, i), e]));
    const curKeys = new Set(curList.map((e, i) => keyOf(e, i)));
    curList.forEach((e, i) => {
      const b = baseBy.get(keyOf(e, i));
      const item = `${prefix} · ${labelOf(e)}`;
      if (!b) { out.push({ item, field: "Item", oldValue: "—", newValue: "Added" }); return; }
      for (const f of fields) {
        const o = (b as any)[f.key]; const n = (e as any)[f.key];
        if (JSON.stringify(o ?? null) !== JSON.stringify(n ?? null)) out.push({ item, field: f.label, oldValue: fmtPlanValue(o, f.key === "b" || f.key === "plan"), newValue: fmtPlanValue(n, f.key === "b" || f.key === "plan") });
      }
    });
    baseList.forEach((e, i) => { if (!curKeys.has(keyOf(e, i))) out.push({ item: `${prefix} · ${labelOf(e)}`, field: "Item", oldValue: "Existed", newValue: "Removed" }); });
  };
  run(base.cost, cur.cost, (e) => `${e.c}|${e.desc ?? ""}`, (e) => e.desc || e.c, COST_PLAN_FIELDS, "Cost");
  run(base.rev, cur.rev, (e) => `${e.ms}|${e.evt}`, (e) => e.evt, REV_PLAN_FIELDS, "Revenue");
  return out;
}
/** Demo history: older baselines carried smaller planned amounts so version switching shows real differences. */
function demoFinancialVersion(plan: FinancialPlan, factor: number, dropLast: boolean): FinancialPlan {
  const round = (n: number) => Math.round(n * factor * 100) / 100;
  const cost = plan.cost.map((e) => ({ ...e, b: round(e.b), a: Math.min(e.a, round(e.b)) }));
  const rev = plan.rev.map((e) => ({ ...e, plan: round(e.plan) }));
  return { cost: dropLast ? cost.slice(0, -1) : cost, rev };
}

// ── Financials tab — Cost / Revenue split ────────────────────────────────────
function FinancialsTab({
  mode, project, milestones, isNew, onDataAdded, canEdit = true, onMilestoneClick, cost, setCost, rev, setRev, allowActuals = true,
}: { mode: "cost" | "revenue"; project: typeof projects[number]; milestones: Milestone[]; isNew: boolean; onDataAdded: () => void; canEdit?: boolean; onMilestoneClick?: (name: string) => void; cost: CostEntry[]; setCost: React.Dispatch<React.SetStateAction<CostEntry[]>>; rev: RevEntry[]; setRev: React.Dispatch<React.SetStateAction<RevEntry[]>>; allowActuals?: boolean }) {
  const milestoneNames = useMemo(
    () => milestones.filter((m) => m.kind === "Milestone").map((m) => m.name),
    [milestones],
  );
  const costEntries = cost;
  const setCostEntries = setCost;
  const revEntries = rev;
  const setRevEntries = setRev;
  // Editing is governed by the single project-level baseline (see the project header).
  useLogListChanges(costEntries, { project: project.name, kind: "Financials", by: project.pm, ref: "Cost", key: (e) => e.c, label: (e) => e.c, noun: "Cost line" });
  useLogListChanges(revEntries, { project: project.name, kind: "Financials", by: project.pm, ref: "Revenue", key: (e) => `${e.ms}|${e.evt}`, label: (e) => e.evt, noun: "Revenue line" });
  const displayCost = costEntries;
  const displayRev = revEntries;

  /** Cost/revenue dates linked to a milestone always follow the milestone's planned finish. */
  const milestoneEnd = useCallback(
    (name?: string) => milestones.find((m) => m.name === name)?.endDate ?? "",
    [milestones],
  );
  const costDate = useCallback(
    (e: CostEntry) => (e.linkKind === "milestone" ? milestoneEnd(e.linkRef) || e.linkRef || "—" : e.linkRef || "—"),
    [milestoneEnd],
  );
  const revDate = useCallback(
    (e: RevEntry) => (e.linkKind === "milestone" ? milestoneEnd(e.ms) || e.date || "—" : e.date || "—"),
    [milestoneEnd],
  );

  /* Cost breakdown search (by cost line name) + filters (category, CapEx/OpEx).
   * Computed before the totals so the KPI cards above the toolbar reflect the active filters. */
  const [costQuery, setCostQuery] = useState("");
  const [costCatFilter, setCostCatFilter] = useState<string[]>([]);
  const [costTypeFilter, setCostTypeFilter] = useState("all");

  const costCategoryNames = useMemo(() => DEFAULT_COST_CATEGORIES.map((c) => c.name), []);

  const costCatOptions = useMemo(() => {
    const present = displayCost.map((e) => e.cat ?? e.c).filter(Boolean) as string[];
    return Array.from(new Set([...costCategoryNames, ...present]));
  }, [costCategoryNames, displayCost]);

  /** Keep the original index so row actions still patch the right entry while filtered. */
  const filteredCost = useMemo(() => {
    const q = costQuery.trim().toLowerCase();
    return displayCost
      .map((e, i) => ({ e, i }))
      .filter(({ e }) => {
        const name = (e.desc ?? e.c ?? "").toLowerCase();
        if (q && !name.includes(q)) return false;
        const cat = e.cat ?? e.c ?? "";
        if (costCatFilter.length > 0 && !costCatFilter.includes(cat)) return false;
        if (costTypeFilter !== "all") {
          const type = e.classification === "capex" ? "CapEx" : "OpEx";
          if (type !== costTypeFilter) return false;
        }
        return true;
      });
  }, [displayCost, costQuery, costCatFilter, costTypeFilter]);

  const costIdxMap = useMemo(() => filteredCost.map((x) => x.i), [filteredCost]);
  const costRows = useMemo(() => filteredCost.map((x) => x.e), [filteredCost]);

  const costTotals = useMemo(() => {
    const planned = costRows.reduce((s, e) => s + e.b, 0);
    const actual = costRows.reduce((s, e) => s + e.a, 0);
    // Actuals are capped per line at the planned amount, so utilization never exceeds 100%.
    return { planned, actual, util: planned ? Math.min(100, Math.round((actual / planned) * 100)) : 0 };
  }, [costRows]);
  const revTotals = useMemo(() => {
    const planned = displayRev.reduce((s, e) => s + e.plan, 0);
    const actual = displayRev.reduce((s, e) => s + (e.act ?? 0), 0);
    // Payments are capped per event at its planned amount, so collected never exceeds 100%.
    return { planned, actual, util: planned ? Math.min(100, Math.round((actual / planned) * 100)) : 0 };
  }, [displayRev]);

  /** Expected revenue entered at project setup; the revenue plan is reconciled against it. */
  const expectedRevenue = project.expectedRevenue ?? null;
  const revVariance = expectedRevenue != null ? revTotals.planned - expectedRevenue : 0;
  const revMismatch = expectedRevenue != null && Math.abs(revVariance) > 0.0001;

  /* Revenue breakdown search (by event name) + filters (status, actual payment date range). */
  const [revQuery, setRevQuery] = useState("");
  const [revStatusFilter, setRevStatusFilter] = useState("all");
  const [revDateFilter, setRevDateFilter] = useState<{ from: string; to: string }>({ from: "", to: "" });

  const filteredRev = useMemo(() => {
    const q = revQuery.trim().toLowerCase();
    const { from, to } = revDateFilter;
    const rangeActive = Boolean(from || to);
    return displayRev
      .map((e, i) => ({ e, i }))
      .filter(({ e }) => {
        if (q && !(e.evt ?? "").toLowerCase().includes(q)) return false;
        if (revStatusFilter !== "all") {
          const collected = e.plan ? Math.min(100, Math.round(((e.act ?? 0) / e.plan) * 100)) : 0;
          if (revStatusOf(collected, revDate(e)).sl !== revStatusFilter) return false;
        }
        if (rangeActive) {
          const parseActualDate = (raw: string): Date | null => {
            /* Legacy display strings like "02 May" carry no year — assume the current one.
             * Checked first: new Date("02 May") parses as year 2001 in some engines. */
            const m = /^(\d{1,2})\s+([A-Za-z]{3,})$/.exec(raw.trim());
            if (m) {
              const d = new Date(`${m[2]} ${m[1]}, ${new Date().getFullYear()}`);
              return Number.isNaN(d.getTime()) ? null : d;
            }
            const iso = new Date(raw);
            return Number.isNaN(iso.getTime()) ? null : iso;
          };
          const actualDates = (e.actuals ?? (e.act != null ? [{ amount: e.act, date: e.date }] : []))
            .map((a) => parseActualDate(a.date))
            .filter((d): d is Date => d !== null);
          const inRange = actualDates.some((d) => {
            if (from && d < new Date(from)) return false;
            if (to) {
              const end = new Date(to); end.setHours(23, 59, 59, 999);
              if (d > end) return false;
            }
            return true;
          });
          if (!inRange) return false;
        }
        return true;
      });
  }, [displayRev, revQuery, revStatusFilter, revDateFilter, revDate]);

  const revIdxMap = useMemo(() => filteredRev.map((x) => x.i), [filteredRev]);
  const revRows = useMemo(() => filteredRev.map((x) => x.e), [filteredRev]);

  const addLinkDialog = (kind: "cost" | "revenue") => (
    <AddFinanceLinkDialog
      milestoneNames={milestoneNames}
      defaultType={kind}
      lockKind
      label={kind === "cost" ? "Add cost line" : "Add revenue line"}
      onAddCost={(e) => { setCostEntries((prev) => [...prev, e]); onDataAdded(); }}
      onAddRevenue={(e) => { setRevEntries((prev) => [...prev, e]); onDataAdded(); }}
    />
  );

  return (
    <div className="space-y-4">
      {isNew && (
        <EmptyState
          art="coins"
          title="No budget set up yet"
          description="Add cost items and — for client projects — the revenue plan for this project."
        />
      )}

      {mode === "cost" ? (
        <div className="space-y-4">
          <div>
            <PageToolbar
              query={costQuery}
              onQueryChange={setCostQuery}
              placeholder="Search Cost line name…"
              filterGroups={[
                {
                  key: "category",
                  label: "Categories",
                  mode: "multi",
                  value: costCatFilter,
                  onChange: setCostCatFilter,
                  options: [{ value: "all", label: "All categories" }, ...costCatOptions.map((c) => ({ value: c, label: c }))],
                },
                capexOpexGroup(costTypeFilter, setCostTypeFilter),
              ]}
              trailing={canEdit ? addLinkDialog("cost") : undefined}
            />
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            {[
              { l: "Total Budget", v: money(project.budgetTotal) },
              { l: "Planned cost", v: money(costTotals.planned) },
              { l: "Actual spent", v: money(costTotals.actual) },
              { l: "Utilization", v: `${costTotals.util}%`, c: costTotals.util > 100 ? "text-rag-red" : costTotals.util > 85 ? "text-rag-amber" : "text-rag-green" },
            ].map((k) => {
              // Utilization turns red when actual spend has exceeded the planned budget.
              const isUtilRed = k.l === "Utilization" && costTotals.util > 100;
              return (
              <div key={k.l} className="glass-card p-4">
                <div className="label-eyebrow">{k.l}</div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className={`mt-1 text-lg font-medium num-mono ${k.c ?? "text-foreground"}`}>{k.v}</div>
                  </TooltipTrigger>
                  {isUtilRed && (
                    <TooltipContent>Actual is more than the planned</TooltipContent>
                  )}
                </Tooltip>
              </div>
              );
            })}
          </div>

          <div>
            <CostBreakdownTable
              entries={costRows}
              canEdit={canEdit}
              allowActuals={allowActuals}
              categories={costCategoryNames}
              milestoneNames={milestoneNames}
              dateOf={costDate}
              totals={costTotals}
              onMilestoneClick={onMilestoneClick}
              onSave={(rowIdx, patch) => { const idx = costIdxMap[rowIdx]; setCostEntries((prev) => prev.map((e, i) => (i === idx ? { ...e, ...patch } : e))); }}
              onDelete={(rowIdx) => { const idx = costIdxMap[rowIdx]; setCostEntries((prev) => prev.filter((_, i) => i !== idx)); }}
              onAddActual={(rowIdx, actual) => {
                const idx = costIdxMap[rowIdx];
                setCostEntries((prev) =>
                  prev.map((e, i) => {
                    if (i !== idx) return e;
                    const actuals = [...(e.actuals ?? (e.a > 0 ? [{ amount: e.a, date: "—", note: "Opening actual" }] : [])), actual];
                    return { ...e, actuals, a: actuals.reduce((s, x) => s + x.amount, 0) };
                  }),
                );
              }}
              onEditActual={(rowIdx, actualIdx, patch) => {
                const idx = costIdxMap[rowIdx];
                setCostEntries((prev) =>
                  prev.map((e, i) => {
                    if (i !== idx) return e;
                    const actuals = e.actuals ?? (e.a > 0 ? [{ amount: e.a, date: "—", note: "Opening actual" }] : []);
                    const updated = actuals.map((a, ai) => (ai === actualIdx ? { ...a, ...patch } : a));
                    return { ...e, actuals: updated, a: updated.reduce((s, x) => s + x.amount, 0) };
                  }),
                );
              }}
              onDeleteActual={(rowIdx, actualIdx) => {
                const idx = costIdxMap[rowIdx];
                setCostEntries((prev) =>
                  prev.map((e, i) => {
                    if (i !== idx) return e;
                    const actuals = e.actuals ?? (e.a > 0 ? [{ amount: e.a, date: "—", note: "Opening actual" }] : []);
                    const updated = actuals.filter((_, ai) => ai !== actualIdx);
                    return { ...e, actuals: updated, a: updated.reduce((s, x) => s + x.amount, 0) };
                  }),
                );
              }}
            />
          </div>
        </div>

      ) : (
          <div className="space-y-4">
          <div>
            <PageToolbar
              query={revQuery}
              onQueryChange={setRevQuery}
              placeholder="Search by event name…"
              filterGroups={[
                {
                  key: "status",
                  label: "Status",
                  value: revStatusFilter,
                  onChange: setRevStatusFilter,
                  options: [
                    { value: "all", label: "All statuses" },
                    ...REV_STATUSES.map((s) => ({ value: s.sl, label: s.sl })),
                  ],
                },
                {
                  key: "date",
                  label: "Actual date",
                  mode: "daterange",
                  value: revDateFilter,
                  onChange: setRevDateFilter,
                },
              ]}
              trailing={canEdit ? addLinkDialog("revenue") : undefined}
            />
          </div>

          <div className={`grid gap-3 ${expectedRevenue != null ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
            {[
              ...(expectedRevenue != null
                ? [{ l: "Expected revenue", v: money(expectedRevenue), n: "Entered at project setup" }]
                : []),
              {
                l: "Planned in revenue plan",
                v: money(revTotals.planned),
                c: revMismatch ? "text-rag-amber" : undefined,
                n: revMismatch
                  ? `${revVariance > 0 ? "Over" : "Under"} expected revenue by ${money(Math.abs(revVariance))}`
                  : expectedRevenue != null
                    ? "Matches expected revenue"
                    : undefined,
              },
              { l: "Received", v: money(revTotals.actual) },
              { l: "Collected", v: `${revTotals.util}%`, c: revTotals.util >= 100 ? "text-rag-green" : "text-rag-amber" },
            ].map((k) => (
              <div key={k.l} className="glass-card p-4">
                <div className="label-eyebrow">{k.l}</div>
                <div className={`mt-1 text-lg font-medium num-mono ${k.c ?? "text-foreground"}`}>{k.v}</div>
                {k.n && <div className={`mt-1 text-[11px] ${revMismatch && k.l === "Planned in revenue plan" ? "text-rag-amber" : "text-muted-foreground"}`}>{k.n}</div>}
              </div>
            ))}
          </div>

          <div>
            <RevenuePlanTable
                entries={revRows}
                canEdit={canEdit}
                allowActuals={allowActuals}
                milestoneNames={milestoneNames}
                dateOf={revDate}
                totals={revTotals}
                onMilestoneClick={onMilestoneClick}
                onSave={(rowIdx, patch) => { const idx = revIdxMap[rowIdx]; setRevEntries((prev) => prev.map((e, i) => i === idx ? { ...e, ...patch } : e)); }}
                onDelete={(rowIdx) => { const idx = revIdxMap[rowIdx]; setRevEntries((prev) => prev.filter((_, i) => i !== idx)); }}
                onAddActual={(rowIdx, actual) => {
                  const idx = revIdxMap[rowIdx];
                  setRevEntries((prev) =>
                    prev.map((e, i) => {
                      if (i !== idx) return e;
                      const actuals = [...(e.actuals ?? (e.act != null ? [{ amount: e.act, date: e.date }] : [])), actual];
                      const total = actuals.reduce((s, x) => s + x.amount, 0);
                      const collected = e.plan ? total / e.plan : 0;
                      const status = collected >= 1 ? REV_STATUSES[2] : REV_STATUSES[1];
                      return { ...e, actuals, act: total, s: status.s, sl: status.sl };
                    }),
                  );
                }}
                onEditActual={(rowIdx, actualIdx, patch) => {
                  const idx = revIdxMap[rowIdx];
                  setRevEntries((prev) =>
                    prev.map((e, i) => {
                      if (i !== idx) return e;
                      const actuals = e.actuals ?? (e.act != null ? [{ amount: e.act, date: e.date }] : []);
                      const updated = actuals.map((a, ai) => (ai === actualIdx ? { ...a, ...patch } : a));
                      const total = updated.reduce((s, x) => s + x.amount, 0);
                      const collected = e.plan ? total / e.plan : 0;
                      const status = collected >= 1 ? REV_STATUSES[2] : REV_STATUSES[1];
                      return { ...e, actuals: updated, act: total, s: status.s, sl: status.sl };
                    }),
                  );
                }}
                onDeleteActual={(rowIdx, actualIdx) => {
                  const idx = revIdxMap[rowIdx];
                  setRevEntries((prev) =>
                    prev.map((e, i) => {
                      if (i !== idx) return e;
                      const actuals = e.actuals ?? (e.act != null ? [{ amount: e.act, date: e.date }] : []);
                      const updated = actuals.filter((_, ai) => ai !== actualIdx);
                      const total = updated.reduce((s, x) => s + x.amount, 0);
                      const collected = e.plan ? total / e.plan : 0;
                      const status = total === 0 ? REV_STATUSES[0] : collected >= 1 ? REV_STATUSES[2] : REV_STATUSES[1];
                      return { ...e, actuals: updated, act: updated.length > 0 ? total : null, s: status.s, sl: status.sl };
                    }),
                  );
                }}
              />
            </div>
          </div>
      )}
    </div>
  );
}

/** Revenue plan with one row per planned event; expanding a row reveals its logged actuals. */
export function RevenuePlanTable({
  entries, canEdit, milestoneNames, dateOf, totals, onSave, onDelete, onAddActual, onEditActual, onDeleteActual, onMilestoneClick, allowActuals = true, readOnly = false,
}: {
  entries: RevEntry[];
  canEdit: boolean;
  allowActuals?: boolean;
  readOnly?: boolean;
  milestoneNames: string[];
  dateOf: (e: RevEntry) => string;
  totals: { planned: number; actual: number; util: number };
  onSave: (idx: number, patch: Partial<RevEntry>) => void;
  onDelete: (idx: number) => void;
  onAddActual: (idx: number, actual: ActualEntry) => void;
  onEditActual: (idx: number, actualIdx: number, patch: ActualEntry) => void;
  onDeleteActual: (idx: number, actualIdx: number) => void;
  onMilestoneClick?: (name: string) => void;
}) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const expandableRev = entries.filter((r) => (r.actuals ?? (r.act != null ? [r.act] : [])).length > 0).map((r) => r.ms);
  const toggle = (key: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [pendingDeleteIdx, setPendingDeleteIdx] = useState<number | null>(null);
  const [editingActual, setEditingActual] = useState<{ rowIdx: number; actualIdx: number } | null>(null);
  const [pendingDeleteActual, setPendingDeleteActual] = useState<{ rowIdx: number; actualIdx: number } | null>(null);

  return (
    <>
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent bg-transparent border-0">
          <TableHead className="w-8">
            <CollapseAllToggle
              anyExpanded={expandableRev.some((k) => expanded.has(k))}
              disabled={expandableRev.length === 0}
              onCollapseAll={() => setExpanded(new Set())}
              onExpandAll={() => setExpanded(new Set(expandableRev))}
            />
          </TableHead>
          <TableHead>Revenue event</TableHead>
          <TableHead className="text-right">Planned ($)</TableHead>
          <TableHead className="text-right">Actual ($)</TableHead>
          <TableHead className="text-right">Collected</TableHead>
          <TableHead>Linked to</TableHead>
          <TableHead>Expected date</TableHead>
          <TableHead className="w-40 text-center">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((r, idx) => {
          const actuals = r.actuals ?? (r.act != null ? [{ amount: r.act, date: r.date }] : []);
          const actual = actuals.reduce((s, a) => s + a.amount, 0);
          // Payments may never exceed the event's planned amount, so collected is capped at 100%.
          const util = r.plan ? Math.min(100, Math.round((actual / r.plan) * 100)) : 0;
          const remaining = Math.max(0, r.plan - actual);
          const overPlanMessage = (amt: number, allowed: number) =>
            amt > allowed + 0.0001
              ? `Total payments can't exceed the planned ${money(r.plan)}. This payment can be at most ${money(allowed)} — increase the Planned amount to record more.`
              : null;
          const open = expanded.has(r.ms);
          // Status is derived from collection + expected date, so Overdue appears without a stored flag.
          const status = revStatusOf(util, dateOf(r));
          const linkedMs = r.linkKind === "milestone" && milestoneNames.includes(r.ms) ? r.ms : undefined;
          return (
            <Fragment key={r.ms}>
              <TableRow
                className={`bg-table-row-bg border-0 ${actuals.length > 0 ? "cursor-pointer" : ""}`}
                data-state={open ? "selected" : undefined}
                onClick={actuals.length > 0 ? () => toggle(r.ms) : undefined}
              >
                <TableCell onClick={(ev) => ev.stopPropagation()}>
                  {actuals.length > 0 && (
                    <Button
                      type="button" variant="ghost" size="icon"
                      aria-label={open ? "Collapse actuals" : "Expand actuals"}
                      aria-expanded={open}
                      onClick={() => toggle(r.ms)}
                      className="h-7 w-7 rounded-md text-muted-foreground hover:bg-transparent hover:text-muted-foreground"
                    >
                      {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">{r.evt}</TableCell>
                <TableCell className="num-mono text-right">{money(r.plan)}</TableCell>
                <TableCell className="num-mono text-right">{actual > 0 ? money(actual) : "—"}</TableCell>
                <TableCell className={`num-mono text-right ${util >= 100 ? "text-rag-green" : util > 0 ? "text-rag-amber" : "text-muted-foreground"}`}>{util}%</TableCell>
                <TableCell className="text-xs" onClick={(ev) => ev.stopPropagation()}>
                  {linkedMs && !readOnly ? (
                    <button
                      type="button"
                      onClick={() => onMilestoneClick?.(linkedMs)}
                      title={`View “${linkedMs}” in Project Schedule`}
                      className="inline-flex items-center gap-1.5 rounded bg-accent/15 px-1.5 py-0.5 text-[11px] text-accent hover:bg-accent/25"
                    >
                      {r.ms}
                    </button>
                  ) : (
                    <span className="inline-flex items-center rounded bg-secondary/40 px-1.5 py-0.5 text-[11px] text-muted-foreground">{linkedMs || "Fixed date"}</span>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{formatDateForDisplay(dateOf(r))}</TableCell>
                <TableCell className="text-center" onClick={(ev) => ev.stopPropagation()}>
                  {/* Status pill at rest; row actions replace it on hover (DS02). */}
                  {readOnly ? <RagBadge rag={status.s as any} label={status.sl} /> : <TableRowActions
                    showStatus
                    statusNode={<RagBadge rag={status.s as any} label={status.sl} />}
                    onEdit={!readOnly && canEdit ? () => setEditingIdx(idx) : undefined}
                    onDelete={!readOnly && canEdit ? () => setPendingDeleteIdx(idx) : undefined}
                    extraActions={!readOnly && allowActuals &&
                      <AddActualDialog
                        title="Add revenue recognition"
                        validateAmount={(amt) => overPlanMessage(amt, remaining)}
                        onAdd={(a) => { onAddActual(idx, a); setExpanded((prev) => new Set(prev).add(r.ms)); }}
                      />
                    }
                  />}
                </TableCell>
              </TableRow>
              {open && (
                <TableRow className="bg-transparent hover:bg-transparent border-0 [&>td]:!bg-transparent hover:[&>td]:!bg-transparent">
                  <TableCell colSpan={8} className="px-4 pb-3 pt-1">
                    <div className="ml-4 border-l border-border pl-3">
                      {/* Expanded nested actual-spend table uses the table header token (#292931) fill. */}
                      <div className="overflow-hidden rounded-lg bg-p-charcoal-800">
                        <div className={cn("grid items-center border-b border-border px-5 py-3 text-xs font-medium text-foreground", readOnly ? "grid-cols-[minmax(0,1fr)_140px_140px]" : "grid-cols-[minmax(220px,1fr)_180px_150px_108px]")}>
                          <span>Actual payment</span>
                          <span>Date</span>
                          <span className="text-right">Amount ($)</span>
                          {!readOnly && <span className="sr-only">Actions</span>}
                        </div>
                        {actuals.map((a, i) => (
                          <div
                            key={`${r.ms}-a${i}`}
                            className={cn("grid items-center px-5 py-3 text-xs text-muted-foreground transition-colors hover:bg-p-charcoal-400", readOnly ? "grid-cols-[minmax(0,1fr)_140px_140px]" : "grid-cols-[minmax(220px,1fr)_180px_150px_108px]")}
                          >
                            <span className="text-foreground">
                              {a.name ?? "Actual payment"}{a.note && a.note !== a.name ? ` — ${a.note}` : ""}
                            </span>
                            <span>{formatDateForDisplay(a.date)}</span>
                            <span className="num-mono text-right text-foreground">{money(a.amount)}</span>
                            {!readOnly && <span className="flex justify-end">
                              {/* Editing/removing a logged actual is bookkeeping, not re-planning — always available. */}
                              <TableRowActions
                                onEdit={readOnly ? undefined : () => setEditingActual({ rowIdx: idx, actualIdx: i })}
                                onDelete={readOnly ? undefined : () => setPendingDeleteActual({ rowIdx: idx, actualIdx: i })}
                              />
                            </span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </Fragment>
          );
        })}
        {entries.length > 0 && (
          <TableRow className="bg-transparent hover:bg-transparent border-0">
            <TableCell />
            <TableCell className="text-xs uppercase tracking-wide text-muted-foreground">Total</TableCell>
            <TableCell className="num-mono text-right font-medium">{money(totals.planned)}</TableCell>
            <TableCell className="num-mono text-right font-medium">{money(totals.actual)}</TableCell>
            <TableCell className="num-mono text-right font-medium">{totals.util}%</TableCell>
            <TableCell colSpan={3} />
          </TableRow>
        )}
      </TableBody>
    </Table>
    <EditRevenueRowDialog
      entry={editingIdx !== null ? entries[editingIdx] : null}
      milestoneNames={milestoneNames}
      onOpenChange={(o) => !o && setEditingIdx(null)}
      onSave={(patch) => { if (editingIdx !== null) onSave(editingIdx, patch); setEditingIdx(null); }}
    />
    <ConfirmDeleteDialog
        description="This entry will be removed from the plan."
      label={pendingDeleteIdx !== null ? entries[pendingDeleteIdx]?.ms : undefined}
      onCancel={() => setPendingDeleteIdx(null)}
      onConfirm={() => {
        if (pendingDeleteIdx !== null) { onDelete(pendingDeleteIdx); toast.done("Revenue line", "deleted"); }
        setPendingDeleteIdx(null);
      }}
    />
    <EditActualDialog
      entry={editingActual
        ? (entries[editingActual.rowIdx]?.actuals ?? (entries[editingActual.rowIdx]?.act != null
            ? [{ amount: entries[editingActual.rowIdx].act ?? 0, date: entries[editingActual.rowIdx].date }]
            : []))[editingActual.actualIdx] ?? null
        : null}
      validateAmount={(amt) => {
        if (!editingActual) return null;
        const row = entries[editingActual.rowIdx];
        if (!row) return null;
        const rowActuals = row.actuals ?? (row.act != null ? [{ amount: row.act, date: row.date }] : []);
        const others = rowActuals.reduce((s, a, ai) => (ai === editingActual.actualIdx ? s : s + a.amount), 0);
        const allowed = Math.max(0, row.plan - others);
        return amt > allowed + 0.0001
          ? `Total payments can't exceed the planned ${money(row.plan)}. This payment can be at most ${money(allowed)} — increase the Planned amount to record more.`
          : null;
      }}
      onOpenChange={(o) => !o && setEditingActual(null)}
      onSave={(patch) => {
        if (editingActual) onEditActual(editingActual.rowIdx, editingActual.actualIdx, patch);
        setEditingActual(null);
      }}
    />
    <ConfirmDeleteDialog
        description="This entry will be removed from the plan."
      label={pendingDeleteActual ? (entries[pendingDeleteActual.rowIdx]?.actuals?.[pendingDeleteActual.actualIdx]?.name ?? "this actual") : undefined}
      onCancel={() => setPendingDeleteActual(null)}
      onConfirm={() => {
        if (pendingDeleteActual) { onDeleteActual(pendingDeleteActual.rowIdx, pendingDeleteActual.actualIdx); toast.done("Actual", "deleted"); }
        setPendingDeleteActual(null);
      }}
    />
    </>
  );
}

/** Cost breakdown with one row per planned item; expanding a row reveals its logged actual expenses. */
export function CostBreakdownTable({
  entries, canEdit, categories, milestoneNames, dateOf, totals, onSave, onDelete, onAddActual, onEditActual, onDeleteActual, onMilestoneClick, allowActuals = true, readOnly = false,
}: {
  entries: CostEntry[];
  canEdit: boolean;
  allowActuals?: boolean;
  readOnly?: boolean;
  categories: string[];
  milestoneNames: string[];
  dateOf: (e: CostEntry) => string;
  totals: { planned: number; actual: number; util: number };
  onSave: (idx: number, patch: Partial<CostEntry>) => void;
  onDelete: (idx: number) => void;
  onAddActual: (idx: number, actual: ActualEntry) => void;
  onEditActual: (idx: number, actualIdx: number, patch: ActualEntry) => void;
  onDeleteActual: (idx: number, actualIdx: number) => void;
  onMilestoneClick?: (name: string) => void;
}) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const expandableCost = entries.flatMap((e, idx) => ((e.actuals ?? (e.a > 0 ? [e.a] : [])).length > 0 ? [idx] : []));
  const toggle = (key: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [pendingDeleteIdx, setPendingDeleteIdx] = useState<number | null>(null);
  const [editingActual, setEditingActual] = useState<{ rowIdx: number; actualIdx: number } | null>(null);
  const [pendingDeleteActual, setPendingDeleteActual] = useState<{ rowIdx: number; actualIdx: number } | null>(null);

  return (
    <>
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent bg-transparent border-0">
          <TableHead className="w-8">
            <CollapseAllToggle
              anyExpanded={expandableCost.some((k) => expanded.has(k))}
              disabled={expandableCost.length === 0}
              onCollapseAll={() => setExpanded(new Set())}
              onExpandAll={() => setExpanded(new Set(expandableCost))}
            />
          </TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Category</TableHead>
          <TableHead className="text-right">Planned ($)</TableHead>
          <TableHead className="text-right">Actual ($)</TableHead>
          <TableHead className="text-right">Utilization</TableHead>
          <TableHead>Linked to</TableHead>
          <TableHead>Date</TableHead>

          {!readOnly && <TableHead className="w-32" />}
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((e, idx) => {
          const actuals = e.actuals ?? (e.a > 0 ? [{ amount: e.a, date: dateOf(e), note: "Opening actual" }] : []);
          const actual = actuals.reduce((s, a) => s + a.amount, 0);
          // Actuals may never exceed the planned amount, so utilization is capped at 100%.
          const util = e.b ? Math.min(100, Math.round((actual / e.b) * 100)) : 0;
          const remaining = Math.max(0, (e.b ?? 0) - actual);
          const overPlanMessage = (amt: number, allowed: number) =>
            amt > allowed + 0.0001
              ? `Total actuals can't exceed the planned ${money(e.b ?? 0)}. This actual can be at most ${money(allowed)} — increase the Planned amount to record more.`
              : null;
           const open = expanded.has(idx);
          const linkedMs = e.linkKind === "milestone" && e.linkRef && milestoneNames.includes(e.linkRef) ? e.linkRef : undefined;
          // A planned cost line that already has logged (paid) actuals cannot be deleted — only its plan changed.
          const hasPaidActuals = actuals.length > 0 && actuals.some((a) => a.amount > 0);
          const requestDelete = hasPaidActuals
            ? () => toast.error("This line already has paid actuals. Remove the actuals before deleting the plan.", { title: "Cannot delete cost line" })
            : canEdit ? () => setPendingDeleteIdx(idx) : undefined;
          return (
            <Fragment key={`${e.c}-${idx}`}>
              <TableRow
                className={`bg-table-row-bg border-0 ${actuals.length > 0 ? "cursor-pointer" : ""}`}
                data-state={open ? "selected" : undefined}
                onClick={actuals.length > 0 ? () => toggle(idx) : undefined}
              >
                <TableCell onClick={(ev) => ev.stopPropagation()}>
                  {actuals.length > 0 && (
                    <Button
                      type="button" variant="ghost" size="icon"
                      aria-label={open ? "Collapse actuals" : "Expand actuals"}
                      aria-expanded={open}
                      onClick={() => toggle(idx)}
                      className="h-7 w-7 rounded-md text-muted-foreground hover:bg-transparent hover:text-muted-foreground"
                    >
                      {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{e.desc ?? "—"}</TableCell>
                <TableCell className="font-medium text-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    {e.cat ?? e.c}
                    {e.classification && (
                      <span className={`rounded px-1.5 py-0.5 text-[10px] uppercase leading-none ${e.classification === "capex" ? "bg-accent/15 text-accent" : "bg-secondary/40 text-muted-foreground"}`}>
                        {e.classification === "capex" ? "Capex" : "Opex"}
                      </span>
                    )}
                  </span>
                </TableCell>
                <TableCell className="num-mono text-right">{money(e.b)}</TableCell>
                <TableCell className="num-mono text-right">{actual > 0 ? money(actual) : "—"}</TableCell>
                <TableCell className={`num-mono text-right ${util > 100 ? "text-rag-red" : util > 85 ? "text-rag-amber" : "text-rag-green"}`}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-default">{util}%</span>
                    </TooltipTrigger>
                    {util > 100 && (
                      <TooltipContent>Actual is more than the planned</TooltipContent>
                    )}
                  </Tooltip>
                </TableCell>
                <TableCell className="text-xs" onClick={(ev) => ev.stopPropagation()}>
                  {e.linkKind === "milestone" && e.linkRef && !readOnly ? (
                    <button
                      type="button"
                      onClick={() => onMilestoneClick?.(e.linkRef ?? "")}
                      title={`View “${e.linkRef}” in Project Schedule`}
                      className="inline-flex items-center rounded bg-accent/15 px-1.5 py-0.5 text-[11px] text-accent hover:bg-accent/25"
                    >
                      {e.linkRef}
                    </button>
                  ) : (
                    <span className="inline-flex items-center rounded bg-secondary/40 px-1.5 py-0.5 text-[11px] text-muted-foreground">{(e.linkKind === "milestone" ? e.linkRef : undefined) || "Fixed date"}</span>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{formatDateForDisplay(dateOf(e))}</TableCell>

                {!readOnly && <TableCell className="text-right" onClick={(ev) => ev.stopPropagation()}>
                  {/* Logging an actual expense stays available after baseline lock; re-planning does not. */}
                  <TableRowActions
                    onEdit={!readOnly && canEdit ? () => setEditingIdx(idx) : undefined}
                    onDelete={readOnly ? undefined : requestDelete}
                    extraActions={!readOnly && allowActuals &&
                      <AddActualDialog
                        title="Add actual spend"
                        validateAmount={(amt) => overPlanMessage(amt, remaining)}
                         onAdd={(a) => { onAddActual(idx, a); setExpanded((prev) => new Set(prev).add(idx)); }}
                      />
                    }
                  />
                </TableCell>}
              </TableRow>
              {open && (
                <TableRow className="bg-transparent hover:bg-transparent border-0 [&>td]:!bg-transparent hover:[&>td]:!bg-transparent">
                  <TableCell colSpan={readOnly ? 8 : 9} className="px-4 pb-3 pt-1">
                    <div className="ml-4 border-l border-border pl-3">
                      {/* Expanded nested actual-spend table uses the table header token (#292931) fill. */}
                      <div className="overflow-hidden rounded-lg bg-p-charcoal-800">
                        <div className={cn("grid items-center border-b border-border px-5 py-3 text-xs font-medium text-foreground", readOnly ? "grid-cols-[minmax(0,1fr)_140px_140px]" : "grid-cols-[minmax(220px,1fr)_180px_150px_108px]")}>
                          <span>Actual spend</span>
                          <span>Date</span>
                          <span className="text-right">Amount ($)</span>
                          {!readOnly && <span className="sr-only">Actions</span>}
                        </div>
                        {actuals.map((a, i) => (
                          <div
                            key={`${e.c}-a${i}`}
                            className={cn("grid items-center px-5 py-3 text-xs text-muted-foreground transition-colors hover:bg-p-charcoal-400", readOnly ? "grid-cols-[minmax(0,1fr)_140px_140px]" : "grid-cols-[minmax(220px,1fr)_180px_150px_108px]")}
                          >
                            <span className="text-foreground">
                              {a.name ?? "Actual spend"}{a.note && a.note !== a.name ? ` — ${a.note}` : ""}
                            </span>
                            <span>{formatDateForDisplay(a.date)}</span>
                            <span className="num-mono text-right text-foreground">{money(a.amount)}</span>
                            {!readOnly && <span className="flex justify-end">
                              {/* Editing/removing a logged actual is bookkeeping, not re-planning — always available. */}
                              <TableRowActions
                                onEdit={readOnly ? undefined : () => setEditingActual({ rowIdx: idx, actualIdx: i })}
                                onDelete={readOnly ? undefined : () => setPendingDeleteActual({ rowIdx: idx, actualIdx: i })}
                              />
                            </span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </Fragment>
          );
        })}
      </TableBody>
    </Table>
    <EditCostRowDialog
      entry={editingIdx !== null ? entries[editingIdx] : null}
      categories={categories}
      milestoneNames={milestoneNames}
      onOpenChange={(o) => !o && setEditingIdx(null)}
      onSave={(patch) => { if (editingIdx !== null) onSave(editingIdx, patch); setEditingIdx(null); }}
    />
    <ConfirmDeleteDialog
        description="This entry will be removed from the plan."
      label={pendingDeleteIdx !== null ? entries[pendingDeleteIdx]?.c : undefined}
      onCancel={() => setPendingDeleteIdx(null)}
      onConfirm={() => {
        if (pendingDeleteIdx !== null) { onDelete(pendingDeleteIdx); toast.done("Cost line", "deleted"); }
        setPendingDeleteIdx(null);
      }}
    />
    <EditActualDialog
      entry={editingActual
        ? (entries[editingActual.rowIdx]?.actuals ?? (entries[editingActual.rowIdx]?.a > 0
            ? [{ amount: entries[editingActual.rowIdx].a, date: "—", note: "Opening actual" }]
            : []))[editingActual.actualIdx] ?? null
        : null}
      validateAmount={(amt) => {
        if (!editingActual) return null;
        const row = entries[editingActual.rowIdx];
        if (!row) return null;
        const rowActuals = row.actuals ?? (row.a > 0 ? [{ amount: row.a, date: "—", note: "Opening actual" }] : []);
        const others = rowActuals.reduce((s, a, ai) => (ai === editingActual.actualIdx ? s : s + a.amount), 0);
        const allowed = Math.max(0, (row.b ?? 0) - others);
        return amt > allowed + 0.0001
          ? `Total actuals can't exceed the planned ${money(row.b ?? 0)}. This actual can be at most ${money(allowed)} — increase the Planned amount to record more.`
          : null;
      }}
      onOpenChange={(o) => !o && setEditingActual(null)}
      onSave={(patch) => {
        if (editingActual) onEditActual(editingActual.rowIdx, editingActual.actualIdx, patch);
        setEditingActual(null);
      }}
    />
    <ConfirmDeleteDialog
        description="This entry will be removed from the plan."
      label={pendingDeleteActual ? (entries[pendingDeleteActual.rowIdx]?.actuals?.[pendingDeleteActual.actualIdx]?.name ?? "this actual") : undefined}
      onCancel={() => setPendingDeleteActual(null)}
      onConfirm={() => {
        if (pendingDeleteActual) { onDeleteActual(pendingDeleteActual.rowIdx, pendingDeleteActual.actualIdx); toast.done("Actual", "deleted"); }
        setPendingDeleteActual(null);
      }}
    />
    </>
  );
}



const REV_STATUSES: { s: string; sl: string }[] = [
  { s: "blue", sl: "Planned" },
  { s: "amber", sl: "Pending" },
  { s: "green", sl: "Received" },
  { s: "red", sl: "Overdue" },
];

/** Accepts ISO dates and legacy display strings like "02 May" (no year — assume the current one). */
function parseRevDate(raw: string): Date | null {
  if (!raw) return null;
  const m = /^(\d{1,2})\s+([A-Za-z]{3,})$/.exec(raw.trim());
  if (m) {
    const d = new Date(`${m[2]} ${m[1]}, ${new Date().getFullYear()}`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const iso = new Date(raw);
  return Number.isNaN(iso.getTime()) ? null : iso;
}

/**
 * Revenue status is derived from collection and the expected date, never stored:
 * fully collected → Received; expected date passed while short → Overdue.
 */
function revStatusOf(collectedPct: number, expectedDate: string): { s: string; sl: string } {
  if (collectedPct >= 100) return REV_STATUSES[2];
  const due = parseRevDate(expectedDate);
  if (due && due.getTime() < Date.now()) return REV_STATUSES[3];
  return collectedPct > 0 ? REV_STATUSES[1] : REV_STATUSES[0];
}

function EditRevenueRowDialog({
  entry, milestoneNames, onOpenChange, onSave,
}: {
  entry: RevEntry | null;
  milestoneNames: string[];
  onOpenChange: (open: boolean) => void;
  onSave: (patch: Partial<RevEntry>) => void;
}) {
  const [evt, setEvt] = useState(entry?.evt ?? "");
  const [plan, setPlan] = useState(entry ? toDollarInput(entry.plan) : "");
  const [linkKind, setLinkKind] = useState<"milestone" | "fixed">(entry?.linkKind === "milestone" ? "milestone" : "fixed");
  const [linkMs, setLinkMs] = useState(entry?.linkKind === "milestone" ? entry.ms : "");
  const [linkDate, setLinkDate] = useState(entry?.linkKind === "fixed" ? entry.date : "");
  const [label, setLabel] = useState(entry?.linkKind === "fixed" ? entry.ms : "");

  useEffect(() => {
    if (!entry) return;
    setEvt(entry.evt);
    setPlan(toDollarInput(entry.plan));
    setLinkKind(entry.linkKind === "milestone" ? "milestone" : "fixed");
    setLinkMs(entry.linkKind === "milestone" ? entry.ms : "");
    setLinkDate(entry.linkKind === "fixed" ? entry.date : "");
    setLabel(entry.linkKind === "fixed" ? entry.ms : "");
  }, [entry]);

  return (
    <Dialog open={!!entry} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit revenue line</DialogTitle>
          <DialogDescription>Link this revenue event to a milestone or a fixed date.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div>
            <Label>Revenue event</Label>
            <Input value={evt} onChange={(e) => setEvt(e.target.value)} placeholder="e.g. Progress invoice (15%)" />
          </div>
          <div>
            <Label>Planned amount ($)</Label>
            <Input type="number" min={0} step={1} value={plan} onChange={(e) => setPlan(e.target.value)} placeholder="500000" />
          </div>
          <div>
            <Label>Link to</Label>
            <RadioGroup
              value={linkKind}
              onValueChange={(v) => {
                setLinkKind(v as typeof linkKind);
                // Switching modes clears the previous link target, like the create form.
                if (v === "milestone") { setLinkDate(""); setLabel(""); } else { setLinkMs(""); }
              }}
              className="flex gap-4 pt-1"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="milestone" id="edit-link-ms" />
                <Label htmlFor="edit-link-ms" className="cursor-pointer font-normal">Milestone (Dynamic)</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="fixed" id="edit-link-fixed" />
                <Label htmlFor="edit-link-fixed" className="cursor-pointer font-normal">Fixed Date</Label>
              </div>
            </RadioGroup>
          </div>
          {linkKind === "fixed" && (
            <div><Label>Due Date</Label><DatePicker value={linkDate} onChange={setLinkDate} placeholder="Pick due date" /></div>
          )}
          {linkKind === "fixed" && (
            <div><Label>Label (optional)</Label><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Advance payment" /></div>
          )}
          {linkKind === "milestone" && (
            <div>
              <Label>Milestone</Label>
              <Select value={linkMs} onValueChange={setLinkMs}>
                <SelectTrigger><SelectValue placeholder="Select milestone…" /></SelectTrigger>
                <SelectContent>
                  {milestoneNames.length === 0 ? (
                    <div className="px-2 py-1.5 text-xs text-muted-foreground">No milestones yet</div>
                  ) : milestoneNames.map((n) => (
                    <SelectItem key={n} value={n}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            variant="primary"
            onClick={() => {
              const p = fromDollarInput(plan);
              if (!evt.trim()) { toast.error("Revenue event is required"); return; }
              if (isNaN(p)) { toast.error("Planned amount is required"); return; }
              // Collected can never exceed 100%, so Planned cannot drop below what is already received.
              const logged = (entry?.actuals ?? (entry?.act != null ? [{ amount: entry.act, date: entry.date }] : []))
                .reduce((s, a) => s + a.amount, 0);
              if (p + 0.0001 < logged) {
                toast.error(`${money(logged)} is already received on this event. Planned can't be lower than that.`, { title: "Planned amount too low" });
                return;
              }
              if (linkKind === "fixed" && !linkDate) { toast.error("Please pick a date"); return; }
              if (linkKind === "milestone" && !linkMs) { toast.error("Please pick a milestone"); return; }
              onSave({
                ms: linkKind === "milestone" ? linkMs : (label.trim() || "Revenue"),
                evt: evt.trim(),
                plan: p,
                date: linkKind === "fixed" ? linkDate : "Linked",
                linkKind,
              });
              onOpenChange(false);
              toast.done("Revenue line", "updated");
            }}
          >
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


function RequestResourcesDialog({ projectName }: { projectName: string }) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState("");
  const [skill, setSkill] = useState("");
  const [fte, setFte] = useState("1.0");
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");
  const [priority, setPriority] = useState("");
  const [notes, setNotes] = useState("");

  function handleSubmit() {
    if (!role || !skill || !priority) { toast.error("Please fill in role, skill level, and priority"); return; }
    toast.success(`Resource request submitted to Resource Manager`, {
      description: `${fte} FTE ${skill} ${role} for ${projectName}`,
    });
    setOpen(false);
    setRole(""); setSkill(""); setFte("1.0"); setFrom(""); setUntil(""); setPriority(""); setNotes("");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="primary">
          <UserPlus className="mr-1.5 h-3.5 w-3.5" />Request Resources
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request Resources</DialogTitle>
        </DialogHeader>

        <div className="rounded-md border border-accent/20 bg-accent-dim/30 px-3 py-2 text-xs text-accent">
          Project: <span className="font-medium">{projectName}</span>
          <span className="ml-2 text-muted-foreground">· Request will be sent to the Resource Manager</span>
        </div>

        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2">
              <Label>Role needed</Label>
              <Input
                placeholder="e.g. Solution Architect"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </div>
            <div>
              <Label>Skill level</Label>
              <Select onValueChange={setSkill}>
                <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Junior">Junior</SelectItem>
                  <SelectItem value="Mid">Mid</SelectItem>
                  <SelectItem value="Senior">Senior</SelectItem>
                  <SelectItem value="Lead">Lead</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>FTE required</Label>
              <Input
                type="number" min={0.5} max={5} step={0.5}
                value={fte}
                onChange={(e) => setFte(e.target.value)}
              />
            </div>
            <div>
              <Label>From</Label>
              <Input type="month" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div>
              <Label>Until</Label>
              <Input type="month" value={until} onChange={(e) => setUntil(e.target.value)} />
            </div>
            <div className="col-span-2">
              <Label>Priority</Label>
              <Select onValueChange={setPriority}>
                <SelectTrigger><SelectValue placeholder="Select priority…" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Critical">Critical — blocks project</SelectItem>
                  <SelectItem value="High">High — needed within 2 weeks</SelectItem>
                  <SelectItem value="Medium">Medium — within a month</SelectItem>
                  <SelectItem value="Low">Low — planning ahead</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Notes (optional)</Label>
              <Input
                placeholder="Specific skills, certifications, or context…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleSubmit}>
            Submit request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}



// ── v11 Types ─────────────────────────────────────────────────────────────────
type ItemKind = "Milestone" | "Task";
type MilestoneType = "start" | "finish";
type RoleReq = { role: string; skill: "Junior" | "Mid" | "Senior" | "Lead"; fte: number };
type PaymentLinkKind = "None" | "Client Revenue" | "Package Cost";
type PaymentLink = { kind: PaymentLinkKind; amount: string; packageId?: string };
export type Milestone = {
  name: string; kind: ItemKind; startDate: string; endDate: string;
  owner: string; rag: Rag; dep: string; roles: RoleReq[];
  payment?: PaymentLink; progress?: number; parent?: string;
  /** Additional cost links (a task can carry several cost items). */
  extraPayments?: PaymentLink[];

  assignee?: string;
  lagDays?: number;              // milestone only — buffer added after last child
  milestoneType?: MilestoneType; // milestone only — "start" | "finish" (visual)
  durationValue?: number;        // task only
  durationUnit?: "hours" | "days"; // task only
  isParallel?: boolean;          // task only — excluded from activity sum
  resourceRequestIds?: string[]; // task only — fulfilled requests set assignee
  weightScore?: number;          // task only — relative weight (1-10) for parent rollup
  /** When true, the item cannot be marked 100% complete until approval is granted. */
  requiresApproval?: boolean;
  /** Workflow state: undefined (not requested) → "pending" → "approved" | "rejected". */
  approvalStatus?: "approved" | "pending" | "rejected";
  approvers?: { id: string; name: string; role: string; department: string }[];
  /** Synthetic approval gate task (auto-generated, never persisted). */
  isApprovalTask?: boolean;
  /** Gate unlocked — every sibling leaf task reached 100%. */
  approvalReady?: boolean;
  dependencies?: any[];
  /** Dates were moved by a dependency change and not yet submitted for approval. */
  depDateShift?: boolean;
  /** Baseline snapshot — locked version after approval. Milestone only. */
  baseline?: { version: number; createdAt: string; baselineStart: string; baselineEnd: string; baselineProgress: number; isLocked: boolean };
  /** Version history for change requests. */
  versions?: Array<{ version: number; createdAt: string; change?: string; approvedBy?: string }>;
};

type Trip = { id: string; purpose: string; dest: string; dates: string; travelers: string; cost: string; rag: Rag; status: string };
type CostBreakdownItem = { name: string; amount: number; note?: string };
/** One logged actual (payment received, or expense incurred) under a planned item. */
type ActualEntry = { name?: string; amount: number; date: string; note?: string };
export type CostEntry = {
  c: string; b: number; a: number; color: string;
  /** Cost category from Organization master data. */
  cat?: string;
  desc?: string;
  ctype?: "internal" | "third-party";
  classification?: "capex" | "opex";
  linkKind?: "fixed" | "milestone";
  linkRef?: string; // ISO date OR milestone name
  breakdown?: CostBreakdownItem[];
  /** Individual actual expenses logged against this planned cost item. */
  actuals?: ActualEntry[];
};
export type RevEntry = {
  ms: string; evt: string; plan: number; date: string; s: string; sl: string; act: number | null;
  linkKind?: "fixed" | "milestone";
  /** Individual actual payments logged against this planned event. */
  actuals?: ActualEntry[];
};
type GateItem = { task: string; role: string; done: boolean };
type GateStage = { name: string; completed: boolean; items: GateItem[] };
type RaidItem = { id: string; title: string; kind: "Risk" | "Issue"; score: number; owner: string; status: string; rag: Rag };
type StatusReport = { week: number; by: string; when: string; rag: Rag; text: string };
type Stakeholder = { name: string; org: string; influence: "High" | "Medium" | "Low"; interest: "High" | "Medium" | "Low"; strategy: string };
type Lesson = { tag: string; text: string; by: string; when: string };

// ── Derivation: end dates / durations / assignees ────────────────────────────
function addDaysISO(iso: string, n: number) {
  if (!iso) return iso;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}
function maxISO(arr: (string | undefined)[]): string | undefined {
  const v = arr.filter(Boolean) as string[];
  if (!v.length) return undefined;
  return v.slice().sort().pop();
}
function minISO(arr: (string | undefined)[]): string | undefined {
  const v = arr.filter(Boolean) as string[];
  if (!v.length) return undefined;
  return v.slice().sort()[0];
}
export const APPROVAL_TASK_PREFIX = "Approval — ";

/** One item whose planned dates move because of a dependency change. */
export type DepImpact = { name: string; oldStart: string; oldEnd: string; start: string; end: string };

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
function daysBetweenISO(a: string, b: string) {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(ay, am - 1, ad) - Date.UTC(by, bm - 1, bd)) / 86400000);
}

/**
 * Which planned dates move when the dependencies of one item change.
 * The item is pulled to the latest start its predecessors allow (relation + signed
 * lag), and every downstream successor shifts by the same number of days so the
 * user can see the knock-on effect before saving.
 */
/** Every task that names `targetName` as one of its own predecessors. */
export function getSuccessors<T extends { name: string; dependencies?: { predecessor: string }[] }>(
  items: T[],
  targetName: string,
): T[] {
  return items.filter((it) => (it.dependencies ?? []).some((d) => d.predecessor === targetName));
}

export function computeDependencyImpact(
  items: { name: string; startDate: string; endDate: string; dependencies?: any[] }[],
  targetName: string,
  deps: any[],
): DepImpact[] {
  const byName = new Map(items.map((i) => [i.name, i]));
  const target = byName.get(targetName);
  if (!target || !ISO_RE.test(target.startDate) || !ISO_RE.test(target.endDate)) return [];
  const targetDur = daysBetweenISO(target.endDate, target.startDate);

  let requiredStart: string | undefined;
  for (const d of deps) {
    const p = byName.get(d.predecessor);
    if (!p || !ISO_RE.test(p.startDate) || !ISO_RE.test(p.endDate)) continue;
    const lag = depLag(d);
    let start: string | undefined;
    if (d.relation === "FS") start = addDaysISO(p.endDate, 1 + lag);
    else if (d.relation === "SS") start = addDaysISO(p.startDate, lag);
    else if (d.relation === "FF") start = addDaysISO(p.endDate, lag - targetDur);
    else if (d.relation === "SF") start = addDaysISO(p.startDate, lag - targetDur);
    if (start && (!requiredStart || start > requiredStart)) requiredStart = start;
  }
  if (!requiredStart) return [];
  const delta = daysBetweenISO(requiredStart, target.startDate);
  if (delta === 0) return [];

  // Everything that depends (directly or transitively) on the target moves with it.
  const moving = new Set<string>([targetName]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const it of items) {
      if (moving.has(it.name)) continue;
      const follows = (it.dependencies ?? []).some((d: any) => moving.has(d.predecessor)) || (it.name !== targetName && moving.has(it.name));
      if (follows) { moving.add(it.name); grew = true; }
    }
  }

  return items
    .filter((i) => moving.has(i.name) && ISO_RE.test(i.startDate) && ISO_RE.test(i.endDate))
    .map((i) => ({
      name: i.name,
      oldStart: i.startDate,
      oldEnd: i.endDate,
      start: addDaysISO(i.startDate, delta),
      end: addDaysISO(i.endDate, delta),
    }));
}

// When a milestone gate is approved, every task underneath it is considered delivered.
function completeMilestoneSubtree(items: Milestone[], milestoneName: string): Milestone[] {
  const names = new Set<string>([milestoneName]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const it of items) {
      if (it.parent && names.has(it.parent) && !names.has(it.name)) {
        names.add(it.name);
        changed = true;
      }
    }
  }
  return items.map((m) => (names.has(m.name) ? { ...m, progress: 100 } : m));
}

function computeDerivedSchedule(items: Milestone[], reqs: ResourceRequest[]): Milestone[] {
  const base = items.map((it) => ({ ...it }));
  // Inject a synthetic "Approval Task" gate under every milestone that requires approval.
  const out: Milestone[] = [];
  for (const it of base) {
    if (it.isApprovalTask) continue; // never persist / duplicate synthetic gates
    out.push(it);
    if (it.kind === "Milestone" && it.requiresApproval) {
      const approved = it.approvalStatus === "approved";
      out.push({
        name: `${APPROVAL_TASK_PREFIX}${it.name}`,
        kind: "Task",
        startDate: it.endDate,
        endDate: it.endDate,
        owner: it.owner,
        rag: approved ? "green" : it.approvalStatus === "pending" ? "amber" : "grey",
        dep: it.name,
        roles: [],
        payment: { kind: "None", amount: "" },
        progress: approved ? 100 : 0,
        parent: it.name,
        assignee: (it.approvers ?? []).map((a) => a.name).join(", ") || "—",
        weightScore: 0, // gate: no weight in the milestone roll-up
        isApprovalTask: true,
        requiresApproval: true,
        approvalStatus: it.approvalStatus,
        approvers: it.approvers,
      } as Milestone);
    }
  }
  const childrenOf = new Map<string, Milestone[]>();
  for (const it of out) {
    if (!it.parent) continue;
    if (!childrenOf.has(it.parent)) childrenOf.set(it.parent, []);
    childrenOf.get(it.parent)!.push(it);
  }

  // Task leaves: derive endDate from duration; assignee from fulfilled requests or "Waiting"
  for (const it of out) {
    if (it.kind !== "Task") continue;
    const hasKids = (childrenOf.get(it.name)?.length ?? 0) > 0;
    if (!hasKids && it.durationValue && it.startDate) {
      const days = it.durationUnit === "hours"
        ? Math.max(1, Math.ceil(it.durationValue / 8))
        : Math.max(1, it.durationValue);
      it.endDate = addDaysISO(it.startDate, days - 1);
    }
    if (it.resourceRequestIds?.length) {
      const linked = it.resourceRequestIds
        .map((id) => reqs.find((r) => r.id === id))
        .filter(Boolean) as ResourceRequest[];
      const fulfilled = linked
        .filter((r) => r.status === "Fulfilled" && r.assignedTo)
        .map((r) => r.assignedTo!) as string[];
      if (fulfilled.length) it.assignee = Array.from(new Set(fulfilled)).join(", ");
      else if (linked.length) it.assignee = "Waiting";
    }
  }

  // Recursive rollup: parent dates and progress derived from children (any depth).
  const byName = new Map(out.map((it) => [it.name, it] as const));
  const visiting = new Set<string>();

  function rollup(name: string): { start?: string; end?: string; progress: number } {
    const it = byName.get(name)!;
    const kids = childrenOf.get(name) ?? [];
    if (!kids.length) {
      return { start: it.startDate, end: it.endDate, progress: it.progress ?? 0 };
    }
    if (visiting.has(name)) return { start: it.startDate, end: it.endDate, progress: it.progress ?? 0 };
    visiting.add(name);

    let totalW = 0; let weighted = 0;
    let minS: string | undefined; let maxE: string | undefined;
    for (const c of kids) {
      const r = rollup(c.name);
      const w = c.kind === "Task" ? Math.max(0, c.weightScore ?? 1) : 0; // milestones don't add weight
      if (w > 0) { totalW += w; weighted += w * r.progress; }
      if (r.start && (!minS || r.start < minS)) minS = r.start;
      if (r.end && (!maxE || r.end > maxE)) maxE = r.end;
    }
    visiting.delete(name);

    const prog = totalW > 0 ? Math.round(weighted / totalW) : (it.progress ?? 0);
    if (it.kind === "Task") {
      if (minS) it.startDate = minS;
      if (maxE) it.endDate = maxE;
      it.progress = prog;
    } else if (it.kind === "Milestone") {
      // Milestone is a diamond: keep stored end (or roll up to last child + lag); start = end.
      if (maxE) {
        const withLag = addDaysISO(maxE, it.lagDays ?? 0);
        if (!it.endDate || withLag > it.endDate) it.endDate = withLag;
      }
      if (it.endDate) it.startDate = it.endDate;
      it.progress = prog;
    }
    return { start: it.startDate, end: it.endDate, progress: prog };
  }

  // Roll up from all root items (recursion covers descendants).
  const allNames = new Set(out.map((i) => i.name));
  const roots = out.filter((i) => !i.parent || !allNames.has(i.parent));
  for (const r of roots) rollup(r.name);

  // Gate readiness: unlocked once every non-gate leaf under the milestone is at 100%.
  for (const gate of out) {
    if (!gate.isApprovalTask || !gate.parent) continue;
    const isDesc = (n: string) => {
      let c = out.find((x) => x.name === n);
      const seen = new Set<string>();
      while (c?.parent && !seen.has(c.parent)) {
        if (c.parent === gate.parent) return true;
        seen.add(c.parent);
        c = out.find((x) => x.name === c!.parent);
      }
      return false;
    };
    const leaves = out.filter(
      (l) => l.kind === "Task" && !l.isApprovalTask && !out.some((c) => c.parent === l.name) && isDesc(l.name),
    );
    gate.approvalReady = leaves.length > 0 && leaves.every((l) => (l.progress ?? 0) >= 100);
  }

  return out;
}

// ── Add Milestone / Task dialog ──────────────────────────────────────────────
function AddMilestoneDialog({
  defaultOwner, packages, items, projectName, addResourceRequest, onAdd, onUpdateExisting,
  open: controlledOpen, onOpenChange, hideTrigger, initialParent, initialKind, editingItem,
}: {
  defaultOwner: string;
  packages: TenderPackage[];
  items: Milestone[];
  projectName: string;
  addResourceRequest: (r: Omit<ResourceRequest, "id" | "date" | "status">) => string;
  onAdd: (m: Milestone[]) => void;
  onUpdateExisting: (name: string, patch: Partial<Milestone>) => void;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  hideTrigger?: boolean;
  initialParent?: string;
  initialKind?: ItemKind;
  editingItem?: Milestone | null;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? !!controlledOpen : internalOpen;
  const setOpen = (o: boolean) => {
    if (!isControlled) setInternalOpen(o);
    onOpenChange?.(o);
  };
  const isEditing = !!editingItem;
  const dependencyDatesLocked = isEditing && (editingItem?.dependencies?.length ?? 0) > 0;
  const dependencyDateHint = dependencyDatesLocked
    ? "Computed from dependency. Remove it to edit directly"
    : undefined;
  const [kind, setKind] = useState<ItemKind>("Task");
  const [name, setName] = useState("");
  const [owner, setOwner] = useState(defaultOwner);
  const [status, setStatus] = useState("Not Started");
  const [dep, setDep] = useState("");

  // Milestone-specific
  const [endDate, setEndDate] = useState("");
  const [lagDays, setLagDays] = useState<number>(0);
  const [milestoneType, setMilestoneType] = useState<MilestoneType>("finish");

  // Task-specific
  const [parentName, setParentName] = useState<string>("__none__");
  const [parentMode, setParentMode] = useState<"none" | "milestone" | "task">("none");
  const [startDate, setStartDate] = useState("");
  const [endMode, setEndMode] = useState<"date" | "duration">("duration");
  const [taskEndDate, setTaskEndDate] = useState("");
  const [durationValue, setDurationValue] = useState<number>(1);
  const [durationUnit, setDurationUnit] = useState<"hours" | "days">("days");
  const [weightScore, setWeightScore] = useState<number>(1);

  // Skill/Role rows — one task can request several roles (a subtask per role is best practice)
  const emptyRole = (): RoleReq => ({ role: "", skill: "Mid", fte: 1 });
  const [skillRoles, setSkillRoles] = useState<RoleReq[]>([emptyRole()]);
  // Financial linking (items are defined in the Financials tab — here we only link)
  // Costs and revenue can be linked together on the same item, several of each.
  const [costLinkIds, setCostLinkIds] = useState<string[]>([]);
  const [revenueLinkIds, setRevenueLinkIds] = useState<string[]>([]);


  // Milestone approval workflow
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [selectedApprovers, setSelectedApprovers] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ name?: string; endDate?: string; startDate?: string; taskEndDate?: string; duration?: string; status?: string }>({});
  const availableApprovers = [
    { id: "sara", name: "Sara Al-Rashid", role: "Director", dept: "Engineering" },
    { id: "john", name: "John Smith", role: "Project Manager", dept: "IT" },
    { id: "mei", name: "Mei Chen", role: "Project Manager", dept: "IT" },
    { id: "omar", name: "Omar Haddad", role: "Operations Manager", dept: "Operations" },
    { id: "priya", name: "Priya Iyer", role: "Team Lead", dept: "R&D" },
    { id: "liam", name: "Liam Walker", role: "Finance Manager", dept: "Finance" },
  ];

  const ragMap: Record<string, Rag> = { "Not Started": "blue", "In Progress": "amber", Completed: "green", Overdue: "red" };
  const ragToStatus: Record<Rag, string> = { blue: "Not Started", amber: "In Progress", green: "Completed", red: "Overdue", grey: "Not Started" };
  const roleSuggestions = ["Solution Architect", "Business Analyst", "Integration Dev", "QA Engineer", "Security Reviewer", "Change Manager", "Project Manager", "Data Engineer"];

  // Parent options: every milestone and every task can be a parent (unlimited nesting).
  // Exclude self and its descendants when editing.
  const parentOptions = useMemo(() => {
    const excluded = new Set<string>();
    if (editingItem) {
      const collect = (n: string) => {
        excluded.add(n);
        for (const it of items) if (it.parent === n) collect(it.name);
      };
      collect(editingItem.name);
    }
    return items.filter((i) => (i.kind === "Milestone" || i.kind === "Task") && !excluded.has(i.name));
  }, [items, editingItem]);

  // Which radio group option matches a stored parent name
  const modeForParent = (n?: string): "none" | "milestone" | "task" => {
    if (!n || n === "__none__") return "none";
    return items.find((i) => i.name === n)?.kind === "Milestone" ? "milestone" : "task";
  };

  // A subtask is always a Task — a milestone is a zero-duration point in the plan,
  // so it can never sit *inside* another item as a child deliverable.
  const lockKindToTask = !isEditing && !!initialParent;

  // A child can only live inside its parent's date window (MS Project behaviour).
  const parentItem = parentName === "__none__" ? undefined : items.find((i) => i.name === parentName);
  const parentWindow = parentItem
    ? parentItem.kind === "Milestone"
      ? { min: undefined as string | undefined, max: parentItem.endDate || undefined }
      : { min: parentItem.startDate || undefined, max: parentItem.endDate || undefined }
    : { min: undefined as string | undefined, max: undefined as string | undefined };

  function reset() {
    setKind(initialKind ?? "Task"); setName(""); setOwner(defaultOwner); setStatus("Not Started"); setDep(""); setErrors({});
    setEndDate(""); setLagDays(0); setMilestoneType("finish");
    setParentName(initialParent ?? "__none__"); setParentMode(modeForParent(initialParent));
    setStartDate(""); setEndMode("duration"); setTaskEndDate("");
    setDurationValue(1); setDurationUnit("days"); setWeightScore(1);
    setSkillRoles([emptyRole()]);
    setCostLinkIds([]); setRevenueLinkIds([]);
    setRequiresApproval(false); setSelectedApprovers([]);
  }

  // Prefill when the dialog opens (edit mode or subtask presets)
  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setKind(editingItem.kind);
      setName(editingItem.name);
      setOwner(editingItem.owner || defaultOwner);
      setStatus(ragToStatus[editingItem.rag] ?? "Not Started");
      setDep(editingItem.dep || "");
      setMilestoneType(editingItem.milestoneType ?? "finish");
      setLagDays(editingItem.lagDays ?? 0);
      setEndDate(editingItem.endDate || "");
      setParentName(editingItem.parent ?? "__none__");
      setParentMode(modeForParent(editingItem.parent));
      setStartDate(editingItem.startDate || "");
      setTaskEndDate(editingItem.endDate || "");
      if (editingItem.durationValue && editingItem.durationUnit) {
        setEndMode("duration");
        setDurationValue(editingItem.durationValue);
        setDurationUnit(editingItem.durationUnit);
      } else {
        setEndMode("date");
      }
      setWeightScore(editingItem.weightScore ?? 1);
      setSkillRoles(editingItem.roles?.length ? editingItem.roles.map((r) => ({ ...r })) : [emptyRole()]);
      const allLinks = [editingItem.payment, ...(editingItem.extraPayments ?? [])].filter(Boolean) as PaymentLink[];
      setCostLinkIds(allLinks.filter((l) => l.kind === "Package Cost" && l.packageId).map((l) => l.packageId!));
      setRevenueLinkIds(allLinks.filter((l) => l.kind === "Client Revenue" && l.packageId).map((l) => l.packageId!));

      setRequiresApproval(editingItem.requiresApproval ?? false);
      setSelectedApprovers(editingItem.approvers?.map((a) => a.id) ?? []);
    } else {
      setKind(initialKind ?? "Task");
      setParentName(initialParent ?? "__none__");
      setParentMode(modeForParent(initialParent));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingItem?.name, initialParent, initialKind]);

  /**
   * A financial item can only ever be attached to ONE WBS item — anywhere in the
   * system. `globalLinks` covers every project that has been opened, `items`
   * covers the current schedule (including unsaved edits).
   */
  const { links: globalLinks } = useFinanceLinks();
  const linkedElsewhere = useMemo(() => {
    const used = new Set<string>();
    for (const it of items) {
      if (editingItem && it.name === editingItem.name) continue;
      if (it.payment?.packageId) used.add(it.payment.packageId);
      for (const ex of it.extraPayments ?? []) if (ex.packageId) used.add(ex.packageId);
    }
    for (const l of globalLinks) {
      if (l.project === projectName && editingItem && l.wbsItem === editingItem.name) continue;
      used.add(l.itemId);
    }
    return used;
  }, [items, editingItem, globalLinks, projectName]);



  function buildPayments(): { payment: PaymentLink; extras: PaymentLink[] } {
    const links: PaymentLink[] = [
      ...costLinkIds.filter(Boolean).map((id) => ({
        kind: "Package Cost" as PaymentLinkKind,
        packageId: id,
        amount: findFinancialItem(id)?.amount ?? "",
      })),
      ...revenueLinkIds.filter(Boolean).map((id) => ({
        kind: "Client Revenue" as PaymentLinkKind,
        packageId: id,
        amount: findFinancialItem(id)?.amount ?? "",
      })),
    ];
    if (!links.length) return { payment: { kind: "None", amount: "" }, extras: [] };
    // Revenue leads when present so milestone-level revenue recognition keeps working.
    const revenueFirst = [...links].sort((a, b) => (a.kind === "Client Revenue" ? -1 : 0) - (b.kind === "Client Revenue" ? -1 : 0));
    return { payment: revenueFirst[0], extras: revenueFirst.slice(1) };
  }


  function submit() {
    const nextErrors: typeof errors = {};
    if (!name.trim()) nextErrors.name = "Name is required.";
    // New items always start as Not Started; "In Progress" needs real progress.
    const effectiveStatus = isEditing ? status : "Not Started";
    const currentProgress = editingItem?.progress ?? 0;
    if (effectiveStatus === "In Progress" && currentProgress <= 0) {
      nextErrors.status = "Enter progress above 0% before selecting In Progress.";
    }
    const rag = ragMap[effectiveStatus] ?? "blue";
    const { payment: mainPayment, extras: extraPayments } = buildPayments();
    const newItems: Milestone[] = [];


    if (kind === "Milestone") {
      if (!endDate) nextErrors.endDate = "Date is required.";
      if (Object.values(nextErrors).some(Boolean)) { setErrors(nextErrors); return; }
      const approvers = requiresApproval
        ? selectedApprovers.map((id) => {
            const approver = availableApprovers.find((a) => a.id === id);
            return {
              id,
              name: approver?.name || "",
              role: approver?.role || "",
              department: approver?.dept || "",
            };
          })
        : [];
      const parent = parentName === "__none__" ? undefined : parentName;
      newItems.push({
        name: name.trim(), kind: "Milestone",
        startDate: endDate, endDate, owner: owner || defaultOwner, rag, dep,
        roles: skillRoles.filter((r) => r.role.trim()).map((r) => ({ role: r.role.trim(), skill: r.skill, fte: Number(r.fte) || 0 })),
        payment: mainPayment, extraPayments: extraPayments.length ? extraPayments : undefined, progress: 0,
        parent,
        lagDays: Number(lagDays) || 0,
        milestoneType,
        requiresApproval,
        approvers: requiresApproval ? approvers : undefined,
        approvalStatus: undefined,
      });
    }

    if (kind === "Task") {
      if (!startDate) nextErrors.startDate = "Start date is required.";
      let computedEnd: string;
      let durVal: number | undefined;
      let durUnit: "hours" | "days" | undefined;
      if (endMode === "date") {
        if (!taskEndDate) nextErrors.taskEndDate = "End date is required.";
        else if (startDate && taskEndDate < startDate) nextErrors.taskEndDate = "End date must be on or after start date.";
        computedEnd = taskEndDate;
      } else {
        if (!durationValue || durationValue <= 0) nextErrors.duration = "Duration must be greater than 0.";
        const days = durationUnit === "hours"
          ? Math.max(1, Math.ceil(Number(durationValue) / 8))
          : Math.max(1, Number(durationValue));
        computedEnd = addDaysISO(startDate, days - 1);
        durVal = Number(durationValue);
        durUnit = durationUnit;
      }
      // A child must stay inside its parent's window.
      if (parentItem) {
        if (parentWindow.min && startDate && startDate < parentWindow.min) {
          nextErrors.startDate = `Cannot start before “${parentItem.name}” (${parentWindow.min}).`;
        }
        if (parentWindow.max && computedEnd && computedEnd > parentWindow.max) {
          const msg = `Cannot finish after “${parentItem.name}” (${parentWindow.max}).`;
          if (endMode === "date") nextErrors.taskEndDate = msg;
          else nextErrors.duration = msg;
        }
      }
      if (Object.values(nextErrors).some(Boolean)) { setErrors(nextErrors); return; }
      const parent = parentName === "__none__" ? undefined : parentName;

      // Each requested role gets its own resource request.
      // On edit, skip roles that already existed to avoid duplicate requests.
      const requestIds: string[] = [];
      const fromMonth = startDate.slice(0, 7);
      const existingRoles = new Set((editingItem?.roles ?? []).map((r) => `${r.role}|${r.skill}`));
      const taskRoles: RoleReq[] = skillRoles
        .filter((r) => r.role.trim())
        .map((r) => ({ role: r.role.trim(), skill: r.skill, fte: Number(r.fte) || 0 }));
      for (const r of taskRoles) {
        if (isEditing && existingRoles.has(`${r.role}|${r.skill}`)) continue;
        const id = addResourceRequest({
          project: projectName,
          role: r.role,
          skill: r.skill,
          fte: r.fte,
          from: fromMonth,
          until: computedEnd.slice(0, 7),
          periodStart: startDate,
          periodEnd: computedEnd,
          priority: "Medium",
          submittedBy: owner || defaultOwner,
          task: name.trim(),
          notes: `Auto-requested for task "${name.trim()}"`,
        });
        requestIds.push(id);
      }

      newItems.push({
        name: name.trim(), kind: "Task",
        startDate, endDate: computedEnd, owner: owner || defaultOwner, rag, dep,
        roles: taskRoles, payment: mainPayment, extraPayments: extraPayments.length ? extraPayments : undefined, progress: 0, parent,
        durationValue: durVal, durationUnit: durUnit,
        weightScore: Math.max(1, Math.min(10, Number(weightScore) || 1)),
        resourceRequestIds: requestIds.length ? requestIds : undefined,
      });

      if (requestIds.length) {
        toast.success("Resource request sent");
      }
    }


    if (isEditing && editingItem) {
      const patch = newItems[0];
      // Drop fields that don't apply to the original kind switch (keep computed)
      onUpdateExisting(editingItem.name, patch);
      toast.done(kind, "updated");
    } else {
      onAdd(newItems);
      toast.done(kind, "created");
    }
    setOpen(false);
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      {!hideTrigger && (
        <DialogTrigger asChild>
          <Button size="sm" variant="primary"><Plus className="mr-1 h-4 w-4" />Add Item</Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{isEditing ? `Edit ${kind}` : `Add ${kind}`}</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          {!isEditing && (
          <div>
            <Label>Type</Label>
            <RadioGroup
              value={kind}
              onValueChange={(v) => setKind(v as ItemKind)}
              className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem id="type-milestone" value="Milestone" disabled={lockKindToTask} />
                <Label htmlFor="type-milestone" className={cn("cursor-pointer text-sm", lockKindToTask && "opacity-40")}>Milestone</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem id="type-task" value="Task" />
                <Label htmlFor="type-task" className="cursor-pointer text-sm">Task</Label>
              </div>
            </RadioGroup>
            {lockKindToTask && (
              <p className="mt-1 text-[10px] text-muted-foreground">
                Subtasks are always tasks — a milestone is a single checkpoint date, not a child of another item.
              </p>
            )}
          </div>
          )}

          <Field label="Name" htmlFor="schedule-item-name" required error={errors.name}>
            <Input id="schedule-item-name" value={name} onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: undefined })); }} placeholder="e.g. UAT Sign-off" />
          </Field>

          {(isEditing || kind === "Task") && (
            <div>
              <Label>Parent</Label>
              <RadioGroup
                value={parentMode}
                onValueChange={(v) => { setParentMode(v as "none" | "milestone" | "task"); setParentName("__none__"); }}
                className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2"
              >
                {([
                  { id: "none", label: "None (top level)" },
                  { id: "milestone", label: "Milestone" },
                  { id: "task", label: "Task" },
                ] as const).map((opt) => {
                  const count = opt.id === "none" ? 1 : parentOptions.filter((p) => (opt.id === "milestone" ? p.kind === "Milestone" : p.kind === "Task")).length;
                  return (
                    <div key={opt.id} className="flex items-center gap-2">
                      <RadioGroupItem id={`parent-${opt.id}`} value={opt.id} disabled={count === 0} />
                      <Label htmlFor={`parent-${opt.id}`} className={cn("cursor-pointer text-sm", count === 0 && "opacity-40")}>{opt.label}</Label>
                    </div>
                  );
                })}
              </RadioGroup>
              {parentMode !== "none" && (
                <div className="mt-2">
                  <Select value={parentName} onValueChange={setParentName}>
                    <SelectTrigger><SelectValue placeholder={parentMode === "milestone" ? "Select a milestone…" : "Select a task…"} /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {parentOptions
                        .filter((p) => (parentMode === "milestone" ? p.kind === "Milestone" : p.kind === "Task"))
                        .map((p) => (
                          <SelectItem key={`${parentMode}-${p.name}`} value={p.name}>
                            {parentMode === "milestone" ? `◆ ${p.name}` : p.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          {/* MILESTONE: subtype + end date + lag */}
          {kind === "Milestone" && (
            <>
              <div>
                <Label>Milestone type</Label>
                <Select value={milestoneType} onValueChange={(v) => setMilestoneType(v as MilestoneType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="start">Start milestone</SelectItem>
                    <SelectItem value="finish">Finish milestone</SelectItem>
                  </SelectContent>
                </Select>
                <p className="mt-1 text-[10px] text-muted-foreground">Progress is rolled up automatically from child tasks (weighted by score).</p>
              </div>
              <div>
                <Field label="Date" htmlFor="milestone-date" required error={errors.endDate} hint={dependencyDateHint}>
                  <DatePicker id="milestone-date" value={endDate} disabled={dependencyDatesLocked} onChange={(value) => { setEndDate(value); setErrors((p) => ({ ...p, endDate: undefined })); }} placeholder="Pick milestone date" />
                </Field>
              </div>


              {!isEditing && (
              <div className="rounded-md border border-accent/20 bg-accent-dim/30 p-3 space-y-3">

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="requires-approval"
                    checked={requiresApproval}
                    onCheckedChange={(checked) => setRequiresApproval(!!checked)}
                  />
                  <label htmlFor="requires-approval" className="text-sm font-medium cursor-pointer">
                    Requires approval to reach 100%
                  </label>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  When enabled, milestone stays Pending until all selected approvers approve it.
                </p>

                {requiresApproval && (
                  <div className="space-y-2">
                    <Label className="text-sm">Select approvers</Label>
                    {selectedApprovers.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1">
                        {selectedApprovers.map((id) => {
                          const approver = availableApprovers.find((a) => a.id === id);
                          return (
                            <span
                              key={id}
                              className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent-dim/40 px-2 py-0.5 text-xs text-accent"
                            >
                              <span>{approver?.name}</span>
                              <span className="text-[9px] opacity-70">({approver?.role})</span>
                              <button
                                onClick={() => setSelectedApprovers((prev) => prev.filter((a) => a !== id))}
                                className="hover:text-foreground"
                              >
                                ×
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <div className="space-y-2 rounded-md border border-border bg-background/40 p-3 max-h-48 overflow-y-auto">
                      {availableApprovers.map((approver) => (
                        <div key={approver.id} className="flex items-center gap-2">
                          <Checkbox
                            id={`approver-${approver.id}`}
                            checked={selectedApprovers.includes(approver.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedApprovers((prev) => [...prev, approver.id]);
                              } else {
                                setSelectedApprovers((prev) => prev.filter((a) => a !== approver.id));
                              }
                            }}
                          />
                          <label htmlFor={`approver-${approver.id}`} className="cursor-pointer text-sm flex-1">
                            <span className="font-medium">{approver.name}</span>
                            <span className="text-muted-foreground ml-1">({approver.role} · {approver.dept})</span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              )}

            </>
          )}

          {/* TASK: parent (any milestone or task) + start + (end date | duration) + weight */}
          {kind === "Task" && (
            <>
              <Field label="Start date" htmlFor="task-start-date" required error={errors.startDate} hint={dependencyDateHint}>
                <DatePicker id="task-start-date" value={startDate} disabled={dependencyDatesLocked} min={parentWindow.min} max={parentWindow.max} onChange={(value) => { setStartDate(value); setErrors((p) => ({ ...p, startDate: undefined })); }} placeholder="Pick start date" />
              </Field>
              {parentItem && (parentWindow.min || parentWindow.max) && (
                <p className="-mt-2 text-[10px] text-muted-foreground">
                  Must stay inside “{parentItem.name}”: {parentWindow.min ? `${parentWindow.min} → ` : "on or before "}{parentWindow.max ?? "—"}
                </p>
              )}

              <div>
                <Label>End Date Or Duration</Label>
                <RadioGroup
                  value={endMode}
                  onValueChange={(v) => v && setEndMode(v as "date" | "duration")}
                  className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem id="end-mode-date" value="date" />
                    <Label htmlFor="end-mode-date" className="cursor-pointer text-sm">End date</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem id="end-mode-duration" value="duration" />
                    <Label htmlFor="end-mode-duration" className="cursor-pointer text-sm">Duration</Label>
                  </div>
                </RadioGroup>
                {endMode === "date" ? (
                  <Field htmlFor="task-end-date" required error={errors.taskEndDate} hint={dependencyDateHint}>
                    <DatePicker id="task-end-date" className="mt-2" value={taskEndDate} disabled={dependencyDatesLocked} min={startDate || parentWindow.min} max={parentWindow.max} onChange={(value) => { setTaskEndDate(value); setErrors((p) => ({ ...p, taskEndDate: undefined })); }} placeholder="Pick end date" />
                  </Field>
                ) : (
                  <Field className="mt-2" htmlFor="task-duration" required error={errors.duration}>
                    <div className="grid grid-cols-2 gap-2">
                    <Input id="task-duration" type="number" min="0" step="0.5" value={durationValue} onChange={(e) => { setDurationValue(Number(e.target.value)); setErrors((p) => ({ ...p, duration: undefined })); }} placeholder="Duration" />
                    <Select value={durationUnit} onValueChange={(v) => setDurationUnit(v as "hours" | "days")}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hours">Hours</SelectItem>
                        <SelectItem value="days">Days</SelectItem>
                      </SelectContent>
                    </Select>
                    </div>
                  </Field>
                )}
                <p className="mt-1 text-[10px] text-muted-foreground">
                  {endMode === "duration"
                    ? "End date is calculated from start + duration."
                    : "Duration is calculated from start → end."}
                </p>
              </div>

              <div>
                <Label>Weight score (1–10)</Label>
                <Input type="number" min={1} max={10} step={1} value={weightScore} onChange={(e) => setWeightScore(Number(e.target.value))} />
                <p className="mt-1 text-[10px] text-muted-foreground">Relative weight inside its parent. Parent progress = Σ(child weight × child %) ÷ Σ(weights).</p>
              </div>
            </>
          )}



        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="primary" onClick={submit}>{isEditing ? `Save ${kind}` : `Add ${kind}`}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


// ── Log Trip dialog ───────────────────────────────────────────────────────────
function LogTripDialog({ onAdd, teamMembers }: { onAdd: (t: Omit<Trip, "id">) => void; teamMembers: string[] }) {
  const [open, setOpen] = useState(false);
  const [purpose, setPurpose] = useState(""); const [dest, setDest] = useState("");
  const [dates, setDates] = useState(""); const [cost, setCost] = useState("");
  const [selected, setSelected] = useState<string[]>([]);

  function toggle(name: string) {
    setSelected((prev) => prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]);
  }
  function submit() {
    if (!purpose.trim() || !dest.trim()) { toast.error("Purpose and destination are required"); return; }
    const travelers = selected.length > 0 ? selected.join(", ") : "—";
    onAdd({ purpose: purpose.trim(), dest: dest.trim(), dates: dates || "TBD", travelers, cost: cost || "TBD", rag: "blue", status: "Planned" });
    toast.success("Business trip logged");
    setOpen(false); setPurpose(""); setDest(""); setDates(""); setCost(""); setSelected([]);
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="primary"><Plus className="mr-1 h-4 w-4" />Log Trip</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Log Business Trip</DialogTitle></DialogHeader>
        <div className="rounded-md border border-accent/20 bg-accent-dim/30 px-3 py-2 text-xs text-accent">Status defaults to Planned</div>
        <div className="grid gap-3">
          <div><Label>Purpose</Label><Input value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Vendor workshop" /></div>
          <div><Label>Destination</Label><Input value={dest} onChange={(e) => setDest(e.target.value)} placeholder="e.g. Munich, DE" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Dates</Label><Input value={dates} onChange={(e) => setDates(e.target.value)} placeholder="08 Jul – 11 Jul" /></div>
            <div><Label>Est. Cost</Label><Input value={cost} onChange={(e) => setCost(e.target.value)} placeholder="$3.0K" /></div>
          </div>
          <div>
            <Label>Travelers</Label>
            {selected.length > 0 && (
              <div className="mb-1.5 flex flex-wrap gap-1 mt-1">
                {selected.map((n) => (
                  <span key={n} className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent-dim/40 px-2 py-0.5 text-xs text-accent">
                    {n}
                    <button onClick={() => toggle(n)} className="hover:text-foreground">×</button>
                  </span>
                ))}
              </div>
            )}
            <div className="mt-1.5 space-y-2 rounded-md border border-border bg-background/40 p-3">
              {teamMembers.map((name) => (
                <div key={name} className="flex items-center gap-2">
                  <Checkbox id={`tr-${name}`} checked={selected.includes(name)} onCheckedChange={() => toggle(name)} />
                  <label htmlFor={`tr-${name}`} className="cursor-pointer text-sm text-foreground">{name}</label>
                </div>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="primary" onClick={submit}>Log Trip</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Risks & Issues tab ────────────────────────────────────────────────────────
function RisksTab({ project }: { project: typeof projects[number] }) {
  const [items, setItems] = useState<RaidItem[]>([
    { id: "R-091", title: "Vendor delivery delay > 4 weeks", kind: "Risk", score: 20, owner: project.pm, status: "Open", rag: "red" },
    { id: "I-044", title: "Test env outage", kind: "Issue", score: 12, owner: "Mei Chen", status: "In progress", rag: "amber" },
    { id: "R-085", title: "Risk: Audit finding remediation overrun", kind: "Risk", score: 16, owner: "Mei Chen", status: "Open", rag: "amber" },
  ]);
  const risksBaseline = useTabBaseline({
    scope: "risks",
    label: "Project Risks",
    current: items,
    onCommit: (s) => setItems(s),
  });
  const displayItems = (risksBaseline.viewedSnapshot as RaidItem[] | null) ?? items;
  const canEdit = risksBaseline.canEdit;
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"Risk" | "Issue">("Risk");
  const [title, setTitle] = useState("");
  const [prob, setProb] = useState(3); const [impact, setImpact] = useState(3);
  const [owner, setOwner] = useState(project.pm);
  const [status, setStatus] = useState("Open");
  const score = prob * impact;
  const statusRag: Record<string, Rag> = { Open: "red", "In progress": "amber", Mitigated: "blue", Closed: "green" };

  function submit() {
    if (!title.trim()) { toast.error("Title is required"); return; }
    const prefix = kind === "Risk" ? "R" : "I";
    const num = items.filter((i) => i.kind === kind).length + 1;
    const id = `${prefix}-${String(100 + num).padStart(3, "0")}`;
    const rag: Rag = score >= 16 ? "red" : score >= 9 ? "amber" : "green";
    setItems((prev) => [...prev, { id, title: title.trim(), kind, score, owner, status, rag: statusRag[status] ?? rag }]);
    toast.success(`${kind} logged`);
    setOpen(false); setTitle(""); setProb(3); setImpact(3); setStatus("Open");
  }

  const kpis = [
    { l: "Open Risks", v: items.filter((i) => i.kind === "Risk" && i.status === "Open").length, c: "text-rag-amber" },
    { l: "Open Issues", v: items.filter((i) => i.kind === "Issue" && i.status === "Open").length, c: "text-rag-red" },
    { l: "In Progress", v: items.filter((i) => i.status === "In progress").length, c: "text-accent" },
    { l: "Closed", v: items.filter((i) => i.status === "Closed").length, c: "text-rag-green" },
  ];

  return (
    <div className="space-y-4">
      <BaselineHeader state={risksBaseline} />
      <TabChangeRequestDialog state={risksBaseline} approverPool={DEFAULT_PROJECT_APPROVERS} />
      <TabApprovalDialog state={risksBaseline} />
      <div className="rounded-md border border-accent/20 bg-accent-dim/20 px-4 py-3 text-xs text-accent">
        Project-level risks and issues. Log concerns that impact this project's timeline, budget, or scope.
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.l} className="glass-card p-4">
            <div className="label-eyebrow">{k.l}</div>
            <div className={`mt-1 text-lg font-medium num-mono ${k.c}`}>{k.v}</div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <div className="label-eyebrow">Project Risks & Issues</div>
        {canEdit && <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="primary">
              <AlertTriangle className="mr-1 h-4 w-4" />Log Risk / Issue
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Log Risk / Issue</DialogTitle></DialogHeader>
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Type</Label>
                  <Select value={kind} onValueChange={(v) => setKind(v as "Risk" | "Issue")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Risk">Risk</SelectItem>
                      <SelectItem value="Issue">Issue</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Open">Open</SelectItem>
                      <SelectItem value="In progress">In progress</SelectItem>
                      <SelectItem value="Mitigated">Mitigated</SelectItem>
                      <SelectItem value="Closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Describe the risk or issue" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Probability (1–5)</Label>
                  <Select value={String(prob)} onValueChange={(v) => setProb(Number(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{[1, 2, 3, 4, 5].map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Impact (1–5)</Label>
                  <Select value={String(impact)} onValueChange={(v) => setImpact(Number(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{[1, 2, 3, 4, 5].map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className={`rounded-md border px-3 py-2 text-xs num-mono ${
                score >= 16 ? "border-rag-red/30 bg-rag-red/10 text-rag-red" :
                score >= 9 ? "border-rag-amber/30 bg-rag-amber/10 text-rag-amber" :
                "border-rag-green/30 bg-rag-green/10 text-rag-green"
              }`}>Risk score: {score}</div>
              <div><Label>Owner</Label><Input value={owner} onChange={(e) => setOwner(e.target.value)} /></div>
            </div>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={submit}>Log {kind}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>}
      </div>
      <div className="">
        <Table>
          <TableHeader><TableRow className="hover:bg-transparent bg-transparent border-0"><TableHead>Title</TableHead><TableHead>Type</TableHead><TableHead>Score</TableHead><TableHead>Owner</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{displayItems.map((r) => (
            <TableRow key={r.id} className="bg-table-row-bg hover:bg-table-row-hover border-0">
              <TableCell className="font-medium">{r.title}</TableCell>
              <TableCell>{r.kind}</TableCell>
              <TableCell><Badge variant="outline" className="border-border bg-secondary/40 num-mono">{r.score}</Badge></TableCell>
              <TableCell>{r.owner}</TableCell>
              <TableCell><RagBadge rag={r.rag} label={r.status} /></TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
      </div>
    </div>
  );
}

// ── Status Reports tab ────────────────────────────────────────────────────────
function StatusReportsTab({
  project, reports, setReports, externalOpen, onExternalOpenChange, onRagChange,
}: {
  project: typeof projects[number];
  reports: StatusReport[];
  setReports: React.Dispatch<React.SetStateAction<StatusReport[]>>;
  externalOpen: boolean;
  onExternalOpenChange: (open: boolean) => void;
  onRagChange: (rag: Rag) => void;
}) {
  const nextWeek = Math.max(...reports.map((r) => r.week), 0) + 1;
  const [rag, setRag] = useState<Rag>("green");
  const [text, setText] = useState("");

  function submit() {
    if (!text.trim()) { toast.error("Status narrative is required"); return; }
    setReports((prev) => [{ week: nextWeek, by: project.pm, when: "Just now", rag, text: text.trim() }, ...prev]);
    logActivity({ project: project.name, kind: "Status Report", ref: `Week ${nextWeek}`, title: "Weekly status report", text: text.trim(), by: project.pm, change: rag === "red" ? "Off-Track" : rag === "amber" ? "At Risk" : "On Track" });
    onRagChange(rag);
    toast.success(`Week ${nextWeek} status report submitted`);
    onExternalOpenChange(false); setRag("green"); setText("");
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="label-eyebrow">{reports.length} status reports</div>
        <Button size="sm" variant="primary" onClick={() => onExternalOpenChange(true)}>
          Submit Week {nextWeek} Report
        </Button>
      </div>
      {reports.length === 0 ? (
        <EmptyState
          art="note"
          title="No status reports yet"
          description="Submit a weekly status report to start tracking this project's history."
          ctaLabel={`Submit Week ${nextWeek} Report`}
          onCta={() => onExternalOpenChange(true)}
        />
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.week} className="glass-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-foreground">Week {r.week} status report</div>
                  <div className="text-xs text-muted-foreground">Submitted by {r.by} · {r.when}</div>
                </div>
                <RagBadge rag={r.rag} />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{r.text}</p>
            </div>
          ))}
        </div>
      )}

      <Dialog open={externalOpen} onOpenChange={onExternalOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Submit Week {nextWeek} Status Report</DialogTitle></DialogHeader>
          <div className="rounded-md border border-accent/20 bg-accent-dim/30 px-3 py-2 text-xs text-accent">
            Project: <span className="font-medium">{project.name}</span>
          </div>
          <div className="grid gap-3">
            <div>
              <Label>Overall RAG status</Label>
              <Select value={rag} onValueChange={(v) => setRag(v as Rag)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="green">On Track</SelectItem>
                  <SelectItem value="amber">At Risk</SelectItem>
                  <SelectItem value="red">Off-Track</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Status narrative</Label><Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="What happened this week, blockers, next steps…" /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => onExternalOpenChange(false)}>Cancel</Button>
            <Button variant="primary" onClick={submit}>Submit Report</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Procurement (project) tab ─────────────────────────────────────────────────
function ProcurementProjectTab({ projectName, addRfp }: { projectName: string; addRfp: (r: RfpEntry) => void }) {
  const contracts = [
    { id: "CT-2026-038", vendor: "Oracle Consulting", value: "$680K", end: "12 Dec", rag: "green" as Rag, status: "Active" },
    { id: "CT-2026-029", vendor: "Cyberguard", value: "$140K", end: "30 Sep", rag: "green" as Rag, status: "Active" },
    { id: "CT-2026-031", vendor: "LearnSphere", value: "$95K", end: "25 Aug", rag: "amber" as Rag, status: "Expiring" },
  ];
  const rfps = [
    { id: "RFP-014", title: "Robotics Integration Partner", type: "RFP", due: "28 Jun", bidders: 4, rag: "amber" as Rag, status: "Open" },
    { id: "RFP-016", title: "Training services rollout", type: "RFP", due: "12 Jul", bidders: 2, rag: "amber" as Rag, status: "Open" },
  ];

  const [packages, setPackages] = useState<TenderPackage[]>(SEED_PACKAGES);
  const procBaseline = useTabBaseline({
    scope: "procurement",
    label: "Procurement",
    current: packages,
    onCommit: (s) => setPackages(s),
  });
  const canEdit = procBaseline.canEdit;
  const [expandedPkg, setExpandedPkg] = useState<string | null>(null);
  const [newPkgOpen, setNewPkgOpen] = useState(false);
  const [newScope, setNewScope] = useState("");
  const [newEst, setNewEst] = useState("");
  const [newVendors, setNewVendors] = useState<string[]>([]);

  function handleNewPackage() {
    if (!newScope.trim()) { toast.error("Please enter a package scope"); return; }
    const id = `PKG-${String(packages.length + 1).padStart(3, "0")}`;
    setPackages(prev => [...prev, { id, scope: newScope.trim(), est: newEst.trim() || "TBD", status: "Draft" }]);
    toast.success("Tender request created", { description: `${id} saved as Draft` });
    setNewPkgOpen(false); setNewScope(""); setNewEst(""); setNewVendors([]);
  }

  function sendForTendering(pkgId: string) {
    const pkg = packages.find(p => p.id === pkgId);
    if (!pkg) return;
    const rfpNum = 17 + packages.filter(p => p.rfp).length;
    const rfpId = `RFP-0${rfpNum}`;
    setPackages(prev => prev.map(p => p.id === pkgId
      ? { ...p, status: "Sent for Tendering", rfp: rfpId, issued: "Today", closes: "30 days" }
      : p
    ));
    addRfp({ id: rfpId, title: pkg.scope, type: "RFP", status: "Open", bidders: 0, due: "30 days", project: projectName });
    toast.success("RFP created in Procurement", { description: `${rfpId} published — vendors can submit proposals` });
  }

  function approveProposal(pkgId: string, proposal: TenderProposal) {
    const contractNum = 38 + packages.filter(p => p.contract).length;
    const contractId = `CT-2026-0${contractNum}`;
    setPackages(prev => prev.map(p => p.id === pkgId
      ? { ...p, status: "Awarded", vendor: proposal.vendor, contract: contractId, awarded: "Today", est: proposal.value, proposals: undefined }
      : p
    ));
    toast.success(`Package awarded to ${proposal.vendor}`, { description: `Contract ${contractId} created automatically` });
    setExpandedPkg(null);
  }

  function rejectProposal(pkgId: string, vendorName: string) {
    setPackages(prev => prev.map(p => p.id === pkgId
      ? { ...p, proposals: p.proposals?.filter(pr => pr.vendor !== vendorName) }
      : p
    ));
    toast.info(`Proposal from ${vendorName} rejected`);
  }

  return (
    <div className="space-y-4">
      <BaselineHeader state={procBaseline} />
      <TabChangeRequestDialog state={procBaseline} approverPool={DEFAULT_PROJECT_APPROVERS} />
      <TabApprovalDialog state={procBaseline} />
      <div className="grid gap-3 md:grid-cols-4">
        {[
          { l: "Active Contracts", v: String(contracts.filter((c) => c.status === "Active").length), c: "text-rag-green" },
          { l: "Open RFPs", v: String(rfps.length), c: "text-rag-amber" },
          { l: "Tender Packages", v: String(packages.length), c: "text-accent" },
          { l: "Total Committed", v: "$915K", c: "text-foreground" },
        ].map((k) => (
          <div key={k.l} className="glass-card p-4">
            <div className="label-eyebrow">{k.l}</div>
            <div className={`mt-1 text-lg font-medium num-mono ${k.c}`}>{k.v}</div>
          </div>
        ))}
      </div>

      <div className="">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="label-eyebrow">Tender Packages</div>
          <div className="flex items-center gap-2">
            {!canEdit && (
              <span className="text-[11px] text-muted-foreground">
                Click "Edit Procurement" to create or send requests
              </span>
            )}
            <Dialog open={newPkgOpen} onOpenChange={setNewPkgOpen}>
              <DialogTrigger asChild>
                <Button
                  size="sm"
                  disabled={!canEdit}
                  title={!canEdit ? "Enable Edit Procurement first" : undefined}
                  className="bg-accent text-accent-foreground hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  + New Request
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader><DialogTitle>New Tender Request</DialogTitle></DialogHeader>
                <div className="rounded-md border border-accent/20 bg-accent-dim/30 px-3 py-2 text-xs text-accent">
                  Project: <span className="font-medium">{projectName}</span>
                  <span className="ml-2 text-muted-foreground">· Saved as Draft until sent for tendering</span>
                </div>
                <div className="grid gap-3">
                  <div>
                    <Label>Package scope</Label>
                    <Input placeholder="e.g. Security audit & pen-testing" value={newScope} onChange={e => setNewScope(e.target.value)} />
                  </div>
                  <div>
                    <Label>Estimated value</Label>
                    <Input placeholder="e.g. $150K" value={newEst} onChange={e => setNewEst(e.target.value)} />
                  </div>
                  <div>
                    <Label>Recommended Vendors</Label>
                    <div className="mt-1.5 space-y-2 rounded-md border border-border bg-background/40 p-3">
                      {vendorList.map((v) => (
                        <div key={v.name} className="flex items-center gap-2">
                          <Checkbox
                            id={`nv-${v.name}`}
                            checked={newVendors.includes(v.name)}
                            onCheckedChange={(checked) =>
                              setNewVendors((prev) => checked ? [...prev, v.name] : prev.filter((n) => n !== v.name))
                            }
                          />
                          <label htmlFor={`nv-${v.name}`} className="cursor-pointer text-sm text-foreground">
                            {v.name}
                            <span className="ml-1.5 text-xs text-muted-foreground">({v.category})</span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="secondary" onClick={() => setNewPkgOpen(false)}>Cancel</Button>
                  <Button variant="primary" onClick={handleNewPackage}>Create Request</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent bg-transparent border-0">
              <TableHead>Package</TableHead><TableHead>Scope</TableHead><TableHead>Est. Value</TableHead>
              <TableHead>RFP</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {packages.map((pkg) => (
              <Fragment key={pkg.id}>
                <TableRow className="bg-table-row-bg hover:bg-table-row-hover border-0">
                  <TableCell className="font-medium text-foreground">{pkg.id}</TableCell>
                  <TableCell>{pkg.scope}</TableCell>
                  <TableCell className="num-mono">{pkg.est}</TableCell>
                  <TableCell className="num-mono text-xs text-muted-foreground">{pkg.rfp ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`border ${
                      pkg.status === "Draft" ? "bg-secondary/40 text-muted-foreground border-border" :
                      pkg.status === "Sent for Tendering" ? "bg-rag-amber/10 text-rag-amber border-rag-amber/30" :
                      pkg.status === "Proposals Received" ? "bg-accent/10 text-accent border-accent/30" :
                      pkg.status === "Awarded" ? "bg-rag-green/10 text-rag-green border-rag-green/30" :
                      "bg-secondary/40 text-muted-foreground border-border"
                    }`}>{pkg.status}</Badge>
                  </TableCell>
                  <TableCell>
                    {pkg.status === "Draft" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!canEdit}
                        title={!canEdit ? "Enable Edit Procurement first" : undefined}
                        className="border-accent/40 text-accent hover:bg-accent-dim h-7 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={() => sendForTendering(pkg.id)}
                      >
                        <Send className="mr-1.5 h-3 w-3" />Send for Tendering
                      </Button>
                    )}
                    {pkg.status === "Sent for Tendering" && (
                      <span className="text-xs text-muted-foreground">Closes {pkg.closes}</span>
                    )}
                    {pkg.status === "Proposals Received" && (
                      <Button size="sm" variant="ghost" className="h-7 text-xs text-accent hover:bg-accent-dim"
                        onClick={() => setExpandedPkg(expandedPkg === pkg.id ? null : pkg.id)}>
                        {expandedPkg === pkg.id ? <ChevronDown className="mr-1 h-3 w-3" /> : <ChevronRight className="mr-1 h-3 w-3" />}
                        {pkg.proposals?.length} proposal{pkg.proposals?.length !== 1 ? "s" : ""}
                      </Button>
                    )}
                    {pkg.status === "Awarded" && (
                      <div className="text-xs">
                        <span className="font-medium text-foreground">{pkg.vendor}</span>
                        <span className="ml-2 num-mono text-muted-foreground">{pkg.contract}</span>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
                {pkg.status === "Proposals Received" && expandedPkg === pkg.id && pkg.proposals?.map((pr) => (
                  <TableRow key={`${pkg.id}-${pr.vendor}`} className="bg-secondary/20 border-l-2 border-l-accent/30">
                    <TableCell />
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-accent shrink-0" />
                        <span className="text-sm font-medium text-foreground">{pr.vendor}</span>
                        <span className="num-mono text-xs text-muted-foreground">{pr.value}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-secondary/60">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${pr.score}%` }} />
                        </div>
                        <span className="num-mono text-xs text-muted-foreground">{pr.score}/100</span>
                      </div>
                    </TableCell>
                    <TableCell /><TableCell />
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" className="h-7 border border-rag-green/30 bg-rag-green/10 text-rag-green hover:bg-rag-green/20 text-xs"
                          onClick={() => approveProposal(pkg.id, pr)}>
                          <CheckCircle2 className="mr-1 h-3 w-3" />Approve
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-muted-foreground hover:text-rag-red"
                          onClick={() => rejectProposal(pkg.id, pr.vendor)}>
                          <XCircle className="mr-1 h-3 w-3" />Reject
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="label-eyebrow">Contracts</div>
          <span className="text-xs text-muted-foreground">Open Procurement module →</span>
        </div>
        <Table>
          <TableHeader><TableRow className="hover:bg-transparent bg-transparent border-0"><TableHead>Contract</TableHead><TableHead>Vendor</TableHead><TableHead>Value</TableHead><TableHead>End</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{contracts.map((c) => (
            <TableRow key={c.id} className="bg-table-row-bg hover:bg-table-row-hover border-0">
              <TableCell className="num-mono text-xs text-accent">{c.id}</TableCell>
              <TableCell>{c.vendor}</TableCell>
              <TableCell className="num-mono">{c.value}</TableCell>
              <TableCell className="text-xs text-muted-foreground">{c.end}</TableCell>
              <TableCell><RagBadge rag={c.rag} label={c.status} /></TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
      </div>

      <div className="">
        <div className="px-4 py-3 border-b border-border label-eyebrow">Open RFPs</div>
        <Table>
          <TableHeader><TableRow className="hover:bg-transparent bg-transparent border-0"><TableHead>RFP</TableHead><TableHead>Title</TableHead><TableHead>Type</TableHead><TableHead>Due</TableHead><TableHead>Bidders</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{rfps.map((r) => (
            <TableRow key={r.id} className="bg-table-row-bg hover:bg-table-row-hover border-0">
              <TableCell className="num-mono text-xs text-accent">{r.id}</TableCell>
              <TableCell>{r.title}</TableCell>
              <TableCell>{r.type}</TableCell>
              <TableCell className="text-xs text-muted-foreground">{r.due}</TableCell>
              <TableCell className="num-mono">{r.bidders}</TableCell>
              <TableCell><RagBadge rag={r.rag} label={r.status} /></TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
      </div>
    </div>
  );
}

// ── Stakeholders tab ──────────────────────────────────────────────────────────
function StakeholdersTab() {
  const [items, setItems] = useState<Stakeholder[]>([
    { name: "V. Mansour", org: "Exec Sponsor", influence: "High", interest: "High", strategy: "Manage closely" },
    { name: "R. Hadid", org: "Client (ACME)", influence: "High", interest: "Medium", strategy: "Keep satisfied" },
    { name: "IT Steering", org: "Internal", influence: "Medium", interest: "High", strategy: "Keep informed" },
    { name: "Finance Board", org: "Internal", influence: "High", interest: "Low", strategy: "Inform monthly" },
  ]);
  const stkBaseline = useTabBaseline({
    scope: "stakeholders",
    label: "Stakeholders",
    current: items,
    onCommit: (s) => setItems(s),
  });
  const displayStk = (stkBaseline.viewedSnapshot as Stakeholder[] | null) ?? items;
  const canEdit = stkBaseline.canEdit;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(""); const [org, setOrg] = useState("");
  const [influence, setInfluence] = useState<"High" | "Medium" | "Low">("Medium");
  const [interest, setInterest] = useState<"High" | "Medium" | "Low">("Medium");
  const [strategy, setStrategy] = useState("");

  function submit() {
    if (!name.trim()) { toast.error("Name is required"); return; }
    setItems((prev) => [...prev, { name: name.trim(), org: org || "—", influence, interest, strategy: strategy || "—" }]);
    toast.done("Stakeholder", "created");
    setOpen(false); setName(""); setOrg(""); setStrategy("");
  }

  const colorFor = (level: "High" | "Medium" | "Low") =>
    level === "High" ? "text-rag-red" : level === "Medium" ? "text-rag-amber" : "text-muted-foreground";

  const quadrants = [
    { key: "hi-hi", label: "Manage closely", tint: "bg-rag-red/10 border-rag-red/30", text: "text-rag-red", filter: (s: Stakeholder) => s.influence === "High" && s.interest === "High" },
    { key: "hi-lo", label: "Keep satisfied", tint: "bg-rag-amber/10 border-rag-amber/30", text: "text-rag-amber", filter: (s: Stakeholder) => s.influence === "High" && s.interest !== "High" },
    { key: "lo-hi", label: "Keep informed", tint: "bg-accent/10 border-accent/30", text: "text-accent", filter: (s: Stakeholder) => s.influence !== "High" && s.interest === "High" },
    { key: "lo-lo", label: "Monitor", tint: "bg-secondary/40 border-border", text: "text-muted-foreground", filter: (s: Stakeholder) => s.influence !== "High" && s.interest !== "High" },
  ];

  return (
    <div className="space-y-4">
      <BaselineHeader state={stkBaseline} />
      <TabChangeRequestDialog state={stkBaseline} approverPool={DEFAULT_PROJECT_APPROVERS} />
      <TabApprovalDialog state={stkBaseline} />
      <div className="flex items-center justify-between">
        <div className="label-eyebrow">Stakeholder matrix · {displayStk.length} stakeholders</div>
        {canEdit && <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="primary"><UserPlus className="mr-1 h-4 w-4" />Add Stakeholder</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Add Stakeholder</DialogTitle></DialogHeader>
            <div className="grid gap-3">
              <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div><Label>Organisation</Label><Input value={org} onChange={(e) => setOrg(e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Influence</Label>
                  <Select value={influence} onValueChange={(v) => setInfluence(v as "High" | "Medium" | "Low")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="High">High</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="Low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Interest</Label>
                  <Select value={interest} onValueChange={(v) => setInterest(v as "High" | "Medium" | "Low")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="High">High</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="Low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Engagement strategy</Label><Input value={strategy} onChange={(e) => setStrategy(e.target.value)} placeholder="e.g. Weekly 1:1" /></div>
            </div>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={submit}>Add Stakeholder</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>}
      </div>

      <div className="">
        <Table>
          <TableHeader><TableRow className="hover:bg-transparent bg-transparent border-0"><TableHead>Name</TableHead><TableHead>Org</TableHead><TableHead>Influence</TableHead><TableHead>Interest</TableHead><TableHead>Strategy</TableHead></TableRow></TableHeader>
          <TableBody>{displayStk.map((s) => (
            <TableRow key={s.name} className="bg-table-row-bg hover:bg-table-row-hover border-0">
              <TableCell className="font-medium">{s.name}</TableCell>
              <TableCell>{s.org}</TableCell>
              <TableCell className={colorFor(s.influence)}>{s.influence}</TableCell>
              <TableCell className={colorFor(s.interest)}>{s.interest}</TableCell>
              <TableCell className="text-xs">{s.strategy}</TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
      </div>

      {/* 2×2 engagement matrix */}
      <div className="glass-card p-5">
        <div className="label-eyebrow mb-3">Engagement matrix</div>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-border">
          {quadrants.map((q) => (
            <div key={q.key} className={`${q.tint} border p-4 min-h-32`}>
              <div className={`text-xs font-medium ${q.text}`}>{q.label}</div>
              <ul className="mt-2 space-y-1 text-sm text-foreground">
                {displayStk.filter(q.filter).map((s) => (<li key={s.name}>{s.name}</li>))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
          {quadrants.map((q) => (
            <span key={q.key} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${q.tint.split(" ")[0].replace("/10", "")}`} />{q.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Cost categories list with expandable breakdown ────────────────────────────
const COST_COLORS: Record<string, string> = {
  Labour: "bg-rag-green", Hardware: "bg-rag-blue", Software: "bg-accent",
  "Business trips": "bg-rag-amber", Contingency: "bg-muted-foreground", Other: "bg-rag-red",
};
function CostCategoriesList({
  entries, canEdit, onUpdate,
}: {
  entries: CostEntry[];
  canEdit: boolean;
  onUpdate: (idx: number, patch: Partial<CostEntry>) => void;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [newName, setNewName] = useState("");
  const [newAmount, setNewAmount] = useState("");
  return (
    <div className="space-y-3">
      {entries.map((r, idx) => {
        const pct = r.b > 0 ? Math.round((r.a / r.b) * 100) : 0;
        const open = openIdx === idx;
        const bd = r.breakdown ?? [];
        const bdTotal = bd.reduce((s, i) => s + i.amount, 0);
        return (
          <div key={r.c + idx} className="rounded-md border border-border/50 bg-background/30 p-2.5">
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : idx)}
              className="flex w-full items-center gap-2 text-left"
            >
              <span className={`text-xs transition-transform ${open ? "rotate-90" : ""}`}>▸</span>
              <div className="flex-1">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2 text-foreground">
                    {r.c}
                    {r.classification && (
                      <span className="rounded bg-secondary/40 px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">
                        {r.classification}
                      </span>
                    )}
                    {r.ctype && (
                      <span className="rounded bg-secondary/40 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {r.ctype === "internal" ? "Internal" : "3rd party"}
                      </span>
                    )}
                    {r.linkKind && r.linkRef && (
                      <span className={`rounded px-1.5 py-0.5 text-[10px] ${r.linkKind === "milestone" ? "bg-accent/15 text-accent" : "bg-secondary/40 text-muted-foreground"}`}>
                        {r.linkKind === "milestone" ? `→ ${r.linkRef}` : r.linkRef}
                      </span>
                    )}
                  </span>
                  <span className="num-mono text-xs text-muted-foreground">{money(r.a)} / {money(r.b)}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary/50">
                  <div className={`h-full ${r.color}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            </button>
            {open && (
              <div className="mt-3 space-y-2 border-t border-border/40 pt-2 pl-6">
                {r.desc && <div className="text-xs text-muted-foreground">{r.desc}</div>}
                {bd.length === 0 && <div className="text-xs italic text-muted-foreground">No breakdown items yet.</div>}
                {bd.map((b, bi) => (
                  <div key={bi} className="flex items-center justify-between text-xs">
                    <div>
                      <div className="text-foreground">{b.name}</div>
                      {b.note && <div className="text-[11px] text-muted-foreground">{b.note}</div>}
                    </div>
                    <span className="num-mono text-muted-foreground">{money(b.amount)}</span>
                  </div>
                ))}
                {bd.length > 0 && (
                  <div className="flex items-center justify-between border-t border-border/30 pt-1 text-[11px] text-muted-foreground">
                    <span>Subtotal</span>
                    <span className="num-mono">{money(bdTotal)}</span>
                  </div>
                )}
                {canEdit && (
                  <div className="flex items-end gap-2 pt-1">
                    <div className="flex-1">
                      <Label className="text-[11px]">Item</Label>
                      <Input
                        value={openIdx === idx ? newName : ""}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="e.g. Backend engineers (2)"
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="w-28">
                      <Label className="text-[11px]">Amount ($)</Label>
                      <Input
                        type="number" min={0} step={1}
                        value={openIdx === idx ? newAmount : ""}
                        onChange={(e) => setNewAmount(e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 border-accent/40 text-accent hover:bg-accent-dim"
                      onClick={() => {
                        const amt = fromDollarInput(newAmount);
                        if (!newName.trim() || isNaN(amt)) { toast.error("Item name and amount are required"); return; }
                        onUpdate(idx, { breakdown: [...bd, { name: newName.trim(), amount: amt }] });
                        setNewName(""); setNewAmount("");
                        toast.done("Breakdown item", "created");
                      }}
                    >
                      <Plus className="mr-1 h-3 w-3" />Add
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Unified Add Finance Link dialog (Cost OR Revenue) ─────────────────────────
function AddFinanceLinkDialog({
  milestoneNames, defaultType, onAddCost, onAddRevenue, label, lockKind,
}: {
  milestoneNames: string[];
  defaultType: "cost" | "revenue";
  onAddCost: (e: CostEntry) => void;
  onAddRevenue: (e: RevEntry) => void;
  /** Button/dialog wording — the Cost and Revenue tabs each name their own action. */
  label?: string;
  /** When true the cost/revenue switch is hidden: the tab already decided. */
  lockKind?: boolean;
}) {
  const actionLabel = label ?? "Add Finance Link";
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"cost" | "revenue">(defaultType);

  // Common
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [linkKind, setLinkKind] = useState<"fixed" | "milestone">("milestone");
  const [linkDate, setLinkDate] = useState("");
  const [linkMs, setLinkMs] = useState("");

  // Cost-only
  const [cat, setCat] = useState("");
  const [ctype, setCtype] = useState<"internal" | "third-party">("internal");
  const [capex, setCapex] = useState<"capex" | "opex">("opex");

  // Revenue-only
  const [evt, setEvt] = useState("");

  function reset() {
    setKind(defaultType);
    setAmount(""); setDesc(""); setLinkKind("milestone"); setLinkDate(""); setLinkMs("");
    setCat(""); setCtype("internal"); setCapex("opex");
    setEvt("");
  }

  function submit() {
    const linkRef = linkKind === "fixed" ? linkDate : linkMs;
    if (linkKind === "fixed" && !linkDate) { toast.error("Please pick a date"); return; }
    if (linkKind === "milestone" && !linkMs) { toast.error("Please pick a milestone"); return; }
    const amt = fromDollarInput(amount);
    if (isNaN(amt)) { toast.error("Amount is required"); return; }

    if (kind === "cost") {
      if (!cat.trim()) { toast.error("Category is required"); return; }
      onAddCost({
        c: cat.trim(), b: amt, a: 0,
        color: COST_COLORS[cat] ?? "bg-muted-foreground",
        desc: desc.trim() || undefined,
        ctype, classification: capex,
        linkKind, linkRef, breakdown: [],
      });
      toast.done("Cost link", "created");
    } else {
      onAddRevenue({
        ms: linkKind === "milestone" ? linkMs : (desc.trim() || "Revenue"),
        evt: evt.trim() || "—",
        plan: amt,
        date: linkKind === "fixed" ? linkDate : "Linked",
        s: "blue", sl: "Planned", act: null,
        linkKind,
      });
      toast.done("Revenue link", "created");
    }
    setOpen(false);
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); else setKind(defaultType); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-7 border-accent/40 text-accent hover:bg-accent-dim text-xs">
          <Plus className="mr-1 h-3.5 w-3.5" />{actionLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{actionLabel}</DialogTitle>
          <DialogDescription>
            {lockKind
              ? `Link this ${defaultType === "cost" ? "cost item" : "revenue event"} to a milestone or a fixed date.`
              : "Link either a cost or a revenue event to a milestone or a fixed date."}
          </DialogDescription>
        </DialogHeader>

        {!lockKind && (
          <div className="mb-1 grid grid-cols-2 gap-1 rounded-md bg-secondary/30 p-1">
            {(["cost", "revenue"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded px-2 py-1.5 text-xs font-medium transition ${kind === k ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {k === "cost" ? "Outgoing (Cost)" : "Incoming (Revenue)"}
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-3">
          {kind === "cost" ? (
            <>
              <div>
                <Label>Name</Label>
                <Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="e.g. Senior developer contract" />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={cat} onValueChange={setCat}>
                  <SelectTrigger><SelectValue placeholder="Select category…" /></SelectTrigger>
                  <SelectContent>
                    {["Staff", "Services", "Insurance", "Business Trips", "Contracts", "Hardware", "Software", "Other"].map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Planned amount ($)</Label><Input type="number" min={0} step={1} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="500000" /></div>
            </>
          ) : (
            <>
              <div><Label>Revenue event</Label><Input value={evt} onChange={(e) => setEvt(e.target.value)} placeholder="e.g. Progress invoice (15%)" /></div>
              <div><Label>Planned amount ($)</Label><Input type="number" min={0} step={1} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="500000" /></div>
              {linkKind === "fixed" && (
                <div><Label>Label (optional)</Label><Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="e.g. Advance payment" /></div>
              )}
            </>
          )}

          <div>
            <Label>Link to</Label>
            <RadioGroup
              value={linkKind}
              onValueChange={(v) => setLinkKind(v as typeof linkKind)}
              className="flex gap-4 pt-1"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="milestone" id="link-ms" />
                <Label htmlFor="link-ms" className="cursor-pointer font-normal">Milestone (Dynamic)</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="fixed" id="link-fixed" />
                <Label htmlFor="link-fixed" className="cursor-pointer font-normal">Fixed Date</Label>
              </div>
            </RadioGroup>
          </div>
          {linkKind === "fixed" && (
            <div><Label>Due Date</Label><DatePicker value={linkDate} onChange={setLinkDate} placeholder="Pick due date" /></div>
          )}
          {linkKind === "milestone" && (
            <div>
              <Label>Milestone</Label>
              <Select value={linkMs} onValueChange={setLinkMs}>
                <SelectTrigger><SelectValue placeholder="Select milestone…" /></SelectTrigger>
                <SelectContent>
                  {milestoneNames.length === 0 ? (
                    <div className="px-2 py-1.5 text-xs text-muted-foreground">No milestones yet</div>
                  ) : milestoneNames.map((n) => (
                    <SelectItem key={n} value={n}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="primary" onClick={submit}>Add link</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Legacy Add Cost Entry dialog (kept for reference) ─────────────────────────
function AddCostDialog({ onAdd }: { onAdd: (e: CostEntry) => void }) {
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState("");
  const [budget, setBudget] = useState("");
  const [actual, setActual] = useState("");
  const [desc, setDesc] = useState("");
  const [type, setType] = useState<"internal" | "third-party">("internal");
  const [capex, setCapex] = useState<"capex" | "opex">("opex");
  const [linkType, setLinkType] = useState<"fixed" | "milestone">("fixed");
  const [linkDate, setLinkDate] = useState("");

  function submit() {
    if (!cat.trim() || !budget) { toast.error("Category and budget are required"); return; }
    const b = fromDollarInput(budget); const a = fromDollarInput(actual || "0");
    if (isNaN(b)) { toast.error("Budget must be a number"); return; }
    onAdd({ c: cat.trim(), b, a: isNaN(a) ? 0 : a, color: COST_COLORS[cat] ?? "bg-muted-foreground" });
    toast.done("Cost entry", "created");
    setOpen(false);
    setCat(""); setBudget(""); setActual(""); setDesc(""); setType("internal"); setCapex("opex"); setLinkType("fixed"); setLinkDate("");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-7 border-accent/40 text-accent hover:bg-accent-dim text-xs">
          <Plus className="mr-1 h-3.5 w-3.5" />Add Cost
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Cost Entry</DialogTitle>
          <DialogDescription>Enter detailed cost information with breakdown and classification.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div>
            <Label>Name</Label>
            <Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="e.g. Senior developer contract" />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={cat} onValueChange={setCat}>
              <SelectTrigger><SelectValue placeholder="Select category…" /></SelectTrigger>
              <SelectContent>
                {["Staff", "Services", "Insurance", "Business Trips", "Contracts", "Other"].map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Planned amount ($)</Label><Input type="number" min={0} step={1} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="500000" /></div>
            <div><Label>Actual ($)</Label><Input type="number" min={0} step={1} value={actual} onChange={(e) => setActual(e.target.value)} placeholder="0" /></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="internal">Internal</SelectItem>
                  <SelectItem value="third-party">Third-party</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Classification</Label>
              <Select value={capex} onValueChange={(v) => setCapex(v as typeof capex)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="capex">CapEx</SelectItem>
                  <SelectItem value="opex">OpEx</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Link to</Label>
            <Select value={linkType} onValueChange={(v) => setLinkType(v as typeof linkType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="fixed">Fixed Date</SelectItem>
                <SelectItem value="milestone">Milestone (Dynamic)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {linkType === "fixed" && (
            <div><Label>Due Date</Label><DatePicker value={linkDate} onChange={setLinkDate} placeholder="Pick due date" /></div>
          )}
          {linkType === "milestone" && (
            <div><Label>Milestone Name</Label><Input value={linkDate} onChange={(e) => setLinkDate(e.target.value)} placeholder="e.g. Design Approved" /></div>
          )}
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="primary" onClick={submit}>Add Entry</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Add Revenue Event dialog ──────────────────────────────────────────────────
function AddRevenueDialog({ onAdd }: { onAdd: (e: RevEntry) => void }) {
  const [open, setOpen] = useState(false);
  const [ms, setMs] = useState(""); const [evt, setEvt] = useState("");
  const [plan, setPlan] = useState(""); const [date, setDate] = useState("");
  function submit() {
    if (!ms.trim() || !plan) { toast.error("Milestone and planned amount are required"); return; }
    const p = fromDollarInput(plan);
    if (isNaN(p)) { toast.error("Planned amount must be a number"); return; }
    onAdd({ ms: ms.trim(), evt: evt || "—", plan: p, date: date || "TBD", s: "blue", sl: "Planned", act: null });
    toast.done("Revenue event", "created");
    setOpen(false); setMs(""); setEvt(""); setPlan(""); setDate("");
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-7 border-accent/40 text-accent hover:bg-accent-dim text-xs">
          <Plus className="mr-1 h-3.5 w-3.5" />Add Revenue Event
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Add Revenue Event</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div><Label>Linked milestone</Label><Input value={ms} onChange={(e) => setMs(e.target.value)} placeholder="e.g. Phase 2 sign-off" /></div>
          <div><Label>Revenue event</Label><Input value={evt} onChange={(e) => setEvt(e.target.value)} placeholder="e.g. Progress invoice (15%)" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Planned ($)</Label><Input type="number" min={0} step={1} value={plan} onChange={(e) => setPlan(e.target.value)} placeholder="500000" /></div>
            <div><Label>Expected date</Label><Input value={date} onChange={(e) => setDate(e.target.value)} placeholder="30 Oct" /></div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="primary" onClick={submit}>Add Event</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Stage Gates page ──────────────────────────────────────────────────────────
// Edits happen on a local draft; Save commits them, so the overview never shows half-finished edits.
function StageGatesPage({
  projectName, onExit, gateData, setGateData, initialStage, readOnly, tasks, trips,
}: {
  tasks: ClosureTask[];
  trips: ClosureTrip[];
  projectName: string;
  onExit: () => void;
  gateData: GateStage[];
  setGateData: React.Dispatch<React.SetStateAction<GateStage[]>>;
  initialStage: number;
  readOnly: boolean;
}) {
  const { enabled: emptyPreview } = useEmptyPreview();
  const [draft, setDraft] = useState<GateStage[]>(gateData);
  const [activeStage, setActiveStage] = useState(initialStage);
  const [newTask, setNewTask] = useState("");
  const [newAssignee, setNewAssignee] = useState("");
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [deletedCount, setDeletedCount] = useState(0);
  const [confirmSave, setConfirmSave] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [confirmCompletion, setConfirmCompletion] = useState(false);
  const [unresolved, setUnresolved] = useState<ReturnType<typeof closureIssues<ClosureTask, ClosureTrip>> | null>(null);
  const [recentChecked, setRecentChecked] = useState<number[]>([]);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });
  const [rtl, setRtl] = useState(false);
  const timersRef = useRef<number[]>([]);
  const open = true;
  const [confirmLeave, setConfirmLeave] = useState(false);

  function clearTimers() {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    clearTimers();
    if (open) {
      setDraft(gateData);
      setActiveStage(initialStage);
      setEditIdx(null);
      setNewTask("");
      setNewAssignee("");
      setDeletedCount(0);
      setConfirmSave(false);
      setConfirmCompletion(false);
      setCompleting(false);
      setRecentChecked([]);

    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let observer: ResizeObserver | undefined;
    const frame = window.requestAnimationFrame(() => {
      const list = tabsRef.current;
      if (!list) return;
      const measure = () => {
        const tab = list.querySelector<HTMLElement>('[data-state="active"]');
        if (!tab) return;
        setIndicator({ left: tab.offsetLeft, width: tab.offsetWidth });
        setRtl(window.getComputedStyle(list).direction === "rtl");
      };
      measure();
      observer = new ResizeObserver(measure);
      observer.observe(list);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [open, activeStage]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(gateData);
  const text = T[rtl ? "ar" : "en"];
  function resetComposer() {
    setEditIdx(null);
    setNewTask("");
    setNewAssignee("");
  }
  function requestExit() {
    if (dirty && !completing) setConfirmLeave(true);
    else onExit();
  }
  const unlocked = stageUnlocked(draft, activeStage);
  const stage = draft[activeStage];
  const completed = stageComplete(stage);
  const stageEditable = !readOnly && unlocked && !completed && !completing;
  const doneCount = stage?.items.filter((i) => i.done).length ?? 0;
  const canComplete = canCompleteSavedGate(stageEditable, stage?.items.length ?? 0, dirty || editIdx !== null || !!newTask.trim() || !!newAssignee);

  function switchStage(nextIdx: number) {
    if (completing || nextIdx === activeStage) return;
    setActiveStage(nextIdx);
    resetComposer();
  }

  function patchStage(fn: (items: GateItem[]) => GateItem[]) {
    setDraft((prev) => prev.map((s, si) => (si !== activeStage ? s : { ...s, items: fn(s.items) })));
  }
  function addItem() {
    if (!newTask.trim() || !stageEditable) return;
    if (editIdx !== null) {
      patchStage((items) => editGateChecklistItem(items, editIdx, newTask, newAssignee));
    } else {
      patchStage((items) => [...items, { task: newTask.trim(), role: newAssignee, done: false }]);
    }
    resetComposer();
  }
  function deleteItem(idx: number) {
    if (!stageEditable || !stage) return;
    const result = deleteGateChecklistItem(stage.items, idx, deletedCount);
    patchStage(() => result.items);
    setDeletedCount(result.deletedCount);
    if (editIdx === idx) resetComposer();
    else if (editIdx !== null && idx < editIdx) setEditIdx(editIdx - 1);
  }
  function save() {
    setGateData(draft);
    setDeletedCount(0);
    setConfirmSave(false);
    toast.done("Stage gate checklist", "updated");
  }
  function requestCompletion() {
    if (!canComplete) return;
    if (activeStage === draft.length - 1) {
      const issues = closureIssues(tasks, trips, new Date().toISOString().slice(0, 10));
      if (issues.openTasks.length || issues.futureTrips.length) { setUnresolved(issues); return; }
    }
    setConfirmCompletion(true);
  }
  function completeCurrentStage(force = false) {
    if ((!confirmCompletion && !force) || !canComplete) return;
    setConfirmCompletion(false);
    setUnresolved(null);
    const targetStage = activeStage;
    const current = draft[targetStage];
    const finalStages = completeGateStage(draft, targetStage, true);
    if (!current || finalStages === draft) return;

    const uncheckedIndices = current.items.map((it, idx) => (it.done ? -1 : idx)).filter((idx) => idx >= 0);
    const stepMs = uncheckedIndices.length <= 4 ? 200 : Math.max(90, Math.floor(800 / uncheckedIndices.length));
    const startDelay = 80;

    clearTimers();
    resetComposer();
    setCompleting(true);
    setRecentChecked([]);

    uncheckedIndices.forEach((itemIdx, step) => {
      const id = window.setTimeout(() => {
        setDraft((prev) => prev.map((s, si) => (si !== targetStage
          ? s
          : { ...s, items: s.items.map((it, ii) => (ii === itemIdx ? { ...it, done: true } : it)) })));
        setRecentChecked((prev) => [...prev, itemIdx]);
      }, startDelay + step * stepMs);
      timersRef.current.push(id);
    });

    const commitDelay = uncheckedIndices.length > 0 ? startDelay + uncheckedIndices.length * stepMs + 160 : 120;
    const commitId = window.setTimeout(() => {
      setDraft(finalStages);
      setGateData(finalStages);
      setDeletedCount(0);
      toast.done(current.name, "completed");
    }, commitDelay);
    timersRef.current.push(commitId);

    const advanceId = window.setTimeout(() => {
      if (targetStage < finalStages.length - 1) {
        setActiveStage(targetStage + 1);
      }
      setRecentChecked([]);
      setCompleting(false);
    }, commitDelay + 540);
    timersRef.current.push(advanceId);
  }

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-breadcrumb-muted">
        <Link to="/portfolio" className="transition-colors hover:text-breadcrumb-hover" onClick={(e) => { if (dirty && !completing) { e.preventDefault(); setConfirmLeave(true); } }}>Portfolio</Link>
        <ChevronRight className="h-3.5 w-3.5 opacity-60 rtl:rotate-180" aria-hidden />
        <button type="button" onClick={requestExit} className="transition-colors hover:text-breadcrumb-hover">{projectName}</button>
        <ChevronRight className="h-3.5 w-3.5 opacity-60 rtl:rotate-180" aria-hidden />
        <span className="text-breadcrumb-current">Stage Gates</span>
      </nav>
      <PageHeader title="Stage Gate Checklists" />
      <div className="flex flex-col gap-5 rounded-xl bg-card p-6">

        {readOnly && (
          <div className="flex items-center gap-2 rounded-lg border border-rag-amber/40 bg-rag-amber/10 px-3 py-2 text-xs text-rag-amber">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            View only while the project is being edited.
          </div>
        )}

        <Tabs className="min-w-0" value={String(activeStage)} onValueChange={(v) => switchStage(Number(v))}>
          <TabsList ref={tabsRef} className="stage-tabs-list relative min-w-0 justify-start gap-2">
            {draft.map((s, i) => {
              const done = s.items.filter((x) => x.done).length;
              const total = s.items.length;
              return (
                <TabsTrigger key={s.name} value={String(i)} className="gap-1.5 px-3 data-[state=active]:border-transparent">
                  {!stageUnlocked(draft, i) && <Lock className="h-3 w-3" />}
                  {s.name}
                  <span className={`num-mono rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                    total > 0 && done === total ? "bg-rag-green/20 text-rag-green" : "bg-secondary/60 text-muted-foreground"
                  }`}>{done}/{total}</span>
                </TabsTrigger>
              );
            })}
            <span aria-hidden="true" className="stage-tab-indicator absolute -bottom-px left-0 h-0.5 bg-primary" style={{ width: indicator.width, transform: `translateX(${indicator.left}px)` }} />
          </TabsList>
        </Tabs>

        <div className="overflow-hidden">
          <div className="stage-swipe-track flex items-start" style={{ transform: `translateX(${(rtl ? 1 : -1) * activeStage * 100}%)` }}>
            {draft.map((stage, panelIdx) => {
              const completed = stageComplete(stage);
              const stageEditable = panelIdx === activeStage && !readOnly && stageUnlocked(draft, panelIdx) && !completed && !completing;
              const doneCount = stage.items.filter((item) => item.done).length;
              return (
          <div key={stage.name} role="tabpanel" aria-label={stage.name} aria-hidden={panelIdx !== activeStage} inert={panelIdx !== activeStage} className="min-w-0 w-full shrink-0 space-y-5">
            <div className="flex items-center gap-4 rounded-lg bg-secondary/30 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-medium text-foreground">{stage?.name}</span>
                  <span className="num-mono shrink-0 text-xs text-muted-foreground">{doneCount} of {stage?.items.length ?? 0} completed</span>
                </div>
                <Progress
                  value={stage?.items.length ? (doneCount / stage.items.length) * 100 : 0}
                  className={cn("mt-2 h-1.5 [&>div]:duration-300", completed ? "[&>div]:bg-rag-green" : "[&>div]:bg-accent")}
                />
              </div>
              <span className={cn("num-mono shrink-0 text-lg font-semibold transition-colors duration-300", completed ? "text-rag-green" : "text-accent")}>
                {stage?.items.length ? Math.round((doneCount / stage.items.length) * 100) : 0}%
              </span>
            </div>

            <div className="flex h-[509px] flex-col overflow-hidden rounded-lg border border-border">
              {stageEditable && (
                <div className="flex shrink-0 flex-wrap gap-2 border-b border-border bg-secondary/10 p-3">
                  <Input
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    placeholder={text.checklistPlaceholder}
                    aria-label={editIdx === null ? text.addChecklistItem : text.editChecklistItem}
                    className="min-w-0 flex-1 basis-60"
                    onKeyDown={(e) => { if (e.key === "Enter") addItem(); if (e.key === "Escape") { e.stopPropagation(); resetComposer(); } }}
                  />
                  <div className="w-[180px] shrink-0 [&>button]:mt-0">
                    <EmployeeSingleSelect value={newAssignee} placeholder={text.assignChecklistItem} onChange={setNewAssignee} />
                  </div>
                  {editIdx !== null && (
                    <Button size="icon" variant="ghost" aria-label={text.cancelChecklistEdit} onClick={resetComposer}>
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                  <Button size="icon" className="shrink-0" variant="primary" aria-label={editIdx === null ? text.addChecklistItem : text.applyChecklistEdit} onClick={addItem} disabled={!newTask.trim()}>
                    {editIdx === null ? <Plus className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                  </Button>
                </div>
              )}
              <div className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
                {(stage?.items.length === 0 || emptyPreview) && (
                  <EmptyRegion id={stageEditable ? "project-stage-gate-items" : "project-stage-gate-items-locked"} force className="h-full border-0 bg-transparent">
                    {null}
                  </EmptyRegion>
                )}
                {!emptyPreview && stage?.items.map((item, ii) => {
                  const flashed = panelIdx === activeStage && recentChecked.includes(ii);
                  return (
                    <div key={ii} className={cn("flex h-14 items-center gap-3 px-4 transition-colors duration-200 hover:bg-secondary/20", flashed && "stage-item-flash")}>
                      <Checkbox
                        checked={item.done}
                        disabled={!stageEditable}
                        onCheckedChange={() => patchStage((items) => items.map((it, k) => (k === ii ? { ...it, done: !it.done } : it)))}
                        className={cn("shrink-0", flashed && "stage-check-pop")}
                        aria-label={item.task}
                      />
                      <div className="min-w-0 flex-1">
                        <span className={`block truncate text-sm transition-colors duration-200 ${item.done ? "text-muted-foreground line-through" : "text-foreground"}`}>{item.task}</span>
                        {item.role && <span className="block truncate text-xs text-muted-foreground">{text.checklistAssignee}: {item.role}</span>}
                      </div>
                      {stageEditable && (
                        <>
                          <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full! bg-secondary text-foreground hover:bg-secondary/80" aria-label={text.editGateItem} onClick={() => { setEditIdx(ii); setNewTask(item.task); setNewAssignee(item.role); }}>
                            <EditAction className="h-4 w-4" />
                          </Button>
                          <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full! bg-secondary text-rag-red hover:bg-secondary/80 hover:text-rag-red" aria-label={text.deleteGateItem} onClick={() => deleteItem(ii)}>
                            <DeleteAction className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

            </div>
          </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          {(readOnly || completed || !unlocked) && !completing ? (
            <Button variant="secondary" onClick={requestExit}>Back to project</Button>
          ) : (
            <>
              <Button variant="secondary" disabled={!canComplete} onClick={requestCompletion}>
                {text.confirmCompletion}
              </Button>
              <Button variant="primary" disabled={!dirty || completing || editIdx !== null} onClick={() => { if (deletedCount > 0) setConfirmSave(true); else save(); }}>{text.saveChecklist}</Button>
            </>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={confirmLeave}
        onOpenChange={setConfirmLeave}
        tone="warning"
        title="Discard unsaved changes?"
        description="Your checklist changes haven't been saved."
        cancelLabel="Keep editing"
        confirmLabel="Discard"
        onConfirm={() => { setConfirmLeave(false); onExit(); }}
      />
      <ConfirmDialog
        open={confirmCompletion}
        onOpenChange={setConfirmCompletion}
        tone="warning"
        title={T[rtl ? "ar" : "en"].completeStageTitle}
        description={T[rtl ? "ar" : "en"].completeStageDescription}
        cancelLabel={T[rtl ? "ar" : "en"].cancelCompletion}
        confirmLabel={T[rtl ? "ar" : "en"].confirmCompletion}
        onConfirm={() => completeCurrentStage()}
      />
      <ConfirmDialog
        open={!!unresolved}
        onOpenChange={(o) => !o && setUnresolved(null)}
        tone="warning"
        title="The project has unresolved items"
        cancelLabel="Cancel"
        confirmLabel="Close project anyway"
        onConfirm={() => completeCurrentStage(true)}
      >
        <div className="max-h-[320px] space-y-4 overflow-y-auto text-start">
          {!!unresolved?.futureTrips.length && (
            <div>
              <p className="mb-2 text-sm font-medium text-foreground">{unresolved.futureTrips.length} {unresolved.futureTrips.length === 1 ? "trip is" : "trips are"} planned for future dates.</p>
              <ul className="divide-y divide-border rounded-lg border border-border">
                {unresolved.futureTrips.map((t) => (
                  <li key={t.key} className="px-3 py-2">
                    <div className="truncate text-sm text-foreground">{t.city}, {t.country}</div>
                    <div className="text-xs text-muted-foreground">{formatDateWithYear(t.from)} → {formatDateWithYear(t.until)}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!!unresolved?.openTasks.length && (
            <div>
              <p className="mb-2 text-sm font-medium text-foreground">{unresolved.openTasks.length} {unresolved.openTasks.length === 1 ? "task is" : "tasks are"} not completed.</p>
              <ul className="divide-y divide-border rounded-lg border border-border">
                {unresolved.openTasks.map((t, i) => (
                  <li key={i} className="px-3 py-2">
                    <div className="truncate text-sm text-foreground">{t.name}</div>
                    <div className="text-xs text-muted-foreground">{formatDateWithYear(t.startDate)} → {formatDateWithYear(t.endDate)} · {t.assignee || "Unassigned"}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </ConfirmDialog>
      <ConfirmDialog
        open={confirmSave}
        onOpenChange={setConfirmSave}
        tone="warning"
        title={text.saveChecklistTitle}
        description={text.deletedChecklistDescription(deletedCount)}
        cancelLabel={text.cancelCompletion}
        confirmLabel={text.saveChecklist}
        onConfirm={save}
      />
    </div>
  );
}

// ── Lessons Learned tab ───────────────────────────────────────────────────────
const LESSON_CATS = ["What Went Well", "Challenges", "Recommendations", "Process", "People", "Tech", "Governance", "Risk", "Communication", "Planning"] as const;
type LessonCat = typeof LESSON_CATS[number];

const LESSON_CAT_STYLE: Record<string, string> = {
  "What Went Well":  "border-rag-green/40 bg-rag-green/10 text-rag-green",
  "Challenges":      "border-rag-red/40 bg-rag-red/10 text-rag-red",
  "Recommendations": "border-rag-amber/40 bg-rag-amber/10 text-rag-amber",
};

function LessonsTab({ project }: { project: typeof projects[number] }) {
  const [items, setItems] = useState<Lesson[]>([
    { tag: "What Went Well", text: "Early stakeholder alignment on scope prevented scope creep.", by: project.pm, when: "20 May" },
    { tag: "Challenges", text: "Vendor delivery delay on Oracle ERP — impacted integration milestone by 2 weeks.", by: "Mei Chen", when: "18 May" },
    { tag: "Recommendations", text: "Run UAT in parallel with integration build on future projects — saves 1 sprint.", by: "Priya Iyer", when: "15 May" },
    { tag: "Process", text: "Earlier vendor SLA reviews surface delays sooner.", by: project.pm, when: "14 May" },
    { tag: "People", text: "Pair architect with junior dev for knowledge transfer.", by: "Mei Chen", when: "11 May" },
    { tag: "Governance", text: "Bi-weekly steering tempo too slow for critical phase.", by: project.pm, when: "09 May" },
  ]);
  const [open, setOpen] = useState(false);
  const [tag, setTag] = useState<LessonCat>("What Went Well");
  const [text, setText] = useState("");
  const [filterCat, setFilterCat] = useState<LessonCat | "All">("All");

  function submit() {
    if (!text.trim()) { toast.error("Lesson text is required"); return; }
    setItems((prev) => [{ tag, text: text.trim(), by: project.pm, when: "Just now" }, ...prev]);
    logActivity({ project: project.name, kind: "Lessons", title: tag, text: text.trim(), by: project.pm });
    toast.success("Lesson recorded");
    setOpen(false); setText(""); setTag("What Went Well");
  }

  const displayed = filterCat === "All" ? items : items.filter((l) => l.tag === filterCat);

  const grouped = [
    { label: "What Went Well", items: displayed.filter((l) => l.tag === "What Went Well") },
    { label: "Challenges",     items: displayed.filter((l) => l.tag === "Challenges") },
    { label: "Recommendations",items: displayed.filter((l) => l.tag === "Recommendations") },
    { label: "Other",          items: displayed.filter((l) => !["What Went Well","Challenges","Recommendations"].includes(l.tag)) },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="label-eyebrow">{items.length} lessons recorded</div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="primary"><Plus className="mr-1 h-4 w-4" />Add Lesson</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Add Lesson Learned</DialogTitle></DialogHeader>
            <div className="grid gap-3">
              <div>
                <Label>Category</Label>
                <Select value={tag} onValueChange={(v) => setTag(v as LessonCat)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LESSON_CATS.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>
                  {tag === "What Went Well" ? "What worked? What would you repeat?" :
                   tag === "Challenges"     ? "What was difficult or went wrong?" :
                   tag === "Recommendations"? "What should future projects do differently?" :
                   "Lesson"}
                </Label>
                <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)}
                  placeholder={
                    tag === "What Went Well" ? "e.g. Early stakeholder buy-in avoided scope disputes later…" :
                    tag === "Challenges"     ? "e.g. Vendor SLA breach caused 2-week delay on milestone 3…" :
                    tag === "Recommendations"? "e.g. Run UAT in parallel with integration build to save 1 sprint…" :
                    "What did we learn?"
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={submit}>Add Lesson</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        {(["All", "What Went Well", "Challenges", "Recommendations", "Process", "People", "Tech", "Governance"] as const).map((c) => (
          <button
            key={c}
            onClick={() => setFilterCat(c as LessonCat | "All")}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              filterCat === c
                ? c === "What Went Well"  ? "border-rag-green/50 bg-rag-green/15 text-rag-green"
                : c === "Challenges"      ? "border-rag-red/50 bg-rag-red/15 text-rag-red"
                : c === "Recommendations" ? "border-rag-amber/50 bg-rag-amber/15 text-rag-amber"
                : "border-accent/40 bg-accent-dim text-accent"
                : "border-border bg-secondary/30 text-muted-foreground hover:text-foreground"
            }`}
          >
            {c} {c !== "All" && <span className="ml-1 opacity-60">{items.filter((l) => l.tag === c).length}</span>}
          </button>
        ))}
      </div>

      {/* Grouped display */}
      {filterCat === "All" ? (
        <div className="space-y-5">
          {grouped.map((g) => (
            <div key={g.label}>
              <div className={`mb-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${LESSON_CAT_STYLE[g.label] ?? "border-border bg-secondary/30 text-muted-foreground"}`}>
                {g.label === "What Went Well" ? "✓" : g.label === "Challenges" ? "⚠" : g.label === "Recommendations" ? "→" : "·"} {g.label}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {g.items.map((l, i) => (
                  <div key={i} className="glass-card p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className={`text-[10px] ${LESSON_CAT_STYLE[l.tag] ?? "border-accent/40 bg-accent-dim text-accent"}`}>{l.tag}</Badge>
                      <span className="text-xs text-muted-foreground">{l.when}</span>
                    </div>
                    <p className="mt-2 text-foreground">{l.text}</p>
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                      <MessageSquare className="h-3 w-3" /> by {l.by}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {displayed.map((l, i) => (
            <div key={i} className="glass-card p-4 text-sm">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className={`text-[10px] ${LESSON_CAT_STYLE[l.tag] ?? "border-accent/40 bg-accent-dim text-accent"}`}>{l.tag}</Badge>
                <span className="text-xs text-muted-foreground">{l.when}</span>
              </div>
              <p className="mt-2 text-foreground">{l.text}</p>
              <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                <MessageSquare className="h-3 w-3" /> by {l.by}
              </div>
            </div>
          ))}
          {displayed.length === 0 && (
            <div className="col-span-2 glass-card p-8 text-center text-sm text-muted-foreground">
              No {filterCat} lessons recorded yet
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function VersionCompareDialog({
  open, onOpenChange, fromLabel, toLabel, fromSnapshot, toSnapshot,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  fromLabel: string;
  toLabel: string;
  fromSnapshot?: Milestone[];
  toSnapshot: Milestone[];
}) {
  const grouped = useMemo(() => {
    const out = new Map<string, Array<{ field: string; oldValue: string; newValue: string }>>();
    if (!fromSnapshot) return Array.from(out.entries());
    const baseByName = new Map(fromSnapshot.map((m) => [m.name, m]));
    const curByName = new Map(toSnapshot.map((m) => [m.name, m]));
    const fmt = (v: any): string => {
      if (v == null || v === "") return "—";
      if (Array.isArray(v)) return v.length === 0 ? "—" : v.map((x: any) => x.name ?? x.role ?? String(x)).join(", ");
      if (typeof v === "boolean") return v ? "Yes" : "No";
      if (typeof v === "object") return JSON.stringify(v);
      return String(v);
    };
    const fields: Array<{ key: keyof Milestone; label: string }> = [
      { key: "startDate", label: "Start Date" },
      { key: "endDate", label: "End Date" },
      { key: "owner", label: "Owner" },
      { key: "assignee", label: "Assignee" },
      { key: "dep", label: "Depends On" },
      { key: "rag", label: "RAG" },
      { key: "progress", label: "Progress" },
      { key: "weightScore", label: "Weight" },
      { key: "requiresApproval", label: "Requires Approval" },
    ];
    const push = (item: string, field: string, oldV: string, newV: string) => {
      if (!out.has(item)) out.set(item, []);
      out.get(item)!.push({ field, oldValue: oldV, newValue: newV });
    };
    for (const cur of toSnapshot) {
      const base = baseByName.get(cur.name);
      if (!base) { push(cur.name, "Item", "—", "Added"); continue; }
      for (const f of fields) {
        const o = (base as any)[f.key];
        const n = (cur as any)[f.key];
        if (JSON.stringify(o ?? null) !== JSON.stringify(n ?? null)) {
          push(cur.name, f.label, fmt(o), fmt(n));
        }
      }
    }
    for (const base of fromSnapshot) if (!curByName.has(base.name)) push(base.name, "Item", "Existed", "Removed");
    return Array.from(out.entries());
  }, [fromSnapshot, toSnapshot]);
  const total = grouped.reduce((s, [, l]) => s + l.length, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            Compare {fromLabel} → {toLabel}
            {total > 0 && (
              <Badge variant="outline" className="ml-2 border-rag-amber/40 bg-rag-amber/10 text-rag-amber text-[10px]">
                {total} change{total === 1 ? "" : "s"} · {grouped.length} item{grouped.length === 1 ? "" : "s"}
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            Read-only diff between the selected version and the current plan.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[420px] space-y-2 overflow-y-auto rounded-md border border-border/50 bg-secondary/20 p-3">
          {total === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">No differences between these versions.</div>
          ) : (
            grouped.map(([item, list]) => <GroupedChangeItem key={item} item={item} changes={list} />)
          )}
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Change Request Dialog ───────────────────────────────────────────────────────
interface ChangeRequest {
  id: string;
  summary: string;
  changes: Array<{ field: string; oldValue: string; newValue: string }>;
  reason: string;
  submittedBy: string;
  createdAt: string;
  status: "pending" | "approved" | "rejected" | "withdrawn";
  approvedBy?: string;
  approvedAt?: string;
  approvalReason?: string;
  rejectionReason?: string;
  rejectedAt?: string;
  /** Linked central Approvals Inbox request id. */
  approvalId?: string;
}

/** Diffs the current plan against the last saved baseline; feeds the submitted change request. */
function computeBaselineChanges(
  baselineSnapshot: Milestone[] | undefined,
  currentMilestones: Milestone[],
  extraChanges: Array<{ item: string; field: string; oldValue: string; newValue: string }>,
): Array<{ item: string; field: string; oldValue: string; newValue: string }> {
    const out: Array<{ item: string; field: string; oldValue: string; newValue: string }> = [];
    if (!baselineSnapshot) return extraChanges;
    const baseByName = new Map(baselineSnapshot.map((m) => [m.name, m]));
    const curByName = new Map(currentMilestones.map((m) => [m.name, m]));
    const fmt = (key: keyof Milestone, v: any): string => {
      if (v == null || v === "") return "—";
      if (key === "roles" && Array.isArray(v)) {
        return v.length === 0 ? "—" : v.map((r: any) => `${r.role ?? r.name ?? ""}${r.skill ? ` (${r.skill})` : ""}${r.fte ? ` × ${r.fte}` : ""}`).join(", ");
      }
      if (key === "approvers" && Array.isArray(v)) {
        return v.length === 0 ? "—" : v.map((a: any) => a.name).join(", ");
      }
      if (key === "payment" && typeof v === "object") {
        return `${v.kind ?? ""}${v.amount ? ` ${v.amount}` : ""}`.trim() || "—";
      }
      if (typeof v === "boolean") return v ? "Yes" : "No";
      if (typeof v === "object") return JSON.stringify(v);
      return String(v);
    };
    const trackedFields: Array<{ key: keyof Milestone; label: string }> = [
      { key: "name", label: "Name" },
      { key: "kind", label: "Kind" },
      { key: "startDate", label: "Start Date" },
      { key: "endDate", label: "End Date" },
      { key: "owner", label: "Owner" },
      { key: "assignee", label: "Assignee" },
      { key: "dep", label: "Depends On" },
      { key: "rag", label: "RAG" },
      { key: "milestoneType", label: "Milestone Type" },
      { key: "lagDays", label: "Lag Days" },
      { key: "durationValue", label: "Duration" },
      { key: "durationUnit", label: "Duration Unit" },
      { key: "isParallel", label: "Parallel Task" },
      { key: "weightScore", label: "Weight" },
      { key: "parent", label: "Parent" },
      { key: "requiresApproval", label: "Requires Approval" },
      { key: "roles", label: "Roles" },
      { key: "approvers", label: "Approvers" },
      { key: "payment", label: "Payment" },
    ];
    for (const cur of currentMilestones) {
      const base = baseByName.get(cur.name);
      if (!base) {
        out.push({ item: cur.name, field: "Item", oldValue: "—", newValue: "Added" });
        continue;
      }
      for (const f of trackedFields) {
        const o = (base as any)[f.key];
        const n = (cur as any)[f.key];
        if (JSON.stringify(o ?? null) !== JSON.stringify(n ?? null)) {
          out.push({ item: cur.name, field: f.label, oldValue: fmt(f.key, o), newValue: fmt(f.key, n) });
        }
      }
    }
    for (const base of baselineSnapshot) {
      if (!curByName.has(base.name)) {
        out.push({ item: base.name, field: "Item", oldValue: "Existed", newValue: "Removed" });
      }
    }
    return [...out, ...extraChanges];
}

/** Read-only view of the submitted change request, with Withdraw for the requester. */
function PendingChangeRequestDialog({
  open, onOpenChange, cr, otherPending, onWithdraw,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cr?: ChangeRequest;
  otherPending: number;
  onWithdraw: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const rows = (cr?.changes ?? []).map((c) => {
    const i = c.field.lastIndexOf(" · ");
    return { item: i >= 0 ? c.field.slice(0, i) : c.field, field: i >= 0 ? c.field.slice(i + 3) : "Item", oldValue: c.oldValue, newValue: c.newValue };
  });
  const grouped = (() => {
    const m = new Map<string, Array<{ field: string; oldValue: string; newValue: string }>>();
    for (const r of rows) {
      if (!m.has(r.item)) m.set(r.item, []);
      m.get(r.item)!.push({ field: r.field, oldValue: r.oldValue, newValue: r.newValue });
    }
    return Array.from(m.entries());
  })();
  const allSections = [
    { key: "info", label: "Project Info", match: (i: string) => i.startsWith("Info · "), strip: "Info · " },
            { key: "schedule", label: "Project Schedule", match: (i: string) => !i.startsWith("Cost · ") && !i.startsWith("Revenue · ") && !i.startsWith("Info · "), strip: "" },
    { key: "cost", label: "Cost Breakdown", match: (i: string) => i.startsWith("Cost · "), strip: "Cost · " },
    { key: "revenue", label: "Revenue Breakdown", match: (i: string) => i.startsWith("Revenue · "), strip: "Revenue · " },
  ];
  const sections = allSections.filter((s) => s.key !== "info" || rows.some((r) => s.match(r.item)));
  const firstWith = sections.find((s) => grouped.some(([i]) => s.match(i)))?.key ?? "schedule";
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2">
              Waiting for approval
              <Badge variant="outline" className="border-rag-blue/40 bg-rag-blue/10 text-[10px] text-rag-blue">
                {rows.length} change{rows.length === 1 ? "" : "s"} · {grouped.length} item{grouped.length === 1 ? "" : "s"}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              {cr ? `${cr.id} · sent ${formatDateWithYear(cr.createdAt)}. ` : ""}Withdraw to cancel the request and keep editing these changes.
            </DialogDescription>
          </DialogHeader>
          <Tabs key={cr?.id} defaultValue={firstWith} className="w-full">
            <TabsList className="w-full">
              {sections.map((s) => (
                <TabsTrigger key={s.key} value={s.key} className="flex-1 gap-2">
                  {s.label}
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1.5 text-[10px] text-muted-foreground">{rows.filter((r) => s.match(r.item)).length}</span>
                </TabsTrigger>
              ))}
            </TabsList>
            {sections.map((s) => {
              const list = grouped.filter(([i]) => s.match(i));
              return (
                <TabsContent key={s.key} value={s.key}>
                  <div className="max-h-[380px] space-y-2 overflow-y-auto rounded-md border border-border/50 bg-secondary/20 p-3">
                    {list.length === 0 ? (
                      <div className="py-6 text-center text-sm text-muted-foreground">No changes in {s.label}.</div>
                    ) : list.map(([item, l]) => (
                      <GroupedChangeItem key={item} item={s.strip ? item.slice(s.strip.length) : item} changes={l} />
                    ))}
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
          {otherPending > 0 && (
            <p className="text-xs text-muted-foreground">
              {otherPending} other pending approval{otherPending === 1 ? "" : "s"} on this project —{" "}
              <Link to="/change-requests" className="text-accent hover:underline">view in Change Requests</Link>
            </p>
          )}
          <DialogFooter>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>
            <Button variant="outline" className="border-rag-red/40 text-rag-red" onClick={() => setConfirmOpen(true)}>Withdraw request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        tone="danger"
        title="Withdraw this change request?"
        description="Approvers will no longer see it. Your changes return to Change Plan as a draft so you can edit and send them again."
        cancelLabel="Keep request"
        confirmLabel="Withdraw"
        onConfirm={() => { setConfirmOpen(false); onWithdraw(); }}
      />
    </>
  );
}

function GroupedChangeItem({
  item,
  changes,
}: {
  item: string;
  changes: Array<{ field: string; oldValue: string; newValue: string }>;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded border border-border/40 bg-background/40 p-3 text-sm">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2"
      >
        <span className="flex items-center gap-1.5 font-medium text-foreground">
          {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          {item}
        </span>
        <Badge variant="outline" className="border-border/60 bg-secondary/40 text-[10px] text-muted-foreground">
          {changes.length} change{changes.length === 1 ? "" : "s"}
        </Badge>
      </button>
      {open && (
        <div className="mt-2 space-y-1.5 pl-5">
          {changes.map((c, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground">· {c.field}:</span>
              <span className="rounded bg-rag-red/10 px-1.5 py-0.5 text-rag-red line-through">{c.oldValue}</span>
              <span className="text-muted-foreground">→</span>
              <span className="rounded bg-rag-green/10 px-1.5 py-0.5 text-rag-green">{c.newValue}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ChangeRequestApprovalDialog({
  open,
  onOpenChange,
  changeRequest,
  onApprove,
  onReject,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  changeRequest?: ChangeRequest;
  onApprove: (reason: string) => void;
  onReject: (reason: string) => void;
}) {
  const [approvalReason, setApprovalReason] = useState("");
  const [mode, setMode] = useState<"review" | "approve" | "reject">("review");

  function handleApprove() {
    if (!approvalReason.trim()) {
      toast.error("Approval reason is required");
      return;
    }
    onApprove(approvalReason);
    setApprovalReason("");
    setMode("review");
  }

  function handleReject() {
    if (!approvalReason.trim()) {
      toast.error("Rejection reason is required");
      return;
    }
    onReject(approvalReason);
    setApprovalReason("");
    setMode("review");
  }

  if (!changeRequest) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{changeRequest.id} · Approval Review</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border border-border/50 bg-secondary/20 p-3">
            <div className="font-medium text-foreground">{changeRequest.summary}</div>
            <div className="mt-2 text-xs text-muted-foreground">{changeRequest.reason}</div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">Changes Proposed:</div>
            {changeRequest.changes.map((c, i) => (
              <div key={i} className="flex items-center justify-between rounded border border-border/30 bg-background/30 p-2 text-xs">
                <span className="text-muted-foreground">{c.field}</span>
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-muted-foreground">{c.oldValue}</span>
                  <span className="text-muted-foreground">→</span>
                  <span className="text-accent">{c.newValue}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="text-xs text-muted-foreground">
            Submitted by {changeRequest.submittedBy} on {formatDateWithYear(changeRequest.createdAt)}
          </div>

          {mode === "review" && (
            <div className="flex gap-2">
              <Button
                size="sm"
                className="flex-1 bg-rag-green text-white hover:bg-rag-green/90"
                onClick={() => setMode("approve")}
              >
                <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 border-rag-red/40 text-rag-red hover:bg-rag-red/10"
                onClick={() => setMode("reject")}
              >
                <XCircle className="mr-1 h-3.5 w-3.5" /> Reject
              </Button>
            </div>
          )}

          {mode !== "review" && (
            <div className="space-y-2 rounded-md border border-accent/20 bg-accent-dim/20 p-3">
              <Label className="text-xs">
                {mode === "approve" ? "Approval notes (optional)" : "Reason for rejection (required)"}
              </Label>
              <Textarea
                rows={2}
                value={approvalReason}
                onChange={(e) => setApprovalReason(e.target.value)}
                placeholder={mode === "approve" ? "Add any notes..." : "Explain why this CR cannot be approved..."}
              />
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setMode("review")} className="flex-1">
                  Back
                </Button>
                {mode === "approve" ? (
                  <Button
                    size="sm"
                    className="flex-1 bg-rag-green text-white hover:bg-rag-green/90"
                    onClick={handleApprove}
                  >
                    Confirm Approval
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    className="flex-1 bg-rag-red text-white hover:bg-rag-red/90"
                    onClick={handleReject}
                  >
                    Confirm Rejection
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>

        {mode === "review" && (
          <DialogFooter>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ── Dependency Management Dialog ────────────────────────────────────────────────
type DepItem = Parameters<typeof ProjectSchedule>[0]["items"][number];
/** Lists a task's current dependencies with per-row edit and confirmed removal actions. */
function ViewDependenciesDialog({
  open,
  onOpenChange,
  currentItem,
  allItems,
  onSetDependencies,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  currentItem?: DepItem;
  allItems: DepItem[];
  onSetDependencies: (name: string, dependencies: any[], impacts: DepImpact[]) => void;
}) {
  const deps = (currentItem?.dependencies ?? []).map((d) => ({ ...d, lag: depLag(d) }));

  /** Tasks that already name this one as a predecessor — context for the decision, not something being edited here. */
  const successors = useMemo(
    () => (currentItem ? getSuccessors(allItems, currentItem.name) : []),
    [allItems, currentItem],
  );

  const [pendingDepIdx, setPendingDepIdx] = useState<number | null>(null);
  const [editingDepIdx, setEditingDepIdx] = useState<number | null>(null);

  function removeDependency(idx: number) {
    if (!currentItem) return;
    const updated = deps.filter((_, i) => i !== idx);
    const impacts = computeDependencyImpact(allItems as any, currentItem.name, updated);
    onSetDependencies(currentItem.name, updated, impacts);
    toast.done("Dependency", "removed");
  }

  const pendingDepDesc = "This dependency will be removed from the item. Removing it may shift the item's planned dates.";

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>View Dependencies — {currentItem?.name}</DialogTitle>
          {successors.length > 0 && (
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex w-fit items-center gap-1.5 rounded px-1 py-0.5 text-xs text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  {successors.length} task{successors.length === 1 ? "" : "s"} depend{successors.length === 1 ? "s" : ""} on this
                  <ChevronDown className="h-3 w-3 opacity-70" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-2" align="start">
                <div className="mb-1.5 px-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  Depends on this task
                </div>
                <div className="max-h-48 space-y-0.5 overflow-y-auto">
                  {successors.map((s) => (
                    <div key={s.name} className="truncate rounded px-2 py-1 text-sm text-foreground hover:bg-secondary/40">
                      {s.name}
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </DialogHeader>
        <div className="space-y-2 rounded-md border border-border bg-secondary/20 p-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium">Current Dependencies</div>
            <span className="text-xs text-muted-foreground">{deps.length}</span>
          </div>
          <div className="h-[220px] space-y-2 overflow-y-auto pr-1">
            {deps.length === 0 ? (
              <p className="py-16 text-center text-xs text-muted-foreground">No dependencies yet.</p>
            ) : (
              deps.map((d, i) => (
                <div key={i} className="flex items-center justify-between rounded border border-border/60 bg-background/60 p-2 text-sm">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-medium">{d.predecessor}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{depLabel(d)}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button onClick={() => setEditingDepIdx(i)} title="Edit dependency" aria-label="Edit dependency"
                      className="flex items-center justify-center rounded-md p-1.5 text-accent hover:bg-accent/10 hover:text-accent">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => setPendingDepIdx(i)} title="Remove dependency" aria-label="Remove dependency"
                      className="flex items-center justify-center rounded-md p-1.5 text-rag-red hover:bg-rag-red/10 hover:text-rag-red">
                      <DeleteAction size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <ConfirmDialog
      open={pendingDepIdx != null}
      onOpenChange={(v) => { if (!v) setPendingDepIdx(null); }}
      tone="danger"
      title="Remove dependency?"
      description={pendingDepDesc}
      cancelLabel="Cancel"
      confirmLabel="Remove"
      onConfirm={() => {
        if (pendingDepIdx != null) {
          removeDependency(pendingDepIdx);
        }
        setPendingDepIdx(null);
      }}
    />
    <CreateDependencyDialog
      open={editingDepIdx != null}
      onOpenChange={(v) => { if (!v) setEditingDepIdx(null); }}
      currentItem={currentItem}
      allItems={allItems}
      editIndex={editingDepIdx}
      onSetDependencies={onSetDependencies}
    />
    </>
  );
}

/** Adds or edits exactly one dependency and saves immediately — no batching. */
function CreateDependencyDialog({
  open,
  onOpenChange,
  currentItem,
  allItems,
  editIndex = null,
  onSetDependencies,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  currentItem?: DepItem;
  allItems: DepItem[];
  editIndex?: number | null;
  onSetDependencies: (name: string, dependencies: any[], impacts: DepImpact[]) => void;
}) {
  const [selectedPred, setSelectedPred] = useState<string>("");
  const [predecessorKind, setPredecessorKind] = useState<"Task" | "Milestone">("Task");
  const [relation, setRelation] = useState<"FS" | "SF" | "SS" | "FF">("FS");
  const [lag, setLag] = useState(0);
  const [acceptShift, setAcceptShift] = useState(false);
  const existingDeps = (currentItem?.dependencies ?? []).map((d) => ({ ...d, lag: depLag(d) }));
  const editingDep = editIndex != null ? existingDeps[editIndex] : undefined;
  const isEditingDependency = editingDep !== undefined;

  useEffect(() => {
    if (open) {
      setSelectedPred(editingDep?.predecessor ?? "");
      setPredecessorKind(
        editingDep
          ? allItems.find((item) => item.name === editingDep.predecessor)?.kind ?? "Task"
          : "Task",
      );
      setRelation(editingDep?.relation ?? "FS");
      setLag(editingDep ? depLag(editingDep) : 0);
      setAcceptShift(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, currentItem?.name, editIndex]);

  /** Dates that will move once this new dependency is saved. */
  const draftDeps = useMemo(
    () => {
      if (!selectedPred) return existingDeps;
      const nextDependency = { predecessor: selectedPred, relation, lag: lag || undefined };
      if (editIndex != null && existingDeps[editIndex]) {
        return existingDeps.map((dependency, index) => index === editIndex ? nextDependency : dependency);
      }
      return [...existingDeps, nextDependency];
    },
    [existingDeps, selectedPred, relation, lag, editIndex],
  );
  const impacts = useMemo(
    () => (currentItem && selectedPred ? computeDependencyImpact(allItems as any, currentItem.name, draftDeps) : []),
    [allItems, currentItem, draftDeps, selectedPred],
  );
  useEffect(() => { setAcceptShift(false); }, [impacts.length]);

  function save() {
    if (!currentItem || !selectedPred) return;
    if (impacts.length > 0 && !acceptShift) {
      toast.error("Please confirm you accept the date changes before saving");
      return;
    }
    onSetDependencies(currentItem.name, draftDeps, impacts);
    toast.done("Dependency", isEditingDependency ? "updated" : "added");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditingDependency ? "Edit Dependency" : "Add Dependency"} — {currentItem?.name}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <div>
            <Label className="text-xs">Predecessor Type</Label>
            <RadioGroup
              value={predecessorKind}
              onValueChange={(value) => {
                setPredecessorKind(value as "Task" | "Milestone");
                setSelectedPred("");
              }}
              className="mt-2 flex flex-wrap items-center gap-5"
            >
              <label htmlFor="create-dep-task" className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                <RadioGroupItem id="create-dep-task" value="Task" />
                Predecessor Task
              </label>
              <label htmlFor="create-dep-milestone" className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                <RadioGroupItem id="create-dep-milestone" value="Milestone" />
                Predecessor Milestone
              </label>
            </RadioGroup>
          </div>
          <div>
            <Label className="text-xs">
              {predecessorKind === "Task" ? "Predecessor Task" : "Predecessor Milestone"}
            </Label>
            <Select value={selectedPred} onValueChange={setSelectedPred}>
              <SelectTrigger>
                <SelectValue placeholder={`Select a ${predecessorKind.toLowerCase()}...`} />
              </SelectTrigger>
              <SelectContent className="max-h-48">
                {allItems
                  .filter((m) => m.name !== currentItem?.name && m.kind === predecessorKind)
                  .map((m) => (
                    <SelectItem key={m.name} value={m.name}>
                      {m.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Relation Type</Label>
              <Select value={relation} onValueChange={(v) => setRelation(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="FS">Finish to Start (FS)</SelectItem>
                  <SelectItem value="SF">Start to Finish (SF)</SelectItem>
                  <SelectItem value="SS">Start to Start (SS)</SelectItem>
                  <SelectItem value="FF">Finish to Finish (FF)</SelectItem>
                </SelectContent>
              </Select>
              <p className="mt-1 text-[9px] text-muted-foreground">
                {relation === "FS" && "Predecessor must finish before this starts"}
                {relation === "SF" && "This must finish before predecessor starts"}
                {relation === "SS" && "Start together"}
                {relation === "FF" && "Finish together"}
              </p>
            </div>
            <div>
              <Label className="text-xs">Lag / Lead (days)</Label>
              <Input
                type="number"
                value={lag}
                onChange={(e) => setLag(Number(e.target.value) || 0)}
                placeholder="0"
              />
              <p className="mt-1 text-[9px] text-muted-foreground">
                {lag > 0
                  ? `Lag — starts ${lag}d after the predecessor`
                  : lag < 0
                    ? `Lead — overlaps ${Math.abs(lag)}d with the predecessor`
                    : "Positive = lag (delay) · Negative = lead (overlap)"}
              </p>
            </div>
          </div>

          {/* Knock-on date changes must be acknowledged before saving. Deliberately just a
              disclaimer — no computed count or date list, so this stays simple regardless
              of how many downstream tasks would shift. */}
          {impacts.length > 0 && (
            <div className="space-y-2 rounded-md border border-rag-amber/50 bg-rag-amber/10 p-3">
              <div className="flex items-center gap-2 text-sm font-medium text-rag-amber">
                <AlertTriangle className="h-4 w-4" />
                Some task dates will change
              </div>
              <label className="flex cursor-pointer items-start gap-2 text-xs">
                <Checkbox checked={acceptShift} onCheckedChange={(v) => setAcceptShift(!!v)} className="mt-0.5" />
                <span>I understand some planned dates will move because of this change and want to continue.</span>
              </label>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" onClick={save} disabled={!selectedPred || (impacts.length > 0 && !acceptShift)}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type TeamAllocationTabProps = {
  project: typeof projects[number];
  teamMembers: Array<{ n: string; r: string; a: number; p: string; s: Rag }>;
  setTeamMembers: React.Dispatch<React.SetStateAction<Array<{ n: string; r: string; a: number; p: string; s: Rag }>>>;
  addMemberOpen: boolean;
  setAddMemberOpen: (v: boolean) => void;
  reqResourceOpen: boolean;
  setReqResourceOpen: (v: boolean) => void;
  addResourceRequest: (r: Omit<ResourceRequest, "id" | "date" | "status">) => string;
};
function TeamAllocationTab({
  project, teamMembers, setTeamMembers,
  addMemberOpen, setAddMemberOpen, reqResourceOpen, setReqResourceOpen, addResourceRequest,
}: TeamAllocationTabProps) {
  const [teamState] = useState({ label: "team-allocation" });
  const teamBaseline = useTabBaseline({
    scope: "team",
    label: "Team & Allocation",
    current: teamState,
  });
  return (
    <div className="space-y-4">
      <BaselineHeader state={teamBaseline} />
      <TabChangeRequestDialog state={teamBaseline} approverPool={DEFAULT_PROJECT_APPROVERS} />
      <TabApprovalDialog state={teamBaseline} />
      <Tabs defaultValue="team-members">
        <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b border-border bg-transparent p-0">
              {[
                { v: "manpower-plan", l: "Manpower Planning" },
                { v: "team-members", l: "Team Members" },
                { v: "alloc-overview", l: "Allocation Overview" },
              ].map((t) => (
                <TabsTrigger
                  key={t.v}
                  value={t.v}
                >
                  {t.l}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="manpower-plan" className="mt-4 space-y-4">
              <div className="grid gap-3 md:grid-cols-4">
                {[
                  { l: "Roles requested", v: "5" },
                  { l: "Confirmed", v: "4", c: "text-rag-green" },
                  { l: "Pending", v: "1", c: "text-rag-amber" },
                  { l: "Total FTE", v: "5.5" },
                ].map((k) => (
                  <div key={k.l} className="glass-card p-4">
                    <div className="label-eyebrow">{k.l}</div>
                    <div className={`mt-1 text-lg font-medium num-mono ${k.c ?? "text-foreground"}`}>{k.v}</div>
                  </div>
                ))}
              </div>
              <div className="">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent bg-transparent border-0">
                      <TableHead>Role</TableHead><TableHead>FTE</TableHead><TableHead>Skill level</TableHead>
                      <TableHead>Period</TableHead><TableHead>Sourcing</TableHead><TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      { r: "Solution Architect", f: 1.0, sk: "Senior", p: "Jun–Sep", src: "Internal", s: "green", sl: "Confirmed" },
                      { r: "QA Engineer",        f: 2.0, sk: "Mid",    p: "Jul–Sep", src: "Internal",  s: "green", sl: "Confirmed" },
                      { r: "Integration Dev",    f: 1.5, sk: "Mid",    p: "Jun–Aug", src: "Internal",  s: "green", sl: "Confirmed" },
                      { r: "Security Reviewer",  f: 0.5, sk: "Senior", p: "Aug",     src: "Subcontract", s: "green", sl: "Confirmed" },
                      { r: "Change Manager",     f: 0.5, sk: "Mid",    p: "Sep",     src: "Internal",  s: "amber", sl: "Pending" },
                    ].map((m) => (
                      <TableRow key={m.r} className="bg-table-row-bg hover:bg-table-row-hover border-0">
                        <TableCell className="font-medium text-foreground">{m.r}</TableCell>
                        <TableCell className="num-mono">{m.f}</TableCell>
                        <TableCell>{m.sk}</TableCell>
                        <TableCell>{m.p}</TableCell>
                        <TableCell className="text-muted-foreground">{m.src}</TableCell>
                        <TableCell><RagBadge rag={m.s as any} label={m.sl} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="team-members" className="mt-4 space-y-3">
              <div className="flex items-center justify-end gap-2">
                {!teamBaseline.canEdit && (
                  <span className="text-[11px] text-muted-foreground mr-1">
                    Click "Edit Team & Allocation" to add or request resources
                  </span>
                )}
                <Button size="sm" variant="outline"
                  disabled={!teamBaseline.canEdit}
                  title={!teamBaseline.canEdit ? "Enable Edit Team & Allocation first" : undefined}
                  className="gap-1 text-xs border-accent/40 text-accent hover:bg-accent-dim disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => setReqResourceOpen(true)}>
                  <UserPlus className="h-3.5 w-3.5" />Request Resource
                </Button>
                <Button size="sm"
                  disabled={!teamBaseline.canEdit}
                  title={!teamBaseline.canEdit ? "Enable Edit Team & Allocation first" : undefined}
                  className="gap-1 text-xs bg-accent text-accent-foreground hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => setAddMemberOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />Add Member
                </Button>
              </div>
              <div className="">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent bg-transparent border-0">
                      <TableHead>Member</TableHead><TableHead>Role</TableHead>
                      <TableHead>Allocation %</TableHead><TableHead>Period</TableHead><TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teamMembers.map((m) => (
                      <TableRow key={m.n} className="bg-table-row-bg hover:bg-table-row-hover border-0">
                        <TableCell className="font-medium">{m.n}</TableCell>
                        <TableCell>{m.r}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={m.a} className="h-1.5 w-32" />
                            <span className="num-mono text-xs">{m.a}%</span>
                          </div>
                        </TableCell>
                        <TableCell>{m.p}</TableCell>
                        <TableCell><RagBadge rag={m.s} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Add Member dialog */}
              <AddTeamMemberDialog
                open={addMemberOpen}
                onOpenChange={setAddMemberOpen}
                onAdd={(m) => { setTeamMembers((prev) => [...prev, m]); toast.success(`${m.n} added to team`); }}
              />

              {/* Request Resource dialog */}
              <RequestResourceDialog
                open={reqResourceOpen}
                onOpenChange={setReqResourceOpen}
                project={project}
                onSubmit={(r) => { addResourceRequest(r); toast.success("Resource request submitted to Resources module"); }}
              />
            </TabsContent>

            <TabsContent value="alloc-overview" className="mt-4 glass-card p-5">
              <div className="label-eyebrow mb-4">Team capacity vs. allocation — this project</div>
              <div className="space-y-4">
                {[
                  { n: project.pm,   r: "PM",           alloc: 80,  cap: 100, over: false },
                  { n: "Mei Chen",   r: "Security Lead", alloc: 40,  cap: 100, over: false },
                  { n: "Priya Iyer", r: "Tech Lead",     alloc: 100, cap: 100, over: false },
                  { n: "Diego Ortiz",r: "BI Engineer",   alloc: 30,  cap: 100, over: false },
                ].map((m) => (
                  <div key={m.n}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground">{m.n}</span>
                      <span className="text-xs text-muted-foreground">{m.r}</span>
                      <span className={`num-mono text-xs ml-auto ${m.alloc >= 100 ? "text-rag-amber" : "text-foreground"}`}>{m.alloc}% allocated</span>
                    </div>
                    <div className="relative h-4 w-full overflow-hidden rounded-full bg-secondary/50">
                      <div
                        className={`h-full rounded-full transition-all ${m.alloc >= 100 ? "bg-rag-amber" : "bg-accent"}`}
                        style={{ width: `${Math.min(m.alloc, 100)}%` }}
                      />
                      {m.alloc > 100 && (
                        <div className="absolute right-0 top-0 h-full w-1 rounded-r-full bg-rag-red" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-accent" />Normal</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-rag-amber" />At capacity</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-rag-red" />Over-allocated</span>
              </div>
            </TabsContent>
          </Tabs>
    </div>
  );
}

// ── Risk & Issues tab ─────────────────────────────────────────────────────────

function ProjectRiskIssuesTab({ projectName, milestoneOptions, initialRiskId, initialView }: { projectName: string; milestoneOptions: string[]; initialRiskId?: string | null; initialView?: string }) {
  const [view, setView] = useState<"register" | "issues">(initialView === "issues" ? "issues" : "register");
  useEffect(() => { setView(initialView === "issues" ? "issues" : "register"); }, [initialView]);
  const [issueRiskFilter, setIssueRiskFilter] = useState<string[]>([]);

  return (
    <div className="space-y-4">
      <Tabs value={view} onValueChange={(v) => setView(v as typeof view)}>
        <TabsList className="grid h-11 w-full grid-cols-2 gap-0 rounded-lg border border-border bg-[var(--field-bg-filled)] p-1">
          <TabsTrigger value="register" className="h-9 gap-2 rounded-md border border-transparent bg-transparent px-4 text-xs text-muted-foreground data-[state=active]:border-accent/50 data-[state=active]:bg-accent/10 data-[state=active]:text-accent">
            <ClipboardCheck size={15} />Risk Register
          </TabsTrigger>
          <TabsTrigger value="issues" className="h-9 gap-2 rounded-md border border-transparent bg-transparent px-4 text-xs text-muted-foreground data-[state=active]:border-accent/50 data-[state=active]:bg-accent/10 data-[state=active]:text-accent">
            <AlertTriangle size={15} />Issues Log
          </TabsTrigger>
        </TabsList>
        <TabsContent value="register" className="mt-5">
          <RiskRegisterTab
            project={projectName}
            milestoneOptions={milestoneOptions}
            initialViewId={initialRiskId}
            onViewLinkedIssues={(riskId) => { setIssueRiskFilter([riskId]); setView("issues"); }}
          />
        </TabsContent>
        <TabsContent value="issues" className="mt-5">
          <IssuesLogTab
            project={projectName}
            milestoneOptions={milestoneOptions}
            riskFilter={issueRiskFilter}
            onRiskFilterChange={setIssueRiskFilter}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ── Financial Link dialog (opened from the WBS "Financial Link" cell) ─────────
function ScheduleFinancialLinkDialog({
  open, onOpenChange, item, items, projectName, onSave, readOnly = false,
}: {
  readOnly?: boolean;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  item?: Milestone;
  items: Milestone[];
  projectName: string;
  onSave: (name: string, payment: PaymentLink, extras: PaymentLink[]) => void;
}) {
  const { links: globalLinks } = useFinanceLinks();
  const [costIds, setCostIds] = useState<string[]>([]);
  const [revenueIds, setRevenueIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open || !item) return;
    const all = [item.payment, ...(item.extraPayments ?? [])].filter(Boolean) as PaymentLink[];
    setCostIds(all.filter((p) => p.kind === "Package Cost" && p.packageId).map((p) => p.packageId!));
    setRevenueIds(all.filter((p) => p.kind === "Client Revenue" && p.packageId).map((p) => p.packageId!));
  }, [open, item]);

  const linkedElsewhere = useMemo(() => {
    const used = new Set<string>();
    for (const it of items) {
      if (it.name === item?.name) continue;
      for (const p of [it.payment, ...(it.extraPayments ?? [])]) if (p?.packageId) used.add(p.packageId);
    }
    for (const l of globalLinks) {
      if (l.project === projectName && item && l.wbsItem === item.name) continue;
      used.add(l.itemId);
    }
    return used;
  }, [items, item, globalLinks, projectName]);

  function save() {
    if (!item) return;
    const links: PaymentLink[] = [
      ...revenueIds.map((id) => ({ kind: "Client Revenue" as PaymentLinkKind, packageId: id, amount: findFinancialItem(id)?.amount ?? "" })),
      ...costIds.map((id) => ({ kind: "Package Cost" as PaymentLinkKind, packageId: id, amount: findFinancialItem(id)?.amount ?? "" })),
    ];
    if (links.length === 0) onSave(item.name, { kind: "None", amount: "" }, []);
    else onSave(item.name, links[0], links.slice(1));
    toast.done("Financial links", "saved");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Financial Link — {item?.name}</DialogTitle>
          <DialogDescription>
            {readOnly
              ? "View only — click 'Change Plan' to edit the linked items."
              : <>Amounts are defined in the Financials tab; here you only attach items to this {item?.kind === "Milestone" ? "milestone" : "task"}.</>}
          </DialogDescription>
        </DialogHeader>
        <FinancialLinkField
          costIds={costIds}
          revenueIds={revenueIds}
          onChange={({ cost, revenue }) => { setCostIds(cost); setRevenueIds(revenue); }}
          linkedElsewhere={linkedElsewhere}
          readOnly={readOnly}
        />
        {!readOnly && (
          <DialogFooter>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button variant="primary" onClick={save}>Save links</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
