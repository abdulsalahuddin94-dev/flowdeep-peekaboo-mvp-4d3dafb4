## 2026-12-30 — Edit capacity & allocation: hours/day and working days
- Editing one month in Capacity & allocation now starts with Capacity (hours/day) and Working days in month, filled from that month's plan.
- A month set with an organization calendar shows "Follows organization calendar: <name>" and the calendar's values. Changing either field overrides the calendar for that month: the name disappears and the month is saved as fixed (calendarId cleared). Capacity / month = hours/day x working days. Bulk edit is unchanged.

## 2026-12-30 — Cost allocation approval demo data
- 12 demo rows: 5 Pending, 3 Approved, 4 Declined, each Declined row with a realistic reason; mix of resource requests and direct allocations. Demo rows missing from saved data are added on load, so existing browsers see them too.

## 2026-12-30 — Bulk edit grouped by projects
- The bulk edit popup groups the selected months by the projects they run (e.g. "Jan, Apr, May · 1 project", "Jun, Jul, Aug · 4 projects"); each group has its own slider, fields and total, with one Save. Months without projects are listed as skipped. A project keeps the same color in every group.

## 2026-12-30 — Cost allocation approval: confirm, decline reason, detail drawer
- Approve asks for confirmation (ConfirmDialog, success tone) with the employee, project, % and amount.
- Decline opens a popup like Requests with a required Reason; the reason is stored (`declineReason`) and shown in the drawer.
- Clicking a row opens a side drawer like Requests: Cost allocation (project, period, %, monthly amount, amount), Source (request or direct allocation, submitted by / on), Outcome (pending note, approved on, or declined on + reason), with Approve / Decline at the bottom while pending.

## 2026-12-30 — One date format everywhere: 28 Dec, 2026
- `formatPeriodValue` (date-format.ts) turns ISO values into `28 Dec, 2026`, months into `Dec, 2026`, date-times into `28 Dec, 2026 09:30`.
- RequestPeriod formats by default (rows and tooltips), compact periods use the same format, and skill demand windows, the project form timeline, activity log changes, baseline compare values, contract end and closure dates follow it. A scan of every page and tab found no raw ISO dates left.

## 2026-12-30 — Simple capacity popup, bulk edit of months
- Edit capacity & allocation (per month) now shows only Projects & allocation (split slider, compact fields, total), the same popup as Edit cost allocation (`EditMonthSharesDialog`, kind capacity / cost). Set capacity keeps the full plan dialog for hours.
- Bulk edit: month checkboxes (plus select all) in the Capacity and Cost allocation tables; "Bulk edit" opens the same popup and applies the shares to every selected month. A project that doesn't run in a month is skipped there.

## 2026-12-30 — Cost allocation approval, cost no longer linked to capacity
- New Resources sub-module "Cost allocation approval" (sidebar + `?tab=cost-approvals`): Employee name, Project, Period, Percentage, Amount (salary x % x months), Submitted On, Status (Pending / Approved / Declined) with approve / decline on hover and Status / Project filters. Demo rows seed each status.
- Fulfilling a request (and Add allocation) places capacity at once but cost at 0, and sends the cost share for approval. Approve writes it onto the placement (blocked if the cost peak would pass 100%); Decline leaves 0.
- Linked / Custom removed: cost takes the capacity value once, then stays independent (editing capacity never moves cost; the relink button and pills are gone).

## 2026-12-30 — 16px margin under the employee year picker
- The year/month picker row on the employee profile now sits 16px above the tab content instead of 28px.
- Spacing moved from the shared Tabs stack onto each row: the tab list keeps its 28px gap to the picker, and tabs without a picker keep their original 28px gap to the content.

## 2026-12-30 — Resources heatmap underline tabs
- Match Organization Roles & Skills with two natural-width underline tabs: Tasks heatmap and Capacity heatmap. Remove the filled segmented container; preserve heatmap modes, filters and pagination.

## 2026-12-30 — Capacity & allocation reference layout
- Place the Capacity/Utilization segmented switch and year navigator in one row, with the year on the right; remove the separate year row on this tab only.
- Keep the Capacity heading and Set capacity action beneath the switch, preserving monthly columns, calculations, date navigation and hover Edit actions. Stack controls on narrow screens.

## 2026-12-29 — Compact share fields under the split slider
- Edit cost allocation and Edit capacity & allocation show small side-by-side % fields (three per row, project color dot, cost amount under each) instead of full-width inputs; the slider legend now shows only the unallocated rest.

## 2026-12-29 — Capacity and cost set together, split sliders
- Add allocation and Fulfill resource request ask Capacity (%) and Cost (%) together (no more radio). Cost starts linked to capacity; it can be 0 or different from the start. Each total is capped at 100% per month on its own.
- Allocations keep their own cost share (`costPercent`); cost without capacity is stored as a salary share only.
- Edit cost allocation and Edit capacity & allocation have a colored split slider: dragging a handle moves share between neighbouring projects (or the unallocated rest).

## 2026-12-29 — Hover row actions aligned with DS02
- Employee monthly capacity and salary Edit actions use the shared circular row-action style and appear on row hover or keyboard focus.
- Project Trips Edit/Delete actions appear on row hover or keyboard focus; preserve lavender Edit and red Delete outlines. Actions remain visible on touch devices.

## 2026-12-29 — Add overtime moved into the search and filter row
- Employee Overtime tab: the Add overtime button now sits in the toolbar row beside the search field and the Filter button, at the right end. The tab heading keeps its title only.
- With no overtime records yet, the empty state carries the Add overtime action so a record can still be created.

## 2026-12-29 — Cost allocation, Capacity & allocation, project Overtime, Heatmap tabs
- New cost allocation per employee: linked to the capacity allocation by default; a month can get its own shares from the profile (total at most 100%). Salary charges to projects follow it.
- Add allocation asks Capacity or Cost. Capacity creates the allocation with cost linked (note in the popup); Cost only charges a salary share. Neither may pass 100% in any month.
- Employee profile: Cost allocation tab after Salary. Capacity tab is now Capacity & allocation with Capacity and Utilization sub-tabs; Projects & allocation merged into Capacity and its edit popup; Assigned hours and Utilization moved to Utilization.
- Employee Overtime shows the project, with a project filter; records can cover a date range with hours/day.
- Project page tabs: Team, Trips, Overtime. Project Overtime lists each team member's total hours, expands to dated records, and adds overtime per employee (start/end date, number of days, hours/day).
- Utilization Heatmap renamed Heatmap with Tasks heatmap (hours on hover, can pass 100%) and Capacity heatmap (never above 100%).

## 2026-12-28 — Wording and layout aligned with the user stories
- Labels now follow the user stories: Off-Track, Revenue Milestone, Employees columns (Name, Job Role, Employment Type), request coverage (Task / Period of time / Whole project), Departments and Clients use Related Projects, Departments search "Search name…", Trips search "Search destination or purpose", Risk & Issues Rules card, Plan Change Request - N Changes titles.
- Change requests show Submitted (date only) and the plan version under the title. Project header shows the project type chip.
- Risk Register and Action Tracker show 4 summary cards (Open Issues and My actions cards removed; the My actions button stays).
- P&L opens on Table, hides search in Charts view, uses sentence-case KPI labels and Recognized revenue. Meetings list starts with Meeting, then Project. Issues Log columns: Originating Risk, Impact, Action taken.

## 2026-12-28 — Allocation dates match the shared display format
- Employee allocation periods in resource request drawers use `15 Sep, 2026` dates instead of numeric ISO dates. Month-only legacy assignments show month names without inventing days. Other period displays and stored dates remain unchanged.

## 2026-12-28 — Per-employee allocation periods in request drawers
- Show each employee's allocation start/end beneath their name and role, using the shared period display and exact-date tooltip. Read individual placement dates, with the existing request-date fallback for older assignments; keep utilization, coverage and Assigned on unchanged.

## 2026-12-24 — Compact resource request drawer reference
- Matched the supplied compact layout: status and priority above the title; request fields and outlined notes; assigned employee rows with utilization and Assigned on. Coverage appears only for multiple assignees. Removed the extra allocation card, assignment-period row, warning text, request ID and submitter row from this view only. Utilization above 100% remains red; other values use green.

## 2026-12-24 — Resource request drawer without progress bars
- Removed the request coverage, project allocation and total utilization bars from the resource request side drawer. Percentage values, employee details, assignment periods and over-allocation warnings remain unchanged.

## 2026-12-23 — Employee capacity daily-hours tooltip
- Monthly capacity values in employee details show Hours/day on hover or keyboard focus using the shared DS02 tooltip and each month’s existing daily-hours value. Monthly capacity display and calculations are unchanged; English and Arabic labels included.

