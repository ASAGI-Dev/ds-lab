import type { StepFrame, StepPhase } from "../../core/engine/types";
import { runQuickSort } from "./quicksortEngine";
import type { SortAlgorithmId, SortBar, SortState } from "./types";

/**
 * Pure deterministic StepFrame generator for InsertionSort.
 */
export function runInsertionSort(
  values: readonly number[],
): StepFrame<SortState>[] {
  const bars: SortBar[] = values.map((value, idx) => ({
    id: `b-${idx}`,
    value,
  }));

  let comparisons = 0;
  let swaps = 0;
  const frames: StepFrame<SortState>[] = [];

  const emit = (
    opIndex: number,
    opLabel: string,
    phase: StepPhase,
    caption: string,
    opts?: Partial<Omit<SortState, "algorithm" | "bars">>,
  ): void => {
    frames.push({
      index: frames.length,
      opIndex,
      opLabel,
      phase,
      caption,
      state: {
        algorithm: "insertionsort",
        bars: bars.map((b) => ({ ...b })),
        activeRange: opts?.activeRange ?? null,
        pivotIndex: opts?.pivotIndex ?? null,
        boundaryIndex: opts?.boundaryIndex ?? null,
        scanIndex: opts?.scanIndex ?? null,
        lockedIndices: opts?.lockedIndices ?? [],
        swapPair: opts?.swapPair ?? null,
        stageLabel: opts?.stageLabel,
      },
      highlights: {},
      metrics: {
        comparisons,
        rotations: swaps,
        height: 0,
        nodeCount: bars.length,
        extra: { swaps, lockedCount: opts?.lockedIndices?.length ?? 0 },
      },
    });
  };

  emit(
    0,
    "Initial",
    "idle",
    `InsertionSort: index [0] (${bars[0]?.value ?? ""}) starts as a 1-card sorted hand. Press Play to insert remaining bars.`,
    { activeRange: bars.length > 0 ? [0, 0] : null },
  );

  for (let i = 1; i < bars.length; i++) {
    const keyVal = bars[i].value;
    const opLabel = `Insert [${i}] (${keyVal})`;

    emit(
      i,
      opLabel,
      "traverse",
      `Picked key arr[${i}] = ${keyVal}. Sliding it left into sorted prefix [0..${i - 1}].`,
      {
        activeRange: [0, i],
        pivotIndex: i,
        boundaryIndex: i,
        stageLabel: "INSERTIONSORT · SORTED LEFT HAND",
      },
    );

    let j = i;
    while (j > 0) {
      comparisons += 1;
      const leftVal = bars[j - 1].value;
      const currVal = bars[j].value;

      if (leftVal > currVal) {
        emit(
          i,
          opLabel,
          "compare",
          `arr[${j - 1}] (${leftVal}) > key ${currVal} → shift ${leftVal} right.`,
          {
            activeRange: [0, i],
            pivotIndex: j,
            scanIndex: j - 1,
            boundaryIndex: i,
            stageLabel: "INSERTIONSORT · SHIFTING LEFT",
          },
        );

        const tmp = bars[j];
        bars[j] = bars[j - 1];
        bars[j - 1] = tmp;
        swaps += 1;

        emit(
          i,
          opLabel,
          "swap",
          `Swapped [${j - 1}] ↔ [${j}] — key ${currVal} slides left to slot [${j - 1}].`,
          {
            activeRange: [0, i],
            pivotIndex: j - 1,
            boundaryIndex: i,
            swapPair: [j - 1, j],
            stageLabel: "INSERTIONSORT · SHIFTING LEFT",
          },
        );

        j -= 1;
      } else {
        emit(
          i,
          opLabel,
          "found",
          `arr[${j - 1}] (${leftVal}) ≤ key ${currVal} — found exact sorted seat [${j}]!`,
          {
            activeRange: [0, i],
            pivotIndex: j,
            scanIndex: j - 1,
            stageLabel: "INSERTIONSORT · SEAT FOUND",
          },
        );
        break;
      }
    }

    if (j === 0) {
      emit(
        i,
        opLabel,
        "found",
        `Key ${keyVal} reached slot [0] — new smallest element in sorted prefix [0..${i}]!`,
        {
          activeRange: [0, i],
          pivotIndex: 0,
          stageLabel: "INSERTIONSORT · SEAT FOUND",
        },
      );
    }
  }

  const allLocked = bars.map((_, idx) => idx);
  emit(
    bars.length,
    "Complete",
    "complete",
    `Sorted! InsertionSort finished in ${comparisons} comparisons and ${swaps} swaps.`,
    {
      lockedIndices: allLocked,
      stageLabel: "INSERTIONSORT · COMPLETE",
    },
  );

  return frames;
}

