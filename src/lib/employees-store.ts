import { useSyncExternalStore } from "react";
import { resources, projects } from "@/lib/mock-data";

export type EmploymentType = { id: string; name: string; description?: string; active: boolean };
export type EmployeeAllocation = { id: string; project: string; role: string; percent: number; /** Share of salary charged to the project; missing means it follows the capacity percent (linked). */ costPercent?: number; from: string; until: string; task?: string; periodStart?: string; periodEnd?: string };
/** "Leave" spans whole days (from–until); "Partial" is a few hours on one day (`hours`). */
export type EmployeeLeave = { id: string; type: "Leave" | "Partial"; from: string; until: string; days: number; hours?: number; remark?: string };
/** `from`/`until` are the travel dates; `workFrom`/`workUntil` the days worked on site. Costs in USD. */
export type EmployeeTrip = { id: string; country: string; city: string; from: string; until: string; workFrom: string; workUntil: string; days: number; ticketsCost: number; visaCost: number; perDiemCost: number; /** Trips are planned from a project; the employee profile shows them read-only. */ project?: string; milestone?: string; purpose?: string; groupId?: string };
/** Per-month overrides keyed by "YYYY-MM"; months without an entry fall back to the employee's base salary/capacity. */
export type EmployeeMonthPlan = { salary?: number; capacity?: number; /** Working days used to prorate absence; defaults to 22 for months planned before this field existed. */ workingDays?: number; hoursPerDay?: number; calendarId?: string; workingWeekdays?: number[]; holidays?: string[] };
export type EmployeeOvertime = { id: string; /** First day of the overtime. */ date: string; /** Last day when the record covers several days; missing means one day. */ until?: string; /** Total overtime hours of the record (days x hours/day). */ hours: number; hoursPerDay?: number; /** Project the overtime was worked on. */ project?: string; remark?: string };
export type Employee = { id: string; name: string; role: string; /** Junior / Mid / Senior / Lead — the same levels resource requests use. */ seniority?: string; dept: string; email: string; salary: number; capacity: number; util: number; employmentTypeId: string; /** Organization work calendar that defines this employee's weekend and holidays; missing means the default calendar. */ calendarId?: string; joinedOn: string; projects: string[]; tasks: string[]; allocations: EmployeeAllocation[]; leave: EmployeeLeave[]; overtime?: EmployeeOvertime[]; trips: EmployeeTrip[]; monthly: Record<string, EmployeeMonthPlan>; /** Cost allocation per month and project (%). A month that is missing here is linked to the capacity allocation. */ costMonthly?: Record<string, Record<string, number>>; vacationEntitlement: number; demo: boolean; shortName?: string; employeeNumber?: string; nationalId?: string; phone?: string; birthDate?: string; gender?: string; tags?: string[]; avatar?: string; /** Missing means active (legacy rows predate status). */ active?: boolean; /** Soft-deleted: hidden from lists, name kept on historical records. */ deleted?: boolean };

/** Default monthly capacity in hours when nothing is set (≈ 40h/week). */
export const DEFAULT_MONTHLY_CAPACITY = 160;

/** Seniority levels, kept identical to the ones on resource requests. */
export const SENIORITY_LEVELS = ["Junior", "Mid", "Senior", "Lead"] as const;

/** Demo allocations follow fulfilled resource requests: Full time = 100%, Part time = 50%, dated by the task/team period.
 *  [project id or name, percent, from, until, task?] */