## 2026-12-23 — Trips destination filters
- Trips filters now show Project, Country, City and Year in order, replacing Employee with searchable multi-select City. Organization trips retain Country, City and Year only because they have no project. Existing search, drawer styling and year overlap behaviour are unchanged.

## 2026-12-21 — Add allocation from employee details
- Added the primary Add allocation button immediately to the physical left of the employee actions menu. It reuses the Resources dialog with the current employee preselected and locked, and saves through the existing request and employee allocation flows. Unavailable employees retain the existing allocation restriction.

## 2026-12-21 — Shared request fulfillment and monthly allocation editing
- Resources Fulfill always supports multiple same-role active employees, including a one-person request. Each selected employee has editable allocation (%) and start/end dates; switching employee keeps their draft values. Peak utilization and over-allocation warnings follow that employee's inputs.
- Confirmation resolves the request without requiring 100% capacity coverage, as requested. Actual request coverage remains informational; individual placements populate Team, employee allocations and precise task periods.
- Projects & allocation monthly rows use the shared hover/focus Edit action. The dialog edits each project's percentage for that month only, shows the total and warns above 100%; saving preserves neighboring months and linked task/request identities.
- Fixed the schedule's fulfilled-request reader to include all assignees instead of requiring the legacy single assignedTo field. Demand summaries read actual placed capacity rather than treating each assignee as a full seat.
- Verification: 45 focused tests passed for allocation validation, 50/50 and 33/33/33 splits, individual periods, Team, schedule names, month-isolated edits, heatmap and salary. Browser confirmed multi-selection, individual values retained on switching, below-target confirmation, monthly hover Edit and save/reload with neighboring months unchanged. Review's schedule assignment finding fixed; build OK.

## 2026-12-20 — Project Risks table only
- Removed the Table / Heat map switcher from project workspace Risks; the project register always displays its table. The standalone Risk Register retains both views. Search, filters and risk actions are unchanged.

## 2026-12-20 — Project tabs, Recognized revenue, Resources allocation updates
- Project workspace: Risks and Issues are two separate tabs; older combined links still open the right one.
- Revenue Event and project Revenue Breakdown: "Collected" wording renamed to "Recognized" (labels, statuses, filter).
- Resources: summary cards removed from the Employees list; heatmap bands are grey not allocated, yellow under 80%, green 80-100%, red over 100%.
- Request role: Seniority and Employment removed, Capacity (%) added (1-100); requests, Team cards and fulfilment use that percentage. Older requests read as 100% / 50%.
- Resources: new Add allocation flow (project, employee, period, allocation %) with over-allocation preview; the person joins the project Team.
- Employee profile: new Projects & allocation tab with one row per month listing projects, allocation % and the month total.
- Open: Project Schedule fixed header waits on the user's answer about what should stay fixed.
- Verification: 23 tests (allocation rules, heatmap bands, team, demand) and browser checks of every changed screen.

## 2026-12-16 — Shared search and filter styling
- Search and filter controls share the dark DS02 fill #292931 and stroke #46464F; Filter text and icon both use #DEC9FF.
- Added a shared filter button variant for PageToolbar and Portfolio, preserving existing filtering behavior and light-theme contrast. Saved the design-system rule.

## 2026-12-16 — Save cost classification design-system rules
- Saved CapEx / OpEx colors, theme-specific fills, semantic tokens, exact casing and compact rounded-rectangle geometry in DESIGN.md and DS02/DESIGN.md.
- Documented the explicit exception to the general pill rule and the shared CostTypeBadge requirement. Existing table appearance and financial behavior are unchanged.
- Verification: documented values checked against the shared component and current CSS tokens.

## 2026-12-16 — Cost classification reference styling
- Cost Milestone and project Cost Breakdown share compact filled classification labels, with lavender CapEx and blue OpEx as confirmed by the user. Rounded rectangles are an explicit exception to the general pill-badge rule; there is no visible outline.
- Project category names retain their inline classification labels with clearer spacing and natural CapEx / OpEx casing. Financial values, filters, navigation and actual-spend actions are unchanged.
- Verification: browser checked both tables' colors and corners, plus actual-spend expansion. No page errors during the checks; build OK.

## 2026-12-15 — No project work on employee weekends
- Monthly employee calendars no longer render project-work bars on weekend dates derived from the selected Organization calendar. Working-day project bars are unchanged, and leave, holiday, meeting and trip markers remain available.
- Verification: 13 focused tests passed. Browser confirmed both demo project bars on a working Tuesday, neither bar on any December Friday/Saturday, a preserved Sunday leave marker and no runtime errors. Build OK.

## 2026-12-15 — Employee calendar weekends
- Monthly and yearly employee calendars now mark fixed weekends from the employee's selected Organization work calendar instead of assuming the same weekdays for everyone.
- Weekend cells use a subdued DS02 surface with a shared Weekend legend; yearly cells also expose a Weekend tooltip. Existing project, leave, meeting, trip and holiday markers and all capacity calculations remain unchanged.
- Added focused coverage for Sunday–Thursday and Monday–Friday calendars. Verification: 12 focused tests passed; browser confirmed Mei's December Friday/Saturday dates in both views, Sunday as a working day, the yearly tooltip and no runtime errors. Build OK.

## 2026-12-09 — Employee metrics, calendar capacity and organization trips
- Mei's demo now has four assigned projects with exactly two In progress; the total uses foreground white and the in-progress count uses the accent. Added through a one-time versioned demo upgrade with stable project membership.
- Salary chart heading includes the selected month (for example Monthly salary distribution · Dec 2026). Yearly Project charges and Project charges percentage are separate columns; the zero-capacity tooltip remains on the charge amount.
- Leaves and Overtime now sit directly after Calendar. Assigned tasks separate Assignment period from Duration, and hovering/focusing Duration shows calendar-derived or recorded working hours.
- Set capacity places Fixed days / Organization calendar first. Organization calendar hides daily capacity and uses the selected calendar's hours; Fixed days restores the daily-hours field. Bulk Employee calendar resolves hours separately for each employee's calendar.
- Company Trips now has Project trips (default) and Organization trips views. Organization trips omit Project and Milestone throughout the table, filters and creation form, allow all active employees, and retain search, dates, travelers and costs. Added two versioned demo organization journeys and verified creating/reloading another.
- Verification: 18 focused tests passed. Browser checked all requested layouts, duration tooltip, capacity-mode visibility, both trip types, organization trip creation and persistence after reload, and preservation of project/milestone fields for project trips. No runtime errors; build OK.

## 2026-12-09 — Leaves match Overtime
- Leaves now uses the Organization-style shared hover/focus row actions, with Edit opening the existing prefilled Leave dialog and saving into the same record ID. Delete keeps its existing confirmation and cancellation behavior. Dialog Cancel matches Overtime's secondary variant.
- Company Trips Add trip uses the Primary variant as requested.
- Verified real UI flows: company trip creation with required project and persistence after reload; Leave edit, canceled Delete and confirmed Delete. No runtime errors; 16 trip/employee-finance tests passed with Bun (these files use node:test, not Vitest). Build OK.

## 2026-12-09 — Add trip from company register
- Added the Add trip CTA to the company Trips page. Reused TripFormPage with a required searchable Project picker when opened without a project; project selection resets travelers and milestone to prevent stale cross-project selections.
- Project-originated trips keep their project context; company-originated trips return to Trips after Save/Cancel with the correct Back to Trips link.

## 2026-12-09 — Overtime row actions match Organization
- Replaced bespoke always-visible Edit/Delete buttons with the same TableRowActions used in Organization: circular secondary surfaces, shared action icons, and row-hover/keyboard-focus visibility.
- Kept the existing edit dialog and Delete confirmation unchanged.

## 2026-12-09 — Company-wide Trips register
- Added Trips directly below Meetings in the sidebar with a dedicated company-wide page; aggregates existing employee trips by project and trip group without duplicating shared journeys or merging different projects.
- Shared DS02 search and filter drawer support project, country, employee and year; search also matches destination, purpose and traveler names. Shows project links, travelers popup, travel/work dates and summed traveler costs.
- Verification: 19 tests passed; browser checked sidebar navigation, search and empty search results, country filtering, travelers popup and 390px layout without page overflow. Overtime edit, cancelled deletion and confirmed deletion persisted after reload; no runtime errors and build OK.

## 2026-12-09 — Overtime demo and record actions
- Added five dated overtime examples to Mei's profile using a one-time upgrade with stable IDs; existing records, edits and later deletions are preserved.
- Overtime uses the shared DS02 table, icon buttons, tooltips and form controls. Edit reuses the Add dialog and updates the original record; Delete opens the shared danger confirmation with the record date and hours.
- Overtime remains hours-only without salary or capacity effects; empty preview is preserved.

## 2026-12-09 — Employee tab order
- Moved Leaves and Overtime directly after Actions, keeping Trips last; register contents and calculations are unchanged.

