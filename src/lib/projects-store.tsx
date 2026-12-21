import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { logActivity } from "@/lib/activity-store";
import { projects as initialProjects, rfps as initialRfps, orgTags as initialTags, workCalendars as initialCalendars, type Project, type WorkCalendar } from "./mock-data";

export type OrgTag = { name: string; color: string };

export type JobRole = { id: string; title: string; skills?: string[] };

// ── Identity (demo role switcher) ─────────────────────────────────────────────

export type AppUser = { id: string; name: string; role: string; department?: string };

export const APP_USERS: AppUser[] = [
  { id: "u-aisha", name: "Aisha Khoury",  role: "Portfolio Director", department: "PMO" },
  { id: "u-sara",  name: "Sara Al-Rashid", role: "Director",          department: "Engineering" },
  { id: "u-john",  name: "John Smith",     role: "Project Manager",   department: "IT" },
  { id: "u-mei",   name: "Mei Chen",       role: "Solution Architect", department: "Engineering" },
];

// ── Approvals ─────────────────────────────────────────────────────────────────

export type ApprovalDecision = "pending" | "approved" | "rejected";

export type ApprovalApprover = {
  id: string; name: string; role: string; department?: string;
  decision: ApprovalDecision; decidedAt?: string; comment?: string;
};

export type ApprovalRequest = {
  id: string;
  type: "milestone-gate" | "change-request" | "calendar-change";
  projectId: string;
  projectName: string;
  /** Milestone name or Change Request id. */
  ref: string;
  title: string;
  requestedBy: string;
  requestedAt: string;
  summary: { label: string; before?: string; after?: string; type?: "Milestone" | "Task" }[];
  approvers: ApprovalApprover[];
  status: ApprovalDecision;
  reminders: number;
  /** Baseline version an approved change request created (e.g. 5 → "New baseline: V5"). */
  baselineVersion?: number;
};

/** Demo projects start on V4, so the first approved change request creates V5. */
export function nextBaselineVersion(approvals: ApprovalRequest[], projectId: string) {
  const prior = approvals
    .filter((a) => a.projectId === projectId && a.type === "change-request" && a.status === "approved")
    .map((a) => a.baselineVersion ?? 0);
  return Math.max(4, ...prior) + 1;
}

// Demo request spanning all three plan sections, sized to exercise paging on the review page.
const AP_1035_DEMO_CHANGES: ApprovalRequest["summary"] = [
  ...([
    ["Discovery & Assessment", "Task"], ["Data Mapping", "Task"], ["Org Setup", "Task"], ["Custom Objects", "Task"],
    ["Data Migration Wave 1", "Task"], ["Data Migration Wave 2", "Task"], ["Integration Build", "Task"],
    ["UAT Round 1", "Task"], ["UAT Round 2", "Task"], ["Training", "Task"], ["Go-Live", "Milestone"], ["Hypercare", "Milestone"],
  ] as const).flatMap(([item, kind], i) => {
    const start = new Date(Date.UTC(2026, 7, 3 + i * 9));
    const fin = (d: number) => new Date(start.getTime() + d * 86400000).toISOString().slice(0, 10);
    const rows: ApprovalRequest["summary"] = [
      { label: `${item} · Finish`, before: fin(10), after: fin(14 + (i % 3) * 3), type: kind },
    ];
    if (i % 2 === 0) rows.push({ label: `${item} · Owner`, before: "Omar Haddad", after: "Mei Chen", type: kind });
    if (i % 3 === 0) rows.push({ label: `${item} · Depends on`, before: "—", after: `${i === 0 ? "Kick-off" : "Previous phase"} (FS)`, type: kind });
    if (i % 4 === 1) rows.push({ label: `${item} · Weight`, before: `${5 + i}%`, after: `${7 + i}%`, type: kind });
    return rows;
  }),
  { label: "Cost · Licences · Planned amount", before: "$180,000", after: "$225,000" },
  { label: "Cost · Licences · Due date", before: "2026-08-15", after: "2026-09-01" },
  { label: "Cost · Integration · Cost type", before: "OpEx", after: "CapEx" },
  { label: "Cost · Integration · Planned amount", before: "$95,000", after: "$120,000" },
  { label: "Cost · Data Migration Contractor · Planned amount", before: "$60,000", after: "$72,500" },
  { label: "Cost · Data Migration Contractor · Vendor", before: "DataBridge LLC", after: "MigrateCo" },
  { label: "Cost · Training Materials · Due date", before: "2026-10-01", after: "2026-10-20" },
  { label: "Cost · Hypercare Support · Planned amount", before: "—", after: "$18,000" },
  { label: "Revenue · Phase 1 Acceptance · Planned amount", before: "$250,000", after: "$230,000" },
  { label: "Revenue · Phase 1 Acceptance · Expected date", before: "2026-09-15", after: "2026-10-05" },
  { label: "Revenue · Go-Live Milestone · Planned amount", before: "$300,000", after: "$340,000" },
  { label: "Revenue · Go-Live Milestone · Probability", before: "75%", after: "90%" },
  { label: "Revenue · Hypercare Closure · Expected date", before: "2026-12-10", after: "2027-01-15" },
];

