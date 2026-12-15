// ============= Full file contents =============

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { PartyPopper, Umbrella, X } from "@/lib/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { isCalendarWeekend, shouldShowProjectWork } from "@/lib/calendar-weekend";

/** One dated piece of work for the employee: a task inside a project milestone. */
export type WorkEntry = { project: string; milestone: string; task: string; from: string; until: string };
/** Meetings and trips the employee takes part in, shown as labelled chips per day. */
export type CalendarEvent = { id: string; kind: "meeting" | "trip"; label: string; from: string; until: string; time?: string };
export type CalendarLeave = { from: string; until: string; label: string };
/** Allocation span — supplies each project's share shown next to its name. */
export type WorkAllocation = { project: string; percent: number; from: string; until: string };
/** Per-month figures the yearly cards render (structurally matches employeeMonth's return). */
export type MonthStats = { effectiveUtilization: number; allocatedHours: number; availableCapacity: number; absentDays: number; allocations: { project: string; percent: number }[] };

const chipColors = ["bg-accent/40 text-foreground", "bg-rag-blue/40 text-foreground", "bg-rag-green/40 text-foreground", "bg-rag-amber/40 text-foreground", "bg-accent-secondary/40 text-foreground"];
const barColors = ["bg-accent", "bg-rag-blue", "bg-rag-green", "bg-rag-amber", "bg-accent-secondary"];

const L = {
  en: { monthly: "Monthly", yearly: "Yearly", title: "Work calendar", today: "Today", leave: "Leave", meeting: "Meeting", trip: "Trip", holiday: "Holiday", weekend: "Weekend", milestone: "Milestone", task: "Task", project: "Project", empty: "No project work in this period", more: "more", absenceDays: "absence days" },
  ar: { monthly: "شهري", yearly: "سنوي", title: "تقويم العمل", today: "اليوم", leave: "إجازة", meeting: "اجتماع", trip: "رحلة", holiday: "عطلة رسمية", weekend: "عطلة نهاية الأسبوع", milestone: "المرحلة", task: "المهمة", project: "المشروع", empty: "لا يوجد عمل على المشاريع في هذه الفترة", more: "أخرى", absenceDays: "أيام غياب" },
};
const l = L.en;
const weekDays = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const eventColor = { meeting: "bg-rag-blue/20 text-foreground", trip: "bg-rag-amber/20 text-foreground" } as const;
const eventsOn = (events: CalendarEvent[], date: string) => events.filter((e) => e.from <= date && date <= e.until);

function EventChips({ events }: { events: CalendarEvent[] }) {
  return <>{events.map((e) => <Tooltip key={e.id}><TooltipTrigger asChild><div className={cn("cursor-default truncate rounded-full px-2 py-0.5 text-center text-xs", eventColor[e.kind])}>{e.label}</div></TooltipTrigger><TooltipContent>{l[e.kind]}: {e.label}</TooltipContent></Tooltip>)}</>;
}

function Detail({ items }: { items: WorkEntry[] }) {
  return <div className="w-64 space-y-2 whitespace-normal text-start">
    {items.map((e, i) => <div key={i} className="space-y-0.5">
      <div className="font-semibold">{e.project}</div>
      <div><span className="opacity-70">{l.milestone}: </span>{e.milestone}</div>
      <div><span className="opacity-70">{l.task}: </span>{e.task}</div>
    </div>)}
  </div>;
}

/**
 * Period controls (title, Monthly/Yearly, month/year stepper) live in the page's fixed slot above this
 * section rather than here, so the date navigator never moves between tabs.
 */