## 2026-12-09 — Separate employee Overtime tab
- Split Leave & overtime into Leaves and Overtime tabs; moved the existing overtime register and Add overtime action to its own panel.
- Both dated registers retain the shared year navigator; recording hours remains independent of capacity and salary.

## 2026-12-09 — Set capacity popup: monthly preview table removed
- The Set capacity popup no longer shows the month-by-month table (Month / Working days in month / Capacity / month); it keeps start month, end month, number of months, daily hours, the Fixed days vs Organization calendar choice and the calendar picker, then Cancel/Apply.
- Removed the unused preview calculation and the now-unused Month / Capacity / month labels from the dialog; the monthly breakdown is still computed on Apply and written to the employee's capacity plan.
- Verification: capacity-plan tests pass (10/10), build OK, and the live popup was opened on an employee profile — no table or monthly rows inside the dialog.

## 2026-12-08 — Resources employee calendars, daily capacity and unified risk views
- Employee creation/edit selects a searchable Organization work calendar and persists it; Employees table no longer shows Utilization.
- Profile header removes monthly salary, age, gender and ID cards, puts Assigned projects first with the count currently in progress; detailed identity fields remain in Employee Info.
- Salary chart heading is Monthly salary distribution; yearly Project charges cells show the amount and percentage of that month's salary.
- Shared CapacityPlanDialog supports synchronized start/end/inclusive months, fixed working days or Organization calendar (employee default), daily hours and a month-by-month preview. Profile and bulk plans preserve salary overrides and request confirmation only for existing capacity overrides; single-month editing defaults to one month.
- Monthly capacity = daily hours × working days. Calendar plans snapshot weekdays/holidays, calculate each month independently and exclude non-working days from absence deductions. Working days and Available days follow their corresponding hour columns; zero-day months remain finite.
- Leave and Overtime are on a separate tab. Overtime is stored as dated hours/remark only, with no salary or capacity effect — confirmed by the user as the intended behaviour.
- Assigned-task periods display inclusive days and a working-hours tooltip (recorded hours take priority); schedule tasks share leaf/assignee selection with the work calendar.
- Risk Register now defaults to Table and switches to Heat map below shared search/filter/KPI cards. Both use the same filtered rows; removed the standalone sidebar Heat Map entry, preserving old heatmap links.
- Verification: 48 tests passed across employee finance, calendars, lifecycle, filters, periods, heatmap, new capacity formulas and shared risk filters. Browser confirmed capacity save/reload (6h/day × 20 days = 120h), overtime entry, task days/hours, salary percentages, preserved risk search when switching, employee creation with International calendar, bulk capacity save/read-back (7h/day × 20 days = 140h), one-month edit and 390px profile/dialog layout with no horizontal overflow or runtime errors.
- Existing Resources utilization headline remains capped per employee at 100%, unlike the uncapped employee annual KPI; unchanged deliberately.

## 2026-12-07 — Plain check mark system-wide, checklist composer without cancel
- `Check` / `CheckCircle2` now render a bare checkmark (lucide `Check`, stroke 2.25) instead of the Iconsax tick-in-circle, so no check is drawn inside a ring anywhere: approve/fulfill/confirm buttons, badges, the success toast mark and the confirm-dialog success tone.
- Stage Gates checklist composer: removed the cross cancel button — an open edit is applied with the check button only (Escape still resets the composer).
- Removed check-in-circle discs: project Health mark, Overview stage stepper, approver marker, project-form setup checklist dot and business-case step dots now show the plain mark.
- Verified in browser: the edit row has no cancel button and its apply button holds a bare check; edited text reads back in the list; the success toast leads with a plain check; `/`, `/resources`, `/change-requests`, `/organization`, project overview and Stage Gates render zero tick-in-circle marks; no runtime errors, build OK.

## 2026-12-07 — Stage Gates saved-only completion and row actions
- Complete stage is text-only and disabled while checklist changes or composer edits are unsaved; saved edits/deletions re-enable it subject to existing stage rules.
- Row edit/delete actions use circular dark surfaces with pencil and red trash icons, matching the supplied reference. Person names are prefixed with Assignee (EN/AR).
- Verified 14 tests and browser edit/delete → disabled completion → Save → enabled completion; cancelling deletion confirmation keeps completion disabled. Completion popup opens after confirmed Save; no runtime errors and preview build OK.

## 2026-12-07 — Stage Gates composer and Save deletion confirmation
- Moved the checklist/assignee composer above the list. Edit loads both fields there; the plus becomes a checkmark that applies changes to the original row. Rows display the assignee as secondary text.
- Delete now removes the draft row immediately without a popup. Save asks for confirmation with the deleted-item count only; Cancel leaves the draft unsaved. Successful saving resets the count.
- Kept completed/locked stage protections, fixed checklist height and existing stage completion flow.
- Verification: 11 Stage Gates tests passed; browser checked name/assignee editing, immediate two-row deletion, count-only Save prompt, Cancel preserving the unsaved draft, confirmed Save read-back after project navigation, and a later edit saving without a stale deletion prompt. No runtime errors; preview build OK.

## 2026-12-07 — Stage Gate cards open-page arrow
- The compact "Stage Gate" stat card and the "Stage Gates" overview card now carry a 45-degree up-right arrow in their top-right corner so both read as opening the Stage Gates page.
- `ArrowUpRight` now maps to the Solar `arrow-right-up` glyph (diagonal) instead of the Iconsax vertical arrow, matching its "opens a page" meaning everywhere it is used.
- Clicking the Stage Gates card (body or corner arrow) opens the Stage Gates page at the current stage; "Complete stage" still opens the clicked stage only.

## 2026-12-07 — Stage Gates checklist empty state
- Stage Gates page shows the shared empty state inside the checklist area when a stage has no items, and in wand empty preview.

## 2026-12-07 — Closure popup shows trips and tasks
- ERP demo team now carries two future-dated project trips (Riyadh 12–16 Jan 2027, Dubai 9–13 Feb 2027) so the Closure unresolved-items popup lists trips as well as tasks; added through a one-time demo upgrade marker (v3) with stable trip ids, never by resetting the employee store.
- The popup now shows the short trips list above the long task list, so both sections are visible without scrolling.
- Tests: `src/lib/erp-closure-trips.test.ts` asserts both trips start after today and the upgrade runs once without touching other employees.

## 2026-12-07 — Closure stage checks
## 2026-12-07 — Stage gates closure demo
- ERP System Upgrade demo opens Stage Gates at Closure (earlier stages complete) so the unresolved-items popup can be shown.
- Fixed closure check to match schedule items of kind "Task".

- Complete Stage on Closure checks for unfinished tasks and trips starting after today; when found, an unresolved-items popup (task name/dates/assignee, trip destination/dates) replaces the completion confirm.
- Cancel keeps Closure in progress; Close project anyway completes Closure and makes the project plan read-only.

## 2026-12-07 — Stage Gates surface
- Restored the dark card background behind the stage gate content for contrast.

## 2026-12-07 — Stage Gates page layout
- Removed inner card frame, left-aligned stage tabs, checklist scrolls after 8 items, richer demo checklists per gate.

## 2026-12-07 — Stage Gates as full page
- Stage Gate Checklists now open as a full page (Portfolio › Project › Stage Gates breadcrumb) instead of a popup; Discard unsaved changes prompt when leaving with edits.

