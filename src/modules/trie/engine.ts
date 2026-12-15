import type {
  StepFrame,
  StepHighlights,
  StepPhase,
} from "../../core/engine/types";
import {
  formatTrieOp,
  sanitizeWord,
  type TrieNodeSnapshot,
  type TrieOp,
  type TrieState,
} from "./types";

interface MutableTrieNode {
  readonly id: string;
  readonly char: string;
  readonly prefix: string;
  isWord: boolean;
  readonly children: Map<string, MutableTrieNode>;
}

function createNode(
  id: string,
  char: string,
  prefix: string,
): MutableTrieNode {
  return {
    id,
    char,
    prefix,
    isWord: false,
    children: new Map(),
  };
}

function collectSubtreeWords(node: MutableTrieNode): {
  words: string[];
  wordNodeIds: string[];
  subtreeIds: string[];
} {
  const words: string[] = [];
  const wordNodeIds: string[] = [];
  const subtreeIds: string[] = [];

  function dfs(curr: MutableTrieNode): void {
    subtreeIds.push(curr.id);
    if (curr.isWord) {
      words.push(curr.prefix);
      wordNodeIds.push(curr.id);
    }
    const sortedKeys = [...curr.children.keys()].sort();
    for (const ch of sortedKeys) {
      const child = curr.children.get(ch);
      if (child) dfs(child);
    }
  }

  dfs(node);
  return { words, wordNodeIds, subtreeIds };
}

function measureTrie(root: MutableTrieNode): {
  nodeCount: number;
  wordCount: number;
  height: number;
} {
  let nodeCount = 0;
  let wordCount = 0;

  function dfs(node: MutableTrieNode): number {
    nodeCount += 1;
    if (node.isWord) wordCount += 1;
    let maxChildH = 0;
    for (const child of node.children.values()) {
      maxChildH = Math.max(maxChildH, dfs(child));
    }
    return 1 + maxChildH;
  }

  const height = dfs(root);
  return { nodeCount, wordCount, height };
}

function snapshotTrie(
  root: MutableTrieNode,
  activePrefix = "",
  matchedWords: readonly string[] = [],
  matchedWordNodeIds: readonly string[] = [],
): TrieState {
  const nodes: Record<string, TrieNodeSnapshot> = {};
  let totalWords = 0;

  function visit(node: MutableTrieNode): void {
    const sortedKeys = [...node.children.keys()].sort();
    const childrenIds: string[] = [];
    for (const ch of sortedKeys) {
      const child = node.children.get(ch);
      if (child) {
        childrenIds.push(child.id);
        visit(child);
      }
    }
    if (node.isWord) totalWords += 1;
    nodes[node.id] = {
      id: node.id,
      char: node.char,
      prefix: node.prefix,
      isWord: node.isWord,
      childrenIds,
    };
  }

  visit(root);

  return {
    rootId: root.id,
    nodes,
    activePrefix,
    matchedWords,
    matchedWordNodeIds,
    totalWords,
  };
}

/**
 * Pure deterministic step generator for an N-ary Prefix Trie (Autocomplete Tree).
 */