export function EmployeeWorkCalendar({ workingDays = [0, 1, 2, 3, 4], holidays = [], events = [], entries, leave, allocations, view, month, year, monthStats }: { workingDays?: number[]; holidays?: { date: string; label: string }[]; events?: CalendarEvent[]; entries: WorkEntry[]; leave: CalendarLeave[]; allocations: WorkAllocation[]; view: "monthly" | "yearly"; month: number; year: string; monthStats: (month: string) => MonthStats }) {
  const [today, setToday] = useState("");
  useEffect(() => { setToday(iso(new Date())); }, []);
  const projects = useMemo(() => Array.from(new Set(entries.map((e) => e.project))), [entries]);
  const color = (p: string) => chipColors[Math.max(0, projects.indexOf(p)) % chipColors.length];
  const barColor = (p: string) => barColors[Math.max(0, projects.indexOf(p)) % barColors.length];
  const y = Number(year);
  const periodKey = view === "yearly" ? year : `${y}-${String(month + 1).padStart(2, "0")}`;
  // The share shown beside a project name must match the period currently on screen.
  const percentOf = (p: string) => allocations
    .filter((a) => a.project === p && (view === "yearly" ? a.from.slice(0, 4) <= year && a.until.slice(0, 4) >= year : a.from <= periodKey && a.until >= periodKey))
    .reduce((sum, a) => sum + a.percent, 0);

  const byProject = (list: WorkEntry[]) => projects.map((p) => ({ project: p, items: list.filter((e) => e.project === p) })).filter((g) => g.items.length);

  return <section className="min-w-0 space-y-4">
    {<div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
      {view === "monthly" && projects.map((p) => { const pct = percentOf(p); return <span key={p} className="inline-flex items-center gap-2"><span className={cn("h-3 w-3 rounded-full", color(p).split(" ")[0])} />{p}{pct > 0 && <span className="num-mono font-semibold text-foreground">{pct}%</span>}</span>; })}
      <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-accent" />{l.today}</span>
      <span className="inline-flex items-center gap-2"><Umbrella className="h-4 w-4 text-rag-rose" />{l.leave}</span>
      <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-rag-blue/40" />{l.meeting}</span>
      <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-rag-amber/40" />{l.trip}</span>
      <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-border bg-muted" />{l.weekend}</span>
      <span className="inline-flex items-center gap-2"><PartyPopper className="h-4 w-4 text-rag-green" />{l.holiday}</span>
    </div>}
    <TooltipProvider delayDuration={100}>
      {view === "monthly" ? <MonthGrid today={today} workingDays={workingDays} holidays={holidays} events={events} y={y} month={month} entries={entries} leave={leave} color={color} byProject={byProject} /> : <YearGrid today={today} workingDays={workingDays} leave={leave} holidays={holidays} events={events} y={y} entries={entries} projects={projects} barColor={barColor} monthStats={monthStats} />}
    </TooltipProvider>
  </section>;
}

function MonthGrid({ today, workingDays, holidays, events, y, month, entries, leave, color, byProject }: { today: string; workingDays: number[]; holidays: { date: string; label: string }[]; events: CalendarEvent[]; y: number; month: number; entries: WorkEntry[]; leave: CalendarLeave[]; color: (p: string) => string; byProject: (l: WorkEntry[]) => { project: string; items: WorkEntry[] }[] }) {
  const first = new Date(y, month, 1); const days = new Date(y, month + 1, 0).getDate();
  const offset = (first.getDay() + 1) % 7; // week starts Saturday
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return <div className="rounded-xl border border-border bg-card p-4">
    <div className="grid grid-cols-7 pb-2 text-sm text-muted-foreground">{weekDays.map((d, i) => <div key={d} className={cn("px-2", !workingDays.includes((i + 6) % 7) && "text-muted-foreground/60")}>{d}</div>)}</div>
    <div className="grid grid-cols-7 border-s border-t border-border">
      {cells.map((d, i) => {
        if (!d) return <div key={i} className="min-h-24 border-b border-e border-border" />;
        const date = iso(new Date(y, month, d));
        const holiday = holidays.find((h) => h.date === date);
        const off = leave.find((v) => v.from <= date && date <= (v.until || v.from));
        const weekend = isCalendarWeekend(date, workingDays);
        const groups = holiday || off || !shouldShowProjectWork(date, workingDays) ? [] : byProject(entries.filter((e) => e.from <= date && date <= e.until));
        const isToday = date === today;
        return <div key={i} data-date={date} data-weekend={weekend ? "true" : undefined} aria-label={weekend ? `${date} — ${l.weekend}` : date} aria-current={isToday ? "date" : undefined} className={cn("min-w-0 min-h-24 space-y-1.5 border-b border-e border-border p-2", weekend && "bg-muted/25", isToday && "bg-muted/30")}>
          <div className="flex h-8 items-center justify-between gap-1"><span className={cn("inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-semibold", weekend && !isToday && "text-muted-foreground/60", isToday && "bg-accent text-accent-foreground")}>{d}</span>{isToday ? <span className="text-xs font-medium text-accent">{l.today}</span> : weekend ? <span className="hidden text-[10px] font-medium text-muted-foreground/70 2xl:inline">{l.weekend}</span> : null}</div>
          <DayItems date={date} d={d} isToday={isToday} holiday={holiday} off={off} events={eventsOn(events, date)} groups={groups} color={color} />
        </div>;
      })}
    </div>
  </div>;
}

const MAX_VISIBLE = 3;
const dotColor = { meeting: "bg-rag-blue", trip: "bg-rag-amber" } as const;
const fmtTime = (t?: string) => {
  if (!t) return "";
  const [h = 0, m = 0] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
};