/**
 * Pure deterministic StepFrame generator for MergeSort.
 * Keeps every bar's persistent ID intact during merges so bars glide smoothly into place!
 */
export function runMergeSort(values: readonly number[]): StepFrame<SortState>[] {
  const bars: SortBar[] = values.map((value, idx) => ({
    id: `b-${idx}`,
    value,
  }));

  let comparisons = 0;
  let moves = 0;
  let mergeOp = 0;
  const frames: StepFrame<SortState>[] = [];

  const emit = (
    opIndex: number,
    opLabel: string,
    phase: StepPhase,
    caption: string,
    opts?: Partial<Omit<SortState, "algorithm" | "bars">>,
  ): void => {
    frames.push({
      index: frames.length,
      opIndex,
      opLabel,
      phase,
      caption,
      state: {
        algorithm: "mergesort",
        bars: bars.map((b) => ({ ...b })),
        activeRange: opts?.activeRange ?? null,
        pivotIndex: opts?.pivotIndex ?? null,
        boundaryIndex: opts?.boundaryIndex ?? null,
        scanIndex: opts?.scanIndex ?? null,
        lockedIndices: opts?.lockedIndices ?? [],
        swapPair: opts?.swapPair ?? null,
        stageLabel: opts?.stageLabel,
      },
      highlights: {},
      metrics: {
        comparisons,
        rotations: moves,
        height: mergeOp,
        nodeCount: bars.length,
        extra: { swaps: moves, lockedCount: opts?.lockedIndices?.length ?? 0 },
      },
    });
  };

  emit(
    0,
    "Initial",
    "idle",
    `MergeSort: divides the ${bars.length}-bar array in half and merges sorted pairs in guaranteed O(n log n).`,
    { stageLabel: "MERGESORT · DIVIDE & CONQUER" },
  );

  function sort(lo: number, hi: number): void {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);
    sort(lo, mid);
    sort(mid + 1, hi);

    mergeOp += 1;
    const opIndex = mergeOp;
    const opLabel = `Merge [${lo}..${mid}] + [${mid + 1}..${hi}]`;
    const isFinalMerge = lo === 0 && hi === bars.length - 1;

    emit(
      opIndex,
      opLabel,
      "traverse",
      `Merging sorted left [${lo}..${mid}] with sorted right [${mid + 1}..${hi}].`,
      {
        activeRange: [lo, hi],
        boundaryIndex: mid,
        stageLabel: `MERGESORT · MERGING [${lo}..${mid}] & [${mid + 1}..${hi}]`,
      },
    );

    // Perform an in-place-animated merge by gliding the winning bar into writeIdx
    let leftStart = lo;
    let rightStart = mid + 1;
    let leftEnd = mid;

    while (leftStart <= leftEnd && rightStart <= hi) {
      comparisons += 1;
      const lVal = bars[leftStart].value;
      const rVal = bars[rightStart].value;

      emit(
        opIndex,
        opLabel,
        "compare",
        `Comparing left [${leftStart}] (${lVal}) vs. right [${rightStart}] (${rVal}).`,
        {
          activeRange: [lo, hi],
          boundaryIndex: leftStart,
          scanIndex: rightStart,
          lockedIndices: isFinalMerge
            ? Array.from({ length: leftStart }, (_, k) => k)
            : [],
          stageLabel: `MERGESORT · MERGING [${lo}..${hi}]`,
        },
      );

      if (lVal <= rVal) {
        leftStart += 1;
      } else {
        // Glide bars[rightStart] into bars[leftStart], shifting [leftStart..rightStart-1] right by 1
        const pulled = bars[rightStart];
        for (let k = rightStart; k > leftStart; k--) {
          bars[k] = bars[k - 1];
        }
        bars[leftStart] = pulled;
        moves += 1;

        emit(
          opIndex,
          opLabel,
          "swap",
          `${pulled.value} < ${lVal} → placed ${pulled.value} at slot [${leftStart}] and shifted remaining left items right.`,
          {
            activeRange: [lo, hi],
            boundaryIndex: leftStart,
            scanIndex: rightStart,
            swapPair: [leftStart, rightStart],
            lockedIndices: isFinalMerge
              ? Array.from({ length: leftStart + 1 }, (_, k) => k)
              : [],
            stageLabel: `MERGESORT · MERGING [${lo}..${hi}]`,
          },
        );

        leftStart += 1;
        leftEnd += 1;
        rightStart += 1;
      }
    }

    emit(
      opIndex,
      opLabel,
      "found",
      `Merged range [${lo}..${hi}] is now cleanly sorted!`,
      {
        activeRange: [lo, hi],
        lockedIndices: isFinalMerge ? bars.map((_, idx) => idx) : [],
        stageLabel: `MERGESORT · [${lo}..${hi}] SORTED`,
      },
    );
  }

  if (bars.length > 0) {
    sort(0, bars.length - 1);
  }

  emit(
    mergeOp + 1,
    "Complete",
    "complete",
    `Sorted! MergeSort completed in ${comparisons} comparisons and ${moves} merge placements (guaranteed O(n log n)).`,
    {
      lockedIndices: bars.map((_, idx) => idx),
      stageLabel: "MERGESORT · COMPLETE",
    },
  );

  return frames;
}

