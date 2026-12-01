import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmIcon } from "@/components/ui/confirm-dialog";
import { X } from "@/lib/icons";

export const Route = createFileRoute("/task-date-errors-preview")({
  head: () => ({
    meta: [
      { title: "Task date error messages — internal preview" },
      { name: "description", content: "Internal gallery of the popups that block task date changes." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Page,
});

function StaticPopup({ title, description, confirmLabel, children }: { title: string; description: ReactNode; confirmLabel: string; children?: ReactNode }) {
  return (
    <div className="relative w-full max-w-md rounded-modal border border-modal-border bg-modal-bg p-7 text-center shadow-lg">
      <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center text-muted-foreground"><X className="h-7 w-7" /></span>
      <div className="flex flex-col items-center gap-3">
        <ConfirmIcon tone="warning" />
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {children ? <div className="mt-4 text-left">{children}</div> : null}
      <div className="mt-6 flex items-center justify-center gap-3">
        <Button variant="secondary">Cancel</Button>
        <Button variant="warning">{confirmLabel}</Button>
      </div>
    </div>
  );
}

function Fake({ label }: { label: string }) {
  return <div className="flex h-9 items-center rounded-lg border border-border bg-input px-3 text-sm text-muted-foreground">{label}</div>;
}

function Case({ name, when, children }: { name: string; when: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-foreground">{name}</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{when}</p>
      </div>
      {children}
    </section>
  );
}

function Page() {
  return (
    <div className="space-y-8 p-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Project Schedule: task date error messages</h1>
        <p className="mt-1 text-sm text-muted-foreground">Internal preview. Each popup blocks the date change until the user resolves it. Names and dates are examples.</p>
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <Case name="Blocked — business trip outside new dates"
          when="When it shows: the assignee is requested only for this task (Specific task) or for a Period of time, and the new dates would move this task or its dependent tasks outside a business trip this employee travels on. The date change does not happen.">
          <StaticPopup title="Task dates can't be changed" confirmLabel="Reassign task"
            description="Changing these dates moves this task or its dependent tasks outside the business trip dates of their assigned employees. Remove these employees from their trips, or reassign the tasks, to proceed.">
            <div className="rounded-lg border border-border px-3 py-2 text-xs text-muted-foreground">Sara Al-Rashid · Requirements workshop · Riyadh trip (4–6 Apr)</div>
          </StaticPopup>
        </Case>
        <Case name="Locked — assignee inactive"
          when="When it shows: the user changes the dates of a task whose assignee is deactivated (Start / End in the table, dragging the Gantt bar, or editing in Change Plan). The date change does not happen.">
          <StaticPopup title="Task dates are locked" confirmLabel="Reassign task"
            description="This task has an inactive assignee. Activate the employee or reassign the task to proceed.">
            <div className="space-y-3"><Fake label="Reassign to…" /><Button variant="outline" className="w-full">Activate Sara Al-Rashid</Button></div>
          </StaticPopup>
        </Case>
        <Case name="Locked — assignee deleted"
          when="When it shows: same trigger when the assignee was deleted. The Activate button is hidden; only Reassign is possible.">
          <StaticPopup title="Task dates are locked" confirmLabel="Reassign task"
            description="This task's assignee Sara Al-Rashid is deleted. Reassign the task to someone else before changing its dates.">
            <Fake label="Reassign to…" />
          </StaticPopup>
        </Case>
      </div>
    </div>
  );
}
