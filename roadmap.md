# Roadmap
- [x] Prepare and verify Mei's November Calendar examples: Leave, Meeting, Trip and Holiday.
- [x] Save baseline: drop the pre-save summary dialog, keep only the confirmation pop-up with the approval wording; verify end to end and log.
- [x] Trips tab: heading into the pinned slot row beside the year stepper, duplicate in-body heading removed so the empty band above the table is gone; verify and log.
- [x] Add trip drawer: Travelers as the shared multi-select dropdown at field width, body re-sectioned and spread across the drawer height.
- [x] Employees: drop Capacity/Salary from Add employee; monthly per-month salary & capacity with bulk 12-month plan and per-month override from the profile.
- [x] Employee profile: Business trips & Training plan section affecting available capacity; monthly project utilization % table; over-utilization alert.
- [x] WBS role requests land on the Requests page with task name and full period; verify and log all of the above.
- [x] Spread the project cash-flow demo events across 2026 so the Overview chart shows ups and downs; verify and log.
- [x] Project Overview: tidy the card layout and move Cash Flow Forecast to the bottom; verify and log.
- [x] Add project Overview monthly Cash Flow Forecast without Project type, using project timeline year navigation; test and verify.
- [x] Rename the Approvals module to Change Requests across nav, headings, links, banners, empty state and routes; verify navigation and log.
- [x] Match Approval Current cost/revenue to project breakdown tables with read-only expandable actuals; verify both tabs and log.
- [x] Cash Flow Forecast: remove the Monthly | Yearly toggle and keep Monthly as the only (default) view; verify year arrows and build.
- [x] Correct project record breadcrumbs to the matching register/meeting tab and restore Add action popups; verify navigation and creation.
- [x] Action details: remove Source/Project sidebar, put edit controls below fields, improve Comments & Updates; verify editing and comment updates.
- [x] Standalone record pages: full width, contextual DS02 navigation and consistent Save / Save Update + Cancel; verify PMO and project entry points.
- [x] Financials: three-year cash-flow demo, matching Project type control colors, and four chart-local illustrated empty states; verify and log.
- [x] Standalone New/Edit pages for Risk, Issue and Meeting, plus one Action details page; quick-view drawers kept and the stacked popups removed.
- [x] Verify create and update flows end to end in the browser, then log in SESSIONS.md.
- [x] Improve employee details layout: lighter metrics, clear tab spacing and balanced profile/allocation overview; verify all tabs.
- [x] Cash Flow Forecast: move Inflow / Outflow / Cumulative net legend below the chart.
- [x] Employment types: Organization lookup and employee creation/filter integration.
- [x] Read-only employee page: monthly salaries and project charges, leave, assignments, tasks, capacity and utilization.
- [x] Verify employee creation, lookup changes, detail navigation and monthly views; log the work.
- [x] Cash Flow Forecast: bounded year arrows and Yearly-to-monthly year drill-down, with navigation and aggregation tests.
- [x] Cash Flow Forecast: chart-local Project type multiselect with All default; explain multiyear display options without changing the timeline yet.
- [x] Change Plan: stay on the tab the PM is already on (Schedule / Cost / Revenue) instead of jumping to Basic info.
- [x] Approvals: drop the status tabs — one table for all requests with a Status filter group in the drawer; remove the project overview from the approval review page.
- [x] Add Basic info as the first Change Plan tab, reusing all Edit Project fields without its summary and preserving draft edits across tabs.
- [x] Approval review: decided (approved/rejected) requests hide the Current plan tables and show the decision banner with the decider's comment.
- [x] Approvals inbox views shown as status tabs (Pending / Approved / Rejected) under the header, replacing the inbox and status filters.- [x] Hide the change-count badge from the Change Plan banner.
- [x] Rule the changes table rows (header + between rows) in the Save baseline popup and approval review, and narrow that popup.
- [x] Bound action comments scrolling; apply natural-case/Poppins design rules and left-positioned search.
- [x] Risk Register: drop the Score column and show the score inside the severity tooltip.
- [x] Cap action comments to two visible cards before the list scrolls.
- [x] Attendee name field: plain text input for both Internal and External parties in the meetings composer.