- 2026-12-07: Complete Stage now opens the shared DS02 warning confirmation (EN/AR) before any bulk checking, saving or advancement. Cancel/dismiss leaves the checklist untouched; confirmation preserves staggered checks and the next-stage swipe. Added an explicit confirmation guard and regression test.
- 2026-12-06: Stage Gate tabs now have a sliding shared underline synchronized with a full-width panel swipe, including outgoing and incoming content, RTL direction and reduced-motion support; fixed checklist height and bulk-check animation preserved.
- 2026-12-06: Stage Gate Checklists dialog now keeps a constant 285px checklist card height across editable, completed and locked stages so hiding the Add row never shrinks the popup; added staggered item-by-item check animation on Complete Stage and directional slide transitions when switching stage tabs.
- 2026-12-06: Stage Gates now use explicit completion instead of Next stage. Complete Stage bulk-checks every remaining item, saves and shows the checked stage briefly, then advances to and unlocks the next stage. Manually checking every item no longer unlocks later stages. Completed and locked stages are read-only: no checklist add/edit/delete, checkbox or assignee changes. Checklist deletion now requires the shared DS02 delete confirmation. Added six rule tests and browser-verified cancel/confirm deletion, bulk completion, automatic advancement, sequential locking and completed-stage read-only behavior without page errors.
- 2026-12-03: Utilization Heatmap now shows 16 members per page (was 20); `HEATMAP_PAGE_SIZE` updated with its pagination test.
- 2026-12-03: Utilization Heatmap numbers now carry their own bucket hue (yellow / mint-green / coral-red ink tokens `heat-*-ink`) over a slightly stronger card tint, so cells read vivid instead of muted while keeping the approved #FFBC1C / #007D6C / #C7222E thresholds.
- 2026-12-03: Refined Utilization Heatmap to match the Risk heatmap's subdued tinted backgrounds and colored borders while retaining the approved yellow/green/red thresholds. Increased percentage and month-label text to 12px, cell height to 28px, aligned month headers with cells, and retained a red zero-capacity warning icon.
- 2026-12-03: Utilization Heatmap buckets recolored to the approved thresholds — under 100% yellow #FFBC1C, exactly 100% green #007D6C, over 100% red #C7222E — as new `heat-under` / `heat-full` / `heat-over` tokens. A month with assigned hours but zero available capacity now reads as over allocated: red cell, warning icon, hover tooltip ("No capacity in Feb 2026 · 100% assigned"), and a matching legend marker. Cell-state rules live in `heatmapCellState` with tests.
- 2026-12-03: Empty-state preview (topbar wand) now covers the pages that had none: Utilization Heatmap, Manpower Planning, Skill Demand, Portfolio search results (shows "No matching projects" when a search or filter is active, otherwise "No Projects added yet"), Financials overview, and the project Team / Requests tabs. Added the missing catalog entries for employee Actions and Responsibility Types.

- 2026-12-03: Utilization Heatmap year dropdown replaced with the shared PeriodStepper year navigator; retains the existing 2025–2027 range and removes the duplicate year from the chart heading.
- 2026-12-03: Resources Utilization Heatmap now shows 20 members per page with real DS02 numbered pagination, a searchable Job role filter combined with Department, and name-only search labeled "Search member name". Search/filter changes reset to page 1; utilization calculations remain unchanged.
- 2026-12-03: Added generic no-details variant (Case 5) to `/task-date-errors-preview`: one short message covering trip/inactive/deleted reasons without listing tasks or employees.
- 2026-12-03: Prefixed task rows with "Task:" in `/task-date-errors-preview` so affected task names are clearly labeled.
- 2026-12-03: Updated `/task-date-errors-preview` to a unified Task dates can't be changed popup template covering single, dual, and all-three combined blocking cases across dependent tasks.
- 2026-11-30: Project edit form Stage field disabled; stage changes only via Stage Gates.
## 2026-11-30 — Overview "Complete stage" is now a text link with chevron

## 2026-11-30 — Stage Gate popup layout: wider, progress summary on top, list + composer in one card

## 2026-11-30 — Stage Gate tabs use DS02 underline Tabs, no scroll

## 2026-11-30 — Removed stage-locked hint line from Stage Gate popup

## 2026-11-30 — Stage Gate Checklists refinements
- Assignees are people, Next stage (secondary) sits beside Save, selected-complete tab contrast fixed, fixed list height scrolling after 4 items.

## 2026-11-30 — Stage Gate Checklists editing
- 2026-11-30 · Stage Gate Checklists: draft edits with Save (disabled until changed), add/edit/delete items, assign from active employees, Next stage when complete, sequential stage locking, Complete stage on overview, view-only during Change Plan.

## 2026-11-29 — Discard popup uses DS02 ConfirmDialog (warning tone)

## 2026-11-29 — Employee form: discard unsaved changes popup
- Cancel on Add/Edit Employee asks "Discard unsaved changes?" when the form changed.

## 2026-11-26 — Leave marker moves to rose
- The leave umbrella, its legend entry and the yearly minimonth marker now use a new rose token (--color-rag-rose, rose-400 dark / rose-600 light) instead of blue, so absence no longer reads like the blue Security Hardening project bar. Meetings keep the blue dot.

## 2026-11-26 — Every recorded-time case on Team cards
- formatWorkDuration renders recorded hours as days once a full day is reached: 45m, 3h, 5h 30m, 2d, 3d 4h. The compact card line therefore covers hours in one day, whole days, and days + hours.
- Three fulfilled ERP requests (RR-40/41/42, Rana Saleh, Tariq Nasser, Mona Adel) demonstrate the cases: 3 Nov 2026 · 3h, 9 Nov → 10 Nov · 2d, 16 Nov → 18 Nov · 3d 4h.

## 2026-11-26 — Attendee composer keeps its add button and shows an attendee bar
- The add "+" now sits on the composer row for both Internal and External, so a meeting can start with an external guest and still gain internal people without losing them. Internal picks one employee from a searchable list; External types a name and organization. Every added person lands in the bar under the row — lavender pill for internal, teal for external — each removable on its own, and the bar shows a placeholder while empty. Duplicate names cannot be added.

## 2026-11-26 — Meeting attendee type and organization
- Creation/editing now shares a left-to-right Type → Attendees row. Internal uses the employee multiselect; External uses free-text attendee name and Organization beside it, with an add control and removable attendee pills. Switching type retains both groups and existing meeting records.

## 2026-11-26 — Compact Team card period
- Replaced the separate From / To block with one small line under name and role, within the avatar-height header; card footprint returns to its original size. Same-day requests show one date; multi-day requests show a range; timed or explicitly recorded duration appears after a dot. Existing date tooltip retains full details. Allocation windows remain unchanged.

## 2026-11-26 — Team card request dates
- Specific task and Period of time member cards show bilingual From / To dates from the existing request-derived allocation window; Full Project cards stay unchanged. Status/task controls remain aligned across each row.

## 2026-11-26 — Locked task dates also in Change Plan
- Opening a completed task whose assignee is inactive in Change Plan shows the blocking "Task dates are locked" popup first.

## 2026-11-26 — Employee deactivate / delete rules
- Deactivate lists in-progress/upcoming assignments; inactive and deleted employees are hidden from resource pickers, team assignment and fulfilment.
- Delete is blocked while the employee has in-progress or upcoming tasks, project roles, trips or meetings; otherwise a soft delete keeps their name on history.
- Clicking a deleted employee anywhere opens a "deleted employee" notice instead of the profile.
- Completed tasks whose assignee is inactive have their dates locked until the employee is activated or the task reassigned (blocking popup).

## 2026-11-25 — Project Trips table + Edit trip
- Trips table: traveler count as a number (opens travelers popup), travel/work dates stacked, round Edit + Delete actions.
- New /trips/$tripId/edit reuses TripFormPage prefilled; updateTripGroup rewrites each traveler's linked record (added/removed travelers handled).

## 2026-11-25 — Request-type labels set to the exact wording
- The Team card pill and the Requests table now read exactly **Full Project** / **Specific task** / **Period of time** (only the first changed; "Full project" → "Full Project"). Arabic labels unchanged.

## 2026-11-25 — Team member cards show the request type
- Each Team card now carries the request type pill next to the employment text: "Full project" (lavender), "Period of time" (amber), "Specific task" (blue), sourced from `TeamMember.coverage` in `src/components/ProjectTeamTab.tsx`.
- `projectTeam()` records the coverage of the request that placed each person; when one person arrives through several requests the widest one wins (project > period > task). Tests added for both rules in `src/components/project-team.test.ts`.

## 2026-11-25 — Calendar day overflow ("+N more")
- Employee monthly calendar caps each day at 3 items; extras open a Google-style day popover (weekday, date, close, holiday tag, timed meetings, trips, projects with hover details).
- Demo meetings added for Mei Chen on 3, 18 and 24 Nov 2026.

## 2026-11-25 — Leave marker changed from sun to umbrella
- The Iconsax sun glyph used for leave reads as a snowflake at 12–16px, so leave now uses a hand-drawn umbrella mark (`Umbrella` in `src/lib/icons.tsx`, offline SVG so it never depends on a runtime icon fetch). Applied to the monthly leave pill, the legend and the yearly mini calendars; the holiday gift mark is unchanged. Verified on Mei Chen's November 2026 calendar.

## 2026-11-25 — Distinct employee calendar day markers
- Reserved the former neutral day-cell shading for Today, with a lavender date marker and Today label. Holidays now use a green gift icon and outlined pill; leave uses a blue sun icon and dashed pill, including partial leave. Both remain independently visible when they coincide.
- Applied matching markers to yearly mini calendars; checked Mei's existing November examples without changing staffing, capacity or leave data.

## 2026-11-25 — Utilization amber threshold unified at 80%
- The amber "fully loaded" band now starts above 80% everywhere: the Employees table Utilization bar, the Avg utilization KPI card, and the employee profile monthly/yearly utilization cards all use >80 amber / >100 red, matching the request drawer and heatmap thresholds that already used 80.

