import type { Employee, EmployeeTrip } from "./employees-store";

export type CompanyTrip = { key: string; trip: EmployeeTrip; travelers: { id: string; name: string }[]; totalCost: number };
export type CompanyTripFilters = { query: string; projects: string[]; countries: string[]; employees: string[]; years: string[]; tripType?: "project" | "organization" };

export function companyTrips(employees: Employee[]): CompanyTrip[] {
  const groups = new Map<string, CompanyTrip>();
  for (const employee of employees) {
    for (const trip of employee.trips) {
      const key = JSON.stringify([trip.project ?? "", trip.groupId ?? trip.id]);
      const group = groups.get(key) ?? { key, trip, travelers: [], totalCost: 0 };
      if (!group.travelers.some((v) => v.id === employee.id)) {
        group.travelers.push({ id: employee.id, name: employee.name });
        group.totalCost += trip.ticketsCost + trip.visaCost + trip.perDiemCost;
      }
      groups.set(key, group);
    }
  }
  return [...groups.values()].sort((a, b) => b.trip.from.localeCompare(a.trip.from));
}

export function filterCompanyTrips(trips: CompanyTrip[], filters: CompanyTripFilters): CompanyTrip[] {
  const query = filters.query.trim().toLowerCase();
  const matches = (selected: string[], values: string[]) => !selected.length || values.some((v) => selected.includes(v));
  return trips.filter(({ trip, travelers }) =>
    (!filters.tripType || (filters.tripType === "project") === Boolean(trip.project))
    && (!query || [trip.project, trip.country, trip.city, trip.purpose, trip.milestone, ...travelers.map((v) => v.name)].filter(Boolean).join(" ").toLowerCase().includes(query))
    && matches(filters.projects, [trip.project ?? ""])
    && matches(filters.countries, [trip.country])
    && matches(filters.employees, travelers.map((v) => v.id))
    && (!filters.years.length || filters.years.some((year) => trip.from <= `${year}-12-31` && trip.until >= `${year}-01-01`)));
}