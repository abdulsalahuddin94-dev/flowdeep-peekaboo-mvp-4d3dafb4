import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, Pencil, Plus, Trash2, X } from "@/lib/icons";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/deleted-employee-preview")({
  head: () => ({
    meta: [
      { title: "Deleted employee states — internal preview" },
      { name: "description", content: "Internal gallery of how a deleted employee appears read-only across assignments." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Deleted employee states — internal preview" },
      { property: "og:description", content: "Internal gallery of deleted employee read-only states." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const initials = (n: string) => n.split(" ").map((p) => p[0]).join("").slice(0, 2);
const DELETED = "Omar Haddad";
const READ_ONLY = "Deleted employee · read only";

/** The one deleted marker used everywhere: muted name + small red trash icon, hover explains it. */
function DeletedName({ name, className }: { name: string; className?: string }) {
  return (
    <span title={READ_ONLY} className={cn("inline-flex min-w-0 items-center gap-1 text-muted-foreground", className)}>
      <span className="truncate">{name}</span>
      <Trash2 size={12} className="shrink-0 text-rag-red" />
    </span>
  );
}
function Av({ name, deleted, size }: { name: string; deleted?: boolean; size: string }) {
  return <Avatar className={cn(size, "shrink-0", deleted && "opacity-50 grayscale")}><AvatarFallback className={cn("text-xs font-medium", deleted ? "bg-secondary text-muted-foreground" : "bg-accent-dim text-accent")}>{initials(name)}</AvatarFallback></Avatar>;
}

function Section({ title, note, active, deleted }: { title: string; note: string; active: ReactNode; deleted: ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div><div className="mb-2 text-xs text-muted-foreground">Active employee</div>{active}</div>
        <div><div className="mb-2 text-xs text-rag-red">Deleted employee (read only)</div>{deleted}</div>
      </div>
    </section>
  );
}

/* WBS Assignee column — two text lines, no avatar */
function WbsColumn({ deleted }: { deleted?: boolean }) {
  const rows = [
    { name: "Sara Al-Rashid", role: "Business Analyst" },
    { name: deleted ? DELETED : "John Smith", role: deleted ? "Field Engineer" : "Business Analyst", del: !!deleted },
    { name: "Mei Chen", role: "Security Lead" },
  ];
  return (
    <div className="w-52 overflow-hidden rounded-lg border border-border">
      <div className="bg-(--table-header-bg) px-3 py-3 text-xs font-medium text-foreground">Assignee</div>
      {rows.map((r) => (
        <div key={r.name} className="flex h-14 items-center border-t border-border px-3">
          <div className="flex min-w-0 flex-col leading-tight">
            {r.del ? <DeletedName name={r.name} className="text-[11px]" /> : <span className="truncate text-[11px] text-foreground/80">{r.name}</span>}
            <span className="truncate text-[10px] text-muted-foreground">{r.role}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/* EmployeeSingleSelect trigger — same field, no chevron, not clickable */
function SelectField({ deleted, label = "Assignee" }: { deleted?: boolean; label?: string }) {
  return (
    <div>
      <span className="text-xs text-muted-foreground">{label}</span>
      <div title={deleted ? READ_ONLY : undefined} className={cn("mt-1 flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-input px-3 text-sm", deleted ? "cursor-not-allowed bg-secondary/40" : "bg-background")}>
        {deleted ? <DeletedName name={DELETED} /> : <span className="truncate text-foreground">Sara Al-Rashid</span>}
        {!deleted && <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </div>
    </div>
  );
}

/* Meeting attendees bar — chips exactly as MeetingAttendeesField */
function Chip({ name, deleted }: { name: string; deleted?: boolean }) {
  if (deleted) return <div title={READ_ONLY} className="flex h-7 items-center gap-1 rounded-full border border-border bg-secondary/40 px-3 text-xs text-muted-foreground"><span className="truncate">{name}</span><Trash2 size={12} className="text-rag-red" /></div>;
  return <div className="flex h-7 items-center gap-2 rounded-full border border-primary/50 bg-primary/15 px-3 text-xs text-primary"><span className="truncate">{name}</span><span className="grid h-5 w-5 place-items-center"><X size={12} /></span></div>;
}
function AttendeesBar({ deleted }: { deleted?: boolean }) {
  return (
    <div className="min-h-11 rounded-lg border border-dashed border-input bg-background/40 p-2">
      <div className="flex flex-wrap gap-2">
        <Chip name="Sara Al-Rashid" />
        {deleted ? <Chip name={DELETED} deleted /> : <Chip name="Mei Chen" />}
        <div className="flex h-7 items-center gap-2 rounded-full border border-rag-teal/40 bg-rag-teal/10 px-3 text-xs text-rag-teal">Khaled Nasser · Acme<span className="grid h-5 w-5 place-items-center"><X size={12} /></span></div>
      </div>
    </div>
  );
}

/* Trip travelers dialog list — row loses its link + chevron */
function TravelersList({ deleted }: { deleted?: boolean }) {
  const list = [{ n: "Sara Al-Rashid", r: "Business Analyst" }, deleted ? { n: DELETED, r: "Field Engineer", d: true } : { n: "Mei Chen", r: "Security Lead" }];
  return (
    <div className="max-w-md rounded-xl border border-border bg-popover p-5">
      <div className="text-base font-semibold text-foreground">Travelers</div>
      <div className="mb-3 text-sm text-muted-foreground">2</div>
      {list.map((v) => (
        <div key={v.n} className={cn("flex items-center gap-3 rounded-lg px-2 py-2", !v.d && "hover:bg-secondary")}>
          <Av name={v.n} deleted={v.d} size="h-9 w-9" />
          <div className="min-w-0 flex-1">
            {v.d ? <DeletedName name={v.n} className="text-sm font-medium" /> : <div className="truncate text-sm font-medium text-foreground">{v.n}</div>}
            <div className="truncate text-xs text-muted-foreground">{v.r}</div>
          </div>
          {!v.d && <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
        </div>
      ))}
    </div>
  );
}

/* Team member card — same card, no link, no "+" assign */
function TeamCard({ deleted }: { deleted?: boolean }) {
  const name = deleted ? DELETED : "Sara Al-Rashid";
  return (
    <div className="flex w-72 flex-col rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <Av name={name} deleted={deleted} size="h-12 w-12" />
        <div className="min-w-0 flex-1">
          {deleted ? <DeletedName name={name} className="font-medium" /> : <div className="truncate font-medium text-foreground">{name}</div>}
          <div className="truncate text-xs text-muted-foreground">{deleted ? "Field Engineer" : "Business Analyst"}</div>
          <div className="truncate text-[11px] text-muted-foreground">01 Oct 2026 → 30 Nov 2026</div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Full time</span>
        <span className="inline-flex h-7 items-center rounded-full border border-rag-blue/40 bg-rag-blue/10 px-2.5 text-[11px] text-rag-blue">Period of time</span>
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <span className="inline-flex h-7 items-center rounded-full border border-border px-3 text-xs text-muted-foreground">Inactive</span>
        <div className="flex h-8 items-center gap-1">
          <span className="px-2 py-1 text-xs text-muted-foreground"><span className="num-mono text-foreground">3</span> Tasks</span>
          {!deleted && <Button size="icon" variant="secondary" className="h-8 w-8" aria-label="Assign task"><Plus className="h-4 w-4" /></Button>}
        </div>
      </div>
    </div>
  );
}

/* Stage gate checklist row */
function ChecklistRow({ deleted }: { deleted?: boolean }) {
  return (
    <div className="flex h-14 items-center gap-3 rounded-lg border border-border px-4">
      <Checkbox className="shrink-0" aria-label="Sign-off on requirements" />
      <span className="min-w-0 flex-1 truncate text-sm text-foreground">Sign-off on requirements</span>
      <div className="w-[180px] shrink-0"><div title={deleted ? READ_ONLY : undefined} className={cn("flex h-9 items-center justify-between gap-2 rounded-lg border border-input px-3 text-sm", deleted ? "cursor-not-allowed bg-secondary/40" : "bg-background")}>
        {deleted ? <DeletedName name={DELETED} /> : <span className="truncate text-foreground">Sara Al-Rashid</span>}
        {!deleted && <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </div></div>
      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Edit item"><Pencil className="h-4 w-4" /></Button>
      {!deleted && <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-rag-red" aria-label="Delete item"><Trash2 className="h-4 w-4" /></Button>}
    </div>
  );
}

/* Action Tracker owner cell — plain text */
function OwnerCell({ deleted }: { deleted?: boolean }) {
  return (
    <div className="w-52 overflow-hidden rounded-lg border border-border">
      <div className="bg-(--table-header-bg) px-3 py-3 text-xs font-medium text-foreground">Owner</div>
      <div className="flex h-12 items-center border-t border-border px-3 text-sm">{deleted ? <DeletedName name={DELETED} /> : <span className="text-foreground">Sara Al-Rashid</span>}</div>
    </div>
  );
}

function Page() {
  return (
    <div className="mx-auto max-w-5xl space-y-5 p-8">
      <header>
        <h1 className="text-xl font-semibold text-foreground">Deleted employee — read-only states</h1>
        <p className="mt-1 text-sm text-muted-foreground">Each place keeps its real layout. A deleted person shows a greyed name with a small red trash icon (hover: “{READ_ONLY}”), and loses every select, remove, link and assign control. Names and dates are sample data.</p>
      </header>
      <Section title="WBS — Assignee column" note="Same two-line cell (name, role). Clicking it doesn't open the assignee picker." active={<WbsColumn />} deleted={<WbsColumn deleted />} />
      <Section title="Task form — Assignee field" note="Same field, no chevron, can't be opened. Reassigning is the only way to change it." active={<SelectField />} deleted={<SelectField deleted />} />
      <Section title="Meeting — Attendees bar" note="The deleted chip has no X and turns grey; other chips stay removable." active={<AttendeesBar />} deleted={<AttendeesBar deleted />} />
      <Section title="Trip — Travelers popup" note="Row stays, without the link and chevron. Costs still count." active={<TravelersList />} deleted={<TravelersList deleted />} />
      <Section title="Project Team — Member card" note="Card doesn't open the profile, and the “+” assign button is hidden." active={<TeamCard />} deleted={<TeamCard deleted />} />
      <Section title="Stage Gate — Checklist assignee" note="Assignee picker locked; row delete hidden while the deleted person is assigned." active={<ChecklistRow />} deleted={<ChecklistRow deleted />} />
      <Section title="Action Tracker — Owner cell" note="Plain text cell, same marker." active={<OwnerCell />} deleted={<OwnerCell deleted />} />
    </div>
  );
}
