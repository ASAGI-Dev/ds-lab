import type { TreeOp } from "../bst-avl/types";
import type { LruOp } from "../lru-cache/types";

export type RaceMatchupId = "bst-vs-avl" | "fifo-vs-lru";

export interface TreeRaceWorkload {
  readonly id: string;
  readonly name: string;
  readonly badge: string;
  readonly summary: string;
  readonly ops: readonly TreeOp[];
}

export interface CacheRaceWorkload {
  readonly id: string;
  readonly name: string;
  readonly badge: string;
  readonly summary: string;
  readonly capacity: number;
  readonly ops: readonly LruOp[];
}

export const TREE_RACE_WORKLOADS: readonly TreeRaceWorkload[] = [
  {
    id: "sorted-1-12",
    name: "Sorted Worst Case (1..12)",
    badge: "Classic Blowout",
    summary:
      "Ascending inserts collapse Plain BST to height 12 (66 comparisons) while AVL stays at height 4 with smooth rotations.",
    ops: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((value) => ({
      type: "insert",
      value,
    })),
  },
  {
    id: "zigzag-10",
    name: "Zig-Zag Double Rotations",
    badge: "LR / RL",
    summary:
      "Alternating high/low values trigger double rotations in AVL while Plain BST twists into a deep zig-zag spine.",
    ops: [50, 10, 45, 15, 40, 20, 35, 25, 30].map((value) => ({
      type: "insert",
      value,
    })),
  },
  {
    id: "random-12",
    name: "Mixed Order + Searches",
    badge: "Balanced Test",
    summary:
      "Inserts 10 semi-random values and searches deep leaves so you can compare lookup hops side-by-side.",
    ops: [
      { type: "insert", value: 25 },
      { type: "insert", value: 40 },
      { type: "insert", value: 55 },
      { type: "insert", value: 70 },
      { type: "insert", value: 10 },
      { type: "insert", value: 85 },
      { type: "insert", value: 90 },
      { type: "insert", value: 30 },
      { type: "search", value: 90 },
      { type: "search", value: 30 },
    ],
  },
];

export const CACHE_RACE_WORKLOADS: readonly CacheRaceWorkload[] = [
  {
    id: "hot-key-massacre",
    name: 'Hot Key "A" Massacre (Cap 4)',
    badge: "Hit-Rate Crash",
    summary:
      'Key "A" is read repeatedly while new cold keys arrive. Watch FIFO blindly evict "A" and suffer repeated misses while LRU rescues it!',
    capacity: 4,
    ops: [
      { type: "put", key: "A", value: "hot" },
      { type: "put", key: "B", value: "20" },
      { type: "put", key: "C", value: "30" },
      { type: "put", key: "D", value: "40" },
      { type: "get", key: "A" },
      { type: "put", key: "E", value: "50" },
      { type: "get", key: "A" },
      { type: "put", key: "F", value: "60" },
      { type: "get", key: "A" },
      { type: "get", key: "E" },
    ],
  },
  {
    id: "api-working-set",
    name: "Working-Set Churn (Cap 3)",
    badge: "Real World",
    summary:
      "2 hot user profiles ('u1', 'u2') stay active while one-off cold requests cycle through the 3rd slot.",
    capacity: 3,
    ops: [
      { type: "put", key: "u1", value: "Ava" },
      { type: "put", key: "u2", value: "Kai" },
      { type: "put", key: "u3", value: "Tmp" },
      { type: "get", key: "u1" },
      { type: "get", key: "u2" },
      { type: "put", key: "u4", value: "Tmp" },
      { type: "get", key: "u1" },
      { type: "get", key: "u2" },
      { type: "put", key: "u5", value: "Tmp" },
      { type: "get", key: "u1" },
    ],
  },
];
