import type { LabModuleMeta } from "../core/engine/types";

export const LAB_MODULES: readonly LabModuleMeta[] = [
  {
    id: "bst-avl",
    title: "BST & AVL Trees",
    shortTitle: "BST / AVL",
    tagline: "Watch live balance factors and LL / RR / LR / RL self-balancing rotations.",
    status: "ready",
  },
  {
    id: "lru-cache",
    title: "LRU Cache",
    shortTitle: "LRU Cache",
    tagline: "HashMap + Doubly Linked List wired side-by-side for O(1) eviction.",
    status: "ready",
  },
  {
    id: "binary-heap",
    title: "Binary Heap",
    shortTitle: "Heap / PQ",
    tagline: "Array-backed tree showing sift-up and sift-down priority invariants.",
    status: "ready",
  },
  {
    id: "trie",
    title: "Prefix Trie",
    shortTitle: "Trie",
    tagline: "Live autocomplete prefix branching and shared-path compression.",
    status: "ready",
  },
  {
    id: "union-find",
    title: "Union-Find",
    shortTitle: "Disjoint Set",
    tagline: "Union by rank and path compression flattening forest height.",
    status: "ready",
  },
  {
    id: "sorting",
    title: "Sorting Lab",
    shortTitle: "Sorting",
    tagline: "In-place QuickSort partitioning with live pivot lines and pitch-mapped audio.",
    status: "ready",
  },
  {
    id: "race-mode",
    title: "Side-by-Side Race",
    shortTitle: "Race Mode",
    tagline: "Feed the same workload into two structures and run real Web Worker CPU benchmarks.",
    status: "ready",
  },
] as const;

export type LabModuleId = (typeof LAB_MODULES)[number]["id"];