## 2026-11-24 — Work calendar removed from Add Employee
- The Add/Edit Employee form no longer shows the Work calendar picker; new employees default to the standard calendar ("cal-eg") and editing keeps the employee's existing calendar, so the profile Info card and work calendar views are unaffected.

## 2026-11-24 — Resources header CTAs scoped to Employees tab
- The "Import Excel" and "Add Employee" header buttons on the Resources page now render only on the Employees tab; Requests, Utilization Heatmap, Manpower Planning and Skill Demand show no header actions.

## 2026-11-24 — Employee Trips table redesign
- The Employee Details Trips tab table now matches the project Trips style: Country and City merged into one Destination column (city in bold, country muted below), and Travel Dates / Trip work dates stacked on two lines instead of an arrow-separated single line. Added EN/AR strings for the new Destination and Travel Dates headers.

## 2026-11-23 — Project Trips: Travelers popup on click
- The Travelers avatar stack is now a button: clicking it opens the standard people-list popup (title "Travelers", close ✕, one row per traveler with avatar, name, role and chevron) instead of showing a hover tooltip; a row navigates to that employee's profile.

## 2026-11-23 — Add trip as a full page
- Project Trips "Add trip" now opens the standalone page /trips/new (RecordPageHeader breadcrumb Portfolio › Project › Trips), replacing the side drawer.
- Dates come first; Travelers is disabled until travel dates are set and hides team members who already have a trip overlapping those dates.

## 2026-11-23 — Project Trips: compact Travelers column
- Travelers no longer stack as a tall list of links; the cell now shows an overlapping avatar stack (photo or initials, up to 4) with a "+N" pill, and hovering opens a dark DS02 tooltip card listing all travelers as profile links. Rows stay one line tall regardless of traveler count.

## 2026-11-23 — Project Trips: search and filters
- Project Trips tab now has the shared toolbar: search by destination (city/country) or purpose, and a Filter drawer with searchable multi-select groups for Country, City and Employee (travelers). City options follow the selected countries; a no-match empty state appears when nothing fits.

## 2026-11-23 — Employees list: Utilization shows the yearly average
- Employees table column renamed Allocation → Utilization and now shows the yearly average utilization (assigned hours vs available capacity), the same formula as the profile's Yearly average utilization KPI; Avg allocation KPI renamed back to Avg utilization.
- averageUtilization now excludes months with assigned hours but zero capacity, so the 999 sentinel no longer skews the yearly average; regression test added.

## 2026-11-23 — Mei November calendar examples
- Mei (EMP-003): November leave on 10–12, partial leave (2h) on 17, attendance at Cutover readiness workshop on 20, existing Dubai trip on 1–7, and a clearly labelled demo company holiday on 26 in a dedicated calendar.
- Existing saved demo employee data receives the leave/calendar examples once without resetting other profile data; subsequent edits/deletions remain intact.

## 2026-11-23 — Employee calendar, Actions tab, bulk capacity, employee dropdowns
- Employee profile: "Projects & allocation" tab renamed Calendar; shows meetings and trips per day (monthly chips, yearly mini day grids) with legend; weekend shading removed, only work-calendar holidays highlighted.
- Employee profile: new read-only Actions tab (before Trips) listing Action Tracker items owned by the employee.
- Employees table: row/select-all checkboxes and a Set Capacity bulk button (disabled until selection) with overwrite confirmation.
- Meeting attendees, Action owner: searchable dropdowns of Resources employees. Trip Country/City: dependent dropdowns (src/lib/locations.ts).

## 2026-11-22 — Salary chart spacing and monthly navigation
- Centered the donut and salary breakdown in a compact responsive layout, keeping amounts beside their project names rather than at the far edge. Labels wrap and chart colors use theme tokens.
- Salary now starts on the current month and its top navigator steps by month, including year boundaries. The donut, total and project charges follow that month's salary overrides; the yearly table follows the selected year. Financial calculations remain unchanged.
- Added current-month, year-boundary and monthly salary-distribution regression tests.

## 2026-11-22 — Employee KPIs show selected month
- Capacity / month and Utilization for this month cards now append the selected month (e.g. "· Oct 2026") so the period is explicit.

## 2026-11-22 — Employees list: Allocation naming
- Employees table column renamed Utilization → Allocation (sum of Full 100% / Part 50% assignments); Avg utilization KPI renamed Avg allocation. Profile Utilization KPIs stay hour-based.

## 2026-11-22 — Employee work calendar
- Add/Edit Employee has a required Work calendar picker (Organization → Calendars); Employee Info shows it.
- Employee monthly work calendar uses that calendar's working days and holidays instead of a fixed Fri/Sat weekend; existing employees default to Egypt — Standard.

## 2026-11-19 — Capacity overwrite confirmation only for overlapping months
- Employee Details → Capacity → Set capacity now saves immediately when the selected months have no explicit capacity overrides. A DS02 warning appears only when the range overlaps existing capacity values; it lists the affected months and offers Cancel / Overwrite. Salary-only monthly entries do not trigger the warning, and salary values remain intact when capacity is overwritten. English and Arabic copy added.
- Added two regression tests for mixed/new monthly ranges. All 12 employee-finance tests and the typecheck pass. Browser-verified on EMP-001: new 2028 months saved without confirmation; the Aug 2026–Jul 2027 range warned only for Aug 2026; Cancel retained 80h; Overwrite applied 180h/21 working days while preserving salary. No browser errors.

## 2026-11-19 — Leave summary cards removed from Capacity
- Employee Details → Capacity: the three summary cards (Annual entitlement, Leave used, Days remaining) are gone from both the Capacity and Leave records subtabs. The tab now opens straight on the Capacity / Leave records switch, then the year selector and the table. Removed the now-unused KpiCard import, the vacationBalance import and the vacation value; the leave calculations themselves are untouched.
- Verified in the preview on EMP-001: none of the three labels appear on either subtab, the Capacity table renders all 12 months with no leftover gap, and the typecheck passes.

## 2026-11-18 — Outside-allocation task list: name above dates, row separators

## 2026-11-18 — Dashboard open requests also use DS date format

## 2026-11-18 — Team assign dialogs use DS date format (dd MMM, yyyy)

## 2026-11-18 — Seniority hidden from Employee Info
- Removed the Seniority field from the Employee Details → Employee Info card so the grid shows nine fields in a clean 3×3 layout (Phone number, Email, National ID, Date of birth, Hiring date, Employee ID, Role, Department, Employment type). Seniority stays available in the employee add/edit form.
- Verified in the preview on EMP-001: the label no longer appears, the other nine fields render with no gap, and there are no page errors.

## 2026-11-18 — Delete leave confirmation
- Employee Details → Capacity → Leave records: the row trash button no longer deletes immediately. It opens the shared DS02 danger ConfirmDialog titled "Delete this leave record?" with the record's type, from/until dates and days (or hours) listed, plus Cancel / Delete. Only Delete removes the entry and shows "Leave removed". Arabic copy added for the new title and description.
- Verified in the preview on EMP-001: dialog shows the record details, Cancel keeps all 4 rows, Delete leaves 3.

## 2026-11-18 — Employee Details empty states
- Added shared DS02 empty states for Employee Info, Salary, Capacity, Leave records, Projects & allocation, Assigned tasks and Trips. Real empty data shows the appropriate state and actions; the topbar empty-state preview can also review every tab without changing employee data.

## 2026-11-18 — Employee Capacity split into inner tabs
- Employee Details → Capacity now keeps the year selector and annual leave KPIs above two DS02 inner tabs: Capacity and Leave records. The monthly capacity table and leave register retain their existing actions and calculations.

## 2026-11-18 — Request drawer Outcome redesign
- Outcome lists assigned people; hover/focus swaps allocation card (project share from Full/Part time, total utilization, over-allocation note). Removed duplicate Assigned section and allocation row.

## 2026-11-17 — Capacity column renamed to Available Capacity
- The employee Capacity tab column header now reads "Available Capacity" instead of "Available" (Arabic: "السعة المتاحة"), matching the Suggested wording. Header cell wraps normally, so the longer label does not clip or shift the hour values underneath. Verified in the preview on EMP-001.

## 2026-11-17 — WBS requests reuse the Team role-request popup
- "Role not in the team? Request new role" now opens the shared Team Request role popup instead of the old reduced WBS form. Request for is locked to Specific task, Task is locked to the item that opened it, and Employees needed is locked to 1; role, seniority, employment, priority and notes remain editable.
- Added "Pick from the team instead" below Notes to return to the team-member picker. Submitted requests keep the task's exact dates and the entered priority/notes, and appear in Team → Requests and Resources. Added explicit disabled-select display text so locked values show their labels.
- Verified in the preview on Site device rollout: all three fixed fields were disabled, the return link worked, and a Business Analyst request with notes saved and appeared in Requests. Added a default-value test; full suite passes.