- [x] Compact Project Schedule: stacked Duration dates, plain dependency/financial counts, and verify detail navigation at smaller laptop widths.

- [x] Add PMO-level Action Tracker module (all projects) in the sidebar before Approvals.
- [x] Add PMO-level Meetings module (all projects) in the sidebar before Approvals.
- [x] Log both modules in SESSIONS.md and verify with the browser.

- [x] Meeting side drawer reuses LinkedActions with hover Edit/Delete, update status, and delete confirmation.

- [x] Remove the Issue View CTA and open Issue details from the full row.
- [x] Move Status to the final column in Risk and Issue tables and swap it with actions on row hover.
- [x] Reorganize the Log/Edit Issue popup alignment and rename Target date for closure to Target closure date.
- [x] Update SESSIONS.md and verify the build and interactions.
- [x] Standardize every user-visible date: `DD MMM, YYYY` with year and `DD MMM` without year.
- [x] Document the date-display rule in the Design System and session log.
- [x] Verify date rendering across representative modules and both EN/AR layouts.
- [x] Show expected revenue beside the revenue plan total with a variance note.
- [x] Cap revenue Collected at 100% (block payments above planned, block lowering planned below received).
- [x] Show number labels in the risk status-update Probability/Impact dropdowns.
- [x] Show multiple predecessors clearly inside Progress Update task details, with a five-dependency demo.
- [x] Make Schedule Health distinguish On Track, Off Track, and Overdue across WBS and Gantt.
- [x] Update schedule demo data so all three health states are visible and verify the interactions.
- [x] Match the Progress Update dialog to the approved task-focused layout and remove the Close footer action.
- [x] Limit Progress Update to lowest-level tasks and remove the in-dialog task picker.
- [x] Move the Schedule health toggle beside the Project Schedule heading.
- [x] Keep the Status column unchanged when Schedule health highlighting is enabled.
- [x] Align the Approvals module with DS02 toolbar, table, pills, pagination, details drawer, and form dialog patterns.
- [x] Replace the Risk & Issues KPI for Open Risks with the Low Risks severity count.
- [x] Give the WBS burger menu its own narrow hover-only actions column and make the Financial Link chip clickable.
- [x] Show Planned % next to Actual % on Portfolio project cards with a planned marker on the progress bar.
- [x] Add a project Action Tracker tab (Risk / Issue / Meeting / General actions, owner, responsibility, due date, derived Overdue, filters, My actions, comments & updates).
- [x] Show linked actions in Risk and Issue drawers and rename their history to Comments & Updates.
- [x] Simplify project Issue/Risk summary labels, move Risks Summary left, and open selected risks from Overview.
- [x] Add search and filters to Cost Recognition and Revenue Recognition tables.
- [x] Dim plan-changing WBS row actions in view-only mode with the plain arrow cursor, show the hint tooltip only after a steady ~1s hover, and keep them inert while Progress Update remains available.
- [x] Central Responsibility Types lookup in Organization (English-only names, Internal/External, deactivate, delete guard) consumed by Action Tracker, Risk/Issue plans, and Meetings.
- [x] Remove the Color field and Color column from Responsibility Types entirely.
- [ ] Verify the Responsibility dropdowns list lookup values in Action Tracker / Mitigation plan / Meetings, then log in SESSIONS.md.
- [x] Replace action-row entry with the Official Holidays-style composer: add via +, then edit/delete from the scrollable list below.
- [x] Move the Action Tracker KPI cards below the search and filter toolbar (matching Cost Breakdown).
- [x] Confirm the baseline scope: Schedule/Cost/Revenue follow the Change Plan flow; Risk & Issues, Action Tracker, Meetings, Recent Activity, and Status Reports stay editable without a Change Plan.
- [x] (2026-10-06) Risk Register & Issues Log: move KPI cards below search/filter; cards react to filters. Also: action-composer commit button becomes a check icon while editing a row. (done)

