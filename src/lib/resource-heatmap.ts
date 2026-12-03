export const HEATMAP_PAGE_SIZE = 20;

export function filterHeatmapMembers<T extends { name: string; role: string; dept: string }>(
  members: T[], query: string, department: string, roles: string[],
): T[] {
  const nameQuery = query.trim().toLowerCase();
  return members.filter((member) =>
    (!nameQuery || member.name.toLowerCase().includes(nameQuery)) &&
    (department === "all" || member.dept === department) &&
    (roles.length === 0 || roles.includes(member.role)),
  );
}