const SEED_APPROVALS: ApprovalRequest[] = [
  {
    id: "AP-1041",
    type: "milestone-gate",
    projectId: "p-001",
    projectName: "ERP System Upgrade",
    ref: "Discovery Sign-off",
    title: "Milestone completion — Discovery Sign-off",
    requestedBy: "John Smith",
    requestedAt: "2026-07-24",
    summary: [
      { label: "Milestone progress", before: "80%", after: "100%" },
      { label: "Tasks completed", before: "4 of 5", after: "5 of 5" },
      { label: "Finish date", before: "2026-07-26", after: "2026-07-24" },
    ],
    approvers: [
      { id: "u-sara", name: "Sara Al-Rashid", role: "Director", department: "Engineering", decision: "approved", decidedAt: "2026-07-25" },
      { id: "u-aisha", name: "Aisha Khoury", role: "Portfolio Director", department: "PMO", decision: "pending" },
    ],
    status: "pending",
    reminders: 1,
  },
  {
    id: "AP-1038",
    type: "change-request",
    projectId: "p-002",
    projectName: "Coastal Refinery Expansion",
    ref: "CR-schedule-0042",
    title: "Plan change request — 18 changes",
    requestedBy: "Mei Chen",
    requestedAt: "2026-07-23",
    summary: [
      { label: "Info · Project · Name", before: "Coastal Refinery Expansion", after: "Coastal Refinery Expansion — Phase 2" },
      { label: "Info · Project · Budget", before: "$12,400,000", after: "$13,100,000" },
      { label: "Info · Project · End date", before: "2026-12-02", after: "2027-01-15" },
      { label: "Info · Project · Departments", before: "Engineering", after: "Engineering, Procurement" },
      { label: "Detailed Design · Finish", before: "2026-09-10", after: "2026-10-02", type: "Task" },
      { label: "Detailed Design · Owner", before: "Omar Haddad", after: "Mei Chen", type: "Task" },
      { label: "Procurement Kick-off · Depends on", before: "Detailed Design (FS)", after: "Detailed Design (FS +10d)", type: "Milestone" },
      { label: "Site Safety Audit · Item", before: "", after: "Added", type: "Task" },
      { label: "Site Safety Audit · Dates", before: "", after: "2026-10-05 → 2026-10-12", type: "Task" },
      { label: "Vendor Pre-qualification · Item", before: "Existing", after: "Removed", type: "Task" },
      { label: "Cost · Design Consultancy · Planned amount", before: "$420,000", after: "$465,000" },
      { label: "Cost · Design Consultancy · Due date", before: "2026-09-10", after: "2026-10-02" },
      { label: "Cost · Safety Audit Services · Cost line", before: "", after: "Added — $85,000" },
      { label: "Cost · Temporary Site Offices · Cost line", before: "$60,000", after: "Removed" },
      { label: "Revenue · Design Approval · Expected date", before: "2026-09-20", after: "2026-10-12" },
      { label: "Revenue · Design Approval · Planned amount", before: "$600,000", after: "$640,000" },
      { label: "Revenue · Phase 2 Mobilization · Revenue event", before: "", after: "Added — $350,000" },
      { label: "Revenue · Early Works Bonus · Revenue event", before: "$120,000", after: "Removed" },
    ],
    approvers: [
      { id: "u-aisha", name: "Aisha Khoury", role: "Portfolio Director", department: "PMO", decision: "pending" },
      { id: "u-sara", name: "Sara Al-Rashid", role: "Director", department: "Engineering", decision: "pending" },
    ],
    status: "pending",
    reminders: 0,
  },
  {
    id: "AP-1035",
    type: "change-request",
    projectId: "p-003",
    projectName: "Salesforce Migration",
    ref: "CR-financials-0031",
    title: `Plan change request — ${AP_1035_DEMO_CHANGES.length} changes`,
    requestedBy: "John Smith",
    requestedAt: "2026-07-21",
    summary: AP_1035_DEMO_CHANGES,
    approvers: [
      { id: "u-aisha", name: "Aisha Khoury", role: "Portfolio Director", department: "PMO", decision: "pending" },
    ],
    status: "pending",
    reminders: 2,
  },
  {
    id: "AP-1029",
    type: "change-request",
    projectId: "p-006",
    projectName: "Customer Portal v3",
    ref: "CR-charter-0018",
    title: "Plan change request — 12 changes",
    requestedBy: "Mei Chen",
    requestedAt: "2026-07-16",
    summary: [
      { label: "Info · Project · Name", before: "Customer Portal v3", after: "Customer Portal v3 — Payments" },
      { label: "Info · Project · Budget", before: "$4,800,000", after: "$5,350,000" },
      { label: "Payments Integration · Item", before: "", after: "Added", type: "Task" },
      { label: "Payments Integration · Dates", before: "", after: "2026-08-03 → 2026-09-11", type: "Task" },
      { label: "Beta Launch · Finish", before: "2026-09-25", after: "2026-10-16", type: "Milestone" },
      { label: "UX Revamp · Owner", before: "Omar Haddad", after: "Mei Chen", type: "Task" },
      { label: "Legacy Widgets · Item", before: "Existing", after: "Removed", type: "Task" },
      { label: "Cost · Payment Gateway Licences · Cost line", before: "", after: "Added — $140,000" },
      { label: "Cost · UX Revamp · Planned amount", before: "$210,000", after: "$255,000" },
      { label: "Cost · Legacy Support · Cost line", before: "$45,000", after: "Removed" },
      { label: "Revenue · Beta Acceptance · Planned amount", before: "$520,000", after: "$610,000" },
      { label: "Revenue · Payments Go-Live · Revenue event", before: "", after: "Added — $280,000" },
    ],
    approvers: [
      { id: "u-aisha", name: "Aisha Khoury", role: "Portfolio Director", department: "PMO", decision: "approved", decidedAt: "2026-07-17", comment: "Scope aligned with the commercial plan — payments addition approved." },
    ],
    status: "approved",
    reminders: 0,
    baselineVersion: 5,
  },
  {
    id: "AP-1024",
    type: "milestone-gate",
    projectId: "p-005",
    projectName: "Warehouse Robotics",
    ref: "Pilot Acceptance",
    title: "Milestone completion — Pilot Acceptance",
    requestedBy: "Omar Haddad",
    requestedAt: "2026-07-12",
    summary: [
      { label: "Milestone progress", before: "95%", after: "100%" },
      { label: "Tasks completed", before: "11 of 12", after: "12 of 12" },
      { label: "Finish date", before: "2026-07-14", after: "2026-07-12" },
    ],
    approvers: [
      { id: "u-sara", name: "Sara Al-Rashid", role: "Director", department: "Engineering", decision: "rejected", decidedAt: "2026-07-13", comment: "Two acceptance defects still open — resubmit once defect WR-118 is closed." },
    ],
    status: "rejected",
    reminders: 0,
  },
  {
    id: "AP-1022",
    type: "milestone-gate",
    projectId: "p-003",
    projectName: "Salesforce Migration",
    ref: "Data Migration Wave 1",
    title: "Milestone completion — Data Migration Wave 1",
    requestedBy: "John Smith",
    requestedAt: "2026-07-08",
    summary: [
      { label: "Milestone progress", before: "92%", after: "100%" },
      { label: "Records migrated", before: "1.8M of 2.0M", after: "2.0M of 2.0M" },
    ],
    approvers: [
      { id: "u-aisha", name: "Aisha Khoury", role: "Portfolio Director", department: "PMO", decision: "approved", decidedAt: "2026-07-09", comment: "Reconciliation report reviewed — wave 1 accepted." },
    ],
    status: "approved",
    reminders: 0,
  },
  {
    id: "AP-1019",
    type: "change-request",
    projectId: "p-001",
    projectName: "ERP System Upgrade",
    ref: "CR-schedule-0037",
    title: "Plan change request — 6 changes",
    requestedBy: "John Smith",
    requestedAt: "2026-07-05",
    summary: [
      { label: "Info · Project · End date", before: "2026-06-15", after: "2026-08-28" },
      { label: "Integration Build · Finish", before: "2026-05-20", after: "2026-07-31", type: "Task" },
      { label: "UAT Round 1 · Depends on", before: "Integration Build (FS)", after: "Integration Build (FS +15d)", type: "Task" },
      { label: "Go-Live · Finish", before: "2026-06-15", after: "2026-08-28", type: "Milestone" },
      { label: "Cost · Integration · Planned amount", before: "$95,000", after: "$160,000" },
      { label: "Revenue · Go-Live Milestone · Expected date", before: "2026-06-30", after: "2026-09-15" },
    ],
    approvers: [
      { id: "u-sara", name: "Sara Al-Rashid", role: "Director", department: "Engineering", decision: "rejected", decidedAt: "2026-07-06", comment: "Ten-week slip needs a recovery plan first — split the integration scope and resubmit." },
    ],
    status: "rejected",
    reminders: 0,
  },
  {
    id: "AP-1026",
    type: "calendar-change",
    projectId: "p-001",
    projectName: "9 linked projects",
    ref: "Egypt — Standard",
    title: "Calendar change request — Egypt — Standard",
    requestedBy: "Aisha Khoury",
    requestedAt: "2026-07-27",
    summary: [
      { label: "Holiday · 2026-08-13", before: "—", after: "Eid Al-Adha (extended)" },
      { label: "Hours / day", before: "8h", after: "7.5h" },
      { label: "Impacted projects", after: "ERP System Upgrade, Smart Grid Pilot, Data Lake Foundation, +6 more" },
    ],
    approvers: [
      { id: "u-aisha", name: "Aisha Khoury", role: "Portfolio Director", department: "PMO", decision: "pending" },
      { id: "u-sara", name: "Sara Al-Rashid", role: "Director", department: "Engineering", decision: "pending" },
    ],
    status: "pending",
    reminders: 0,
  },
];