- [x] Match Risk/Issue Add action popups to the compact inline Action plan reference and verify linked action creation.
- [x] Risk Register table: drop Probability/Impact columns, show them as a hover tooltip on Score/Severity badges.
- [x] Rename Mitigation plan column to Mitigation action; count shows the total only, hover shows X of Y.
- [x] Issues Log: remove the Impact column from the table (module and project views); impact stays in the issue details panel.
- [x] Approval review page: remove the change search field from all three plan tabs, keeping paging.
- [x] Approvals module: remove the reminder action from table rows, the details drawer, and the review page header.
- [x] Approval review header: remove the type/status tag badges and present Approvers inside the header alongside the other meta data.
- [x] Approvals: hide Approvers (table column, review header, drawer) temporarily and switch to a single-approver flow — one decision by any signed-in user resolves the request immediately.

- [x] Match Save new baseline popup changes to the Approvals table using a shared three-tab changes display.

- [x] Approval review: project basic info rendered as the project-page header layout (ProjectOverviewHeader).
- [x] Financials Overview: Actuals by Project Type badge shows the profit/loss amount instead of a percentage.

- [x] Add the item type column to the Project Schedule changes table only (baseline popup and approval review).
- [x] Profit Share donut: Top 6 + Others with all-types dialog and demo data.
- [x] Employee profile: replace the lavender pill back button with the standard plain back link + breadcrumb used on other record pages; verify and log.

## Current
- [x] Match Cost Milestone and project Cost Breakdown classification labels to the supplied references: confirmed lavender CapEx, blue OpEx and rounded rectangles; both tables browser-verified.
- [x] Stage Gates: require saved changes before Complete stage, remove its icon, circular row actions and Assignee label; 14 tests and browser flow verified.
- [x] Stage Gates: shared top add/edit composer, immediate draft deletion and counted confirmation on Save; 11 tests and browser flow verified.
- [x] Stage Gates: replace Next stage with Complete Stage bulk completion, automatic next-stage unlocking, completed-stage read-only mode and delete confirmation; test and browser-verify.
- [x] Utilization Heatmap: 20 members per page, shared numbered pagination, role filter and member-name search; tested and browser-verified.
- [x] Employee Salary: compact donut/breakdown layout, current-month default and monthly navigator updating the chart; test, verify and log.
- [x] Team card Assign to task: allow selecting and assigning multiple tasks to the same member in one action; verify and log.
- [x] Employment Types: add and verify Has employees, Project and Role filters in the shared drawer.
- [x] Explain the “Filter by has employees design is missing” comment from the supplied screenshot; it concerns Employment Types with/without linked employees, not Requests. No implementation requested.
- [x] Employees table: Status column with hover Delete/Edit/Activate-Deactivate, Employee Number column, department under name (2026-10-29)
- [x] Employee profile: show the Year selector only on the year-driven tabs (allocation, salary, capacity, trips) and drop the duplicate inline year labels; verify and log.

- [x] Employee profile header: match reference design (keep our badges/tags)
- [x] Requests tables: Type column renamed to Request for with Project / Task / Period values; verified and logged.
- [x] Employment types: clicking the Employees count opens a popup with those employees' names; clicking a name opens that employee's profile. Verified and logged.

