# Library rules
- Read a request's share of capacity through requestCapacityPercent; requests store capacityPercent and legacy Full/Part time rows fall back to 100/50, so staffing maths has one source.
- Direct allocations from Resources are saved as an already-fulfilled period request plus the employee allocation (direct-allocation.ts), because Team membership is derived from requests.
- Fulfilled requests retain per-person placements (capacity and precise period); Team and request summaries read those placements, while employee allocation records remain the monthly finance source. Monthly edits split those records without changing request IDs or other months.