const SEED_JOB_ROLES: JobRole[] = [
  { id: "jr-ba",     title: "Business Analyst",       skills: ["Requirements elicitation", "BPMN", "User stories"] },
  { id: "jr-sa",     title: "Solution Architect",     skills: ["System design", "Integration patterns", "Cloud architecture"] },
  { id: "jr-ux",     title: "UX Designer",            skills: ["Wireframing", "Figma", "Usability testing"] },
  { id: "jr-be",     title: "Backend Dev",            skills: ["Node.js", "SQL", "REST APIs"] },
  { id: "jr-fe",     title: "Frontend Dev",           skills: ["React", "TypeScript", "Tailwind CSS"] },
  { id: "jr-int",    title: "Integration Dev",        skills: ["Middleware", "SOAP/REST", "Message queues"] },
  { id: "jr-de",     title: "Data Engineer",          skills: ["ETL", "Data modelling", "Spark"] },
  { id: "jr-qa",     title: "QA Engineer",            skills: ["Test cases", "Automation", "Regression testing"] },
  { id: "jr-qal",    title: "QA Lead",                skills: ["Test strategy", "Defect governance", "Team leadership"] },
  { id: "jr-devops", title: "DevOps Engineer",        skills: ["CI/CD", "Kubernetes", "Observability"] },
  { id: "jr-sec",    title: "Security Lead",          skills: ["Threat modelling", "Pen-testing", "Compliance"] },
  { id: "jr-perf",   title: "Performance Engineer",   skills: ["Load testing", "Profiling", "Tuning"] },
  { id: "jr-sup",    title: "Support Lead",           skills: ["Incident management", "SLA handling", "Escalation"] },
  { id: "jr-tr",     title: "Trainer",                skills: ["Curriculum design", "Facilitation", "Documentation"] },
  { id: "jr-pm",     title: "Project Manager",        skills: ["Scheduling", "Stakeholder management", "Risk control"] },
];

// ── Shared types ──────────────────────────────────────────────────────────────

export type Notification = {
  id: string;
  tone: "red" | "amber" | "green" | "blue";
  title: string;
  time: string;
  read: boolean;
};

export type RfpEntry = {
  id: string; title: string; type: string;
  status: string; bidders: number; due: string; project?: string;
};

export type Employment = "Full time" | "Part time";
export const EMPLOYMENT_PERCENT: Record<Employment, number> = { "Full time": 100, "Part time": 50 };
export function employmentFromFte(fte: number): Employment { return fte >= 1 ? "Full time" : "Part time"; }
/** Share of the employee's capacity a request asks for. Older requests only carry Full time (100%) / Part time (50%). */
export function requestCapacityPercent(r: Pick<ResourceRequest, "capacityPercent" | "employment" | "fte">): number {
  return r.capacityPercent ?? EMPLOYMENT_PERCENT[r.employment ?? employmentFromFte(r.fte)];
}

