export type TrieOp =
  | { readonly type: "insert"; readonly word: string }
  | { readonly type: "search"; readonly word: string }
  | { readonly type: "prefix"; readonly prefix: string }
  | { readonly type: "delete"; readonly word: string };

export interface TrieNodeSnapshot {
  readonly id: string;
  readonly char: string; // "" for root, single lowercase letter for others
  readonly prefix: string;
  readonly isWord: boolean;
  readonly childrenIds: readonly string[];
}

export interface TrieState {
  readonly rootId: string;
  readonly nodes: Readonly<Record<string, TrieNodeSnapshot>>;
  readonly activePrefix: string;
  readonly matchedWords: readonly string[];
  readonly matchedWordNodeIds: readonly string[];
  readonly totalWords: number;
}

export interface TriePreset {
  readonly id: string;
  readonly name: string;
  readonly badge: string;
  readonly summary: string;
  readonly ops: readonly TrieOp[];
}

export function sanitizeWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .slice(0, 10);
}

export function formatTrieOp(op: TrieOp): string {
  switch (op.type) {
    case "insert":
      return `insert("${op.word}")`;
    case "search":
      return `search("${op.word}")`;
    case "prefix":
      return `prefix("${op.prefix}")`;
    case "delete":
      return `delete("${op.word}")`;
  }
}

/**
 * Pure helper to query live autocomplete suggestions from any TrieState snapshot
 * (used by the real-time typing bar on the canvas).
 */
export function queryTriePrefix(
  state: TrieState,
  rawPrefix: string,
): {
  readonly pathNodeIds: string[];
  readonly subtreeNodeIds: string[];
  readonly wordNodeIds: string[];
  readonly words: string[];
  readonly found: boolean;
} {
  const prefix = sanitizeWord(rawPrefix);
  if (!prefix) {
    return {
      pathNodeIds: [],
      subtreeNodeIds: [],
      wordNodeIds: [],
      words: [],
      found: true,
    };
  }

  const pathNodeIds: string[] = [state.rootId];
  let currId = state.rootId;

  for (const ch of prefix) {
    const curr = state.nodes[currId];
    if (!curr) {
      return {
        pathNodeIds,
        subtreeNodeIds: [],
        wordNodeIds: [],
        words: [],
        found: false,
      };
    }
    const nextId = curr.childrenIds.find((cid) => state.nodes[cid]?.char === ch);
    if (!nextId) {
      return {
        pathNodeIds,
        subtreeNodeIds: [],
        wordNodeIds: [],
        words: [],
        found: false,
      };
    }
    pathNodeIds.push(nextId);
    currId = nextId;
  }

  const subtreeNodeIds: string[] = [];
  const wordNodeIds: string[] = [];
  const words: string[] = [];

  function collect(id: string): void {
    const node = state.nodes[id];
    if (!node) return;
    subtreeNodeIds.push(id);
    if (node.isWord) {
      wordNodeIds.push(id);
      words.push(node.prefix);
    }
    for (const cid of node.childrenIds) {
      collect(cid);
    }
  }

  collect(currId);

  return {
    pathNodeIds,
    subtreeNodeIds,
    wordNodeIds,
    words,
    found: true,
  };
}
