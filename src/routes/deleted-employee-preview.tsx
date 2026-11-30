import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ChevronDown, Lock, Plus, Trash2, X } from "@/lib/icons";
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
const ACTIVE = "Sara Al-Rashid";
const DELETED = "Omar Khalil";
const READ_ONLY = "Deleted employee · read only";

/** Avatar: deleted = desaturated + small trash badge. */
function Person({ name, deleted, size = "h-8 w-8" }: { name: string; deleted?: boolean; size?: string }) {
  return (
    <span className="relative inline-flex shrink-0">
      <Avatar className={cn(size, deleted && "opacity-50 grayscale")}>
        <AvatarFallback className={cn("text-xs font-medium", deleted ? "bg-secondary text-muted-foreground" : "bg-accent-dim text-accent")}>{initials(name)}</AvatarFallback>
      </Avatar>
      {deleted && <span className="absolute -bottom-0.5 -end-0.5 grid h-4 w-4 place-items-center rounded-full border-2 border-card bg-rag-red text-white"><Trash2 size={9} /></span>}
    </span>
  );
}
const DeletedPill = () => <span className="inline-flex h-7 shrink-0 items-center rounded-full border border-rag-red/40 bg-rag-red/10 px-3 text-xs text-rag-red">Deleted</span>;
function Name({ name, deleted }: { name: string; deleted?: boolean }) {
  return <span title={deleted ? READ_ONLY : undefined} className={cn("truncate text-sm", deleted ? "text-muted-foreground" : "text-foreground underline-offset-2 hover:underline cursor-pointer")}>{name}</span>;
}

function Section({ title, note, active, deleted }: { title: string; note: string; active: ReactNode; deleted: ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div><div className="mb-2 text-xs text-muted-foreground">Active employee</div>{active}</div>
        <div><div className="mb-2 text-xs text-rag-red">Deleted employee (read only)</div>{deleted}</div>
      </div>
    </section>
  );
}

