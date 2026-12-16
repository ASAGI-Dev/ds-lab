import type { SortPreset } from "./types";

export const SORT_PRESETS: readonly SortPreset[] = [
  {
    id: "random-balanced",
    name: "Random Unsorted (10)",
    badge: "O(n log n)",
    summary:
      "Classic mixed values showing how each pivot divides the array cleanly and locks into its permanent sorted seat.",
    values: [48, 16, 74, 29, 88, 12, 63, 35, 52, 22],
  },
  {
    id: "nearly-sorted",
    name: "Nearly Sorted + Outlier",
    badge: "Almost Done",
    summary:
      "Starts mostly ascending with one small outlier at the tail — watch how Lomuto partitions around 22 first.",
    values: [14, 26, 33, 45, 57, 64, 72, 81, 90, 22],
  },
  {
    id: "reverse-worst-case",
    name: "Reverse Worst Case (8)",
    badge: "O(n²) Trap",
    summary:
      "Strictly descending array triggers Lomuto QuickSort's worst-case unbalanced partitions (why production code randomizes pivots!).",
    values: [85, 75, 65, 55, 45, 35, 25, 15],
  },
];
