import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const T = {
  en: { capacity: "Capacity (%)", cost: "Cost (%)", hint: "Cost starts at the capacity value and is independent once saved. It goes to Cost allocation approval before it is charged.", peakCapacity: "Peak capacity allocation", peakCost: "Peak cost allocation", after: "after", overCapacity: "Capacity allocation can't exceed 100% in any month of this period.", overCost: "Cost allocation can't exceed 100% in any month of this period." },
  ar: { capacity: "السعة (%)", cost: "التكلفة (%)", hint: "تبدأ التكلفة بقيمة السعة وتصبح مستقلة بعد الحفظ، وتُرسل لاعتماد تخصيص التكلفة قبل احتسابها.", peakCapacity: "أعلى تخصيص سعة", peakCost: "أعلى تخصيص تكلفة", after: "بعد", overCapacity: "لا يمكن أن يتجاوز تخصيص السعة 100% في أي شهر من الفترة.", overCost: "لا يمكن أن يتجاوز تخصيص التكلفة 100% في أي شهر من الفترة." },
};
export const CAPACITY_COST_T = T;
const tone = (v: number) => (v > 100 ? "text-rag-red" : v > 80 ? "text-rag-amber" : "text-rag-green");
type Impact = { before: number; after: number } | null;

/**
 * Capacity and cost side by side. Cost starts at the capacity value until typed in;
 * so a placement can carry capacity without cost (or the other way round) from the start.
 */
export function CapacityCostFields({ idPrefix, capacity, cost, onCapacity, onCost, capacityImpact, costImpact, capacityError, costError, minCapacity = 0, lang = "en" }: { idPrefix: string; capacity: number; /** undefined = linked to capacity */ cost?: number; onCapacity: (v: number) => void; onCost: (v: number | undefined) => void; capacityImpact: Impact; costImpact: Impact; capacityError?: string; costError?: string; minCapacity?: number; lang?: "en" | "ar" }) {
  const t = T[lang];
  const costValue = cost === undefined ? capacity : cost;
  const num = (raw: string) => (raw === "" ? Number.NaN : Number(raw));
  return <div className="space-y-3">
    <div className="grid grid-cols-2 gap-3">
      <Field label={t.capacity} htmlFor={`${idPrefix}-capacity`} required error={capacityError}>
        <Input id={`${idPrefix}-capacity`} type="number" inputMode="numeric" min={minCapacity} max={100} step={1} value={Number.isFinite(capacity) ? capacity : ""} onChange={(e) => onCapacity(num(e.target.value))} />
      </Field>
      <Field label={t.cost} htmlFor={`${idPrefix}-cost`} required error={costError}>
        <Input id={`${idPrefix}-cost`} type="number" inputMode="numeric" min={0} max={100} step={1} value={Number.isFinite(costValue) ? costValue : ""} onChange={(e) => onCost(num(e.target.value))} />
      </Field>
    </div>
    <p className="text-xs text-muted-foreground">{t.hint}</p>
    {(capacityImpact || costImpact) && <div className="space-y-2 rounded-md border border-border bg-background/30 p-3 text-xs">
      {[[t.peakCapacity, capacityImpact, t.overCapacity], [t.peakCost, costImpact, t.overCost]].map(([label, impact, over]) => impact && typeof impact === "object" ? <div key={label as string} className="space-y-1.5">
        <div className="flex justify-between"><span className="text-muted-foreground">{label as string}</span><span className="num-mono"><span className={tone(impact.before)}>{impact.before}%</span> → <span className={`font-medium ${tone(impact.after)}`}>{impact.after}%</span></span></div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary/50"><div className={`h-full rounded-full ${impact.after > 100 ? "bg-rag-red" : impact.after > 80 ? "bg-rag-amber" : "bg-accent"}`} style={{ width: `${Math.min(impact.after, 100)}%` }} /></div>
        {impact.after > 100 && <p className="text-rag-red">{over as string}</p>}
      </div> : null)}
    </div>}
  </div>;
}
