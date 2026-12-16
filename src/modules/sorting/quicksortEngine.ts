import type {
  StepFrame,
  StepHighlights,
  StepPhase,
} from "../../core/engine/types";
import type { SortBar, SortState } from "./types";

/**
 * Pure deterministic StepFrame generator for Lomuto QuickSort.
 * Persistent bar IDs ensure smooth 60fps horizontal gliding on every swap
 * both forward and when scrubbing backward.
 */
export function runQuickSort(values: readonly number[]): StepFrame<SortState>[] {
  const bars: SortBar[] = values.map((value, idx) => ({
    id: `b-${idx}`,
    value,
  }));

  const locked = new Set<number>();
  let comparisons = 0;
  let swaps = 0;
  let partitionCount = 0;

  const frames: StepFrame<SortState>[] = [];

  const emit = (
    opIndex: number,
    opLabel: string,
    phase: StepPhase,
    caption: string,
    opts?: {
      activeRange?: readonly [number, number] | null;
      pivotIndex?: number | null;
      boundaryIndex?: number | null;
      scanIndex?: number | null;
      swapPair?: readonly [number, number] | null;
      highlights?: StepHighlights;
    },
  ): void => {
    frames.push({
      index: frames.length,
      opIndex,
      opLabel,
      phase,
      caption,
      state: {
        algorithm: "quicksort",
        bars: bars.map((b) => ({ ...b })),
        activeRange: opts?.activeRange ?? null,
        pivotIndex: opts?.pivotIndex ?? null,
        boundaryIndex: opts?.boundaryIndex ?? null,
        scanIndex: opts?.scanIndex ?? null,
        lockedIndices: [...locked].sort((a, b) => a - b),
        swapPair: opts?.swapPair ?? null,
      },
      highlights: opts?.highlights ?? {},
      metrics: {
        comparisons,
        rotations: swaps,
        height: partitionCount,
        nodeCount: bars.length,
        extra: {
          swaps,
          partitions: partitionCount,
          lockedCount: locked.size,
        },
      },
    });
  };

  emit(
    0,
    "Initial",
    "idle",
    `Unsorted array of ${bars.length} bars. Press Play to watch QuickSort partition around each pivot in-place.`,
  );

  function sort(lo: number, hi: number): void {
    if (lo > hi) return;
    if (lo === hi) {
      locked.add(lo);
      emit(
        partitionCount,
        `Lock [${lo}]`,
        "found",
        `Single-element range [${lo}..${lo}]: bar ${bars[lo].value} is already in its final sorted position!`,
        {
          activeRange: [lo, hi],
          highlights: { successIds: [bars[lo].id] },
        },
      );
      return;
    }

    partitionCount += 1;
    const opIndex = partitionCount;
    const pivotVal = bars[hi].value;
    const opLabel = `Partition [${lo}..${hi}] (pivot ${pivotVal})`;

    emit(
      opIndex,
      opLabel,
      "traverse",
      `Partitioning range [${lo}..${hi}] using rightmost bar arr[${hi}] = ${pivotVal} as the pivot.`,
      {
        activeRange: [lo, hi],
        pivotIndex: hi,
        boundaryIndex: lo,
        highlights: { pivotIds: [bars[hi].id] },
      },
    );

    let i = lo;
    for (let j = lo; j < hi; j++) {
      comparisons += 1;
      const currVal = bars[j].value;
      const goesLeft = currVal <= pivotVal;

      emit(
        opIndex,
        opLabel,
        "compare",
        goesLeft
          ? `arr[${j}] (${currVal}) ≤ pivot ${pivotVal} → belongs on the left side (slot [${i}]).`
          : `arr[${j}] (${currVal}) > pivot ${pivotVal} → stays on the right side.`,
        {
          activeRange: [lo, hi],
          pivotIndex: hi,
          boundaryIndex: i,
          scanIndex: j,
          highlights: {
            pivotIds: [bars[hi].id],
            activeIds: [bars[j].id],
          },
        },
      );

      if (goesLeft) {
        if (i !== j) {
          const leftBar = bars[i];
          const rightBar = bars[j];
          bars[i] = rightBar;
          bars[j] = leftBar;
          swaps += 1;

          emit(
            opIndex,
            opLabel,
            "swap",
            `Swapped arr[${i}] (${leftBar.value}) ↔ arr[${j}] (${rightBar.value}) to expand the ≤ pivot region.`,
            {
              activeRange: [lo, hi],
              pivotIndex: hi,
              boundaryIndex: i,
              scanIndex: j,
              swapPair: [i, j],
              highlights: {
                pivotIds: [bars[hi].id],
                activeIds: [rightBar.id, leftBar.id],
              },
            },
          );
        }
        i += 1;
      }
    }

    // Place pivot directly into its permanent sorted index `i`
    if (i !== hi) {
      const displaced = bars[i];
      const pivotBar = bars[hi];
      bars[i] = pivotBar;
      bars[hi] = displaced;
      swaps += 1;
    }

    locked.add(i);
    emit(
      opIndex,
      opLabel,
      "found",
      `Locked pivot ${pivotVal} into permanent seat [${i}]! Everything left is ≤ ${pivotVal}; everything right is > ${pivotVal}.`,
      {
        activeRange: [lo, hi],
        pivotIndex: i,
        highlights: { successIds: [bars[i].id] },
      },
    );

    sort(lo, i - 1);
    sort(i + 1, hi);
  }

  if (bars.length > 0) {
    sort(0, bars.length - 1);
  }

  for (let idx = 0; idx < bars.length; idx++) {
    locked.add(idx);
  }

  emit(
    partitionCount + 1,
    "Complete",
    "complete",
    `Sorted! All ${bars.length} bars locked in order using ${comparisons} comparisons and ${swaps} swaps.`,
    {
      highlights: { successIds: bars.map((b) => b.id) },
    },
  );

  return frames;
}
