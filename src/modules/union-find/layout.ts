import type { UfState } from "./types";

export const UF_VIEW_W = 820;
export const UF_VIEW_H = 448;
export const UF_NODE_R = 19;

export interface PositionedUfNode {
  readonly index: number;
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly depth: number;
  readonly isRoot: boolean;
  readonly parentIndex: number;
  readonly groupRoot: number;
  readonly rank: number;
}

export interface PositionedUfEdge {
  readonly key: string;
  readonly childIndex: number;
  readonly parentIndex: number;
  readonly x1: number; // child
  readonly y1: number;
  readonly x2: number; // parent
  readonly y2: number;
}

export interface IslandBounds {
  readonly rootIndex: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly size: number;
}

export interface UfForestLayout {
  readonly nodes: readonly PositionedUfNode[];
  readonly nodeMap: Readonly<Record<number, PositionedUfNode>>;
  readonly edges: readonly PositionedUfEdge[];
  readonly islands: readonly IslandBounds[];
}

/**
 * Deterministic Multi-Island Forest layout for Union-Find.
 * Dynamically adapts vertical spacing so even worst-case 8-node naive chains
 * fit crisply above the flat parent[]/rank[] array strip.
 */
export function computeUfForestLayout(state: UfState): UfForestLayout {
  const { size, parent, rank, groupRoot } = state;

  // Build children adjacency lists from parent[]
  const children: number[][] = Array.from({ length: size }, () => []);
  const roots: number[] = [];

  for (let i = 0; i < size; i++) {
    if (parent[i] === i) {
      roots.push(i);
    } else {
      children[parent[i]].push(i);
    }
  }

  // Measure leaf span and max depth across the forest
  const spanMap: number[] = Array(size).fill(1);
  const depthMap: number[] = Array(size).fill(0);
  let maxDepth = 0;

  function measure(idx: number, depth: number): number {
    depthMap[idx] = depth;
    if (depth > maxDepth) maxDepth = depth;
    const kids = children[idx];
    if (kids.length === 0) {
      spanMap[idx] = 1;
      return 1;
    }
    let total = 0;
    for (const c of kids) {
      total += measure(c, depth + 1);
    }
    spanMap[idx] = Math.max(1, total);
    return spanMap[idx];
  }

  for (const r of roots) {
    measure(r, 0);
  }

  // Fit all islands neatly inside [48 .. UF_VIEW_W - 48]
  const islandGapUnits = 0.55;
  const totalSpanUnits =
    roots.reduce((acc, r) => acc + spanMap[r], 0) +
    Math.max(0, roots.length - 1) * islandGapUnits;

  const usableW = UF_VIEW_W - 96;
  const xStep = Math.min(84, usableW / Math.max(1, totalSpanUnits));
  const totalW = totalSpanUnits * xStep;
  const startX = (UF_VIEW_W - totalW) / 2;

  const topY = maxDepth >= 5 ? 58 : 72;
  const maxBottomY = 256;
  const yStep =
    maxDepth === 0
      ? 64
      : Math.min(68, Math.floor((maxBottomY - topY) / maxDepth));

  const nodes: PositionedUfNode[] = [];
  const nodeMap: Record<number, PositionedUfNode> = {};
  const islands: IslandBounds[] = [];

  function placeTree(
    idx: number,
    leftUnit: number,
    bounds: { minX: number; maxX: number; minY: number; maxY: number; count: number },
  ): number {
    const kids = children[idx];
    let x: number;

    if (kids.length === 0) {
      x = startX + (leftUnit + 0.5) * xStep;
    } else {
      let cursor = leftUnit;
      const childXs: number[] = [];
      for (const c of kids) {
        childXs.push(placeTree(c, cursor, bounds));
        cursor += spanMap[c];
      }
      x = (childXs[0] + childXs[childXs.length - 1]) / 2;
    }

    const depth = depthMap[idx];
    const y = topY + depth * yStep;

    const positioned: PositionedUfNode = {
      index: idx,
      id: `u-${idx}`,
      x,
      y,
      depth,
      isRoot: parent[idx] === idx,
      parentIndex: parent[idx],
      groupRoot: groupRoot[idx],
      rank: rank[idx],
    };

    nodes.push(positioned);
    nodeMap[idx] = positioned;

    if (x < bounds.minX) bounds.minX = x;
    if (x > bounds.maxX) bounds.maxX = x;
    if (y < bounds.minY) bounds.minY = y;
    if (y > bounds.maxY) bounds.maxY = y;
    bounds.count += 1;

    return x;
  }

  let unitCursor = 0;
  for (const r of roots) {
    const bounds = {
      minX: Infinity,
      maxX: -Infinity,
      minY: Infinity,
      maxY: -Infinity,
      count: 0,
    };
    placeTree(r, unitCursor, bounds);
    unitCursor += spanMap[r] + islandGapUnits;

    const padX = UF_NODE_R + 14;
    const padY = UF_NODE_R + 12;
    islands.push({
      rootIndex: r,
      x: bounds.minX - padX,
      y: bounds.minY - padY,
      width: bounds.maxX - bounds.minX + padX * 2,
      height: bounds.maxY - bounds.minY + padY * 2,
      size: bounds.count,
    });
  }

  const edges: PositionedUfEdge[] = [];
  for (const node of nodes) {
    if (!node.isRoot) {
      const pNode = nodeMap[node.parentIndex];
      if (pNode) {
        edges.push({
          key: `uf-edge-${node.index}`,
          childIndex: node.index,
          parentIndex: pNode.index,
          x1: node.x,
          y1: node.y,
          x2: pNode.x,
          y2: pNode.y,
        });
      }
    }
  }

  return { nodes, nodeMap, edges, islands };
}
