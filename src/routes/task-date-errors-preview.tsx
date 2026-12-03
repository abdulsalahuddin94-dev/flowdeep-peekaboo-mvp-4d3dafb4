import { createFileRoute } from "@tanstack/react-router";
import { ConfirmIcon } from "@/components/ui/confirm-dialog";
import { Info, X } from "@/lib/icons";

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

interface IssueItem {
  task: string;
  detail: string;
  dependent?: boolean;
}

interface IssueGroup {
  title: string;
  action: string;
  items: IssueItem[];
}

const TRIP_GROUP: IssueGroup = {
  title: "Business trip outside new dates",
  action: "Remove these employees from their trips or reassign the tasks.",
  items: [{ task: "Requirements workshop", detail: "Sara Al-Rashid · Riyadh trip (4–6 Apr)" }],
};

const TRIP_MULTI_GROUP: IssueGroup = {
  title: "Business trip outside new dates",
  action: "Remove these employees from their trips or reassign the tasks.",
  items: [
    { task: "Requirements workshop", detail: "Sara Al-Rashid · Riyadh trip (4–6 Apr)" },
    { task: "Client sign-off", detail: "Nadia Mansour · Dubai trip (9–11 Apr)", dependent: true },
  ],
};

const INACTIVE_GROUP: IssueGroup = {
  title: "Inactive assignee",
  action: "Activate the employee or reassign the task.",
  items: [{ task: "API integration", detail: "Omar Khaled", dependent: true }],
};

const DELETED_GROUP: IssueGroup = {
  title: "Deleted assignee",
  action: "Reassign the task to an active employee.",
  items: [{ task: "QA handoff", detail: "Mona Adel", dependent: true }],
};

function UnifiedErrorPopup({ groups }: { groups: IssueGroup[] }) {
  return (
    <div className="relative w-full max-w-md rounded-modal border border-modal-border bg-modal-bg p-7 text-center shadow-lg">
      <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center text-muted-foreground">
        <X className="h-6 w-6" />
      </span>
      <div className="flex flex-col items-center gap-3">
        <ConfirmIcon tone="danger" icon={Info} />
        <h3 className="text-lg font-semibold text-foreground">Task dates can&apos;t be changed</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Resolve the following before changing these dates:
        </p>
      </div>
      <div className="mt-5 max-h-72 space-y-3 overflow-y-auto pr-1 text-left">
        {groups.map((group) => (
          <div key={group.title} className="rounded-lg border border-border bg-card p-3">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="text-xs font-semibold text-foreground">{group.title}</h4>
              {group.items.length > 1 ? (
                <span className="text-xs text-muted-foreground">{group.items.length} tasks</span>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">{group.action}</p>
            <ul className="mt-2.5 divide-y divide-[var(--table-row-separator)] border-t border-[var(--table-row-separator)]">
              {group.items.map((item) => (
                <li key={`${item.task}-${item.detail}`} className="py-2 first:pt-2 last:pb-0">
                  <div className="text-xs font-medium text-foreground">
                    <span className="font-normal text-muted-foreground">Task: </span>
                    {item.task}
                    {item.dependent ? (
                      <span className="ml-1.5 font-normal text-muted-foreground">· dependent</span>
                    ) : null}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{item.detail}</div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function Case({ name, when, groups }: { name: string; when: string; groups: IssueGroup[] }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-foreground">{name}</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{when}</p>
      </div>
      <UnifiedErrorPopup groups={groups} />
    </section>
  );
}

function GenericErrorPopup({ body }: { body: string }) {
  return (
    <div className="relative w-full max-w-md rounded-modal border border-modal-border bg-modal-bg p-7 text-center shadow-lg">
      <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center text-muted-foreground">
        <X className="h-6 w-6" />
      </span>
      <div className="flex flex-col items-center gap-3">
        <ConfirmIcon tone="danger" icon={Info} />
        <h3 className="text-lg font-semibold text-foreground">Task dates can&apos;t be changed</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}

function Page() {
  return (
    <div className="space-y-10 p-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Project Schedule: task date error popup (unified)</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Internal preview. One popup template handles 1, 2, or all 3 blocking reasons on the edited task and its dependent tasks, plus a generic variant with no per-issue details. Names and dates are examples.
        </p>
      </div>
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-muted-foreground">Single issue (1 group shown)</h2>
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-3">
          <Case
            name="Case 1 — Business trip outside new dates"
            when="Assignee is requested for this task or a period of time, and new dates fall outside their business trip."
            groups={[TRIP_GROUP]}
          />
          <Case
            name="Case 2 — Inactive assignee"
            when="The edited task or a dependent task has a deactivated assignee."
            groups={[{ ...INACTIVE_GROUP, items: [{ task: "Requirements workshop", detail: "Sara Al-Rashid" }] }]}
          />
          <Case
            name="Case 3 — Deleted assignee"
            when="The edited task or a dependent task has a deleted assignee (only reassign is possible)."
            groups={[{ ...DELETED_GROUP, items: [{ task: "Requirements workshop", detail: "Sara Al-Rashid" }] }]}
          />
        </div>
      </div>
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-muted-foreground">Combined issues across dependent tasks (2 or 3 groups shown)</h2>
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
          <Case
            name="Case 4a — Two issues combined"
            when="Changing one task triggers a business trip conflict on the edited task and hits an inactive assignee on a dependent task."
            groups={[TRIP_GROUP, INACTIVE_GROUP]}
          />
          <Case
            name="Case 4b — All three issues combined (scrollable)"
            when="Changing one task triggers trip conflicts, an inactive assignee, and a deleted assignee across affected tasks. The list scrolls inside a fixed height."
            groups={[TRIP_MULTI_GROUP, INACTIVE_GROUP, DELETED_GROUP]}
          />
        </div>
      </div>
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-muted-foreground">Generic variant (no per-issue details)</h2>
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
          <section className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">Case 5 — Generic message</h2>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Same block, one short message. Does not claim all problems are present and does not list tasks or employees; works whether one, two, or three reasons apply.
              </p>
            </div>
            <GenericErrorPopup body="Changing these dates may move this task or its dependent tasks outside their assigned employees' business trip dates, or conflict with inactive or deleted assignees. Please update the trips or reassign the employees to proceed." />
          </section>
        </div>
      </div>
    </div>
  );
}