type SeedAlloc = [string, 100 | 50, string, string, string?];
const seedAllocs: SeedAlloc[][] = [
  [["p-001", 100, "2025-04", "2026-12", "Solution Design"], ["p-003", 50, "2027-01", "2027-06", "Integration Blueprint"]],
  [["p-002", 50, "2026-01", "2026-12", "Site Mobilisation"], ["p-001", 50, "2025-04", "2026-12"], ["p-016", 50, "2026-10", "2027-03"]],
  [["p-010", 50, "2026-02", "2026-12"], ["p-010", 50, "2026-08", "2026-08", "Penetration Testing"], ["p-001", 50, "2025-06", "2026-12"]],
  [["p-008", 50, "2026-01", "2026-12", "Field Survey"], ["p-012", 50, "2026-05", "2026-10", "Commissioning"], ["p-001", 50, "2025-06", "2026-12"]],
  [["p-009", 100, "2026-01", "2026-12", "Model Training"], ["p-005", 50, "2026-06", "2026-11"], ["p-001", 50, "2025-09", "2026-12"]],
  [["p-015", 50, "2026-01", "2026-12", "Budget Review"], ["p-001", 50, "2025-06", "2026-06"]],
  [["p-014", 100, "2026-04", "2027-03", "Vendor Evaluation"], ["p-001", 50, "2025-04", "2026-12"]],
  [["p-021", 50, "2026-03", "2026-12", "Source Mapping"], ["p-001", 50, "2025-09", "2026-12"]],
  [["p-001", 100, "2025-07", "2026-12", "System Testing"]],
  [["p-001", 100, "2025-05", "2026-12", "Data Migration"]],
  [["p-001", 50, "2025-08", "2026-12"]],
  [["p-001", 100, "2025-06", "2026-12", "Interfaces Build"]],
];
const salaries = [14500, 12800, 13200, 9800, 13900, 8700, 9200, 11000, 9500, 11800, 10400, 12200];
const types: EmploymentType[] = [
  { id: "ET-1", name: "In source", description: "Full-time employees hired directly on the company payroll.", active: true },
  { id: "ET-2", name: "Out source", description: "Contracted staff supplied by an external staffing partner.", active: true },
  { id: "ET-3", name: "Offshore", description: "Team members working remotely from an offshore delivery center.", active: true },
];

/** Demo monthly plans: a mid-year raise and a part-time month so per-month values are visible. */
function seedMonthly(i: number, base: number): Record<string, EmployeeMonthPlan> {
  const plan: Record<string, EmployeeMonthPlan> = {};
  const raised = Math.round(base * 1.08);
  for (let m = 7; m <= 12; m++) plan[`2026-${String(m).padStart(2, "0")}`] = { salary: raised };
  if (i === 2) plan["2026-02"] = { capacity: 0 };
  if (i % 3 === 0) plan["2026-08"] = { ...plan["2026-08"], capacity: 80 };
  return plan;
}

function seedTrips(i: number, project?: string): EmployeeTrip[] {
  return [
    { id: `trip-${i}-1`, country: "Saudi Arabia", city: "Riyadh", from: "2026-05-10", until: "2026-05-15", workFrom: "2026-05-11", workUntil: "2026-05-14", days: 6, ticketsCost: 1200, visaCost: 150, perDiemCost: 1600, project, purpose: "Client requirements workshop", groupId: "seed-trip-riyadh" },
    { id: `trip-${i}-2`, country: "United Arab Emirates", city: "Dubai", from: "2026-11-01", until: "2026-11-07", workFrom: "2026-11-02", workUntil: "2026-11-06", days: 7, ticketsCost: 900, visaCost: 0, perDiemCost: 2000, project, purpose: "On-site go-live support", groupId: "seed-trip-dubai" },
  ];
}

const MEI_NOVEMBER_LEAVE: EmployeeLeave[] = [
  { id: "leave-mei-november", type: "Leave", from: "2026-11-10", until: "2026-11-12", days: 3, remark: "Annual leave" },
  { id: "leave-mei-november-partial", type: "Partial", from: "2026-11-17", until: "2026-11-17", days: 0.25, hours: 2, remark: "Medical appointment" },
];

/** Upgrade only the requested demo profile; never reset existing employee edits. */
export function addMeiCalendarExamples(employee: Employee): Employee {
  if (employee.id !== "EMP-003" || !employee.demo) return employee;
  return {
    ...employee,
    calendarId: !employee.calendarId || employee.calendarId === "cal-eg" ? "cal-mei-demo" : employee.calendarId,
    monthly: { ...employee.monthly, "2026-02": { ...employee.monthly?.["2026-02"], capacity: 0 } },
    leave: [...employee.leave, ...MEI_NOVEMBER_LEAVE.filter((example) => !employee.leave.some((leave) => leave.id === example.id))],
  };
}

