import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One color per project, in the same order everywhere the split is drawn. */
export const SPLIT_COLORS = ["bg-accent", "bg-rag-blue", "bg-rag-green", "bg-rag-amber", "bg-accent-secondary"];
export const splitColor = (index: number) => SPLIT_COLORS[index % SPLIT_COLORS.length];

/**
 * A 0-100% bar split between projects. Each handle sits on the border after a project:
 * dragging it moves share between that project and the next one (or the unallocated rest after the last).
 * The total can never pass 100%.
 */
export function AllocationSplitSlider({ items, onChange, unallocatedLabel = "Unallocated", ariaLabel, legend = true }: { items: { key: string; label: string; value: number; /** Keeps a project's color the same across several sliders. */ colorIndex?: number }[]; onChange: (values: Record<string, number>) => void; unallocatedLabel?: string; ariaLabel: string; /** Off when SplitShareInputs already names each project; only the unallocated rest is shown. */ legend?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const values = items.map((i) => Math.max(0, Number.isFinite(i.value) ? i.value : 0));
  const total = values.reduce((a, b) => a + b, 0);
  const scale = total > 100 ? 100 / total : 1;
  const shown = values.map((v) => v * scale);
  const bounds = shown.map((_, i) => shown.slice(0, i + 1).reduce((a, b) => a + b, 0));

  const moveBoundary = (index: number, position: number) => {
    const start = index === 0 ? 0 : bounds[index - 1];
    const end = index < items.length - 1 ? bounds[index + 1] : 100;
    const p = Math.round(Math.min(end, Math.max(start, position)));
    const next = shown.map((v) => Math.round(v));
    next[index] = p - Math.round(start);
    if (index < items.length - 1) next[index + 1] = Math.round(end) - p;
    onChange(Object.fromEntries(items.map((item, i) => [item.key, Math.max(0, next[i])])));
  };
  const positionOf = (clientX: number) => {
    const rect = track.current?.getBoundingClientRect();
    return rect && rect.width ? ((clientX - rect.left) / rect.width) * 100 : 0;
  };

  return <div className="space-y-3">
    <div ref={track} className="relative h-3 w-full rounded-full bg-muted/40" role="group" aria-label={ariaLabel}>
      <div className="absolute inset-0 flex overflow-hidden rounded-full">
        {items.map((item, i) => <div key={item.key} className={cn("h-full transition-[width] duration-75", splitColor(item.colorIndex ?? i))} style={{ width: `${shown[i]}%` }} />)}
      </div>
      {items.map((item, i) => <button
        key={item.key}
        type="button"
        role="slider"
        aria-label={i < items.length - 1 ? `${item.label} / ${items[i + 1].label}` : `${item.label} / ${unallocatedLabel}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(values[i])}
        className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none rounded-full border-2 border-background bg-foreground shadow outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ left: `${bounds[i]}%` }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) moveBoundary(i, positionOf(e.clientX)); }}
        onKeyDown={(e) => {
          const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          moveBoundary(i, bounds[i] + step);
        }}
      />)}
    </div>
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {legend && items.map((item, i) => <li key={item.key} className="inline-flex items-center gap-1.5"><span className={cn("h-2.5 w-2.5 rounded-full", splitColor(item.colorIndex ?? i))} />{item.label} <span className="num-mono text-foreground">{Math.round(values[i] * 100) / 100}%</span></li>)}
      {total < 100 && <li className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-muted/60" />{unallocatedLabel} <span className="num-mono text-foreground">{Math.round((100 - total) * 100) / 100}%</span></li>}
    </ul>
  </div>;
}

/** Small number fields, side by side, one per project, for people who prefer typing over dragging. */
export function SplitShareInputs({ idPrefix, items, onChange, note }: { idPrefix: string; items: { key: string; label: string; value: string; colorIndex?: number }[]; onChange: (key: string, value: string) => void; note?: (key: string) => ReactNode }) {
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
    {items.map((item, i) => <div key={item.key} className="min-w-0 space-y-1.5 rounded-lg border border-border bg-background/30 p-2">
      <label htmlFor={`${idPrefix}-${i}`} className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-foreground" title={item.label}><span className={cn("h-2 w-2 shrink-0 rounded-full", splitColor(item.colorIndex ?? i))} aria-hidden /><span className="truncate">{item.label}</span></label>
      <div className="relative">
        <input id={`${idPrefix}-${i}`} type="number" min={0} max={100} inputMode="numeric" value={item.value} onChange={(e) => onChange(item.key, e.target.value)} className="num-mono h-8 w-full rounded-md border border-input bg-[var(--field-bg-filled)] pe-6 ps-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        <span className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
      </div>
      {note && <div className="num-mono truncate text-[11px] text-muted-foreground">{note(item.key)}</div>}
    </div>)}
  </div>;
}
