export type GateItemLike = { done: boolean };
export type GateStageLike = { items: GateItemLike[] };

/** A stage is complete only when it has items and every one is checked. */
export function stageComplete(s: GateStageLike | undefined): boolean {
  return !!s && s.items.length > 0 && s.items.every((i) => i.done);
}

/** Items in a stage can be checked only once every earlier stage is complete. */
export function stageUnlocked(stages: GateStageLike[], idx: number): boolean {
  return stages.slice(0, idx).every(stageComplete);
}

/** The current stage is the first one not yet complete (last stage when all are done). */
export function currentStageIndex(stages: GateStageLike[]): number {
  const i = stages.findIndex((s) => !stageComplete(s));
  return i === -1 ? Math.max(0, stages.length - 1) : i;
}