/** Headcount a request asks for (defaults to 1). */
export function requestQuantity(r: Pick<ResourceRequest, "quantity">): number { return Math.max(1, r.quantity ?? 1); }
/** People already assigned to a request (falls back to the single assignedTo). */
export function requestAssignees(r: Pick<ResourceRequest, "assignees" | "assignedTo">): string[] {
  return r.assignees ?? (r.assignedTo ? [r.assignedTo] : []);
}
/** What a request was raised for: the whole project, one WBS task, or a date period. */
export function requestCoverage(r: Pick<ResourceRequest, "coverage" | "scope" | "task">): "project" | "task" | "period" {
  if (r.coverage) return r.coverage;
  return r.scope === "task" || r.task ? "task" : "project";
}

export type ResourceRequest = {
  id: string; project: string; role: string;
  skill: "Junior" | "Mid" | "Senior" | "Lead";
  fte: number; from: string; until: string;
  /** Precise task-period details for display; monthly staffing buckets remain from/until. */
  periodStart?: string; periodEnd?: string; durationHours?: number;
  priority: "Critical" | "High" | "Medium" | "Low";
  status: "Pending" | "Fulfilled" | "Declined";
  submittedBy: string; date: string; notes: string;
  /** WBS task the requested person will be assigned to. */
  task?: string;
  /** Team requests staff the project; task requests staff one WBS item. Dates follow the task. */
  scope?: "team" | "task";
  /** What the request was raised for. Absent on older requests: derived from scope/task. */
  coverage?: "project" | "task" | "period";
  /** Legacy Full time = 100% / Part time = 50%; newer requests carry capacityPercent instead. */
  employment?: Employment;
  /** Requested share of the employee's capacity, 1-100. */
  capacityPercent?: number;
  /** How many employees this role request asks for (default 1). */
  quantity?: number;
  /** People assigned so far; Resources may confirm below the requested capacity. */
  assignees?: string[];
  /** Actual allocation and precise period for each employee sharing this request. */
  placements?: Record<string, { percent: number; from: string; until: string }>;
  assignedTo?: string; declineReason?: string;
  /** Outcome details captured when the request is fulfilled or declined. */
  allocation?: number; utilBefore?: number; utilAfter?: number;
  /** Per-assignee peak utilization before/after their assignment. */
  utilByPerson?: Record<string, { before: number; after: number }>;
  decidedBy?: string; decidedOn?: string;
};

// ── Seed data ─────────────────────────────────────────────────────────────────

const SEED_NOTIFS: Notification[] = [
  { id: "n1", tone: "red",   title: "ERP Upgrade slipping — UAT Sign-off in 18 days", time: "12m ago",   read: false },
  { id: "n2", tone: "amber", title: "Business Case BC-018 awaiting your review",       time: "1h ago",    read: false },
  { id: "n3", tone: "green", title: "Salesforce Migration milestone closed",           time: "3h ago",    read: false },
  { id: "n4", tone: "amber", title: "Priya Iyer over-allocated to 102%",              time: "Yesterday", read: false },
  { id: "n5", tone: "blue",  title: "Weekly Executive Report ready",                  time: "Yesterday", read: false },
];

const SEED_RFPS: RfpEntry[] = initialRfps.map((r) => ({ ...r }));

