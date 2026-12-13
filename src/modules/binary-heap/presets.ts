import type { HeapPreset } from "./types";

export const HEAP_PRESETS: readonly HeapPreset[] = [
  {
    id: "dijkstra-queue",
    name: "Dijkstra Shortest-Path Queue",
    badge: "Pathfinding",
    summary:
      "Pushes node distances (24, 12, 35, 8, 19, 4) into a Min-Heap, then extracts the closest nodes in exact order: 4 → 8 → 12.",
    recommendedMode: "min",
    ops: [
      { type: "push", value: 24 },
      { type: "push", value: 12 },
      { type: "push", value: 35 },
      { type: "push", value: 8 },
      { type: "push", value: 19 },
      { type: "push", value: 4 },
      { type: "extract" },
      { type: "extract" },
      { type: "extract" },
    ],
  },
  {
    id: "sift-up-cascade",
    name: "Worst-Case Sift-Up Cascade",
    badge: "Bubble Up",
    summary:
      "Inserts descending values (60 → 10) into a Min-Heap so every single push bubbles all the way from the array tail to heap[0].",
    recommendedMode: "min",
    ops: [60, 50, 40, 30, 20, 10].map((value) => ({ type: "push", value })),
  },
  {
    id: "top-score-max-heap",
    name: "Live Top-Score Max-Heap",
    badge: "Max-Heap",
    summary:
      "Switches to Max-Heap mode so the highest priority score always sits at heap[0], then pops the top 2 winners.",
    recommendedMode: "max",
    ops: [
      { type: "push", value: 45 },
      { type: "push", value: 88 },
      { type: "push", value: 62 },
      { type: "push", value: 95 },
      { type: "push", value: 71 },
      { type: "extract" },
      { type: "extract" },
    ],
  },
];