## 2026-11-17 — Assignee naming in the WBS schedule
- Renamed the staffing affordance from role to assignee: the row action menu now reads "Add Assignee" / "Edit Assignee", the dialog title matches, the schedule column header is "Assignee" (also in the Columns show/hide menu), and the request-mode field label reads "Assignee" with placeholder "Select an assignee". Helper copy about requesting a role is unchanged. Verified in the preview: menu item, dialog title, Columns menu entry and header all show the new wording, with no leftover "Role" header.

## 2026-11-17 — Allocation-period warning moved to its own popup
- The out-of-window notice in "Assign to task" no longer sits inline in the dialog. Clicking Assign with an out-of-period task now closes the picker and opens a separate confirmation popup listing the affected tasks and dates, with Cancel and "Assign anyway"; assigning proceeds unchanged. Verified in the preview on Mei Chen (allocated 2026-10-01 → 2026-11-30) with "Stabilisation & Optimisation" (ends 2026-12-11): the popup appeared, "Assign anyway" assigned the task and the card count rose from 3 to 4.

## 2026-11-17 — Team tasks popup: progress percentage removed
- Dropped the right-hand progress percentage from every row of the "Member · Tasks" popup; rows now show only the task name and its planned date range. Task progress data itself is untouched and still shows elsewhere.

## 2026-11-17 — Removed Assign to task reassignment hint
- Dropped the amber "Currently assigned to …; it will be reassigned." line from the Assign to task dialog; the dialog now shows only the Tasks multi-select and Cancel/Assign. Reassignment still happens silently on Assign.

## 2026-11-17 — Team multi-task assignment
- Team card Assign to task now uses the shared multi-select field and assigns every selected task to the same member in one schedule update. English and Arabic copy supports singular and plural results.

## 2026-11-16 — Requests Has employees filter
- Added the supplied searchable checkbox design (All / With employees / Without employees) to Requests. Presence is derived from assigned people, including partially fulfilled Pending requests and legacy single assignments, independently of Status. Added three logic tests; no records or statuses changed.

## 2026-11-16 — Requests Project and Role filters
- Added searchable multi-select Project and Role to the Resources Requests drawer shown by the user; both combine with Status, Priority and search. Employment Types filters remain available separately. Added a combined request-filter test.

## 2026-11-16 — Employment Types filters
- Added searchable multi-select Role; combined Project and Role selections must match the same linked employee. Added role and combined-filter tests.
- Added Has employees (All / With employees / Without employees) and searchable multi-project filters in the shared drawer. Project filtering derives type membership from employees' assigned projects and allocations; counts remain the total linked employees. Added four filter logic tests.

## 2026-11-16 — Requests Period display
- Swept request details, Fulfill, Team Requests and employee request-task references to reuse precise period display; drawer retains its inline arrow. New WBS and Team requests preserve actual dates separately from staffing buckets. No settled records or allocation calculations changed.
- Added precise demo display values to Solution Design (5h 30m), Site Mobilisation (11h), and UAT Execution (43h across two dates) so the new behavior is visible on the first Requests page; staffing allocation buckets are unchanged.
- Same-day precise periods show one ISO date and hours/minutes; different-day periods show stacked actual dates with exact values and available duration in the shared hover tooltip.
- Legacy month-only ranges remain unchanged; date-only data does not invent hours. Added tests for 5h 30m, 11h, midnight crossing, and 16/40/43 recorded work hours.

## 2026-11-16 — Employees filter drawer matches supplied designs
- Six groups in order: Assigned Projects, Job role, Seniority level, Employment type, Department, Status; removed the duplicate project-presence filter.
- All groups support multiple selections; the first five are searchable with an All reset. Status offers plain Active/Inactive checkboxes without search. Shared Apply/Cancel draft behavior retained.
- Added employee filter tests and scoped PageToolbar options so other module filters keep their existing behavior.

## 2026-11-15 — Team Requests: actions replace the status pill on hover
- The Requests table's Status column is now the last column and hosts the row actions: at rest it shows the status pill, on row hover the pill steps aside for Edit/Delete (shared `TableRowActions` `statusNode` pattern, same as Organization).
- Fulfilled and Declined rows keep the pill only — hovering them shows no actions.

## 2026-11-15 — Employee tabs, capacity working days, WBS Role+Assignee, Team card actions, editable pending requests
- Employee Details: Salary and Capacity tabs now sit right after Employee Info; Absence days column removed from the Capacity table; Set capacity popup adds "Working days in month" (default 20) used to prorate absence.
- WBS: Assignee column merged into Role (name on top, role below, no headcount number since one role per function); Add/Edit role in the row menu is always available without Change Plan, like Progress update.
- Project Team: task count opens a popup of that member's tasks; new card button (secondary variant) assigns the member to another task; Pending requests (no one assigned yet) can be edited or deleted.

## 2026-11-15 — Employee Details: removed header capacity and certification badges
- Removed the **Capacity / month** badge and the **Certified** tag from the employee header, leaving the remaining tags such as **Senior** in place.
- Monthly capacity remains available in the header metrics grid and Capacity tab; underlying employee data is unchanged.

## 2026-11-15 — Employee Details: clarified monthly vs yearly utilization
- Renamed the two header metrics to **Utilization for this month** and **Yearly average utilization** (Arabic: الاستغلال لهذا الشهر / متوسط الاستغلال السنوي), following the supplied reference.
- Kept the cards compact without secondary period lines. Calculations and color thresholds are unchanged.

## 2026-11-15 — Employee Details: "Vacation remaining" replaced by "Average utilization"
- The header metric grid's last card now shows the year's **Average utilization** instead of the vacation balance, so the card keeps its slot and the grid stays 4 × 2.
- `averageUtilization()` in `src/lib/employee-finance.ts` is the mean of each month's effective utilization across the months the employee was already hired — months before joining are excluded, idle months inside the year count as 0. Tone follows the same >100 red / >90 amber thresholds as the monthly card.
- EN/AR labels added (`Average utilization` / `متوسط الاستغلال`); the now-unused `Vacation remaining` key was dropped from both dictionaries. Vacation data itself is untouched and still lives on the Capacity tab (Annual entitlement / Leave used / Days remaining + Leave records).
- Verified in preview on EMP-001: header reads `Average utilization 112%`, no `Vacation remaining` anywhere; Capacity tab still shows `Annual entitlement` and `Leave records`. Tests: `src/lib/employee-finance.test.ts` 10 pass.

## 2026-11-15 — Employees: "Related Projects" renamed to "Assigned Projects"
- Employees table column header, its Filter-drawer group, and the count popup caption now read "Assigned Projects", matching the employee profile's existing "Assigned projects" section.
- `relatedProjectsGroup()` in `src/components/ds/filters.ts` takes an optional `label` (default still "Related Projects"), so Organization, Clients & Vendors and Meeting Types keep their master-data wording.
- Verified in preview: header reads `Assigned Projects`, drawer group is `Assigned Projects` with no `Related Projects` left on the page, popup shows `Sara Al-Rashid (Assigned Projects)`.

## 2026-11-15 — Team tab: designed empty states for both sub-tabs
- Team sub-tab now has two conditions. Nothing asked for yet → `people` art, "No team members yet". Requests open but nobody assigned → `clock` art, "Waiting on Resources" with the pending count, plus a "View requests" button that jumps to the Requests sub-tab.
- Requests sub-tab gets its own copy and `note` art: "No requests yet" / "Ask Resources for people — for the whole project, a specific task, or a period of time." It previously reused the Team description and `role` art.
- `teamEmptyVariant()` in `ProjectTeamTab.tsx` picks the variant; the sub-tab `Tabs` is now controlled (`value`/`onValueChange`) so the empty state can switch sub-tabs. Catalogued as `project-team-members` / `project-team-waiting` / `project-team-requests` in `src/lib/empty-states.ts`.
- Verified in preview: p-003 (no requests) shows the two distinct empty states; p-004 shows "Waiting on Resources — 2 requests are with Resources…" and "View requests" switches to the Requests sub-tab; p-005 (declined request only) shows "No team members yet".

## 2026-11-12 — Requests period dates stacked, "Submitted On" label
- Requests table Period column shows `from` and `until` on separate lines (arrow removed); the table cell is `whitespace-nowrap` so a date never breaks at its hyphen. The request drawer keeps the single-line `from → until` format.
- Label rename only, values untouched: table header and drawer row `Submitted by` → `Submitted On`. The drawer keeps its separate `Submitted` date row.
- Verified in preview: header reads `Submitted On`, Period cell is 75px wide with `2026-12` / `2027-04` on two clean lines, drawer shows `2026-12 → 2027-04` on one line.