export const SEED_RESOURCE_REQUESTS: ResourceRequest[] = [
  { id: "RR-031", scope: "team", employment: "Full time", project: "Customer Portal v3", role: "Frontend Developer", skill: "Mid", fte: 1, quantity: 4, from: "2026-12", until: "2027-04", priority: "High", status: "Pending", submittedBy: "Mei Chen", date: "Today", notes: "Squad for the new self-service portal UI" },
  { id: "RR-001", task: "Solution Design", project: "ERP System Upgrade",         role: "Solution Architect", scope: "task", employment: "Full time", skill: "Senior", fte: 1, from: "2026-06", until: "2026-09", periodStart: "2026-07-05T09:00:00", periodEnd: "2026-07-05T14:30:00", durationHours: 5.5, priority: "Critical", status: "Pending",   submittedBy: "Sara Al-Rashid", date: "2d ago",  notes: "Must have SAP ECC or S/4HANA experience" },
  { id: "RR-002", task: "Site Mobilisation", project: "Coastal Refinery Expansion",  role: "Field Engineer",    scope: "task", employment: "Full time", skill: "Senior", fte: 1, from: "2026-07", until: "2026-12", periodStart: "2026-07-05T08:00:00", periodEnd: "2026-07-05T19:00:00", durationHours: 11, priority: "High",     status: "Pending",   submittedBy: "John Smith",     date: "3d ago",  notes: "" },
  { id: "RR-003", task: "UAT Execution", project: "Smart Grid Pilot",            role: "QA Engineer",       scope: "task", employment: "Full time", skill: "Mid",    fte: 1, from: "2026-07", until: "2026-09", periodStart: "2026-07-05T09:00:00", periodEnd: "2026-07-12T12:00:00", durationHours: 43, priority: "Medium",   status: "Pending",   submittedBy: "Priya Iyer",     date: "5d ago",  notes: "" },
  { id: "RR-004", task: "Data Pipeline Build", project: "AI Forecasting Engine",       role: "Data Engineer",     scope: "task", employment: "Part time", skill: "Mid",    fte: 0.5, from: "2026-06", until: "2026-11", priority: "Medium",   status: "Pending",   submittedBy: "Diego Ortiz",    date: "6d ago",  notes: "Python + Spark stack preferred" },
  { id: "RR-005", task: "Penetration Testing", project: "Security Hardening 2026",     role: "Security Lead",     scope: "task", employment: "Part time", skill: "Senior", fte: 0.5, from: "2026-08", until: "2026-08", priority: "Critical", status: "Fulfilled", submittedBy: "Mei Chen",       date: "1w ago",  notes: "Pen-test cert required", assignedTo: "Mei Chen", allocation: 50, utilBefore: 50, utilAfter: 100, decidedOn: "2026-09-15" },
  { id: "RR-007", scope: "team", coverage: "project", employment: "Full time", project: "ERP System Upgrade", role: "Business Analyst", skill: "Senior", fte: 1, from: "2025-04", until: "2026-12", priority: "High", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "3w ago", notes: "", assignedTo: "Sara Al-Rashid", allocation: 100, utilBefore: 0, utilAfter: 100, decidedOn: "2025-04-01" },
  { id: "RR-008", scope: "team", employment: "Part time", project: "ERP System Upgrade", role: "Business Analyst", skill: "Mid", fte: 0.5, from: "2025-04", until: "2026-12", priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "3w ago", notes: "", assignedTo: "John Smith", allocation: 50, utilBefore: 0, utilAfter: 50, decidedOn: "2025-04-01" },
  { id: "RR-20", scope: "team", coverage: "period", employment: "Part time", project: "ERP System Upgrade", role: "Security Lead", skill: "Mid", fte: 0.5, from: "2026-10-01", until: "2026-11-30", periodStart: "2026-10-01", periodEnd: "2026-11-30", priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "2w ago", notes: "", assignedTo: "Mei Chen", allocation: 50, utilBefore: 0, utilAfter: 50, decidedOn: "2025-06-01" },
  { id: "RR-21", scope: "task", coverage: "task", task: "Site device rollout", employment: "Part time", project: "ERP System Upgrade", role: "Field Engineer", skill: "Mid", fte: 0.5, from: "2026-10-19", until: "2026-12-11", periodStart: "2026-10-19", periodEnd: "2026-12-11", priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "2w ago", notes: "", assignedTo: "Omar Haddad", allocation: 50, utilBefore: 0, utilAfter: 50, decidedOn: "2025-06-01" },
  { id: "RR-22", scope: "team", employment: "Part time", project: "ERP System Upgrade", role: "Tech Lead", skill: "Mid", fte: 0.5, from: "2025-09", until: "2026-12", priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "2w ago", notes: "", assignedTo: "Priya Iyer", allocation: 50, utilBefore: 0, utilAfter: 50, decidedOn: "2025-09-01" },
  { id: "RR-23", scope: "team", employment: "Part time", project: "ERP System Upgrade", role: "Finance Analyst", skill: "Mid", fte: 0.5, from: "2025-06", until: "2026-12", priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "2w ago", notes: "", assignedTo: "Liam Walker", allocation: 50, utilBefore: 0, utilAfter: 50, decidedOn: "2025-06-01" },
  { id: "RR-24", scope: "team", employment: "Part time", project: "ERP System Upgrade", role: "Procurement Lead", skill: "Mid", fte: 0.5, from: "2025-04", until: "2026-12", priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "2w ago", notes: "", assignedTo: "Hana Tanaka", allocation: 50, utilBefore: 0, utilAfter: 50, decidedOn: "2025-04-01" },
  { id: "RR-25", scope: "team", employment: "Part time", project: "ERP System Upgrade", role: "BI Engineer", skill: "Mid", fte: 0.5, from: "2025-09", until: "2026-12", priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "2w ago", notes: "", assignedTo: "Diego Ortiz", allocation: 50, utilBefore: 0, utilAfter: 50, decidedOn: "2025-09-01" },
  { id: "RR-26", scope: "team", employment: "Full time", project: "ERP System Upgrade", role: "QA Engineer", skill: "Mid", fte: 1, from: "2025-07", until: "2026-12", priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "2w ago", notes: "", assignedTo: "Nadia Farouk", allocation: 100, utilBefore: 0, utilAfter: 100, decidedOn: "2025-07-01" },
  { id: "RR-27", scope: "team", employment: "Full time", project: "ERP System Upgrade", role: "Data Engineer", skill: "Mid", fte: 1, from: "2025-05", until: "2026-12", priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "2w ago", notes: "", assignedTo: "Khalid Mansour", allocation: 100, utilBefore: 0, utilAfter: 100, decidedOn: "2025-05-01" },
  { id: "RR-28", scope: "team", employment: "Part time", project: "ERP System Upgrade", role: "Change Manager", skill: "Mid", fte: 0.5, from: "2025-08", until: "2026-12", priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "2w ago", notes: "", assignedTo: "Laila Hassan", allocation: 50, utilBefore: 0, utilAfter: 50, decidedOn: "2025-08-01" },
  { id: "RR-29", scope: "team", employment: "Full time", project: "ERP System Upgrade", role: "Integration Developer", skill: "Mid", fte: 1, from: "2025-06", until: "2026-12", priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "2w ago", notes: "", assignedTo: "Youssef Amin", allocation: 100, utilBefore: 0, utilAfter: 100, decidedOn: "2025-06-01" },
  // Time cases on the Team cards: hours in one day, whole days, and days + hours.
  { id: "RR-40", scope: "team", coverage: "period", employment: "Part time", project: "ERP System Upgrade", role: "QA Engineer", skill: "Mid", fte: 0.5, from: "2026-11-03", until: "2026-11-03", periodStart: "2026-11-03T09:00:00", periodEnd: "2026-11-03T12:00:00", durationHours: 3, priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "1w ago", notes: "Three hours of test-script review", assignedTo: "Rana Saleh", allocation: 50, utilBefore: 0, utilAfter: 50, decidedOn: "2026-11-01" },
  { id: "RR-41", scope: "team", coverage: "period", employment: "Full time", project: "ERP System Upgrade", role: "Data Engineer", skill: "Mid", fte: 1, from: "2026-11-09", until: "2026-11-10", periodStart: "2026-11-09", periodEnd: "2026-11-10", durationHours: 48, priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "1w ago", notes: "Two full days of migration rehearsal", assignedTo: "Tariq Nasser", allocation: 100, utilBefore: 0, utilAfter: 100, decidedOn: "2026-11-01" },
  { id: "RR-42", scope: "team", coverage: "period", employment: "Part time", project: "ERP System Upgrade", role: "Change Manager", skill: "Mid", fte: 0.5, from: "2026-11-16", until: "2026-11-18", periodStart: "2026-11-16", periodEnd: "2026-11-18", durationHours: 76, priority: "Medium", status: "Fulfilled", submittedBy: "Sara Al-Rashid", date: "1w ago", notes: "Three days and four hours of training prep", assignedTo: "Mona Adel", allocation: 50, utilBefore: 0, utilAfter: 50, decidedOn: "2026-11-01" },
  { id: "RR-006", task: "Change Readiness", project: "Warehouse Robotics",          role: "Change Manager",    scope: "task", employment: "Part time", skill: "Mid",    fte: 0.5, from: "2026-09", until: "2026-09", priority: "Low",      status: "Declined",  submittedBy: "Priya Iyer",     date: "1w ago",  notes: "", declineReason: "No available change managers this quarter — recommend external consultant" },
  { id: "RR-030", scope: "team", employment: "Full time", project: "Smart Grid Pilot", role: "QA Engineer", skill: "Mid", fte: 1, quantity: 3, from: "2026-11", until: "2027-03", priority: "High", status: "Pending", submittedBy: "Priya Iyer", date: "1d ago", notes: "Need a QA pod for the field pilot rollout" },
];

