export type HeapMode = "min" | "max";

export type HeapOp =
  | { readonly type: "push"; readonly value: number }
  | { readonly type: "extract" };

export interface HeapItem {
  readonly id: string;
  readonly value: number;
}

export interface HeapSwapCue {
  readonly indexA: number;
  readonly indexB: number;
  readonly direction: "up" | "down";
}

export interface HeapState {
  readonly mode: HeapMode;
  /** The actual flat JS array backing the binary heap (index 0 = root). */
  readonly items: readonly HeapItem[];
  readonly swapCue: HeapSwapCue | null;
  readonly extractedValues: readonly number[];
}

export interface HeapPreset {
  readonly id: string;
  readonly name: string;
  readonly badge: string;
  readonly summary: string;
  readonly recommendedMode?: HeapMode;
  readonly ops: readonly HeapOp[];
}

export const MAX_HEAP_VISUAL_SIZE = 15;

export function formatHeapOp(op: HeapOp, mode: HeapMode): string {
  if (op.type === "push") return `push(${op.value})`;
  return mode === "min" ? "extractMin()" : "extractMax()";
}

export function getParentIndex(i: number): number {
  return Math.floor((i - 1) / 2);
}

export function getLeftChildIndex(i: number): number {
  return 2 * i + 1;
}

export function getRightChildIndex(i: number): number {
  return 2 * i + 2;
}
