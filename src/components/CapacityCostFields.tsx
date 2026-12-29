import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Link2 } from "@/lib/icons";

const T = {
  en: { capacity: "Capacity (%)", cost: "Cost (%)", linked: "Cost follows capacity (linked). Change it here or later from the employee profile.", custom: "Cost is set on its own: it can be 0 or differ from capacity.", relink: "Link to capacity", peakCapacity: "Peak capacity allocation", peakCost: "Peak cost allocation", after: "after", overCapacity: "Capacity allocation can't exceed 100% in any month of this period.", overCost: "Cost allocation can't exceed 100% in any month of this period." },
  ar: { capacity: "السعة (%)", cost: "التكلفة (%)", linked: "التكلفة تتبع السعة (مرتبطة). غيّرها هنا أو لاحقًا من ملف الموظف.", custom: "التكلفة محددة بشكل مستقل: ممكن تكون 0 أو مختلفة عن السعة.", relink: "ربط بالسعة", peakCapacity: "أعلى تخصيص سعة", peakCost: "أعلى تخصيص تكلفة", after: "بعد", overCapacity: "لا يمكن أن يتجاوز تخصيص السعة 100% في أي شهر من الفترة.", overCost: "لا يمكن أن يتجاوز تخصيص التكلفة 100% في أي شهر من الفترة." },
};
export const CAPACITY_COST_T = T;
const tone = (v: number) => (v > 100 ? "text-rag-red" : v > 80 ? "text-rag-amber" : "text-rag-green");
type Impact = { before: number; after: number } | null;

/**
 * Capacity and cost side by side. Cost starts linked to capacity; typing in it unlinks it,
 * so a placement can carry capacity without cost (or the other way round) from the start.
 */
export function CapacityCostFields({ idPrefix, capacity, cost, onCapacity, onCost, capacityImpact, costImpact, capacityError, costError, minCapacity = 0, lang = "en" }: { idPrefix: string; capacity: number; /** undefined = linked to capacity */ cost?: number; onCapacity: (v: number) => void; onCost: (v: number | undefined) => void; capacityImpact: Impact; costImpact: Impact; capacityError?: string; costError?: string; minCapacity?: number; lang?: "en" | "ar" }) {
  const t = T[lang];
  const linked = cost === undefined;
  const costValue = linked ? capacity : cost;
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
    <div className="flex items-start justify-between gap-3 rounded-md border border-border bg-background/30 p-3 text-xs text-muted-foreground">
      <p className="flex items-start gap-2">{linked && <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden />}<span>{linked ? t.linked : t.custom}</span></p>
      {!linked && <Button type="button" size="sm" variant="ghost" className="h-7 shrink-0 px-2 text-xs" onClick={() => onCost(undefined)}>{t.relink}</Button>}
    </div>
    {(capacityImpact || costImpact) && <div className="space-y-2 rounded-md border border-border bg-background/30 p-3 text-xs">
      {[[t.peakCapacity, capacityImpact, t.overCapacity], [t.peakCost, costImpact, t.overCost]].map(([label, impact, over]) => impact && typeof impact === "object" ? <div key={label as string} className="space-y-1.5">
        <div className="flex justify-between"><span className="text-muted-foreground">{label as string}</span><span className="num-mono"><span className={tone(impact.before)}>{impact.before}%</span> → <span className={`font-medium ${tone(impact.after)}`}>{impact.after}%</span></span></div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary/50"><div className={`h-full rounded-full ${impact.after > 100 ? "bg-rag-red" : impact.after > 80 ? "bg-rag-amber" : "bg-accent"}`} style={{ width: `${Math.min(impact.after, 100)}%` }} /></div>
        {impact.after > 100 && <p className="text-rag-red">{over as string}</p>}
      </div> : null)}
    </div>}
  </div>;
}
