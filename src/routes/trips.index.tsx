import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { PageToolbar, type MultiFilterGroup } from "@/components/ds/PageToolbar";
import { EmptyState } from "@/components/ds/EmptyState";
import { TravelersCell } from "@/components/ProjectTripsTab";
import { StyledTable, StyledTableBody, StyledTableCell, StyledTableHead, StyledTableHeader, StyledTableHeaderRow, StyledTableRow } from "@/components/StyledTable";
import { useEmployees } from "@/lib/employees-store";
import { useProjects } from "@/lib/projects-store";
import { companyTrips, filterCompanyTrips } from "@/lib/company-trips";
import { useEmptyPreview } from "@/lib/empty-preview";
import { formatDateWithYear } from "@/lib/date-format";
import { dollars } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Plus } from "@/lib/icons";

export const Route = createFileRoute("/trips/")({
  component: CompanyTripsPage,
  head: () => ({ meta: [
    { title: "Company Trips · Nexus PMO" },
    { name: "description", content: "Business trips across the company, with travelers, project links, dates, costs, search and filters." },
    { property: "og:title", content: "Company Trips · Nexus PMO" },
    { property: "og:description", content: "View company-wide travel by project, destination, employee and year." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

const T = {
  en: { title: "Trips", search: "Search destination, project or traveler", project: "Project", country: "Country", employee: "Employee", year: "Year", allProjects: "All projects", allCountries: "All countries", allEmployees: "All employees", allYears: "All years", destination: "Destination", purpose: "Purpose", travelers: "Travelers", travel: "Travel dates", work: "Trip work dates", total: "Total cost", empty: "No trips yet", noMatch: "No trips match these filters", noMatchDescription: "Try another search or clear your filters.", unlinked: "No project" },
  ar: { title: "الرحلات", search: "ابحث بالوجهة أو المشروع أو المسافر", project: "المشروع", country: "الدولة", employee: "الموظف", year: "السنة", allProjects: "كل المشاريع", allCountries: "كل الدول", allEmployees: "كل الموظفين", allYears: "كل السنوات", destination: "الوجهة", purpose: "الغرض", travelers: "المسافرون", travel: "تواريخ السفر", work: "تواريخ العمل في الرحلة", total: "إجمالي التكلفة", empty: "لا توجد رحلات بعد", noMatch: "لا توجد رحلات تطابق الفلاتر", noMatchDescription: "جرّب بحثًا آخر أو امسح الفلاتر.", unlinked: "بدون مشروع" },
};

function CompanyTripsPage() {
  const t = T.en;
  const { employees } = useEmployees();
  const { projects } = useProjects();
  const { enabled: emptyPreview } = useEmptyPreview();
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState<string[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [people, setPeople] = useState<string[]>([]);
  const [years, setYears] = useState<string[]>([]);
  const trips = useMemo(() => companyTrips(employees), [employees]);
  const filtered = filterCompanyTrips(trips, { query, projects: projectFilter, countries, employees: people, years });
  const options = (values: string[]) => [...new Set(values)].sort().map((value) => ({ value, label: value }));
  const group = (key: string, label: string, value: string[], onChange: (value: string[]) => void, all: string, choices: { value: string; label: string }[]): MultiFilterGroup => ({ key, label, value, onChange, mode: "multi", searchable: true, showAll: true, options: [{ value: "all", label: all }, ...choices] });
  const travelers = [...new Map(trips.flatMap((v) => v.travelers).map((v) => [v.id, { value: v.id, label: v.name }])).values()].sort((a, b) => a.label.localeCompare(b.label));
  const yearOptions = options(trips.flatMap(({ trip }) => {
    const start = Number(trip.from.slice(0, 4)); const end = Number(trip.until.slice(0, 4));
    return Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => String(start + i));
  }));
  return <div className="min-w-0 space-y-6">
    <PageHeader title={t.title} actions={<Button variant="primary" asChild><Link to="/trips/new" search={{ back: "/trips" }}><Plus className="me-1 h-4 w-4" />{T.en === t ? "Add trip" : "إضافة رحلة"}</Link></Button>} />
    <PageToolbar query={query} onQueryChange={setQuery} placeholder={t.search} filterGroups={[
      group("project", t.project, projectFilter, setProjectFilter, t.allProjects, options(trips.map((v) => v.trip.project ?? "")).map((v) => ({ ...v, label: v.value || t.unlinked }))),
      group("country", t.country, countries, setCountries, t.allCountries, options(trips.map((v) => v.trip.country))),
      group("employee", t.employee, people, setPeople, t.allEmployees, travelers),
      group("year", t.year, years, setYears, t.allYears, yearOptions),
    ]} />
    {emptyPreview || !trips.length ? <EmptyState art="calendar" title={t.empty} /> : !filtered.length ? <EmptyState art="search" title={t.noMatch} description={t.noMatchDescription} /> :
    <StyledTable>
      <StyledTableHeader><StyledTableHeaderRow>{[t.destination, t.project, t.purpose, t.travelers, t.travel, t.work, t.total].map((label) => <StyledTableHead key={label}>{label}</StyledTableHead>)}</StyledTableHeaderRow></StyledTableHeader>
      <StyledTableBody>{filtered.map(({ key, trip, travelers: members, totalCost }) => {
        const project = projects.find((p) => p.name === trip.project);
        return <StyledTableRow key={key}>
          <StyledTableCell><div className="font-medium">{trip.city}</div><div className="text-xs text-muted-foreground">{trip.country}</div></StyledTableCell>
          <StyledTableCell>{project ? <Link to="/portfolio/$projectId" params={{ projectId: project.id }} search={{ tab: "Trips" }} className="text-accent hover:underline">{project.name}</Link> : trip.project || <span className="text-muted-foreground">{t.unlinked}</span>}</StyledTableCell>
          <StyledTableCell className="max-w-64 whitespace-normal">{trip.purpose || "—"}</StyledTableCell>
          <StyledTableCell><TravelersCell travelers={members} employees={employees} /></StyledTableCell>
          <StyledTableCell className="whitespace-nowrap"><div>{formatDateWithYear(trip.from)}</div><div className="text-muted-foreground">{formatDateWithYear(trip.until)}</div></StyledTableCell>
          <StyledTableCell className="whitespace-nowrap"><div>{formatDateWithYear(trip.workFrom)}</div><div className="text-muted-foreground">{formatDateWithYear(trip.workUntil)}</div></StyledTableCell>
          <StyledTableCell className="num-mono">{dollars(totalCost)}</StyledTableCell>
        </StyledTableRow>;
      })}</StyledTableBody>
    </StyledTable>}
  </div>;
}