// ── Context ───────────────────────────────────────────────────────────────────

type AppContextValue = {
  // Projects
  projects: Project[];
  addProject: (p: Project) => void;
  updateProject: (id: string, patch: Partial<Project>) => void;
  removeProject: (id: string) => void;
  // Notifications
  notifications: Notification[];
  unreadCount: number;
  addNotification: (n: Omit<Notification, "id" | "read">) => void;
  markAllRead: () => void;
  // RFPs
  rfps: RfpEntry[];
  addRfp: (r: RfpEntry) => void;
  // Resource requests
  resourceRequests: ResourceRequest[];
  addResourceRequest: (r: Omit<ResourceRequest, "id" | "date" | "status">) => string;
  updateResourceRequest: (id: string, patch: Partial<ResourceRequest>) => void;
  removeResourceRequest: (id: string) => void;
  // Tags
  tags: (OrgTag & { usage: number })[];
  addTag: (tag: OrgTag, projectIds: string[]) => void;
  updateTag: (oldName: string, patch: Partial<OrgTag>) => void;
  removeTag: (name: string) => void;
  // Calendars
  calendars: WorkCalendar[];
  addCalendar: (c: WorkCalendar) => void;
  updateCalendar: (id: string, patch: Partial<WorkCalendar>) => void;
  removeCalendar: (id: string) => void;
  // Job roles (Organization-level)
  jobRoles: JobRole[];
  addJobRole: (title: string, skills?: string[]) => void;
  updateJobRole: (id: string, title: string, skills?: string[]) => void;
  removeJobRole: (id: string) => void;
  // Skills lookup (Organization-level catalog used by Job Roles)
  skillsCatalog: string[];
  addSkill: (name: string) => void;
  updateSkill: (oldName: string, name: string) => void;
  removeSkill: (name: string) => void;
  // Identity (demo "view as" switcher)
  currentUser: AppUser;
  setCurrentUserId: (id: string) => void;
  // Change Requests
  approvals: ApprovalRequest[];
  addApprovalRequest: (r: Omit<ApprovalRequest, "id" | "status" | "requestedAt" | "reminders">) => string;
  decideApproval: (id: string, approverId: string, decision: Exclude<ApprovalDecision, "pending">, comment?: string) => void;
  remindApproval: (id: string) => void;
  /** Requester cancels a still-pending request; it leaves the inbox. */
  withdrawApproval: (id: string) => void;
  /** Applies the calendar edit immediately and asks each linked project to accept or keep its current calendar. */
  updateCalendarWithAdoption: (calendarId: string, patch: Partial<WorkCalendar>, summary: { label: string; before?: string; after?: string }[]) => number;
  pendingCalendarIds: string[];
};

const AppContext = createContext<AppContextValue | null>(null);