/** Demo trips that start after today so the Closure check can list trips as well as tasks. */
const ERP_CLOSURE_TRIP_BY_EMPLOYEE: Record<string, EmployeeTrip> = {
  "EMP-001": { id: "trip-erp-cutover-riyadh", country: "Saudi Arabia", city: "Riyadh", from: "2027-01-12", until: "2027-01-16", workFrom: "2027-01-13", workUntil: "2027-01-15", days: 5, ticketsCost: 1200, visaCost: 0, perDiemCost: 1500, project: "ERP System Upgrade", purpose: "Cutover readiness review", groupId: "erp-closure-riyadh" },
  "EMP-003": { id: "trip-erp-cutover-dubai", country: "United Arab Emirates", city: "Dubai", from: "2027-02-09", until: "2027-02-13", workFrom: "2027-02-10", workUntil: "2027-02-12", days: 5, ticketsCost: 900, visaCost: 0, perDiemCost: 1200, project: "ERP System Upgrade", purpose: "Vendor integration workshop", groupId: "erp-closure-dubai" },
};

/** Upgrade only the ERP demo team's trip list; never reset existing employee edits. */
export function addErpClosureTrips(employee: Employee): Employee {
  const trip = ERP_CLOSURE_TRIP_BY_EMPLOYEE[employee.id];
  if (!trip || !employee.demo) return employee;
  if (employee.trips.some((t) => t.id === trip.id || (t.groupId ?? t.id) === trip.groupId)) return employee;
  return { ...employee, trips: [...employee.trips, trip] };
}

const MEI_PROJECT_EXAMPLES = ["Data Lake Foundation", "Cloud Cost Optimization"];
/** Four assigned projects for Mei's demo: two active delivery projects, one initiation and one closure. */
export function addMeiProjectExamples(employee: Employee): Employee {
  if (employee.id !== "EMP-003" || !employee.demo || employee.deleted) return employee;
  return { ...employee, projects: [...employee.projects, ...MEI_PROJECT_EXAMPLES.filter((project) => !employee.projects.includes(project))] };
}

const ORGANIZATION_TRIP_EXAMPLES: Record<string, EmployeeTrip[]> = {
  "EMP-001": [{ id: "trip-org-pmo-summit-sara", country: "Saudi Arabia", city: "Jeddah", from: "2027-03-08", until: "2027-03-11", workFrom: "2027-03-09", workUntil: "2027-03-10", days: 4, ticketsCost: 700, visaCost: 0, perDiemCost: 600, purpose: "Annual PMO leadership summit", groupId: "org-pmo-summit-2027" }],
  "EMP-002": [{ id: "trip-org-process-workshop-john", country: "Egypt", city: "Cairo", from: "2026-12-15", until: "2026-12-17", workFrom: "2026-12-16", workUntil: "2026-12-16", days: 3, ticketsCost: 450, visaCost: 0, perDiemCost: 250, purpose: "Internal process improvement workshop", groupId: "org-process-workshop-2026" }],
  "EMP-003": [{ id: "trip-org-pmo-summit-mei", country: "Saudi Arabia", city: "Jeddah", from: "2027-03-08", until: "2027-03-11", workFrom: "2027-03-09", workUntil: "2027-03-10", days: 4, ticketsCost: 700, visaCost: 0, perDiemCost: 600, purpose: "Annual PMO leadership summit", groupId: "org-pmo-summit-2027" }],
};
export function addOrganizationTripExamples(employee: Employee): Employee {
  const examples = ORGANIZATION_TRIP_EXAMPLES[employee.id];
  if (!examples || !employee.demo || employee.deleted) return employee;
  return { ...employee, trips: [...employee.trips, ...examples.filter((example) => !employee.trips.some((trip) => trip.id === example.id || (trip.groupId ?? trip.id) === example.groupId))] };
}

