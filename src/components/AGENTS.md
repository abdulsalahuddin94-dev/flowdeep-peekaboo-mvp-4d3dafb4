# Component architecture
- Use the shared Button filter variant for filter triggers and explicit search-input markers in shared toolbars, so DS02 search/filter tokens apply consistently regardless of placeholder language.
- Reuse CostTypeBadge for cost classifications, with capital/operating semantic tokens and the rounded-rectangle exception defined in DESIGN.md, so all cost tables stay visually consistent without changing financial calculations.
- Reuse CapacityPlanDialog and capacity-plan helpers for profile and employee bulk planning; this prevents divergent period and daily-hour calculations.
- EmployeeAssignmentPeriod uses precise dates and calendar-derived hours without changing allocation buckets; list and calendar share schedule leaf-task selection to prevent display drift.
- Risk Register owns table/heatmap mode and passes one filtered list into both views; this preserves filters, summary cards and project scope during switching.