## 2026-11-12 — Requests: quantity label, single/multi Fulfill picker, selection carousel, big demo pool
- Requests table second line shows `4x Mid` (no "0 / 4 filled"); Fulfill summary drops the filled count too.
- Fulfill uses a normal searchable dropdown when one person remains; multi-select only when more are needed.
- Options read `Name - Sr PM 60%` (`employeeShortTitle`); selected people show as a left/right scrollable pill carousel, clicking one switches the utilization card.
- ~96 demo employees across 12 specialisms (storage v13).

## 2026-11-12 — Multi-person Fulfill
- Fulfill dialog: multiselect assign, candidates filtered to the request's job role, capped at remaining headcount; each option shows period utilization before → after; over-allocation warns but allows.
- Request drawer: new "Assigned (N/M)" section with progress bar, avatar/name/role/utilization per person, each opening the employee profile; per-person utilization stored in `utilByPerson`.
- Fulfill dialog: restored the Peak utilization / After this assignment card; it follows the most recently selected person.
- Demo: RR-031 asks for 4 Full time Frontend Developers on Customer Portal v3; five demo Frontend Developers added (two already partly allocated); employees storage v12.
- MultiSelectField gained optional `max`, `renderOptionMeta`, `emptyText`.

## 2026-11-11 — Team tab split into Team / Requests sub-tabs (Risk & Issues style segmented control)

## 2026-11-11 — Employees carry a seniority level
- `Employee.seniority?` (Junior / Mid / Senior / Lead — the same four levels resource requests use) is now part of the employee record, with `SENIORITY_LEVELS` exported from `src/lib/employees-store.ts` so the form and the request dialog can't drift apart.
- Add / Edit Employee (Employment info section) gains an optional **Seniority** select directly after Job role; the value saves with the other fields and prefills when editing.
- The employee profile's Employee Info rows show **Seniority** between Role and Department (Arabic: الخبرة). Demo employees are seeded with a level, so storage key bumped to `pmo.employees.v11`.
- Tests in `src/lib/employee-seniority.test.ts`: the levels list, and every demo employee holding a valid level.

## 2026-11-11 — Employment types list opens its employees
- The Employees count in Organization → Employment Types is now a clickable number: it opens a centered popup titled with the type name and lists that type's employees (avatar or initials, name, role, chevron), scrollable past 8 rows; a type with no employees shows a plain muted 0 and stays inert.
- Clicking a name in the popup closes it and opens that employee's profile (`/resources/employees/$employeeId`), the same destination used by the Employees table, Team cards and trip travelers.
- Popup subtitle (employee count) stays screen-reader only per the DS02 rule that popup subtitles are hidden globally.

## 2026-11-11 — Requests table column Type renamed to Request for
- The project Team tab's Requests table header now reads **Request for** (same label as the dialog field) instead of Type, and its values read **Project / Task / Period** instead of Team / Task, matching the three options the request dialog offers. Arabic: الطلب لـ with المشروع / مهمة / الفترة.
- Same wording applied to the Resources → Requests table header and the Fulfill dialog summary line, so both registers agree.
- `ResourceRequest.coverage?: "project" | "task" | "period"` records what the request was raised for (the dialog passes it through); `requestCoverage()` derives it for older rows from scope/task, so period requests are distinguishable from full-project ones. Test in `src/components/project-team.test.ts`.

## 2026-11-11 — Team requests table gains a Notes column
- The project Team tab's Requests table now shows the note typed in **Request role** (Role / Type / Task / Employment / Priority / **Notes** / Status), muted text that wraps up to 288px and "—" when empty, so the note is readable where the request was raised instead of only inside Resources (request drawer + Fulfill dialog).

## 2026-11-11 — Team card status reads Active / Inactive
- Project Team cards now use the shared `StatusPill` (green Active / amber Inactive) instead of the custom "Working now" / "Not working now" outline pill, so the Team tab matches the status wording and styling used in the Employees, Clients & Vendors and Organization lists. Arabic labels follow the employee profile ("نشط" / "غير نشط").
- Same derived rule underneath: a member is Active while they hold a task in progress (task dates + progress), Inactive otherwise (`isWorkingNow` unchanged).

## 2026-11-11 — Role requests carry a headcount (employees needed)
- `ResourceRequest.quantity?` (default 1) + `assignees?: string[]`; helpers `requestQuantity` / `requestAssignees` in projects-store. Request role dialog (Team tab) gains an "Employees needed" number field (1–99).
- Fulfill assigns one person per action and appends to `assignees`; the request stays **Pending** until all seats are filled (statuses unchanged), showing "n / N filled" in the Team tab requests table, Resources requests table, Fulfill dialog and request drawer. Already-assigned people are excluded from the Fulfill dropdown.
- `projectTeam` counts assignees of partially filled requests too, so filled seats join the Team immediately. Manpower Planning demand = FTE × quantity, supply = FTE × filled seats; Skill Demand counts only remaining seats. Seed: RR-030 (Smart Grid Pilot, 3 × QA Engineer). Tests: `src/lib/resource-demand.test.ts`, `src/components/project-team.test.ts`.

## 2026-11-11 — Employees list gains project and job role filters
- Resources → Employees filter drawer now carries **Project name** and **Job role** multi-select groups (`projectNameGroup` / `jobRoleGroup` in `src/components/ds/filters.ts`, applied through `matchAnySelected`: empty selection = all, otherwise any selected value matches).
- Job role options come from the Organization Job roles lookup plus any role still carried by an employee, so retired/renamed roles stay filterable; project options come from the portfolio project names.
- Seed fix: one employee allocation referenced the literal "Self-Service BI" instead of project `p-021`, leaving that employee's Related Projects unlinked (store key bumped to `pmo.employees.v10`). Tests: `src/lib/employee-list-filters.test.ts`.

## 2026-11-11 — Employment types gain optional description
- `EmploymentType.description?` in employees-store; Add/Edit dialog has an optional textarea, the list shows a muted Description column ("—" when empty), and search matches description too — matching the other Organization lookup lists. Seeded types carry demo descriptions (store key bumped to `pmo.employees.v9`).

## 2026-11-11 — Approved change requests show new baseline version
- `ApprovalRequest.baselineVersion` set on approval (first = V5 after demo V4); outcome banner shows "New baseline: V5". Milestone gates unaffected. Test: `src/lib/nextBaselineVersion.test.ts`.

## 2026-11-10 — Tab strip scrollbar hidden, arrows are the only affordance
- Added unlayered `.no-scrollbar` (styles.css) because the global unlayered `* { scrollbar-width: thin }` beat Tailwind's layered `[scrollbar-width:none]` utility; `ScrollableTabs` now uses it, so the tab row shows only edge fades + arrow buttons.

## 2026-11-09 — Employee profile back link honors the Team tab
- Team cards carry `from=team&projectId`, so Employee Details shows "Back to team" and returns to that project's Team tab; arriving from the Employees list still shows "Back to Employees" (`src/lib/employee-back.ts`, `src/routes/resources_.employees.$employeeId.tsx`, `src/components/ProjectTeamTab.tsx`, `src/routes/portfolio.$projectId.tsx`).

## 2026-11-09 — Team-based staffing
- Added project Team tab (team from fulfilled requests, Working now / Not working now from task dates, request list) and Request role dialog (Full time / Part time).
- WBS Add role now picks a team member (name + role) or requests a new role dated by the task.
- Resource requests carry scope (Team/Task) and employment; Fulfill defaults to 100% / 50%.

## 2026-11-09 — Resources data aligned with Team-based staffing
- Fulfill dialog: removed the free Allocation slider; allocation is fixed by the request (Full time 100% / Part time 50%), utilization preview uses the peak over the request period. Removed the unused direct-assign dialog.
- Demo data: request seeds carry scope/employment with valid FTE (1 / 0.5); employee allocations reseeded as 100%/50% periods matching fulfilled requests; list utilization derived from allocations (storage v7).
- Utilization Heatmap now shows real monthly allocation % per year; Manpower Planning and Skill Demand are derived from requests and employees (`src/lib/resource-demand.ts`), with tests.

## 2026-11-05 — Work calendar Yearly view restored to month cards

- `src/components/EmployeeWorkCalendar.tsx`: replaced the project×month chip table in the Yearly view with the previous 12-card grid — each card shows the month name, utilization % (red with a red-tinted border when over 100%), a stacked per-project bar, allocated vs available hours, absence days, and the per-project percentage split.
- Added a `MonthStats` type and a `monthStats(monthKey)` prop so the cards reuse the same `employeeMonth` figures as the Salary/Capacity tabs; the route (`src/routes/resources_.employees.$employeeId.tsx`) passes `(m) => employeeMonth(employee, m)`.
- The project/leave/weekend legend now renders only in the Monthly view; the yearly empty state is unchanged.

## 2026-11-05 — Temporary baseline-popup gallery removed

