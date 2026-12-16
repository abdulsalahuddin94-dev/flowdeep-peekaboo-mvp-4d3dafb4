import { Badge } from "@/components/ui/badge";

/** Shared cost classification treatment for portfolio and project tables. */
export function CostTypeBadge({ type }: { type: "capex" | "opex" | "CapEx" | "OpEx" }) {
  const capital = type.toLowerCase() === "capex";
  return (
    <Badge
      variant="outline"
      className={`h-7 rounded-lg border-transparent px-3 text-xs font-medium ${capital ? "bg-cost-capital-surface text-cost-capital" : "bg-cost-operating-surface text-cost-operating"}`}
    >
      {capital ? "CapEx" : "OpEx"}
    </Badge>
  );
}