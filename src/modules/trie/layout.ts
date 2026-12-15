import type { TrieNodeSnapshot, TrieState } from "./types";

export const TRIE_NODE_R = 20;
const X_STEP = 74;
const Y_STEP = 78;
const PAD_X = 80;
const PAD_Y = 72;
const MIN_VIEW_W = 700;
const MIN_VIEW_H = 380;

export interface PositionedTrieNode {
  readonly id: string;
  readonly snapshot: TrieNodeSnapshot;
  readonly x: number;
  readonly y: number;
  readonly depth: number;
}

export interface PositionedTrieEdge {
  readonly key: string;
  readonly parentId: string;
  readonly childId: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export interface TrieLayout {
  readonly nodes: readonly PositionedTrieNode[];
  readonly nodeMap: Readonly<Record<string, PositionedTrieNode>>;
  readonly edges: readonly PositionedTrieEdge[];
  readonly viewBox: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
}

/**
 * Deterministic N-ary leaf-span layout for Prefix Tries.
 * Supports arbitrary branching factor (0..26 children per node) with zero collisions.
 */
export function computeTrieLayout(state: TrieState): TrieLayout {
  const root = state.nodes[state.rootId];
  if (!root) {
    return {
      nodes: [],
      nodeMap: {},
      edges: [],
      viewBox: {
        x: -MIN_VIEW_W / 2,
        y: -PAD_Y,
        width: MIN_VIEW_W,
        height: MIN_VIEW_H,
      },
    };
  }

  // First pass: measure leaf span for each subtree
  const spanMap: Record<string, number> = {};
  function measureSpan(id: string): number {
    const node = state.nodes[id];
    if (!node || node.childrenIds.length === 0) {
      spanMap[id] = 1;
      return 1;
    }
    let total = 0;
    for (const cid of node.childrenIds) {
      total += measureSpan(cid);
    }
    spanMap[id] = Math.max(1, total);
    return spanMap[id];
  }
  const totalSpan = measureSpan(root.id);

  // Second pass: assign (x, y) centered over child spans
  const nodes: PositionedTrieNode[] = [];
  const nodeMap: Record<string, PositionedTrieNode> = {};
  const edges: PositionedTrieEdge[] = [];

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  function place(id: string, depth: number, leftSlot: number): number {
    const node = state.nodes[id];
    if (!node) return leftSlot;

    let x: number;

    if (node.childrenIds.length === 0) {
      x = (leftSlot + 0.5 - totalSpan / 2) * X_STEP;
    } else {
      let cursor = leftSlot;
      const childXs: number[] = [];
      for (const cid of node.childrenIds) {
        const cSpan = spanMap[cid] ?? 1;
        const childX = place(cid, depth + 1, cursor);
        childXs.push(childX);
        cursor += cSpan;
      }
      x = (childXs[0] + childXs[childXs.length - 1]) / 2;
    }

    const y = depth * Y_STEP;
    const positioned: PositionedTrieNode = {
      id: node.id,
      snapshot: node,
      x,
      y,
      depth,
    };
    nodes.push(positioned);
    nodeMap[node.id] = positioned;

    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    return x;
  }

  place(root.id, 0, 0);

  for (const parent of nodes) {
    for (const cid of parent.snapshot.childrenIds) {
      const child = nodeMap[cid];
      if (!child) continue;
      edges.push({
        key: child.id,
        parentId: parent.id,
        childId: child.id,
        x1: parent.x,
        y1: parent.y,
        x2: child.x,
        y2: child.y,
      });
    }
  }

  const contentW = maxX - minX + PAD_X * 2;
  const contentH = maxY - minY + PAD_Y * 2 + 24;
  const width = Math.max(MIN_VIEW_W, contentW);
  const height = Math.max(MIN_VIEW_H, contentH);

  const midX = (minX + maxX) / 2;
  const viewX = midX - width / 2;
  const extraY = Math.max(0, height - contentH);
  const viewY = minY - PAD_Y + 12 - extraY * 0.22;

  return {
    nodes,
    nodeMap,
    edges,
    viewBox: {
      x: viewX,
      y: viewY,
      width,
      height,
    },
  };
}
