# Project architecture rules

- Keep Cash Flow Forecast project-type selection chart-local and combine it with overview filters; an empty selection means All and must include every type.
- Derive cash-flow year bounds and monthly/yearly buckets from filtered event dates; carry cumulative net across years before selecting the displayed month's year.
- Project Overview cash flow uses the project's current cost/revenue plan and milestone-linked dates, with navigation bounded by the project start/end years; pad empty timeline years and preserve cumulative cash from earlier events.
- Keep Financials overview empty states inside each chart's data area using the shared EmptyRegion card variant; preserve chart headings, controls and overview filters in empty preview.

- Keep schedule health derived from item dates and progress, not manually stored, so WBS and Gantt always agree.
- Keep schedule column auto-fit measurements aligned with rendered cell content and adapt widths to the table viewport; this preserves readable compact layouts and existing detail navigation.
- Navigate linked-action counts through the project route's tab and actionRef search parameters, with a removable Action Tracker filter, so project and portfolio registers share the same destination.
- Meeting type options come from the Organization lookup store, persisted like other local master data; renames propagate to meeting records and unavailable types remain readable on existing meetings.
- Meeting attendee fields share one composer for create/edit: Type picks Internal (single employee pick) or External (free-text name and organization), the add "+" is always present on the row, and a persistent bar below lists every added attendee; switching type never drops the other group.
- Route project approvals (milestone gates and change requests) to the un-nested approval review page; keep calendar approvals in the drawer because they are organization-wide rather than project-plan reviews.

- Basic-info edits made during Change Plan are diffed against a snapshot taken on entry and sent with the change request under the "Info · " label prefix, so approvals cover the whole plan change.
- Reuse ProjectFormPage in an embedded mode for Change Plan basic info; persist valid edits into the existing draft and keep the form mounted across tabs so the standalone editor and plan editor share fields without duplicate save flows.
- Reuse PlanChangesTable for baseline submission and approval review changes so both show the same Item/Field/Before/After presentation and date formatting; the Item type column belongs to the schedule section only, so item kind stays opt-in per section.
- Approval Current financial tables reuse the project CostBreakdownTable and RevenuePlanTable in explicit read-only mode; expansion stays available while all bookkeeping and plan mutations are hidden.

- Keep employees and employment-type lookups in one persisted browser store with stable IDs, so list/detail navigation and lookup renames retain identity. Employee assignments stay read-only on the profile; allocations retain their project, period and task for monthly salary attribution.
- Upgrade persisted demo examples with a one-time version marker and stable record IDs, never by resetting the employee store; preserve user edits and later deletions.
- Employees filters reuse PageToolbar multi-groups with opt-in search and All-row visibility, so short searchable lists match the employee design without changing other modules.
- Employment-type project filters derive membership from linked employees' projects and allocations; keep total employee counts independent of list filters so the employee popup stays consistent.
- Request Period display uses actual start/end dates, not hour thresholds; only timed values or explicit recorded hours supply duration, so date-only records never invent work hours or calendar end dates.
- Preserve precise request display dates separately from staffing buckets; reuse RequestPeriod in request lists, details, fulfilment and employee task references so display improvements cannot alter monthly allocation calculations.
- Salary and capacity are monthly values: the employee store keeps per-month overrides keyed by YYYY-MM over base salary/capacity, edited from the profile (bulk plan + single-month override), never collected at employee creation. Leave and business-trip/training days prorate the month's available capacity over 22 working days, and over-utilization is derived from assigned hours vs available capacity.

- Employee detail navigation and panels share one Tabs root so selection and accessibility stay synchronized; keep layout changes independent of employee financial calculations.
- Employee Salary uses a hydrated current-month default and month stepping tied to the existing employeeMonth calculation; keep its yearly table synchronized to the selected month's year so navigation and overrides agree.
- Standalone record pages share RecordPageHeader for contextual list back links or project breadcrumbs and shared form CTA labels; retain full-width DS02 form surfaces so field contrast stays consistent without narrow popup-style width caps.
- Project record breadcrumbs include a section link carrying the project tab and riskTab selection; this returns users to the correct register rather than the project overview.
- Reuse the action creation form in ActionAddDialog for toolbar and linked-record quick adds; keep Action details standalone to avoid stacked edit/update dialogs.

- Tailwind v4 arbitrary custom properties must be written `w-[var(--x)]` or `w-(--x)`; the legacy `w-[--x]` form compiles to nothing and silently drops the style (this is what made a popover ignore its trigger width).

- Project Team membership is derived from fulfilled resource requests (team or task scope), not stored separately, so Resources fulfilment and the Team tab never drift.
- Team cards use RequestPeriod's opt-in compact display with precise request timestamps and recorded hours, separate from day-only allocation windows, so compact dates never change staffing calculations.
- Stage gates: ordered unlock, Save-committed draft, view-only in Change Plan; full page via `stageGates` search param beside the hidden detail tree (it calls hooks inline).