/** Caps each day at MAX_VISIBLE items so busy days keep the grid even; the rest open in a Google-style day popover. */
function DayItems({ date, d, isToday, holiday, off, events, groups, color }: { date: string; d: number; isToday: boolean; holiday?: { date: string; label: string }; off?: CalendarLeave; events: CalendarEvent[]; groups: { project: string; items: WorkEntry[] }[]; color: (p: string) => string }) {
  const [open, setOpen] = useState(false);
  const trips = events.filter((e) => e.kind === "trip");
  const meetings = events.filter((e) => e.kind === "meeting").sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));
  const chips: { key: string; node: ReactNode; row: ReactNode }[] = [
    ...(off ? [{ key: "leave", node: <Tooltip><TooltipTrigger asChild><div className="flex min-h-7 items-center gap-1.5 rounded-full border border-dashed border-rag-rose/50 bg-rag-rose/10 px-2 py-1 text-xs text-rag-rose"><Umbrella className="h-4 w-4 shrink-0" /><span className="min-w-0 truncate">{off.label}</span></div></TooltipTrigger><TooltipContent>{off.label}</TooltipContent></Tooltip>, row: <><Umbrella className="h-4 w-4 shrink-0 text-rag-rose" /><span className="truncate">{off.label}</span></> }] : []),
    ...trips.map((e) => ({ key: e.id, node: <EventChips events={[e]} />, row: <><span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", dotColor.trip)} /><span className="truncate">{e.label}</span></> })),
    ...meetings.map((e) => ({ key: e.id, node: <EventChips events={[e]} />, row: <><span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", dotColor.meeting)} />{e.time && <span className="num-mono shrink-0 text-muted-foreground">{fmtTime(e.time)}</span>}<span className="truncate font-medium">{e.label}</span></> })),
    ...groups.map((g) => ({ key: g.project, node: <Tooltip><TooltipTrigger asChild><div className={cn("cursor-default truncate rounded-md px-2 py-1 text-center text-xs font-medium", color(g.project))}>{g.project}</div></TooltipTrigger><TooltipContent><Detail items={g.items} /></TooltipContent></Tooltip>, row: <Tooltip><TooltipTrigger asChild><span className="flex min-w-0 flex-1 cursor-default items-center gap-2"><span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", color(g.project).split(" ")[0])} /><span className="truncate">{g.project}</span></span></TooltipTrigger><TooltipContent side="right"><Detail items={g.items} /></TooltipContent></Tooltip> })),
  ];
  const holidayChip = holiday && <Tooltip><TooltipTrigger asChild><div className="flex min-h-7 items-center gap-1.5 rounded-full border border-rag-green/30 bg-rag-green/10 px-2 py-1 text-xs text-rag-green"><PartyPopper className="h-4 w-4 shrink-0" /><span className="min-w-0 truncate">{l.holiday}</span></div></TooltipTrigger><TooltipContent>{l.holiday}: {holiday.label}</TooltipContent></Tooltip>;
  const room = MAX_VISIBLE - (holiday ? 1 : 0);
  const overflow = chips.length > room;
  const visible = overflow ? chips.slice(0, room - 1) : chips;
  const hidden = chips.length - visible.length;
  const weekday = new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { weekday: "short" });
  return <>
    {holidayChip}
    {visible.map((c) => <div key={c.key}>{c.node}</div>)}
    {overflow && <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><button type="button" className="w-full rounded-md px-2 py-0.5 text-start text-xs font-medium text-muted-foreground hover:bg-muted/40 hover:text-foreground">+{hidden} {l.more}</button></PopoverTrigger>
      <PopoverContent align="center" side="top" className="w-72 rounded-2xl p-4">
        <div className="relative flex flex-col items-center gap-1 pb-3">
          <span className="text-xs font-medium text-muted-foreground">{weekday}</span>
          <span className={cn("inline-flex h-11 w-11 items-center justify-center rounded-full text-lg font-semibold", isToday ? "bg-accent text-accent-foreground" : "bg-muted")}>{d}</span>
          <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="absolute end-0 top-0 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>
        {holiday && <div className="mb-2 inline-flex h-7 items-center gap-1.5 rounded-full bg-rag-green/10 px-3 text-xs text-rag-green"><PartyPopper className="h-4 w-4" />{holiday.label}</div>}
        <div className="max-h-72 space-y-1 overflow-y-auto">
          {chips.map((c) => <div key={c.key} className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/40">{c.row}</div>)}
        </div>
      </PopoverContent>
    </Popover>}
  </>;
}

function YearGrid({ today, workingDays, leave, holidays, events, y, entries, projects, barColor, monthStats }: { today: string; workingDays: number[]; leave: CalendarLeave[]; holidays: { date: string; label: string }[]; events: CalendarEvent[]; y: number; entries: WorkEntry[]; projects: string[]; barColor: (p: string) => string; monthStats: (month: string) => MonthStats }) {
  const hasWork = [...entries, ...events].some((e) => e.from <= `${y}-12-31` && e.until >= `${y}-01-01`);
  if (!hasWork) return <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">{l.empty}</div>;
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {Array.from({ length: 12 }, (_, m) => {
      const stats = monthStats(`${y}-${String(m + 1).padStart(2, "0")}`);
      const over = stats.effectiveUtilization > 100;
      const shares = projects.map((p) => ({ project: p, percent: stats.allocations.filter((a) => a.project === p).reduce((sum, a) => sum + a.percent, 0) })).filter((s) => s.percent > 0);
      const scale = Math.max(100, shares.reduce((sum, s) => sum + s.percent, 0));
      return <div key={m} className={cn("space-y-3 rounded-xl border bg-card p-4", over ? "border-rag-red/50" : "border-border")}>
        <div className="flex items-center justify-between">
          <span className="font-medium">{new Date(y, m, 1).toLocaleDateString("en-US", { month: "long" })}</span>
          <span className={cn("num-mono font-semibold", over && "text-rag-red")}>{stats.effectiveUtilization}%</span>
        </div>
        <div className="flex h-1.5 overflow-hidden rounded-full bg-muted">
          {shares.map((s) => <div key={s.project} className={barColor(s.project)} style={{ width: `${s.percent / scale * 100}%` }} />)}
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="num-mono">{stats.allocatedHours.toFixed(1)}h / {stats.availableCapacity}h</span>
          {stats.absentDays > 0 && <span className="num-mono">{stats.absentDays}d {l.absenceDays}</span>}
        </div>
        <MiniMonth today={today} workingDays={workingDays} leave={leave} y={y} m={m} holidays={holidays} events={events} />
        {shares.length > 0 && <div className="space-y-2 border-t border-border pt-3">
          {shares.map((s) => <div key={s.project} className="flex items-center justify-between gap-2 text-sm">
            <span className="inline-flex min-w-0 items-center gap-2"><span className={cn("h-2 w-2 shrink-0 rounded-full", barColor(s.project))} /><span className="truncate">{s.project}</span></span>
            <span className="num-mono text-muted-foreground">{s.percent}%</span>
          </div>)}
        </div>}
      </div>;
    })}
  </div>;
}

/** Keep absence markers separate from the current-day highlight in both views. */
function MiniMonth({ today, workingDays, leave, y, m, holidays, events }: { today: string; workingDays: number[]; leave: CalendarLeave[]; y: number; m: number; holidays: { date: string; label: string }[]; events: CalendarEvent[] }) {
  const days = new Date(y, m + 1, 0).getDate(); const offset = (new Date(y, m, 1).getDay() + 1) % 7;
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  return <div className="grid grid-cols-7 gap-0.5 text-center text-[10px]">
    {cells.map((d, i) => {
      if (!d) return <div key={i} />;
      const date = iso(new Date(y, m, d)); const holiday = holidays.find((h) => h.date === date); const ev = eventsOn(events, date);
      const off = leave.find((v) => v.from <= date && date <= v.until);
      const isToday = date === today;
      const weekend = isCalendarWeekend(date, workingDays);
      const cell = <div data-date={date} data-weekend={weekend ? "true" : undefined} aria-label={weekend ? `${date} — ${l.weekend}` : date} aria-current={isToday ? "date" : undefined} className={cn("flex h-9 flex-col items-center justify-center gap-0.5 rounded-md num-mono text-muted-foreground", weekend && "bg-muted/30 text-muted-foreground/60", isToday && "bg-muted/30 ring-1 ring-accent text-accent")}>
        <span>{d}</span>
        {(holiday || off) && <span className="flex gap-0.5">{holiday && <PartyPopper className="h-3 w-3 text-rag-green" />}{off && <Umbrella className="h-3 w-3 text-rag-rose" />}</span>}
        {ev.length > 0 && <span className="flex gap-0.5">{Array.from(new Set(ev.map((e) => e.kind))).map((k) => <span key={k} className={cn("h-1 w-1 rounded-full", k === "meeting" ? "bg-rag-blue" : "bg-rag-amber")} />)}</span>}
      </div>;
      if (!weekend && !holiday && !off && !ev.length && !isToday) return <div key={i}>{cell}</div>;
      return <Tooltip key={i}><TooltipTrigger asChild>{cell}</TooltipTrigger><TooltipContent><div className="space-y-0.5">{isToday && <div>{l.today}</div>}{weekend && <div>{l.weekend}</div>}{holiday && <div>{l.holiday}: {holiday.label}</div>}{off && <div>{off.label}</div>}{ev.map((e) => <div key={e.id}>{l[e.kind]}: {e.label}</div>)}</div></TooltipContent></Tooltip>;
    })}
  </div>;
}
