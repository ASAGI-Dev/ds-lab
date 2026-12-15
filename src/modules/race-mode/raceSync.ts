import type { StepFrame } from "../../core/engine/types";

export interface PairedRaceState<TLeft, TRight> {
  readonly leftFrame: StepFrame<TLeft>;
  readonly rightFrame: StepFrame<TRight>;
}

/**
 * Aligns two independent StepFrame timelines operation-by-operation so both
 * contenders start and finish every operation together on one shared TimelinePlayer.
 */
export function pairRaceTimelines<TLeft, TRight>(
  leftFrames: readonly StepFrame<TLeft>[],
  rightFrames: readonly StepFrame<TRight>[],
): StepFrame<PairedRaceState<TLeft, TRight>>[] {
  const leftByOp = new Map<number, StepFrame<TLeft>[]>();
  const rightByOp = new Map<number, StepFrame<TRight>[]>();

  let maxOp = 0;
  for (const f of leftFrames) {
    if (f.opIndex > maxOp) maxOp = f.opIndex;
    const list = leftByOp.get(f.opIndex) ?? [];
    list.push(f);
    leftByOp.set(f.opIndex, list);
  }
  for (const f of rightFrames) {
    if (f.opIndex > maxOp) maxOp = f.opIndex;
    const list = rightByOp.get(f.opIndex) ?? [];
    list.push(f);
    rightByOp.set(f.opIndex, list);
  }

  const paired: StepFrame<PairedRaceState<TLeft, TRight>>[] = [];
  let lastLeft = leftFrames[0];
  let lastRight = rightFrames[0];

  for (let op = 0; op <= maxOp; op++) {
    const lGroup = leftByOp.get(op) ?? [lastLeft];
    const rGroup = rightByOp.get(op) ?? [lastRight];
    const steps = Math.max(lGroup.length, rGroup.length);

    for (let k = 0; k < steps; k++) {
      const lf = lGroup[Math.min(k, lGroup.length - 1)];
      const rf = rGroup[Math.min(k, rGroup.length - 1)];
      lastLeft = lf;
      lastRight = rf;

      const phase =
        rf.phase === "imbalance" ||
        rf.phase.startsWith("rotate-") ||
        rf.phase === "promote"
          ? rf.phase
          : lf.phase === "evict" || rf.phase === "evict"
            ? "evict"
            : rf.phase;

      const caption =
        op === 0
          ? "Ready to race! Press Play or scrub to watch both structures execute the exact same workload."
          : `${lf.opLabel} — Left: ${lf.caption} | Right: ${rf.caption}`;

      paired.push({
        index: paired.length,
        opIndex: op,
        opLabel: lf.opLabel,
        phase,
        caption,
        state: {
          leftFrame: lf,
          rightFrame: rf,
        },
        highlights: {},
        metrics: rf.metrics,
      });
    }
  }

  return paired;
}