const Field = ({ label, children, locked }: { label: string; children: ReactNode; locked?: boolean }) => (
  <label className="block">
    <span className="mb-1.5 block text-xs text-muted-foreground">{label}</span>
    <div className={cn("flex h-9 items-center gap-2 rounded-lg border px-3", locked ? "cursor-not-allowed border-border bg-secondary/40" : "border-border bg-background")}>{children}</div>
    {locked && <span className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground"><Lock size={12} />This employee was deleted. The assignment is kept as a record and can't be changed.</span>}
  </label>
);

function AssigneeCell({ name, deleted }: { name: string; deleted?: boolean }) {
  return <div className="flex h-12 items-center gap-2 rounded-lg border border-border px-3"><Person name={name} deleted={deleted} size="h-7 w-7" /><Name name={name} deleted={deleted} />{deleted && <Lock size={14} className="ms-auto text-muted-foreground" />}</div>;
}
function Chip({ name, deleted }: { name: string; deleted?: boolean }) {
  return (
    <span title={deleted ? READ_ONLY : undefined} className={cn("inline-flex h-7 items-center gap-1.5 rounded-full border ps-1 pe-2 text-xs", deleted ? "border-border bg-secondary/40 text-muted-foreground" : "border-accent/40 bg-accent-dim text-foreground")}>
      <Person name={name} deleted={deleted} size="h-5 w-5" />{name}
      {deleted ? <Lock size={12} /> : <X size={12} className="cursor-pointer" />}
    </span>
  );
}
function TeamCard({ name, deleted }: { name: string; deleted?: boolean }) {
  return (
    <div className={cn("flex items-center gap-3 rounded-xl border border-border p-4", deleted && "bg-secondary/30")}>
      <Person name={name} deleted={deleted} size="h-12 w-12" />
      <div className="min-w-0 flex-1">
        <Name name={name} deleted={deleted} />
        <div className="text-xs text-muted-foreground">Backend Developer · Full time</div>
        <div className="text-[11px] text-muted-foreground">01 Oct 2026 → 30 Nov 2026</div>
      </div>
      {deleted ? <DeletedPill /> : <span className="inline-flex h-7 items-center rounded-full border border-rag-green/40 bg-rag-green/10 px-3 text-xs text-rag-green">Assigned</span>}
    </div>
  );
}
function ChecklistRow({ name, deleted }: { name: string; deleted?: boolean }) {
  return (
    <div className="flex h-12 items-center gap-3 rounded-lg border border-border px-3">
      <span className="h-4 w-4 rounded border border-border" />
      <span className="flex-1 truncate text-sm text-foreground">Sign-off on requirements</span>
      <span title={deleted ? READ_ONLY : undefined} className={cn("inline-flex h-7 items-center gap-1.5 rounded-lg border px-2 text-xs", deleted ? "cursor-not-allowed border-border bg-secondary/40 text-muted-foreground" : "border-border")}>
        <Person name={name} deleted={deleted} size="h-5 w-5" />{name}{deleted ? <Lock size={12} /> : <ChevronDown size={12} />}
      </span>
      {!deleted && <Trash2 size={14} className="text-muted-foreground" />}
    </div>
  );
}
function TravelerPopup({ deleted }: { deleted?: boolean }) {
  const list = deleted ? [ACTIVE, DELETED] : [ACTIVE, "Mei Chen"];
  return (
    <div className="w-64 rounded-xl border border-border bg-popover p-3 shadow-lg">
      <div className="mb-2 text-xs text-muted-foreground">Travelers (2)</div>
      {list.map((n) => (
        <div key={n} className="flex items-center gap-2 py-1.5"><Person name={n} deleted={n === DELETED} size="h-6 w-6" /><Name name={n} deleted={n === DELETED} />{n === DELETED && <span className="ms-auto text-[11px] text-rag-red">Deleted</span>}</div>
      ))}
    </div>
  );
}

function Page() {
  return (
    <div className="mx-auto max-w-5xl space-y-5 p-8">
      <header>
        <h1 className="text-xl font-semibold text-foreground">Deleted employee — read-only states</h1>
        <p className="mt-1 text-sm text-muted-foreground">Same layout as an active employee, with no selection, remove or edit controls. A grey avatar with a red trash badge marks the person as deleted; hover shows “{READ_ONLY}”. Names and dates here are sample data.</p>
      </header>

      <Section title="WBS / Gantt — Assignee cell" note="Name is plain text, not a profile link. Lock replaces the dropdown."
        active={<AssigneeCell name={ACTIVE} />} deleted={<AssigneeCell name={DELETED} deleted />} />

      <Section title="Task form — Assignee field" note="Field is disabled with a short reason below it. Reassigning is the only way out (Change Plan)."
        active={<Field label="Assignee"><Person name={ACTIVE} size="h-6 w-6" /><span className="flex-1 text-sm">{ACTIVE}</span><ChevronDown size={14} /></Field>}
        deleted={<Field label="Assignee" locked><Person name={DELETED} deleted size="h-6 w-6" /><span className="flex-1 text-sm text-muted-foreground">{DELETED}</span><DeletedPill /></Field>} />

      <Section title="Meeting — Attendees bar" note="Chip loses its X, so it can't be removed. Other attendees stay editable."
        active={<div className="flex flex-wrap gap-2 rounded-lg border border-border p-3"><Chip name={ACTIVE} /><Chip name="Mei Chen" /><span className="grid h-7 w-7 place-items-center rounded-full border border-border"><Plus size={14} /></span></div>}
        deleted={<div className="flex flex-wrap gap-2 rounded-lg border border-border p-3"><Chip name={ACTIVE} /><Chip name={DELETED} deleted /><span className="grid h-7 w-7 place-items-center rounded-full border border-border"><Plus size={14} /></span></div>} />

      <Section title="Trip — Travelers popup & traveler row" note="Deleted traveler stays listed with costs; the row has no remove action."
        active={<TravelerPopup />} deleted={<TravelerPopup deleted />} />

      <Section title="Project Team — Member card" note="Status pill becomes Deleted; card can't be released or edited."
        active={<TeamCard name={ACTIVE} />} deleted={<TeamCard name={DELETED} deleted />} />

      <Section title="Stage Gate — Checklist assignee" note="Assignee picker locked, row delete hidden while the deleted person is assigned."
        active={<ChecklistRow name={ACTIVE} />} deleted={<ChecklistRow name={DELETED} deleted />} />

      <Section title="Action Tracker — Owner" note="Same treatment as the WBS assignee cell."
        active={<AssigneeCell name={ACTIVE} />} deleted={<AssigneeCell name={DELETED} deleted />} />
    </div>
  );
}