/**
 * Pure deterministic StepFrame generator for In-Place HeapSort (Max-Heap).
 */
export function runHeapSort(values: readonly number[]): StepFrame<SortState>[] {
  const bars: SortBar[] = values.map((value, idx) => ({
    id: `b-${idx}`,
    value,
  }));

  const locked = new Set<number>();
  let comparisons = 0;
  let swaps = 0;
  let opCount = 0;
  const frames: StepFrame<SortState>[] = [];

  const emit = (
    opIndex: number,
    opLabel: string,
    phase: StepPhase,
    caption: string,
    opts?: Partial<Omit<SortState, "algorithm" | "bars">>,
  ): void => {
    frames.push({
      index: frames.length,
      opIndex,
      opLabel,
      phase,
      caption,
      state: {
        algorithm: "heapsort",
        bars: bars.map((b) => ({ ...b })),
        activeRange: opts?.activeRange ?? null,
        pivotIndex: opts?.pivotIndex ?? null,
        boundaryIndex: opts?.boundaryIndex ?? null,
        scanIndex: opts?.scanIndex ?? null,
        lockedIndices: [...locked].sort((a, b) => a - b),
        swapPair: opts?.swapPair ?? null,
        stageLabel: opts?.stageLabel,
      },
      highlights: {},
      metrics: {
        comparisons,
        rotations: swaps,
        height: opCount,
        nodeCount: bars.length,
        extra: { swaps, lockedCount: locked.size },
      },
    });
  };

  emit(
    0,
    "Initial",
    "idle",
    `HeapSort: Step 1 builds a Max-Heap in-place; Step 2 repeatedly swaps max root [0] to the locked back slot.`,
    { stageLabel: "HEAPSORT · PHASE 1: BUILD MAX-HEAP" },
  );

  function siftDown(
    heapSize: number,
    startIdx: number,
    opIndex: number,
    opLabel: string,
    stageLabel: string,
  ): void {
    let i = startIdx;
    while (true) {
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      let largest = i;

      if (l < heapSize) {
        comparisons += 1;
        if (bars[l].value > bars[largest].value) largest = l;
      }
      if (r < heapSize) {
        comparisons += 1;
        if (bars[r].value > bars[largest].value) largest = r;
      }

      if (largest === i) break;

      emit(
        opIndex,
        opLabel,
        "compare",
        `Child arr[${largest}] (${bars[largest].value}) > parent arr[${i}] (${bars[i].value}) → sift down.`,
        {
          activeRange: [0, heapSize - 1],
          boundaryIndex: i,
          scanIndex: largest,
          stageLabel,
        },
      );

      const tmp = bars[i];
      bars[i] = bars[largest];
      bars[largest] = tmp;
      swaps += 1;

      emit(
        opIndex,
        opLabel,
        "swap",
        `Swapped [${i}] ↔ [${largest}] to restore Max-Heap property.`,
        {
          activeRange: [0, heapSize - 1],
          boundaryIndex: i,
          scanIndex: largest,
          swapPair: [i, largest],
          stageLabel,
        },
      );

      i = largest;
    }
  }

  // Phase 1: Build Max-Heap bottom-up
  if (bars.length > 1) {
    opCount += 1;
    const buildOp = opCount;
    emit(
      buildOp,
      "Build Max-Heap",
      "traverse",
      `Phase 1: Heapifying indices [${Math.floor(bars.length / 2) - 1}..0] bottom-up so the maximum floats to [0].`,
      {
        activeRange: [0, bars.length - 1],
        stageLabel: "HEAPSORT · PHASE 1: BUILD MAX-HEAP",
      },
    );

    for (let i = Math.floor(bars.length / 2) - 1; i >= 0; i--) {
      siftDown(
        bars.length,
        i,
        buildOp,
        "Build Max-Heap",
        "HEAPSORT · PHASE 1: BUILD MAX-HEAP",
      );
    }

    emit(
      buildOp,
      "Build Max-Heap",
      "found",
      `Max-Heap ready! Largest element (${bars[0].value}) is sitting at heap[0].`,
      {
        activeRange: [0, bars.length - 1],
        pivotIndex: 0,
        stageLabel: "HEAPSORT · MAX-HEAP READY",
      },
    );
  }

  // Phase 2: Extract max root [0] to back [end] and shrink heap
  for (let end = bars.length - 1; end > 0; end--) {
    opCount += 1;
    const opIndex = opCount;
    const maxVal = bars[0].value;
    const opLabel = `Extract Max ${maxVal} → [${end}]`;

    emit(
      opIndex,
      opLabel,
      "extract",
      `Swapping max root heap[0] (${maxVal}) into its permanent sorted slot [${end}].`,
      {
        activeRange: [0, end],
        pivotIndex: 0,
        scanIndex: end,
        swapPair: [0, end],
        stageLabel: "HEAPSORT · PHASE 2: EXTRACT MAX TO BACK",
      },
    );

    const tmp = bars[0];
    bars[0] = bars[end];
    bars[end] = tmp;
    swaps += 1;
    locked.add(end);

    emit(
      opIndex,
      opLabel,
      "found",
      `Locked ${maxVal} at [${end}]! Sifting new root (${bars[0].value}) down within [0..${end - 1}].`,
      {
        activeRange: [0, end - 1],
        boundaryIndex: 0,
        stageLabel: "HEAPSORT · PHASE 2: SIFT DOWN",
      },
    );

    siftDown(
      end,
      0,
      opIndex,
      opLabel,
      "HEAPSORT · PHASE 2: SIFT DOWN",
    );
  }

  for (let i = 0; i < bars.length; i++) {
    locked.add(i);
  }

  emit(
    opCount + 1,
    "Complete",
    "complete",
    `Sorted! HeapSort finished in-place (O(1) extra space) using ${comparisons} comparisons and ${swaps} swaps.`,
    {
      stageLabel: "HEAPSORT · COMPLETE",
    },
  );

  return frames;
}

export function runSortAlgorithm(
  algorithm: SortAlgorithmId,
  values: readonly number[],
): StepFrame<SortState>[] {
  switch (algorithm) {
    case "quicksort":
      return runQuickSort(values);
    case "mergesort":
      return runMergeSort(values);
    case "insertionsort":
      return runInsertionSort(values);
    case "heapsort":
      return runHeapSort(values);
  }
}
