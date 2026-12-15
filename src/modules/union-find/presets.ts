import type { UfPreset } from "./types";

export const UF_PRESETS: readonly UfPreset[] = [
  {
    id: "path-compression-snap",
    name: "Path Compression Snap!",
    badge: "Aha! Classic",
    summary:
      "Builds a depth-4 binomial tree even with Union by Rank, then runs find(7) twice — watch nodes snap flat into root 0, cutting the 2nd find to 1 hop!",
    recommendedMode: "optimized",
    ops: [
      { type: "union", a: 0, b: 1 },
      { type: "union", a: 2, b: 3 },
      { type: "union", a: 4, b: 5 },
      { type: "union", a: 6, b: 7 },
      { type: "union", a: 0, b: 2 },
      { type: "union", a: 4, b: 6 },
      { type: "union", a: 0, b: 4 },
      { type: "find", x: 7 },
      { type: "find", x: 7 },
    ],
  },
  {
    id: "naive-chain-vs-rank",
    name: "Worst-Case Chain (Naive vs Rank)",
    badge: "Compare",
    summary:
      "Unions 0→1→2→3→4→5 in sequence, then calls find(0) twice. Flip Naive ↔ Optimized to compare a 6-level chain against a flat fan!",
    recommendedMode: "naive",
    ops: [
      { type: "union", a: 0, b: 1 },
      { type: "union", a: 1, b: 2 },
      { type: "union", a: 2, b: 3 },
      { type: "union", a: 3, b: 4 },
      { type: "union", a: 4, b: 5 },
      { type: "find", x: 0 },
      { type: "find", x: 0 },
    ],
  },
  {
    id: "island-bridges",
    name: "Friend Circles & Bridge Check",
    badge: "Real World",
    summary:
      "Forms two separate islands ({0,1,2,3} and {4,5,6}), verifies connected(1, 5) is NO, bridges them, then verifies YES!",
    recommendedMode: "optimized",
    ops: [
      { type: "union", a: 0, b: 1 },
      { type: "union", a: 1, b: 2 },
      { type: "union", a: 2, b: 3 },
      { type: "union", a: 4, b: 5 },
      { type: "union", a: 5, b: 6 },
      { type: "connected", a: 1, b: 5 },
      { type: "union", a: 2, b: 5 },
      { type: "connected", a: 1, b: 5 },
    ],
  },
];
