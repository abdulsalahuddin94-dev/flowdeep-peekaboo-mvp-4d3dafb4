# Library rules
- Read a request's share of capacity through requestCapacityPercent; requests store capacityPercent and legacy Full/Part time rows fall back to 100/50, so staffing maths has one source.
- Direct allocations from Resources are saved as an already-fulfilled period request plus the employee allocation (direct-allocation.ts), because Team membership is derived from requests.
