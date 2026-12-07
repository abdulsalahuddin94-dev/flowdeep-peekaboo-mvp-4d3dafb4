export type GateItemLike = { done: boolean };
export type GateStageLike = { items: GateItemLike[]; completed: boolean };

export function canCompleteSavedGate(editable: boolean, itemCount: number, unsavedChanges: boolean): boolean {
  return editable && itemCount > 0 && !unsavedChanges;
}

export function editGateChecklistItem<T extends { task: string; role: string }>(items: T[], idx: number, task: string, role: string): T[] {
  if (!task.trim()) return items;
  return items.map((item, i) => i === idx ? { ...item, task: task.trim(), role } : item);
}

export function deleteGateChecklistItem<T>(items: T[], idx: number, deletedCount: number) {
  if (idx < 0 || idx >= items.length) return { items, deletedCount };
  return { items: items.filter((_, i) => i !== idx), deletedCount: deletedCount + 1 };
}

/** A stage is complete only after Complete Stage commits it with every item checked. */
export function stageComplete(s: GateStageLike | undefined): boolean {
  return !!s && s.completed && s.items.length > 0 && s.items.every((i) => i.done);
}

/** Checking every item is not enough: each earlier stage must be explicitly completed. */
export function stageUnlocked(stages: GateStageLike[], idx: number): boolean {
  return stages.slice(0, idx).every(stageComplete);
}

/** The current stage is the first one not explicitly completed. */
export function currentStageIndex(stages: GateStageLike[]): number {
  const i = stages.findIndex((s) => !stageComplete(s));
  return i === -1 ? Math.max(0, stages.length - 1) : i;
}

/** Bulk-check and commit the current stage; locked, empty and completed stages stay unchanged. */
export function completeGateStage<T extends GateStageLike>(stages: T[], idx: number, confirmed = false): T[] {
  if (!confirmed) return stages;
  const stage = stages[idx];
  if (!stage || stage.items.length === 0 || stageComplete(stage) || !stageUnlocked(stages, idx)) return stages;
  return stages.map((s, i) => (i === idx
    ? { ...s, completed: true, items: s.items.map((item) => ({ ...item, done: true })) }
    : s) as T);
}

export type ClosureTask = { name: string; kind: string; startDate: string; endDate: string; assignee?: string; progress?: number };
export type ClosureTrip = { key: string; city: string; country: string; from: string; until: string };

/** Closure may only complete cleanly when every task is done and no trip starts after today (YYYY-MM-DD). */
export function closureIssues<T extends ClosureTask, R extends ClosureTrip>(tasks: T[], trips: R[], today: string) {
  return {
    openTasks: tasks.filter((t) => t.kind.toLowerCase() === "task" && (t.progress ?? 0) < 100),
    futureTrips: trips.filter((t) => t.from > today),
  };
}
