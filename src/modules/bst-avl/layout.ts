import type { TreeNodeSnapshot, TreeState } from "./types";

export const NODE_RADIUS = 23;
const X_STEP = 68;
const Y_STEP = 86;
const PAD_X = 76;
const PAD_Y = 74;
const MIN_VIEW_W = 680;
const MIN_VIEW_H = 380;

export interface PositionedNode {
  readonly id: string;
  readonly snapshot: TreeNodeSnapshot;
  readonly x: number;
  readonly y: number;
  readonly depth: number;
}

export interface PositionedEdge {
  readonly key: string;
  readonly parentId: string;
  readonly childId: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly side: "left" | "right";
}

export interface TreeLayout {
  readonly nodes: readonly PositionedNode[];
  readonly nodeMap: Readonly<Record<string, PositionedNode>>;
  readonly edges: readonly PositionedEdge[];
  readonly viewBox: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
}

/**
 * Deterministic in-order tidy layout for binary search trees.
 * Guarantees:
 * - Every left child sits strictly left of its parent; every right child strictly right.
 * - Zero horizontal collisions at any depth.
 * - Linear (not exponential 2^d) horizontal growth even on skewed 1..N worst-case BSTs.
 */
export function computeTreeLayout(state: TreeState): TreeLayout {
  if (!state.rootId || !state.nodes[state.rootId]) {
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

  let column = 0;
  const raw: Array<{
    id: string;
    snapshot: TreeNodeSnapshot;
    col: number;
    depth: number;
  }> = [];

  function inorder(id: string | null, depth: number): void {
    if (!id) return;
    const node = state.nodes[id];
    if (!node) return;
    inorder(node.leftId, depth + 1);
    raw.push({ id: node.id, snapshot: node, col: column++, depth });
    inorder(node.rightId, depth + 1);
  }

  inorder(state.rootId, 0);

  const centerCol = (raw.length - 1) / 2;
  const nodes: PositionedNode[] = [];
  const nodeMap: Record<string, PositionedNode> = {};

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const item of raw) {
    const x = (item.col - centerCol) * X_STEP;
    const y = item.depth * Y_STEP;
    const positioned: PositionedNode = {
      id: item.id,
      snapshot: item.snapshot,
      x,
      y,
      depth: item.depth,
    };
    nodes.push(positioned);
    nodeMap[item.id] = positioned;

    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const edges: PositionedEdge[] = [];
  for (const parent of nodes) {
    const { leftId, rightId } = parent.snapshot;
    if (leftId && nodeMap[leftId]) {
      const child = nodeMap[leftId];
      edges.push({
        key: child.id,
        parentId: parent.id,
        childId: child.id,
        x1: parent.x,
        y1: parent.y,
        x2: child.x,
        y2: child.y,
        side: "left",
      });
    }
    if (rightId && nodeMap[rightId]) {
      const child = nodeMap[rightId];
      edges.push({
        key: child.id,
        parentId: parent.id,
        childId: child.id,
        x1: parent.x,
        y1: parent.y,
        x2: child.x,
        y2: child.y,
        side: "right",
      });
    }
  }

  const contentW = maxX - minX + PAD_X * 2;
  const contentH = maxY - minY + PAD_Y * 2;
  const width = Math.max(MIN_VIEW_W, contentW);
  const height = Math.max(MIN_VIEW_H, contentH);

  const midX = (minX + maxX) / 2;
  const viewX = midX - width / 2;
  // Bias vertical centering slightly upward so shallow trees sit gracefully near upper-middle
  const extraY = Math.max(0, height - contentH);
  const viewY = minY - PAD_Y - extraY * 0.28;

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
