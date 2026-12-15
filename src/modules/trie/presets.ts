import type { TriePreset } from "./types";

export const TRIE_PRESETS: readonly TriePreset[] = [
  {
    id: "autocomplete-classic",
    name: "Autocomplete Engine (car*)",
    badge: "Aha! Classic",
    summary:
      "Inserts cat, car, card, care, cart, dog, door — watch shared prefixes merge, then runs prefix(\"car\") to light up all completions!",
    ops: [
      { type: "insert", word: "cat" },
      { type: "insert", word: "car" },
      { type: "insert", word: "card" },
      { type: "insert", word: "care" },
      { type: "insert", word: "dog" },
      { type: "insert", word: "door" },
      { type: "prefix", prefix: "car" },
    ],
  },
  {
    id: "prefix-vs-word",
    name: "Prefix vs. Exact Word",
    badge: "Key Concept",
    summary:
      "Inserts app, apple, apply, then searches 'ap' (a valid prefix, NOT a word!) vs. prefix('app') to show why terminal flags matter.",
    ops: [
      { type: "insert", word: "app" },
      { type: "insert", word: "apple" },
      { type: "insert", word: "apply" },
      { type: "search", word: "ap" },
      { type: "search", word: "app" },
      { type: "prefix", prefix: "app" },
    ],
  },
  {
    id: "safe-prefix-delete",
    name: "Safe Shared-Prefix Delete",
    badge: "Pruning",
    summary:
      "Deletes 'code' without breaking 'coder' (keeps shared path!), then deletes 'coffee' to watch dangling letters prune cleanly.",
    ops: [
      { type: "insert", word: "code" },
      { type: "insert", word: "coder" },
      { type: "insert", word: "coffee" },
      { type: "delete", word: "code" },
      { type: "delete", word: "coffee" },
    ],
  },
];