const MEI_OVERTIME_EXAMPLES: EmployeeOvertime[] = [
  { id: "overtime-mei-2026-01", date: "2026-10-15", hours: 2, project: "ERP System Upgrade", remark: "Security review follow-up" },
  { id: "overtime-mei-2026-02", date: "2026-11-05", hours: 3.5, project: "ERP System Upgrade", remark: "Go-live support" },
  { id: "overtime-mei-2026-03", date: "2026-11-19", hours: 1.5, project: "Security Hardening 2026", remark: "Access audit" },
  { id: "overtime-mei-2026-04", date: "2026-12-01", until: "2026-12-03", hoursPerDay: 2, hours: 6, project: "ERP System Upgrade", remark: "Incident investigation" },
  { id: "overtime-mei-2026-05", date: "2026-12-08", hours: 2.5, project: "Security Hardening 2026", remark: "Release security checks" },
];

/** Project overtime for other ERP team members, so the project Overtime tab shows several people. */
const TEAM_OVERTIME_EXAMPLES: Record<string, EmployeeOvertime[]> = {
  "EMP-003": MEI_OVERTIME_EXAMPLES,
  "EMP-001": [
    { id: "overtime-sara-2026-01", date: "2026-11-10", until: "2026-11-12", hoursPerDay: 3, hours: 9, project: "ERP System Upgrade", remark: "Requirements sign-off" },
    { id: "overtime-sara-2026-02", date: "2026-12-01", until: "2027-04-30", hoursPerDay: 1, hours: 151, project: "ERP System Upgrade", remark: "Data migration window" },
  ],
  "EMP-002": [
    { id: "overtime-john-2026-01", date: "2026-11-22", hoursPerDay: 4, hours: 4, project: "ERP System Upgrade", remark: "UAT preparation" },
  ],
};

export function addEmployeeOvertimeExamples(employee: Employee): Employee {
  const examples = TEAM_OVERTIME_EXAMPLES[employee.id];
  if (!examples || !employee.demo || employee.deleted) return employee;
  const records = employee.overtime ?? [];
  // Older saved examples get the project and date range they now carry; the employee's own records stay as they are.
  const upgraded = records.map((record) => { const example = examples.find((e) => e.id === record.id); return example ? { ...record, project: record.project ?? example.project, until: record.until ?? example.until, hoursPerDay: record.hoursPerDay ?? example.hoursPerDay, ...(example.until && !record.until ? { date: example.date, hours: example.hours } : {}) } : record; });
  return { ...employee, overtime: [...upgraded, ...examples.filter((example) => !records.some((record) => record.id === example.id))] };
}