- Deleted `src/routes/validations-preview.tsx`: the nine Save-baseline popups it collected were transferred to Figma, and nothing in the app linked to the route (no sidebar entry, no button, no `Link`), so removal changes no user-facing surface.
- Kept the pattern: a hidden static route that mirrors the real confirm-dialog card and lists every popup of a module side by side, rebuilt on request for other modules and deleted the same way.
- `src/routeTree.gen.ts` regenerated on its own; the route file was the only thing removed.

- 2026-11-05: Baseline save checks now also block circular dependencies and schedule items outside project start/end dates (portfolio.$projectId.tsx, lib/schedule-validation.ts + test).
## 2026-11-04 — Save baseline: summary step removed, confirmation pop-up only
- Change Plan no longer opens the "Save new baseline (vN)" review dialog with its per-section change tables; clicking Save baseline now goes straight to the DS02 confirmation pop-up — "Save a new baseline?" / "This will be the active baseline once it's approved. Current version will be the available version until approval." with Cancel / Save baseline.
- The diff logic that dialog carried moved out of the component into module-level `computeBaselineChanges(baselineSnapshot, currentMilestones, extraChanges)`, and `buildBaselineChangeRequest()` in the route assembles the same ChangeRequest payload, so the approvals detail (Project Info / Project Schedule / Cost / Revenue tables) is unchanged — the review simply happens in the Change Requests module instead of before saving.
- Validations still gate the pop-up: the "Fix before saving the baseline" box keeps listing every blocker first, so nothing became saveable that wasn't before.
- The schedule tab's `setCrDialogOpen` prop became `onRequestBaselineChange`, wired to `requestSaveBaselineChange`, so its approval-gated change path runs the same validation → confirm flow.
- Verified in the preview: edit → Save baseline → the pop-up shows only the two lines above; confirming raises "New baseline sent for approval", switches the header to "Waiting for Approval", and the request appears in Change Requests with its Project Info detail (Name: ERP System Upgrade → ERP System Upgrade II).
- Left as-is deliberately: the first baseline on an unlocked project still saves immediately (no approval involved), so the pop-up's approval wording would not apply there.

## 2026-11-04 — Change Plan Save baseline always clickable; validation dialog lists all errors incl. "No changes".

## 2026-11-04 — Trips tab: heading moved into the pinned period slot
- Trips now reads like Projects & allocation: the `Trips` heading renders in the shared slot row under the tab line (left) beside the year stepper (right), and the duplicate heading inside the tab body was removed, which is what left a full-width empty band above the table.
- Tab body is now just the trips table (`min-w-0`, no extra heading row), so the table starts directly under the slot row.
- Verified in the preview: Trips heading sits at x=280/y=581 with the stepper at x=1374/y=577 — the exact coordinates the allocation heading and stepper occupy — and the table begins at y=647 with no gap.

## 2026-11-04 — Employee tabs: one date control per screen
- Projects & allocation no longer shows the tab-header year: the work calendar already carries its own month/year stepper, so the two date controls were stacked one above the other and repeated the same period.
- The calendar's stepper stays fully bounded by the available years and rolls the year itself (December steps into January of the next year), so nothing was lost by dropping the header copy; the header year remains on Salary, Capacity and Trips, which have no control of their own.
- Verified in the preview: allocation shows only `October 2026`; three forward steps land on `January 2027` and Salary/Capacity/Trips follow to 2027; those three tabs keep their single header year.

## 2026-11-04 — Employee tabs: year control anchored to the divider line
- The tab divider moved from TabsList to the row that holds the tabs and the year control, so the line now runs the full width instead of stopping short of the year; TabsList is overridden with `border-b-0` (resolved by `cn`/tailwind-merge).
- The year control dropped its `xl:pb-1` lift and took the same 40px height as the tab triggers, so its text sits on the same baseline as the tab labels and its bottom is flush with the line.
- Verified in the preview: line spans to the year control's right edge, active underline stays continuous, and the line still renders on the tabs that carry no year (Employee Info, Assigned tasks).

## 2026-11-04 — Header tiles: utilization share moved beside its bar
- The Utilization tile now renders its stacked bar and its percentage on one line (bar flexes, number stays right) instead of the number above a full-width bar, so every one of the eight header tiles carries exactly a label line plus a 20px content line.
- Non-bar tiles switched from wrapping to truncating their value, which keeps a long figure (e.g. `160h / 153.6h`) from adding a second line and breaking the row.
- Measured in the preview: all eight tiles are 64px tall with identical 20px content rows; no overlap or clipping.

## 2026-11-04 — Projects & allocation: table removed, share shown beside project names
- Dropped the Assigned projects table from the employee profile's Projects & allocation tab; the work calendar is now the tab's only content, so the allocation figures are no longer repeated in two places.
- EmployeeWorkCalendar takes the employee's allocation spans and prints each project's percentage next to its name in the legend (e.g. `ERP System Upgrade 58%`); the share is resolved for the period on screen — the month in Monthly view, the whole year in Yearly — so the number always matches the grid being read.
- Verified in the preview: legend reads 58% / 38% in both views, no Assigned projects table remains (only the header count tile keeps that label).

## 2026-11-04 — Add trip drawer: travelers dropdown + field distribution
- Travelers is now the shared MultiSelectField dropdown (no inline name list): trigger shows removable chips, popover lists checkbox rows with a "N selected / Clear all" footer.
- MultiSelectField popover fixed to render at the field's own width (`w-[var(--radix-popover-trigger-width)]` — the old `w-[--var]` form silently ignored it) and rows switched from nested buttons to `div[role=option]` to keep the markup valid.
- Add trip body re-sectioned into Travelers / Trip details / Destination / Dates / Costs with hairline dividers, plus a live Cost per traveler and Total cost summary; body now spreads its sections across the full drawer height (even 18px gaps, no empty band above the footer). Verified 620px drawer, 571px dropdown on 571px field.


## 2026-11-04 — Employee over-utilization alert moved into tab row (right), dismissible with X; resets on year change.

## 2026-11-04 — Removed employee over-utilization alert and Trips hint text.
- 2026-11-04: Change Request approval blocked when a deleted schedule item received actuals after submission (src/lib/cr-conflicts.ts).
- 2026-11-05: Added temporary /validations-preview page with all Save baseline validation popups for Figma handoff (to be deleted).
- 2026-11-09: Employee profile Assigned tasks tab now uses the shared PageToolbar (search + Filter drawer) instead of an inline search + project dropdown.

## 2026-11-09 — Project Team cards
- Team tab shows members as cards with avatar (uploaded photo or initials), member count pill, and click-through to the employee profile.
- Demo data: added 4 employees and 10 fulfilled team requests so ERP System Upgrade has a 12-member team (allocations mirror requests, 100%/50%).
- ERP demo plan: added a current "Stabilisation & Optimisation" phase (Oct–Dec 2026) with one active task per team member so Team cards show Working now.

## 2026-11-10 — Project tabs overflow (temporary)
- Project detail tab row: hidden scrollbar, edge fades and left/right arrow buttons via new ScrollableTabs.

## 2026-11-11 — Request role coverage
- Team tab Request role dialog: "Request for" Full project / Specific task (task dropdown) / Period of time (start & end dates); dates saved on the request.

## 2026-11-17 — Team assign: soft warning when task dates fall outside the member allocation period (non-blocking, "Assign anyway").

## 2026-11-17 — Team demo: Sara full project, Mei Chen period (Oct–Nov 2026), Omar Haddad specific task; task-only members have no + assign button.
- 2026-11-17: Allocation-period warning now uses shared DS02 ConfirmDialog (warning tone).
- 2026-11-22: Salary distribution legend now spans card width with share bars and percentages.
- 2026-11-22: Salary tab: distribution card + month summary card side by side (option 1 trial).

## 2026-11-23 — Feb 2026 zero project charges (Mei)
- Salary tab: months with assigned hours but 0 capacity charge $0 to projects, shown red with a tooltip. Mei Chen demo has Feb 2026 capacity 0.

## 2026-11-23 — Employee date navigator picker + Calendar tab menu
- PeriodStepper label opens a picker: month grid with in-popover year stepping/year list, or a year grid.
- Employee Calendar tab has a chevron menu (Monthly Calendar / Yearly Calendar) replacing the Monthly/Yearly toggle.

## 2026-11-26 — Larger calendar day numbers
- Employee monthly work calendar day numbers: text-sm → text-base, circle 28→32px.

## 2026-11-30 — Deleted employee preview page
- Added temporary hidden route `/deleted-employee-preview` showing read-only deleted-employee states (WBS assignee, task field, meeting attendees, trip travelers, team card, stage-gate assignee, action owner).

## 2026-12-01 — Task date error messages preview
- Added temporary /task-date-errors-preview page showing trip, inactive and deleted assignee blocking popups with descriptions.
