import type { RiskRecord } from './risk-store';
export function filterRiskView(rows: RiskRecord[], filters: { query: string; projects: string[]; categories: string[]; severity: string; status: string }, severityOf: (score: number) => string) {
 const query = filters.query.trim().toLowerCase();
 return rows.filter((r) => (!query || r.title.toLowerCase().includes(query)) && (!filters.projects.length || filters.projects.includes(r.project)) && (!filters.categories.length || filters.categories.includes(r.category)) && (filters.severity === 'all' || severityOf(r.score) === filters.severity) && (filters.status === 'all' || r.status === filters.status));
}