const initialEmployees: Employee[] = resources.map((r, i) => {
  const allocations: EmployeeAllocation[] = (seedAllocs[i] ?? []).map(([ref, percent, from, until, task], j) => ({ id: `seed-${i}-${j}`, project: projects.find((p) => p.id === ref)?.name ?? ref, role: r.role, percent, from, until, task }));
  const names = Array.from(new Set(allocations.map((a) => a.project)));
  const base = salaries[i] ?? 10000;
  return { ...r, id: `EMP-${String(i + 1).padStart(3, "0")}`, projects: names, email: `${r.name.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/\s+/g, ".")}@company.com`, salary: base, capacity: DEFAULT_MONTHLY_CAPACITY, employmentTypeId: types[i % 3]?.id ?? "ET-1", joinedOn: `${2019 + i % 6}-${String((i * 4) % 12 + 1).padStart(2, "0")}-${String((i * 9) % 27 + 1).padStart(2, "0")}`, tasks: allocations.flatMap((a) => a.task ? [a.task] : []), util: currentUtilization(allocations), vacationEntitlement: 24, demo: true,
    employeeNumber: String(8123456 - i * 100000), active: true, seniority: SENIORITY_LEVELS[i % SENIORITY_LEVELS.length],
    shortName: r.name.split(" ")[0], phone: `+966 5${(i + 1) % 10} ${String(312 + i * 47).padStart(3, "0")} ${String(4821 + i * 613).slice(-4)}`,
    nationalId: String(1087654321 - i * 1234567), birthDate: `${1984 + (i * 3) % 14}-${String((i * 5) % 12 + 1).padStart(2, "0")}-${String((i * 7) % 27 + 1).padStart(2, "0")}`,
    gender: i % 3 === 1 ? "Female" : "Male", tags: [["Senior", "Certified"], ["Remote"], ["Certified"], ["Field"], ["Senior"], ["Part-time"], ["Remote", "Certified"], []][i] ?? [],
    ...(i === 2 ? { calendarId: "cal-mei-demo" } : {}),
    monthly: seedMonthly(i, base),
    trips: seedTrips(i, names[0]),
    allocations,
    leave: [
      { id: `leave-${i}-1`, type: "Leave", from: "2026-07-05", until: "2026-07-09", days: 5, remark: "Summer vacation" },
      { id: `leave-${i}-2`, type: "Leave", from: "2026-09-14", until: "2026-09-14", days: 1, remark: "Sick day" },
      { id: `leave-${i}-3`, type: "Partial", from: "2026-10-20", until: "2026-10-20", days: 0.25, hours: 2, remark: "Medical appointment" },
      { id: `leave-${i}-4`, type: "Leave", from: "2026-12-06", until: "2026-12-10", days: 5 },
      ...(i === 2 ? MEI_NOVEMBER_LEAVE : []),
    ] };
});
/** Demo Frontend Developer pool so a multi-person request can be filled in one go. */
const FRONTEND_DEMO = ["Rana Saleh", "Tariq Nasser", "Mona Adel", "Kareem Fawzy", "Salma Ibrahim"].map((name, k): Employee => {
  const i = initialEmployees.length + k;
  const allocations: EmployeeAllocation[] = k === 0 ? [{ id: `seed-fe-${k}`, project: "Customer Portal v3", role: "Frontend Developer", percent: 100, from: "2026-09", until: "2027-02" }] : k === 1 ? [{ id: `seed-fe-${k}`, project: "Customer Portal v3", role: "Frontend Developer", percent: 50, from: "2026-10", until: "2027-01" }] : [];
  return { id: `EMP-${String(i + 1).padStart(3, "0")}`, name, role: "Frontend Developer", seniority: SENIORITY_LEVELS[k % SENIORITY_LEVELS.length], dept: "Engineering", email: `${name.toLowerCase().replace(/\s+/g, ".")}@company.com`, salary: 11000 + k * 500, capacity: DEFAULT_MONTHLY_CAPACITY, util: currentUtilization(allocations), employmentTypeId: types[k % 3]?.id ?? "ET-1", joinedOn: `${2021 + k % 4}-0${k + 2}-15`, projects: allocations.map((a) => a.project), tasks: [], allocations, leave: [], trips: [], monthly: {}, vacationEntitlement: 24, demo: true, employeeNumber: String(7200000 + k * 1111), active: true, shortName: name.split(" ")[0], gender: k % 2 ? "Male" : "Female", tags: [] };
});
initialEmployees.push(...FRONTEND_DEMO);
/** Large demo pool across many specialisms so role-filtered pickers show realistic volume. */
const POOL_ROLES: [string, string][] = [["Project Manager", "PMO"], ["Frontend Developer", "Engineering"], ["Backend Developer", "Engineering"], ["UX Designer", "Design"], ["QA Engineer", "Engineering"], ["Business Analyst", "PMO"], ["Data Engineer", "Data"], ["DevOps Engineer", "Engineering"], ["Solution Architect", "Engineering"], ["Security Lead", "Security"], ["Change Manager", "PMO"], ["BI Engineer", "Data"]];
const FIRST = ["Omar", "Layla", "Youssef", "Nour", "Hassan", "Dina", "Ali", "Farah", "Khaled", "Hana", "Ziad", "Reem", "Amir", "Yasmin", "Samir", "Lina", "Adam", "Maya"];
const LAST = ["Haddad", "Mansour", "Khalil", "Saad", "Farouk", "Aziz", "Hamdan", "Najjar", "Rizk", "Shams", "Taha", "Zaki"];
POOL_ROLES.forEach(([role, dept], ri) => {
  for (let k = 0; k < 8; k++) {
    const n = ri * 8 + k; const i = initialEmployees.length; const name = `${FIRST[(n * 7) % FIRST.length]} ${LAST[(n * 5 + ri) % LAST.length]}`;
    const percent = k % 4 === 0 ? 100 : k % 4 === 1 ? 50 : 0;
    const allocations: EmployeeAllocation[] = percent ? [{ id: `seed-pool-${n}`, project: "Customer Portal v3", role, percent, from: "2026-09", until: "2027-03" }] : [];
    initialEmployees.push({ id: `EMP-${String(i + 1).padStart(3, "0")}`, name, role, seniority: SENIORITY_LEVELS[(n + ri) % SENIORITY_LEVELS.length], dept, email: `${name.toLowerCase().replace(/\s+/g, ".")}${n}@company.com`, salary: 9000 + (n % 6) * 1000, capacity: DEFAULT_MONTHLY_CAPACITY, util: currentUtilization(allocations), employmentTypeId: types[n % 3]?.id ?? "ET-1", joinedOn: `${2019 + n % 6}-0${(n % 9) + 1}-10`, projects: allocations.map((a) => a.project), tasks: [], allocations, leave: [], trips: [], monthly: {}, vacationEntitlement: 24, demo: true, employeeNumber: String(7300000 + n * 37), active: true, shortName: name.split(" ")[0], gender: n % 2 ? "Male" : "Female", tags: [] });
  }
});
initialEmployees.forEach((employee, i) => { initialEmployees[i] = addEmployeeOvertimeExamples(addOrganizationTripExamples(addErpClosureTrips(addMeiProjectExamples(employee)))); });
const SENIORITY_SHORT: Record<string, string> = { Junior: "Jr", Mid: "Mid", Senior: "Sr", Lead: "Lead" };
/** Compact "Sr PM" style title: seniority abbreviation + role initials. */
export function employeeShortTitle(e: Pick<Employee, "role" | "seniority">): string {
  const words = e.role.trim().split(/\s+/);
  const role = words.length > 1 ? words.map((w) => (/^[A-Z]{2,}$/.test(w) ? w : w[0].toUpperCase())).join("") : e.role;
  return [e.seniority ? SENIORITY_SHORT[e.seniority] ?? e.seniority : "", role].filter(Boolean).join(" ");
}
const defaults = { employees: initialEmployees, employmentTypes: types, demoCalendarExamplesVersion: 3, demoOvertimeExamplesVersion: 2, demoProjectExamplesVersion: 1, demoOrganizationTripsVersion: 1 };
/** Demo seed rows, kept exported so tests can assert against them. */
export const SEED_EMPLOYEES = initialEmployees;
let state = defaults;
let loaded = false;
const listeners = new Set<() => void>();
// v3: leave lost its status (Leave / Partial + remark) and trips gained location, work dates and costs.
// v5: demo rows carry full profile data (phone, national ID, birth date, gender, tags).
// v7: allocations are only Full time (100%) / Part time (50%) from fulfilled requests; util derived from them.
// v8: ERP System Upgrade carries a 12-person demo team.
// v9: employment types carry demo descriptions.
// v10: seed allocations reference project ids instead of literal names.
// v11: employees carry a seniority level (Junior / Mid / Senior / Lead).
// v13: ~100 demo employees across 12 specialisms.
// v12: five demo Frontend Developers for the multi-person request example.
// demo examples v3: ERP demo team carries a future-dated trip so the Closure check lists trips as well as tasks.
const storageKey = "pmo.employees.v13";
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "null");
    if (saved && Array.isArray(saved.employees) && Array.isArray(saved.employmentTypes)) {
      state = saved;
      if ((saved.demoCalendarExamplesVersion ?? 0) < 2) {
        state = { ...state, demoCalendarExamplesVersion: 2, employees: state.employees.map(addMeiCalendarExamples) };
        window.localStorage.setItem(storageKey, JSON.stringify(state));
      }
      if ((saved.demoCalendarExamplesVersion ?? 0) < 3) {
        state = { ...state, demoCalendarExamplesVersion: 3, employees: state.employees.map(addErpClosureTrips) };
        window.localStorage.setItem(storageKey, JSON.stringify(state));
      }
      if ((saved.demoOvertimeExamplesVersion ?? 0) < 2) {
        state = { ...state, demoOvertimeExamplesVersion: 2, employees: state.employees.map(addEmployeeOvertimeExamples) };
        window.localStorage.setItem(storageKey, JSON.stringify(state));
      }
      if ((saved.demoProjectExamplesVersion ?? 0) < 1) {
        state = { ...state, demoProjectExamplesVersion: 1, employees: state.employees.map(addMeiProjectExamples) };
        window.localStorage.setItem(storageKey, JSON.stringify(state));
      }
      if ((saved.demoOrganizationTripsVersion ?? 0) < 1) {
        state = { ...state, demoOrganizationTripsVersion: 1, employees: state.employees.map(addOrganizationTripExamples) };
        window.localStorage.setItem(storageKey, JSON.stringify(state));
      }
    }
  } catch { /* Retain demo records if local storage is unavailable. */ }
}
function subscribe(fn: () => void) { load(); listeners.add(fn); return () => { listeners.delete(fn); }; }
function save(next: typeof defaults) { state = next; try { window.localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep session data available. */ } listeners.forEach((fn) => fn()); }

