export type SortAlgorithmId = "quicksort";

export interface SortBar {
  readonly id: string;
  readonly value: number;
}

export interface SortState {
  readonly algorithm: SortAlgorithmId;
  readonly bars: readonly SortBar[];
  readonly activeRange: readonly [number, number] | null;
  readonly pivotIndex: number | null;
  readonly boundaryIndex: number | null;
  readonly scanIndex: number | null;
  readonly lockedIndices: readonly number[];
  readonly swapPair: readonly [number, number] | null;
}

export interface SortPreset {
  readonly id: string;
  readonly name: string;
  readonly badge: string;
  readonly summary: string;
  readonly values: readonly number[];
}

export const SORT_ALGORITHMS = [
  {
    id: "quicksort",
    label: "QuickSort (Lomuto)",
    status: "ready",
  },
  {
    id: "mergesort",
    label: "MergeSort",
    status: "planned",
  },
  {
    id: "insertionsort",
    label: "InsertionSort",
    status: "planned",
  },
  {
    id: "heapsort",
    label: "HeapSort",
    status: "planned",
  },
] as const;
