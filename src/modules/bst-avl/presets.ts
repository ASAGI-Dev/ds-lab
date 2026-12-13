import type { TreePreset } from "./types";

export const TREE_PRESETS: readonly TreePreset[] = [
  {
    id: "sorted-worst-case",
    name: "Sorted Worst Case (1..8)",
    badge: "Aha! Classic",
    summary:
      "Inserts 1 through 8 in ascending order. Watch plain BST collapse into a linked list (height 8) while AVL keeps height at 4 via RR rotations.",
    ops: [1, 2, 3, 4, 5, 6, 7, 8].map((value) => ({ type: "insert", value })),
  },
  {
    id: "double-rotations",
    name: "LR & RL Double Rotations",
    badge: "Zig-Zag",
    summary:
      "Triggers both Left-Right and Right-Left zig-zag imbalances so you can scrub through each 2-step rotation frame-by-frame.",
    recommendedMode: "avl",
    ops: [30, 10, 20, 50, 40].map((value) => ({ type: "insert", value })),
  },
  {
    id: "balanced-delete",
    name: "Balanced + Cascade Delete",
    badge: "Delete Lab",
    summary:
      "Builds a classic tree, then deletes the root (40) to demonstrate 2-child successor splicing and AVL rebalancing.",
    ops: [
      { type: "insert", value: 40 },
      { type: "insert", value: 20 },
      { type: "insert", value: 60 },
      { type: "insert", value: 10 },
      { type: "insert", value: 30 },
      { type: "insert", value: 50 },
      { type: "insert", value: 70 },
      { type: "delete", value: 40 },
    ],
  },
];
