# Component architecture
- Reuse CostTypeBadge in cost milestone and cost breakdown tables so classification labels share one visual treatment without changing financial calculations.
- Reuse CapacityPlanDialog and capacity-plan helpers for profile and employee bulk planning; this prevents divergent period and daily-hour calculations.
- EmployeeAssignmentPeriod uses precise dates and calendar-derived hours without changing allocation buckets; list and calendar share schedule leaf-task selection to prevent display drift.
- Risk Register owns table/heatmap mode and passes one filtered list into both views; this preserves filters, summary cards and project scope during switching.
