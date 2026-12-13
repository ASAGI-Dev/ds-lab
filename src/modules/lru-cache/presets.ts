import type { LruPreset } from "./types";

export const LRU_PRESETS: readonly LruPreset[] = [
  {
    id: "classic-eviction",
    name: "Classic Eviction Rescue",
    badge: "Aha! Classic",
    summary:
      "Fills 4 slots (A..D), rescues 'A' with a get() so it jumps to HEAD, then inserts 'E' — watch 'B' get evicted instead!",
    capacity: 4,
    ops: [
      { type: "put", key: "A", value: "10" },
      { type: "put", key: "B", value: "20" },
      { type: "put", key: "C", value: "30" },
      { type: "put", key: "D", value: "40" },
      { type: "get", key: "A" },
      { type: "put", key: "E", value: "50" },
    ],
  },
  {
    id: "api-hot-keys",
    name: "Hot API Keys (High Hit Rate)",
    badge: "Real World",
    summary:
      "Simulates repeated reads of hot profiles ('u:1', 'u:2') while cold requests churn through TAIL without kicking hot items out.",
    capacity: 3,
    ops: [
      { type: "put", key: "u:1", value: "Ava" },
      { type: "put", key: "u:2", value: "Kai" },
      { type: "put", key: "u:3", value: "Rin" },
      { type: "get", key: "u:1" },
      { type: "get", key: "u:2" },
      { type: "put", key: "u:4", value: "Leo" },
      { type: "get", key: "u:1" },
      { type: "get", key: "u:3" },
    ],
  },
  {
    id: "update-and-miss",
    name: "Cache Miss & In-Place Update",
    badge: "Edge Cases",
    summary:
      "Shows a cache miss, overwriting an existing key's value (which also refreshes its recency), and promoting from TAIL to HEAD.",
    capacity: 3,
    ops: [
      { type: "put", key: "cfg", value: "v1" },
      { type: "put", key: "auth", value: "ok" },
      { type: "get", key: "missing" },
      { type: "put", key: "cfg", value: "v2" },
      { type: "put", key: "img", value: "9KB" },
      { type: "put", key: "feed", value: "12" },
    ],
  },
];