- [x] WBS Role column: name above role, headcount number removed; Team card assign button uses the secondary variant. Verified and logged.
- [x] Assign to task: remove the "Currently assigned to …; it will be reassigned." hint; verify the dialog and log.
- [x] Rename Add role / Edit role to Add Assignee / Edit Assignee in the WBS menu, dialog title, table column and popup field; verify and log.
- [x] Assign to task: allocation-period warning shown as a separate confirmation popup after Assign, with Cancel / Assign anyway; verify and log.
- [x] WBS Request new role: reuse the Team request dialog with Specific task, the opening task and one employee locked; add Pick from the team instead, verify and log.
- [x] Employee page: rename Projects & allocation tab to Calendar; show meetings, trips and holidays.
- [x] Employee Calendar: mark weekends from the employee's selected Organization calendar in monthly and yearly views; test, browser-verify and log.
- [x] Employee Calendar: suppress project-work bars on weekend cells while preserving other calendar markers; test, browser-verify and log.
- [x] Employee page: read-only Actions tab before Trips.
- [x] Employees table: row checkboxes + bulk Set Capacity button (disabled until selection).
- [x] Meeting form: attendees dropdown from Resources employees.
- [x] Action Tracker: Owner dropdown from Resources employees.
- [x] Trip creation: Country and City dropdowns.
- [x] Write a Figma-ready summary of all changes from 2026-11-25 to 2026-11-26
- [x] Team card / request period: cover every time case (hours in one day, 2-3 days + hours, days only)

- [x] Empty states: make the topbar wand toggle show an empty state on every page that has none yet (Utilization Heatmap, Financials overview, Portfolio search, Project Team tabs); verify in the browser and log.
- [x] Utilization Heatmap: add an "Over Allocated" example for an employee with zero capacity (assigned hours but no available capacity); verify and log.
- [x] Utilization Heatmap: recolor buckets — under 100% yellow #FFBC1C, exactly 100% green #007D6C, over 100% red #C7222E; update legend and verify.
- [x] Checklist composer: drop the cross cancel button (apply with the check only) and replace every tick-in-circle with a plain check mark; verify and log.
- [x] Employee creation: select Organization work calendar; remove list utilization; simplify profile and prioritize in-progress assigned projects.
- [x] Salary: monthly distribution heading and project-charge percentages.
- [x] Capacity: synchronized start/end/month count, calendar or fixed days, daily hours and monthly/available days; separate leave and overtime tab.
- [x] Assigned tasks: days beside dates and working-hours tooltip; merge risk table/heatmap under shared filters.
- [x] Test calculations and browser flows; log and commit.

- [x] Overtime confirmed as a dated hours-only register: no capacity or salary effect; logged in SESSIONS.md.
- [x] Overtime: demo records, DS02 edit actions and Delete confirmation; verified and logged.
- [x] Add company-wide Trips below Meetings with search and filters; verified and logged.
- [x] Trips: Add trip CTA with required Project selection; verify and log.
- [x] Leaves: match Overtime editing and Organization row actions; keep Delete confirmation and verify.
- [x] Trips: use Primary variant for Add trip CTA.
- [x] Employee demo: 4 assigned projects with 2 In progress; white total and accented in-progress count.
- [x] Salary: selected month in chart heading and a separate Project charges percentage column.
- [x] Capacity: mode radios first; Organization calendar supplies and hides daily capacity.
- [x] Employee tabs: Leaves and Overtime directly after Calendar.
- [x] Trips: Project trips / Organization trips views; organization creation has no project or milestone.
- [x] Assigned tasks: separate Assignment period and Duration, with working hours on Duration hover.
- [x] Run focused tests and browser flows; update SESSIONS.md and commit.
- [x] Split project Risks and Issues tabs; rename Collected to Recognized; remove Employees summary cards; new heatmap bands.
- [x] Request role capacity %, Resources Add allocation flow, employee Projects & allocation monthly table; verified.
- [x] Project Schedule fixed header — user confirmed keeping the existing header unchanged; no app changes requested.

- [x] Fulfill: multi-person capacity split with individual editable periods and percentages, consistent Team and assignments.
- [x] Projects & allocation: hover Edit for monthly project percentages, preserving other months.
- [x] Verify allocation rules and browser flows; log and commit.

- [x] Allow confirming Fulfill below requested capacity, without forcing 100% coverage.
