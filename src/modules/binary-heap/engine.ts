import type {
  StepFrame,
  StepHighlights,
  StepPhase,
} from "../../core/engine/types";
import {
  formatHeapOp,
  getLeftChildIndex,
  getParentIndex,
  getRightChildIndex,
  MAX_HEAP_VISUAL_SIZE,
  type HeapItem,
  type HeapMode,
  type HeapOp,
  type HeapState,
  type HeapSwapCue,
} from "./types";

function hasHigherPriority(mode: HeapMode, a: number, b: number): boolean {
  return mode === "min" ? a < b : a > b;
}

function heapHeight(count: number): number {
  if (count <= 0) return 0;
  return Math.floor(Math.log2(count)) + 1;
}

/**
 * Pure deterministic step generator for a flat-array Binary Heap (Min/Max Priority Queue).
 * Every element keeps a persistent ID so both the Tree view and Array view glide
 * swapped elements in lockstep across forward & backward scrubbing.
 */
export function runHeapOperations(
  mode: HeapMode,
  ops: readonly HeapOp[],
): StepFrame<HeapState>[] {
  const heap: HeapItem[] = [];
  const extractedValues: number[] = [];
  let nextSeq = 1;
  let comparisons = 0;
  let swaps = 0;

  const frames: StepFrame<HeapState>[] = [];
  const modeLabel = mode === "min" ? "Min-Heap" : "Max-Heap";
  const cmpSymbol = mode === "min" ? "<" : ">";

  const emit = (
    opIndex: number,
    opLabel: string,
    phase: StepPhase,
    caption: string,
    highlights: StepHighlights = {},
    swapCue: HeapSwapCue | null = null,
  ): void => {
    frames.push({
      index: frames.length,
      opIndex,
      opLabel,
      phase,
      caption,
      state: {
        mode,
        items: heap.map((item) => ({ ...item })),
        swapCue,
        extractedValues: [...extractedValues],
      },
      highlights,
      metrics: {
        comparisons,
        rotations: swaps, // Reuse rotations slot for swaps; also exposed cleanly in extra
        height: heapHeight(heap.length),
        nodeCount: heap.length,
        extra: {
          swaps,
          extractedCount: extractedValues.length,
        },
      },
    });
  };

  // Frame 0: initial empty state
  emit(
    0,
    "Initial",
    "idle",
    `Empty ${modeLabel} backed by a flat JS array []. Push priorities or run a preset to watch tree & array stay in sync.`,
  );

  for (let opIdx = 0; opIdx < ops.length; opIdx++) {
    const op = ops[opIdx];
    const opIndex = opIdx + 1;
    const opLabel = formatHeapOp(op, mode);

    if (op.type === "push") {
      if (heap.length >= MAX_HEAP_VISUAL_SIZE) {
        emit(
          opIndex,
          opLabel,
          "not-found",
          `Visual cap (${MAX_HEAP_VISUAL_SIZE} items / 4 full levels) reached — extract an item before pushing more.`,
        );
        continue;
      }

      const item: HeapItem = { id: `h-${nextSeq++}`, value: op.value };
      heap.push(item);
      let idx = heap.length - 1;

      if (idx === 0) {
        emit(
          opIndex,
          opLabel,
          "insert",
          `Appended ${item.value} at heap[0] — it becomes the highest-priority root.`,
          { successIds: [item.id] },
        );
        continue;
      }

      const firstParent = getParentIndex(idx);
      emit(
        opIndex,
        opLabel,
        "insert",
        `Appended ${item.value} at end of array (heap[${idx}]). Comparing with parent heap[${firstParent}] = ${heap[firstParent].value}.`,
        {
          successIds: [item.id],
          activeIds: [heap[firstParent].id],
        },
      );

      let didSwap = false;
      while (idx > 0) {
        const parentIdx = getParentIndex(idx);
        const child = heap[idx];
        const parent = heap[parentIdx];
        comparisons += 1;

        if (hasHigherPriority(mode, child.value, parent.value)) {
          emit(
            opIndex,
            opLabel,
            "compare",
            `heap[${idx}] (${child.value}) ${cmpSymbol} parent heap[${parentIdx}] (${parent.value}) — breaks ${modeLabel} rule! Swapping up.`,
            {
              pivotIds: [child.id, parent.id],
            },
            { indexA: idx, indexB: parentIdx, direction: "up" },
          );

          heap[idx] = parent;
          heap[parentIdx] = child;
          swaps += 1;
          didSwap = true;

          emit(
            opIndex,
            opLabel,
            "swap",
            `Sifted up: swapped heap[${idx}] ↔ heap[${parentIdx}] (${child.value} rises to index ${parentIdx}).`,
            {
              pivotIds: [child.id, parent.id],
              successIds: [child.id],
            },
          );

          idx = parentIdx;
        } else {
          emit(
            opIndex,
            opLabel,
            "found",
            `heap[${idx}] (${child.value}) does not beat parent heap[${parentIdx}] (${parent.value}) — ${modeLabel} invariant holds!`,
            {
              successIds: [child.id],
              pathIds: [parent.id, child.id],
            },
          );
          break;
        }
      }

      if (idx === 0 && didSwap) {
        emit(
          opIndex,
          opLabel,
          "found",
          `${item.value} bubbled all the way to heap[0] — new ${mode === "min" ? "minimum" : "maximum"} priority root!`,
          { successIds: [item.id] },
        );
      }
    } else {
      // op.type === "extract"
      if (heap.length === 0) {
        emit(
          opIndex,
          opLabel,
          "not-found",
          `Heap is empty — nothing to extract.`,
        );
        continue;
      }

      const root = heap[0];
      emit(
        opIndex,
        opLabel,
        "extract",
        `Popping ${mode === "min" ? "smallest" : "largest"} priority root: heap[0] = ${root.value}.`,
        { dangerIds: [root.id] },
      );

      extractedValues.push(root.value);

      if (heap.length === 1) {
        heap.pop();
        emit(
          opIndex,
          opLabel,
          "delete",
          `Extracted ${root.value}. The heap array is now empty [].`,
        );
        continue;
      }

      const lastIdx = heap.length - 1;
      const moved = heap.pop()!;
      heap[0] = moved;

      emit(
        opIndex,
        opLabel,
        "delete",
        `Extracted ${root.value}; moved last element ${moved.value} from heap[${lastIdx}] → heap[0] to keep the array gapless.`,
        {
          activeIds: [moved.id],
        },
      );

      // Sift down
      let idx = 0;
      while (true) {
        const leftIdx = getLeftChildIndex(idx);
        const rightIdx = getRightChildIndex(idx);
        let bestIdx = idx;

        if (leftIdx < heap.length) {
          comparisons += 1;
          if (hasHigherPriority(mode, heap[leftIdx].value, heap[bestIdx].value)) {
            bestIdx = leftIdx;
          }
        }
        if (rightIdx < heap.length) {
          comparisons += 1;
          if (hasHigherPriority(mode, heap[rightIdx].value, heap[bestIdx].value)) {
            bestIdx = rightIdx;
          }
        }

        if (bestIdx === idx) {
          emit(
            opIndex,
            opLabel,
            "found",
            `${heap[idx].value} settled at heap[${idx}] — all children obey the ${modeLabel} rule!`,
            { successIds: [heap[idx].id] },
          );
          break;
        }

        const curr = heap[idx];
        const bestChild = heap[bestIdx];
        const sideLabel = bestIdx === leftIdx ? "left" : "right";

        emit(
          opIndex,
          opLabel,
          "compare",
          `Comparing heap[${idx}] (${curr.value}) with ${sideLabel} child heap[${bestIdx}] (${bestChild.value}) — swapping down.`,
          {
            pivotIds: [curr.id, bestChild.id],
          },
          { indexA: idx, indexB: bestIdx, direction: "down" },
        );

        heap[idx] = bestChild;
        heap[bestIdx] = curr;
        swaps += 1;

        emit(
          opIndex,
          opLabel,
          "swap",
          `Sifted down: swapped heap[${idx}] ↔ heap[${bestIdx}] (${bestChild.value} moves up to index ${idx}).`,
          {
            pivotIds: [curr.id, bestChild.id],
            successIds: [bestChild.id],
          },
        );

        idx = bestIdx;
      }
    }
  }

  return frames;
}