export function runTrieOperations(
  ops: readonly TrieOp[],
): StepFrame<TrieState>[] {
  const root = createNode("root", "", "");
  let charSteps = 0;
  let sharedReuses = 0;

  const frames: StepFrame<TrieState>[] = [];

  const emit = (
    opIndex: number,
    opLabel: string,
    phase: StepPhase,
    caption: string,
    highlights: StepHighlights = {},
    extraState?: {
      activePrefix?: string;
      matchedWords?: readonly string[];
      matchedWordNodeIds?: readonly string[];
    },
  ): void => {
    const { nodeCount, wordCount, height } = measureTrie(root);
    frames.push({
      index: frames.length,
      opIndex,
      opLabel,
      phase,
      caption,
      state: snapshotTrie(
        root,
        extraState?.activePrefix ?? "",
        extraState?.matchedWords ?? [],
        extraState?.matchedWordNodeIds ?? [],
      ),
      highlights,
      metrics: {
        comparisons: charSteps,
        rotations: sharedReuses,
        height,
        nodeCount,
        extra: {
          wordCount,
          sharedReuses,
        },
      },
    });
  };

  emit(
    0,
    "Initial",
    "idle",
    "Empty Prefix Trie (only ROOT). Insert words or run a preset to watch shared prefixes merge automatically.",
  );

  for (let i = 0; i < ops.length; i++) {
    const rawOp = ops[i];
    const opIndex = i + 1;

    if (rawOp.type === "insert") {
      const word = sanitizeWord(rawOp.word);
      if (!word) continue;
      const opLabel = formatTrieOp({ type: "insert", word });

      let curr = root;
      const pathIds: string[] = [root.id];

      for (let idx = 0; idx < word.length; idx++) {
        const ch = word[idx];
        charSteps += 1;
        const existing = curr.children.get(ch);

        if (existing) {
          sharedReuses += 1;
          curr = existing;
          pathIds.push(curr.id);
          emit(
            opIndex,
            opLabel,
            "traverse",
            `Shared prefix "${curr.prefix}" already exists — reusing node '${ch}' instead of duplicating it!`,
            { activeIds: [curr.id], pathIds: [...pathIds] },
            { activePrefix: curr.prefix },
          );
        } else {
          const nextPrefix = curr.prefix + ch;
          const created = createNode(`root/${nextPrefix}`, ch, nextPrefix);
          curr.children.set(ch, created);
          curr = created;
          pathIds.push(curr.id);
          emit(
            opIndex,
            opLabel,
            "insert",
            `Created new branch '${ch}' under "${curr.prefix.slice(0, -1) || "ROOT"}" → prefix "${curr.prefix}".`,
            { successIds: [curr.id], pathIds: [...pathIds] },
            { activePrefix: curr.prefix },
          );
        }
      }

      if (curr.isWord) {
        emit(
          opIndex,
          opLabel,
          "found",
          `"${word}" is already stored in the Trie (terminal ring already set).`,
          { successIds: [curr.id], pathIds },
          { activePrefix: word, matchedWords: [word], matchedWordNodeIds: [curr.id] },
        );
      } else {
        curr.isWord = true;
        emit(
          opIndex,
          opLabel,
          "found",
          `Marked node '${curr.char}' as a complete word: "${word}" (double-ring terminal node).`,
          { successIds: [curr.id], pathIds },
          { activePrefix: word, matchedWords: [word], matchedWordNodeIds: [curr.id] },
        );
      }
    } else if (rawOp.type === "search") {
      const word = sanitizeWord(rawOp.word);
      if (!word) continue;
      const opLabel = formatTrieOp({ type: "search", word });

      let curr: MutableTrieNode | undefined = root;
      const pathIds: string[] = [root.id];
      let failed = false;

      for (let idx = 0; idx < word.length; idx++) {
        const ch = word[idx];
        charSteps += 1;
        const nextNode: MutableTrieNode | undefined = curr.children.get(ch);

        if (!nextNode) {
          emit(
            opIndex,
            opLabel,
            "not-found",
            `No '${ch}' edge from "${curr.prefix || "ROOT"}" — "${word}" does not exist (stopped in ${idx + 1} steps).`,
            { dangerIds: [curr.id], pathIds: [...pathIds] },
            { activePrefix: curr.prefix },
          );
          failed = true;
          break;
        }

        curr = nextNode;
        pathIds.push(curr.id);
        emit(
          opIndex,
          opLabel,
          "compare",
          `Matched letter '${ch}' → prefix "${curr.prefix}" (step ${idx + 1}/${word.length}).`,
          { activeIds: [curr.id], pathIds: [...pathIds] },
          { activePrefix: curr.prefix },
        );
      }

      if (!failed && curr) {
        if (curr.isWord) {
          emit(
            opIndex,
            opLabel,
            "found",
            `Exact match! "${word}" ends on a terminal word node (took only ${word.length} letter hops).`,
            { successIds: [curr.id], pathIds },
            { activePrefix: word, matchedWords: [word], matchedWordNodeIds: [curr.id] },
          );
        } else {
          const { words, wordNodeIds } = collectSubtreeWords(curr);
          emit(
            opIndex,
            opLabel,
            "not-found",
            `"${word}" exists only as a prefix (not marked isWord = true). Words below it: ${words.join(", ")}.`,
            { dangerIds: [curr.id], pathIds },
            { activePrefix: word, matchedWords: words, matchedWordNodeIds: wordNodeIds },
          );
        }
      }
    } else if (rawOp.type === "prefix") {
      const prefix = sanitizeWord(rawOp.prefix);
      if (!prefix) continue;
      const opLabel = formatTrieOp({ type: "prefix", prefix });

      let curr: MutableTrieNode | undefined = root;
      const pathIds: string[] = [root.id];
      let failed = false;

      for (let idx = 0; idx < prefix.length; idx++) {
        const ch = prefix[idx];
        charSteps += 1;
        const nextNode: MutableTrieNode | undefined = curr.children.get(ch);

        if (!nextNode) {
          emit(
            opIndex,
            opLabel,
            "not-found",
            `Prefix "${prefix}" failed at '${ch}' — 0 autocomplete matches.`,
            { dangerIds: [curr.id], pathIds: [...pathIds] },
            { activePrefix: curr.prefix },
          );
          failed = true;
          break;
        }

        curr = nextNode;
        pathIds.push(curr.id);
        emit(
          opIndex,
          opLabel,
          "traverse",
          `Following prefix letter '${ch}' → "${curr.prefix}"…`,
          { activeIds: [curr.id], pathIds: [...pathIds] },
          { activePrefix: curr.prefix },
        );
      }

      if (!failed && curr) {
        const { words, wordNodeIds, subtreeIds } = collectSubtreeWords(curr);
        emit(
          opIndex,
          opLabel,
          "found",
          `Autocomplete for "${prefix}" found ${words.length} ${words.length === 1 ? "word" : "words"}: ${words.join(", ")}.`,
          {
            pathIds: [...pathIds, ...subtreeIds],
            successIds: wordNodeIds,
            pivotIds: [curr.id],
          },
          {
            activePrefix: prefix,
            matchedWords: words,
            matchedWordNodeIds: wordNodeIds,
          },
        );
      }
    } else if (rawOp.type === "delete") {
      const word = sanitizeWord(rawOp.word);
      if (!word) continue;
      const opLabel = formatTrieOp({ type: "delete", word });

      const chain: MutableTrieNode[] = [root];
      let curr: MutableTrieNode | undefined = root;
      let missing = false;

      for (let idx = 0; idx < word.length; idx++) {
        const ch = word[idx];
        charSteps += 1;
        const nextNode: MutableTrieNode | undefined = curr.children.get(ch);
        if (!nextNode) {
          emit(
            opIndex,
            opLabel,
            "not-found",
            `"${word}" is not in the Trie — nothing to delete.`,
            { dangerIds: [curr.id], pathIds: chain.map((n) => n.id) },
          );
          missing = true;
          break;
        }
        curr = nextNode;
        chain.push(curr);
      }

      if (missing || !curr) continue;

      if (!curr.isWord) {
        emit(
          opIndex,
          opLabel,
          "not-found",
          `"${word}" is only a shared prefix (not a complete word) — nothing deleted.`,
          { dangerIds: [curr.id], pathIds: chain.map((n) => n.id) },
        );
        continue;
      }

      emit(
        opIndex,
        opLabel,
        "delete",
        `Located terminal node for "${word}". Unmarking isWord = false…`,
        { dangerIds: [curr.id], pathIds: chain.map((n) => n.id) },
        { activePrefix: word },
      );

      curr.isWord = false;

      if (curr.children.size > 0) {
        emit(
          opIndex,
          opLabel,
          "complete",
          `Unmarked "${word}", but kept nodes "${word}" intact because longer words still share this prefix!`,
          { pivotIds: [curr.id], pathIds: chain.map((n) => n.id) },
        );
      } else {
        // Prune dangling unused nodes bottom-up
        let prunedCount = 0;
        for (let k = chain.length - 1; k >= 1; k--) {
          const node = chain[k];
          const parent = chain[k - 1];
          if (node.isWord || node.children.size > 0) break;
          parent.children.delete(node.char);
          prunedCount += 1;
        }
        emit(
          opIndex,
          opLabel,
          "delete",
          `Deleted "${word}" and pruned ${prunedCount} unused letter ${prunedCount === 1 ? "node" : "nodes"} bottom-up.`,
          { pathIds: chain.slice(0, chain.length - prunedCount).map((n) => n.id) },
        );
      }
    }
  }

  return frames;
}
