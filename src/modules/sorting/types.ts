export type SortAlgorithmId =
  | "quicksort"
  | "mergesort"
  | "insertionsort"
  | "heapsort";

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
  readonly stageLabel?: string;
}

export interface SortPreset {
  readonly id: string;
  readonly name: string;
  readonly badge: string;
  readonly summary: string;
  readonly values: readonly number[];
}

export interface SortAlgorithmMeta {
  readonly id: SortAlgorithmId;
  readonly label: string;
  readonly subtitle: string;
  readonly complexityBadge: string;
  readonly summary: string;
  readonly howItWorks: readonly { readonly title: string; readonly body: string }[];
}

export const SORT_ALGORITHMS: readonly SortAlgorithmMeta[] = [
  {
    id: "quicksort",
    label: "QuickSort",
    subtitle: "QuickSort (Lomuto Partition)",
    complexityBadge: "O(n log n) avg",
    summary:
      "Picks a pivot, partitions smaller bars left and larger bars right in-place, and locks each pivot into its permanent seat.",
    howItWorks: [
      {
        title: "1. Pick a Pivot",
        body: "Choose the rightmost bar in the active bracket and draw a horizontal threshold line.",
      },
      {
        title: "2. Partition In-Place",
        body: "Scan j from left to right. Any bar ≤ pivot swaps behind boundary i without allocating an extra array.",
      },
      {
        title: "3. Lock & Divide",
        body: "Drop the pivot at i — it is now in its final sorted position forever — then recurse on both halves.",
      },
    ],
  },
  {
    id: "mergesort",
    label: "MergeSort",
    subtitle: "MergeSort (Divide & Conquer)",
    complexityBadge: "O(n log n) guaranteed",
    summary:
      "Splits the array down to single bars, then merges sorted pairs back together — guaranteed O(n log n) even on Reverse Worst Case!",
    howItWorks: [
      {
        title: "1. Divide in Half",
        body: "Recursively split [lo..hi] at mid until every slice has 1 bar (trivially sorted).",
      },
      {
        title: "2. Two-Finger Merge",
        body: "Compare the fronts of the sorted left half and right half, gliding the smaller bar into the merged slice.",
      },
      {
        title: "3. Immune to Worst Cases",
        body: "Unlike naive QuickSort, MergeSort never degrades to O(n²) — and it is stable (preserves equal-key order).",
      },
    ],
  },
  {
    id: "insertionsort",
    label: "InsertionSort",
    subtitle: "InsertionSort (Card-Hand Sort)",
    complexityBadge: "O(n) nearly sorted",
    summary:
      "Builds a sorted left hand one bar at a time — blazingly fast on nearly-sorted or tiny arrays (used inside V8's TimSort!).",
    howItWorks: [
      {
        title: "1. Pick Next Key",
        body: "Treat index 0 as a sorted hand, then pick each next bar as the active key.",
      },
      {
        title: "2. Shift Larger Bars Left",
        body: "Swap the key leftward past any taller neighbors until it meets a smaller or equal bar.",
      },
      {
        title: "3. Why Real Engines Love It",
        body: "On nearly-sorted inputs, the inner loop exits almost immediately — making InsertionSort O(n)!",
      },
    ],
  },
  {
    id: "heapsort",
    label: "HeapSort",
    subtitle: "HeapSort (In-Place Max-Heap)",
    complexityBadge: "O(n log n) · O(1) space",
    summary:
      "Turns the array into a Max-Heap in-place, repeatedly swaps the max at [0] into the locked back slot, and sifts down!",
    howItWorks: [
      {
        title: "1. Heapify In-Place",
        body: "Reorganize the flat array into a Max-Heap using 2i+1 / 2i+2 index math so the largest bar sits at [0].",
      },
      {
        title: "2. Pop Max to Back",
        body: "Swap heap[0] (the largest remaining bar) with the end of the active heap and lock that back slot forever.",
      },
      {
        title: "3. Sift Down & Repeat",
        body: "Restore the Max-Heap property on the shrunk prefix until every slot from right to left is locked!",
      },
    ],
  },
] as const;