// ── Provider ──────────────────────────────────────────────────────────────────

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [notifications, setNotifications] = useState<Notification[]>(SEED_NOTIFS);
  const [rfps, setRfps] = useState<RfpEntry[]>(SEED_RFPS);
  const [resourceRequests, setResourceRequests] = useState<ResourceRequest[]>(SEED_RESOURCE_REQUESTS);
  const [tagList, setTagList] = useState<OrgTag[]>(initialTags.map(({ name, color }) => ({ name, color })));
  const [calendars, setCalendars] = useState<WorkCalendar[]>(initialCalendars);
  const [jobRoles, setJobRoles] = useState<JobRole[]>(SEED_JOB_ROLES);
  const [skillsCatalog, setSkillsCatalog] = useState<string[]>(
    Array.from(new Set(SEED_JOB_ROLES.flatMap((r) => r.skills ?? []))).sort((a, b) => a.localeCompare(b)),
  );
  const [currentUserId, setCurrentUserId] = useState<string>("u-aisha");
  const [approvals, setApprovals] = useState<ApprovalRequest[]>(SEED_APPROVALS);
  // approvalId -> per-project adoption of an already-applied calendar edit.
  // Rejecting pins that project to a frozen copy of the previous calendar.
  const [pendingCalendarPatches, setPendingCalendarPatches] = useState<
    Record<string, { calendarId: string; projectId: string; previous: WorkCalendar }>
  >({});

  const currentUser = APP_USERS.find((u) => u.id === currentUserId) ?? APP_USERS[0];

  function addApprovalRequest(r: Omit<ApprovalRequest, "id" | "status" | "requestedAt" | "reminders">) {
    const id = `AP-${String(Date.now()).slice(-5)}`;
    setApprovals((prev) => [
      { ...r, id, status: "pending", requestedAt: new Date().toISOString().split("T")[0], reminders: 0 },
      ...prev,
    ]);
    setNotifications((prev) => [{
      id: `n-${Date.now()}`,
      tone: "amber" as const,
      title: `Approval requested: ${r.title}`,
      time: "Just now",
      read: false,
    }, ...prev]);
    return id;
  }

  // Single-approver mode: any signed-in user can decide, and one decision
  // resolves the request immediately. The multi-approver structure stays so the
  // approvers display can be restored later; a user deciding who was not
  // pre-listed is recorded as the deciding approver.
  function decideApproval(id: string, approverId: string, decision: Exclude<ApprovalDecision, "pending">, comment?: string) {
    const actor = APP_USERS.find((u) => u.id === approverId);
    setApprovals((prev) => prev.map((a) => {
      if (a.id !== id) return a;
      const listed = a.approvers.some((ap) => ap.id === approverId);
      const approvers = (listed ? a.approvers : [
        ...a.approvers,
        {
          id: approverId,
          name: actor?.name ?? "Unknown",
          role: actor?.role ?? "—",
          department: actor?.department ?? "—",
          decision: "pending" as ApprovalDecision,
        },
      ]).map((ap) => ap.id === approverId
        ? { ...ap, decision, decidedAt: new Date().toISOString().split("T")[0], comment }
        : ap);
      const baselineVersion = decision === "approved" && a.type === "change-request"
        ? nextBaselineVersion(prev, a.projectId)
        : a.baselineVersion;
      return { ...a, approvers, status: decision, baselineVersion };
    }));
    // Calendar edits are already applied org-wide. A project that rejects the
    // update keeps working on a frozen copy of the previous calendar.
    const queued = pendingCalendarPatches[id];
    if (queued) {
      if (decision === "rejected") {
        const pinnedId = `${queued.previous.id}-pinned-${queued.projectId}`;
        setCalendars((prev) => prev.some((c) => c.id === pinnedId)
          ? prev
          : [...prev, { ...queued.previous, id: pinnedId, name: `${queued.previous.name} (kept — previous version)` }]);
        setProjects((prev) => prev.map((p) => p.id === queued.projectId ? { ...p, calendarId: pinnedId } : p));
      } else {
        setProjects((prev) => prev.map((p) => p.id === queued.projectId ? { ...p, calendarId: queued.calendarId } : p));
      }
      setPendingCalendarPatches((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  function updateCalendarWithAdoption(
    calendarId: string,
    patch: Partial<WorkCalendar>,
    summary: { label: string; before?: string; after?: string }[],
  ) {
    const cal = calendars.find((c) => c.id === calendarId);
    if (!cal) return 0;
    const previous: WorkCalendar = { ...cal, holidays: cal.holidays.map((h) => ({ ...h })) };
    // The edit takes effect right away — no baseline lock.
    setCalendars((prev) => prev.map((c) => c.id === calendarId ? { ...c, ...patch } : c));

    const affected = projects.filter((p) => p.calendarId === calendarId);
    const queued: Record<string, { calendarId: string; projectId: string; previous: WorkCalendar }> = {};
    for (const p of affected) {
      const pmUser = APP_USERS.find((u) => u.name === p.pm);
      const approvers: ApprovalApprover[] = [
        pmUser
          ? { id: pmUser.id, name: pmUser.name, role: pmUser.role, department: pmUser.department, decision: "pending" as const }
          : { id: "u-aisha", name: "Aisha Khoury", role: "Portfolio Director", department: "PMO", decision: "pending" as const },
      ];
      const id = addApprovalRequest({
        type: "calendar-change",
        projectId: p.id,
        projectName: p.name,
        ref: cal.name,
        title: `Adopt calendar update — ${patch.name ?? cal.name}`,
        requestedBy: currentUser.name,
        summary: [
          ...summary,
          { label: "If rejected", after: `${p.name} keeps the previous calendar version` },
        ],
        approvers,
      });
      queued[id] = { calendarId, projectId: p.id, previous };
    }
    setPendingCalendarPatches((prev) => ({ ...prev, ...queued }));
    return affected.length;
  }

  const pendingCalendarIds = useMemo(() => {
    const pendingIds = new Set(approvals.filter((a) => a.status === "pending").map((a) => a.id));
    return Object.entries(pendingCalendarPatches)
      .filter(([apId]) => pendingIds.has(apId))
      .map(([, v]) => v.calendarId);
  }, [approvals, pendingCalendarPatches]);

  function withdrawApproval(id: string) {
    setApprovals((prev) => prev.filter((a) => !(a.id === id && a.status === "pending")));
  }

  function remindApproval(id: string) {
    setApprovals((prev) => prev.map((a) => a.id === id ? { ...a, reminders: a.reminders + 1 } : a));
  }

  function addCalendar(c: WorkCalendar) { setCalendars((prev) => [...prev, c]); }
  function updateCalendar(id: string, patch: Partial<WorkCalendar>) {
    setCalendars((prev) => prev.map((c) => c.id === id ? { ...c, ...patch } : c));
  }
  function removeCalendar(id: string) {
    setCalendars((prev) => prev.filter((c) => c.id !== id));
  }

  function addJobRole(title: string, skills?: string[]) {
    const t = title.trim();
    if (!t) return;
    setJobRoles((prev) => prev.some((r) => r.title.toLowerCase() === t.toLowerCase())
      ? prev
      : [...prev, { id: `jr-${Date.now()}`, title: t, skills: skills ?? [] }]);
  }
  function updateJobRole(id: string, title: string, skills?: string[]) {
    const t = title.trim();
    if (!t) return;
    setJobRoles((prev) => prev.map((r) => r.id === id ? { ...r, title: t, ...(skills ? { skills } : {}) } : r));
  }
  function removeJobRole(id: string) {
    setJobRoles((prev) => prev.filter((r) => r.id !== id));
  }

  function addSkill(name: string) {
    const s = name.trim();
    if (!s) return;
    setSkillsCatalog((prev) => prev.some((x) => x.toLowerCase() === s.toLowerCase())
      ? prev
      : [...prev, s].sort((a, b) => a.localeCompare(b)));
  }
  function updateSkill(oldName: string, name: string) {
    const s = name.trim();
    if (!s) return;
    setSkillsCatalog((prev) => prev.map((x) => x === oldName ? s : x).sort((a, b) => a.localeCompare(b)));
    setJobRoles((prev) => prev.map((r) => ({ ...r, skills: (r.skills ?? []).map((x) => x === oldName ? s : x) })));
  }
  function removeSkill(name: string) {
    setSkillsCatalog((prev) => prev.filter((x) => x !== name));
    setJobRoles((prev) => prev.map((r) => ({ ...r, skills: (r.skills ?? []).filter((x) => x !== name) })));
  }

  const tags = useMemo(
    () => tagList.map((t) => ({ ...t, usage: projects.filter((p) => p.tags.includes(t.name)).length })),
    [tagList, projects],
  );

  function addTag(tag: OrgTag, projectIds: string[]) {
    setTagList((prev) => prev.some((t) => t.name.toLowerCase() === tag.name.toLowerCase()) ? prev : [...prev, tag]);
    if (projectIds.length) {
      setProjects((prev) => prev.map((p) =>
        projectIds.includes(p.id) && !p.tags.includes(tag.name) ? { ...p, tags: [...p.tags, tag.name] } : p,
      ));
    }
  }

  function updateTag(oldName: string, patch: Partial<OrgTag>) {
    setTagList((prev) => prev.map((t) => t.name === oldName ? { ...t, ...patch } : t));
    if (patch.name && patch.name !== oldName) {
      const next = patch.name;
      setProjects((prev) => prev.map((p) =>
        p.tags.includes(oldName) ? { ...p, tags: p.tags.map((t) => t === oldName ? next : t) } : p,
      ));
    }
  }

  function removeTag(name: string) {
    setTagList((prev) => prev.filter((t) => t.name !== name));
    setProjects((prev) => prev.map((p) =>
      p.tags.includes(name) ? { ...p, tags: p.tags.filter((t) => t !== name) } : p,
    ));
  }


  const unreadCount = notifications.filter((n) => !n.read).length;

  function addProject(p: Project) { setProjects((prev) => [p, ...prev]); }
  function updateProject(id: string, patch: Partial<Project>) {
    const proj = projects.find((p) => p.id === id);
    const fields = Object.keys(patch).filter((k) => !["ragNote", "baselineLocked", "rag"].includes(k));
    if (proj && fields.length) {
      logActivity({ project: proj.name, kind: "Project", title: "Project details", text: "Project details edited", by: currentUser.name, change: fields.slice(0, 4).join(", ") });
    }
    setProjects((prev) => prev.map((p) => p.id === id ? { ...p, ...patch } : p));
  }

  function removeProject(id: string) {
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }

  function addNotification(n: Omit<Notification, "id" | "read">) {
    setNotifications((prev) => [{ ...n, id: `n-${Date.now()}`, read: false }, ...prev]);
  }
  function markAllRead() { setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))); }

  function addRfp(r: RfpEntry) { setRfps((prev) => [r, ...prev]); }

  function addResourceRequest(r: Omit<ResourceRequest, "id" | "date" | "status">) {
    const id = `RR-${String(Date.now()).slice(-4)}-${Math.floor(Math.random() * 1000)}`;
    setResourceRequests((prev) => [{
      ...r,
      id,
      date: "Just now",
      status: "Pending",
    }, ...prev]);
    return id;
  }
  function updateResourceRequest(id: string, patch: Partial<ResourceRequest>) {
    setResourceRequests((prev) => prev.map((r) => r.id === id ? { ...r, ...patch } : r));
  }
  function removeResourceRequest(id: string) {
    setResourceRequests((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <AppContext.Provider value={{
      projects, addProject, updateProject, removeProject,
      notifications, unreadCount, addNotification, markAllRead,
      rfps, addRfp,
      resourceRequests, addResourceRequest, updateResourceRequest, removeResourceRequest,
      tags, addTag, updateTag, removeTag,
      calendars, addCalendar, updateCalendar, removeCalendar,
      jobRoles, addJobRole, updateJobRole, removeJobRole,
      skillsCatalog, addSkill, updateSkill, removeSkill,
      currentUser, setCurrentUserId,
      approvals, addApprovalRequest, decideApproval, remindApproval, withdrawApproval,
      updateCalendarWithAdoption, pendingCalendarIds,
    }}>
      {children}
    </AppContext.Provider>
  );
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("Must be used within ProjectsProvider");
  return ctx;
}

export function useProjects() { return useAppContext(); }

export function useNotifications() {
  const { notifications, unreadCount, addNotification, markAllRead } = useAppContext();
  return { notifications, unreadCount, addNotification, markAllRead };
}

export function useRfps() {
  const { rfps, addRfp } = useAppContext();
  return { rfps, addRfp };
}

export function useResourceRequests() {
  const { resourceRequests, addResourceRequest, updateResourceRequest, removeResourceRequest } = useAppContext();
  return { resourceRequests, addResourceRequest, updateResourceRequest, removeResourceRequest };
}

export function useTags() {
  const { tags, addTag, updateTag, removeTag } = useAppContext();
  return { tags, addTag, updateTag, removeTag };
}

export function useCalendars() {
  const { calendars, addCalendar, updateCalendar, removeCalendar, updateCalendarWithAdoption, pendingCalendarIds } = useAppContext();
  return { calendars, addCalendar, updateCalendar, removeCalendar, updateCalendarWithAdoption, pendingCalendarIds };
}

export function useJobRoles() {
  const { jobRoles, addJobRole, updateJobRole, removeJobRole } = useAppContext();
  return { jobRoles, addJobRole, updateJobRole, removeJobRole };
}

export function useSkills() {
  const { skillsCatalog, addSkill, updateSkill, removeSkill } = useAppContext();
  return { skillsCatalog, addSkill, updateSkill, removeSkill };
}

export function useCurrentUser() {
  const { currentUser, setCurrentUserId } = useAppContext();
  return { currentUser, setCurrentUserId, users: APP_USERS };
}

export function useApprovals() {
  const { approvals, addApprovalRequest, decideApproval, remindApproval, withdrawApproval, currentUser } = useAppContext();
  // Single-approver mode: any signed-in user can decide, so every pending
  // request is actionable by the current user.
  const myPending = approvals.filter((a) => a.status === "pending");
  return { approvals, addApprovalRequest, decideApproval, remindApproval, withdrawApproval, currentUser, myPending };
}