/** Inclusive "YYYY-MM" range, e.g. monthRange("2026-01", 12) → all of 2026. */
export function monthRange(startMonth: string, count: number): string[] {
  const [y, m] = startMonth.split("-").map(Number);
  return Array.from({ length: Math.max(1, count) }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 + i, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

/** Sum of allocation percentages active in a "YYYY-MM" month. */
export function allocationPercent(allocations: EmployeeAllocation[], month: string): number {
  return allocations.filter((a) => (!a.from || a.from <= month) && (!a.until || a.until >= month)).reduce((sum, a) => sum + a.percent, 0);
}
/** Inclusive "YYYY-MM" months between two months. */
export function monthsBetween(from: string, until: string): string[] {
  const [fy, fm] = from.split("-").map(Number); const [uy, um] = until.split("-").map(Number);
  return monthRange(from, (uy - fy) * 12 + (um - fm) + 1);
}
/** Peak and average allocation over a period, so a request's impact is judged across its whole task window. */
export function periodUtilization(allocations: EmployeeAllocation[], from: string, until: string, extra = 0) {
  const values = monthsBetween(from, until).map((m) => allocationPercent(allocations, m) + extra);
  return { peak: Math.max(0, ...values), average: values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0 };
}
export function currentMonth(): string { return new Date().toISOString().slice(0, 7); }
/** Utilization shown in lists = allocation % in the current month, derived, never stored by hand. */
export function currentUtilization(allocations: EmployeeAllocation[]): number { return allocationPercent(allocations, currentMonth()); }

export function useEmployees() {
  const data = useSyncExternalStore(subscribe, () => state, () => defaults);
  const updateEmployee = (id: string, patch: Partial<Employee> | ((e: Employee) => Partial<Employee>)) =>
    save({ ...state, employees: state.employees.map((e) => e.id === id ? { ...e, ...(typeof patch === "function" ? patch(e) : patch) } : e) });
  return { ...data,
    setEmployees: (update: Employee[] | ((prev: Employee[]) => Employee[])) => save({ ...state, employees: typeof update === "function" ? update(state.employees) : update }),
    updateEmployee,
    /** Bulk-apply salary/capacity to a run of months, e.g. "9000 for the next 12 months". */
    setMonthlyPlan: (id: string, startMonth: string, months: number, plan: EmployeeMonthPlan) =>
      updateEmployee(id, (e) => ({ monthly: { ...e.monthly, ...Object.fromEntries(monthRange(startMonth, months).map((m) => [m, { ...e.monthly[m], ...plan }])) } })),
    /** Override (or clear with undefined values) a single month. */
    setMonthOverride: (id: string, month: string, plan: EmployeeMonthPlan) =>
      updateEmployee(id, (e) => ({ monthly: { ...e.monthly, [month]: { ...e.monthly[month], ...plan } } })),
    addTrip: (id: string, trip: Omit<EmployeeTrip, "id">) =>
      updateEmployee(id, (e) => ({ trips: [...e.trips, { ...trip, id: `trip-${crypto.randomUUID()}` }] })),
    /** One project trip creates a linked record on each traveler so capacity and history stay per employee. */
    addProjectTrip: (travelerIds: string[], trip: Omit<EmployeeTrip, "id" | "groupId">) => {
      const groupId = `tripgrp-${crypto.randomUUID()}`;
      travelerIds.forEach((id) => updateEmployee(id, (e) => ({ trips: [...e.trips, { ...trip, groupId, id: `trip-${crypto.randomUUID()}` }] })));
    },
    /** Editing a project trip rewrites every traveler's linked record; removed travelers lose it, new ones gain it. */
    updateTripGroup: (project: string, groupId: string, travelerIds: string[], trip: Omit<EmployeeTrip, "id" | "groupId">) =>
      state.employees.forEach((e) => {
        const has = e.trips.some((t) => (t.groupId ?? t.id) === groupId && t.project === project);
        const keep = travelerIds.includes(e.id);
        if (!has && !keep) return;
        updateEmployee(e.id, (x) => {
          const old = x.trips.find((t) => (t.groupId ?? t.id) === groupId && t.project === project);
          const rest = x.trips.filter((t) => !((t.groupId ?? t.id) === groupId && t.project === project));
          return { trips: keep ? [...rest, { ...trip, groupId, id: old?.id ?? `trip-${crypto.randomUUID()}` }] : rest };
        });
      }),
    removeTripGroup: (project: string, groupId: string) =>
      state.employees.forEach((e) => { if (e.trips.some((t) => (t.groupId ?? t.id) === groupId && t.project === project)) updateEmployee(e.id, (x) => ({ trips: x.trips.filter((t) => !((t.groupId ?? t.id) === groupId && t.project === project)) })); }),
    removeTrip: (id: string, tripId: string) =>
      updateEmployee(id, (e) => ({ trips: e.trips.filter((t) => t.id !== tripId) })),
    addLeave: (id: string, leave: Omit<EmployeeLeave, "id">) =>
      updateEmployee(id, (e) => ({ leave: [...e.leave, { ...leave, id: `leave-${crypto.randomUUID()}` }] })),
    removeLeave: (id: string, leaveId: string) =>
      updateEmployee(id, (e) => ({ leave: e.leave.filter((l) => l.id !== leaveId) })),
    addEmploymentType: (name: string, description = "") => save({ ...state, employmentTypes: [...state.employmentTypes, { id: `ET-${crypto.randomUUID()}`, name: name.trim(), description: description.trim(), active: true }] }),
    updateEmploymentType: (id: string, patch: Partial<Pick<EmploymentType, "name" | "description" | "active">>) => save({ ...state, employmentTypes: state.employmentTypes.map((t) => t.id === id ? { ...t, ...patch } : t) }),
    removeEmploymentType: (id: string) => { if (state.employees.some((e) => e.employmentTypeId === id)) return false; save({ ...state, employmentTypes: state.employmentTypes.filter((t) => t.id !== id) }); return true; },
  };
}
