import type {
  StepFrame,
  StepHighlights,
  StepPhase,
} from "../../core/engine/types";
import {
  formatUfOp,
  UF_NODE_COUNT,
  ufNodeId,
  type UfCompressCue,
  type UfMode,
  type UfOp,
  type UfState,
} from "./types";

function computeMaxDepth(parent: readonly number[]): number {
  let maxDepth = 0;
  for (let i = 0; i < parent.length; i++) {
    let curr = i;
    let depth = 1;
    while (parent[curr] !== curr && depth <= parent.length) {
      curr = parent[curr];
      depth += 1;
    }
    if (depth > maxDepth) maxDepth = depth;
  }
  return maxDepth;
}

function computeGroupRoots(parent: readonly number[]): number[] {
  return parent.map((_, idx) => {
    let curr = idx;
    let guard = 0;
    while (parent[curr] !== curr && guard <= parent.length) {
      curr = parent[curr];
      guard += 1;
    }
    return curr;
  });
}

function countComponents(parent: readonly number[]): number {
  let count = 0;
  for (let i = 0; i < parent.length; i++) {
    if (parent[i] === i) count += 1;
  }
  return count;
}

/**
 * Pure deterministic step generator for Disjoint Set Union (Union-Find).
 * Supports toggling between:
 * - "optimized": Union by Rank + Path Compression
 * - "naive": Direct root attachment without compression (exposes tall chain growth)
 */
export function runUnionFindOperations(
  mode: UfMode,
  ops: readonly UfOp[],
  size = UF_NODE_COUNT,
): StepFrame<UfState>[] {
  const parent = Array.from({ length: size }, (_, i) => i);
  const rank = Array.from({ length: size }, () => 0);

  let hops = 0;
  let compressions = 0;
  let merges = 0;

  const frames: StepFrame<UfState>[] = [];

  const emit = (
    opIndex: number,
    opLabel: string,
    phase: StepPhase,
    caption: string,
    highlights: StepHighlights = {},
    compressCue: UfCompressCue | null = null,
  ): void => {
    const compCount = countComponents(parent);
    frames.push({
      index: frames.length,
      opIndex,
      opLabel,
      phase,
      caption,
      state: {
        mode,
        size,
        parent: [...parent],
        rank: [...rank],
        groupRoot: computeGroupRoots(parent),
        componentCount: compCount,
        compressCue,
      },
      highlights,
      metrics: {
        comparisons: hops,
        rotations: compressions,
        height: computeMaxDepth(parent),
        nodeCount: size,
        extra: {
          components: compCount,
          compressions,
          merges,
        },
      },
    });
  };

  emit(
    0,
    "Initial",
    "idle",
    `${size} independent islands (parent[i] = i). Union nodes to merge islands, then run find() to watch Path Compression flatten chains.`,
  );

  const traceFind = (
    startX: number,
    opIndex: number,
    opLabel: string,
    emitStandaloneResult: boolean,
  ): number => {
    const path: number[] = [startX];
    let curr = startX;

    while (parent[curr] !== curr) {
      hops += 1;
      const next = parent[curr];
      emit(
        opIndex,
        opLabel,
        "traverse",
        `find(${startX}): node ${curr} points up to parent[${curr}] = ${next}…`,
        {
          activeIds: [ufNodeId(curr)],
          pathIds: path.map(ufNodeId),
        },
      );
      curr = next;
      path.push(curr);
    }

    const root = curr;
    const hopCount = path.length - 1;

    if (mode === "optimized" && path.length >= 3) {
      // Nodes that are NOT already pointing directly to root
      const toCompress = path.slice(0, -2);

      // Beat 1: Preview compression shortcut arcs
      emit(
        opIndex,
        opLabel,
        "compare",
        `Reached root ${root} in ${hopCount} hops! Path Compression will rewire [${toCompress.join(", ")}] straight to root ${root}.`,
        {
          pivotIds: [ufNodeId(root), ...toCompress.map(ufNodeId)],
          pathIds: path.map(ufNodeId),
        },
        { nodeIds: toCompress, rootId: root },
      );

      // Beat 2: Snap flat!
      for (const node of toCompress) {
        parent[node] = root;
        compressions += 1;
      }

      emit(
        opIndex,
        opLabel,
        "promote",
        `Compressed! [${toCompress.join(", ")}] now cache parent = ${root} directly — future finds take 1 hop!`,
        {
          successIds: [ufNodeId(root), ...toCompress.map(ufNodeId)],
        },
      );
    } else if (emitStandaloneResult) {
      emit(
        opIndex,
        opLabel,
        "found",
        hopCount === 0
          ? `Node ${startX} is already the root of its island (0 hops).`
          : mode === "naive" && hopCount >= 2
            ? `Reached root ${root} in ${hopCount} hops (Naive mode: no compression, chain stays ${hopCount} deep).`
            : `Found root ${root} for node ${startX} in ${hopCount} ${hopCount === 1 ? "hop" : "hops"}.`,
        {
          successIds: [ufNodeId(root)],
          pathIds: path.map(ufNodeId),
        },
      );
    }

    return root;
  };

  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    const opIndex = i + 1;
    const opLabel = formatUfOp(op);

    if (op.type === "find") {
      if (op.x < 0 || op.x >= size) continue;
      traceFind(op.x, opIndex, opLabel, true);
    } else if (op.type === "connected") {
      if (op.a < 0 || op.a >= size || op.b < 0 || op.b >= size) continue;
      const rootA = traceFind(op.a, opIndex, opLabel, false);
      const rootB = traceFind(op.b, opIndex, opLabel, false);

      if (rootA === rootB) {
        emit(
          opIndex,
          opLabel,
          "found",
          `YES — ${op.a} and ${op.b} are in the SAME island (both share root ${rootA})!`,
          {
            successIds: [ufNodeId(op.a), ufNodeId(op.b), ufNodeId(rootA)],
          },
        );
      } else {
        emit(
          opIndex,
          opLabel,
          "not-found",
          `NO — ${op.a} (root ${rootA}) and ${op.b} (root ${rootB}) belong to separate islands.`,
          {
            dangerIds: [ufNodeId(op.a), ufNodeId(op.b)],
            activeIds: [ufNodeId(rootA), ufNodeId(rootB)],
          },
        );
      }
    } else if (op.type === "union") {
      if (op.a < 0 || op.a >= size || op.b < 0 || op.b >= size) continue;
      const rootA = traceFind(op.a, opIndex, opLabel, false);
      const rootB = traceFind(op.b, opIndex, opLabel, false);

      if (rootA === rootB) {
        emit(
          opIndex,
          opLabel,
          "found",
          `${op.a} and ${op.b} already share root ${rootA} — skipping redundant union (prevents a cycle!).`,
          {
            activeIds: [ufNodeId(op.a), ufNodeId(op.b)],
            successIds: [ufNodeId(rootA)],
          },
        );
        continue;
      }

      merges += 1;

      if (mode === "optimized") {
        // Union by Rank: attach shorter tree under taller tree
        if (rank[rootA] < rank[rootB]) {
          parent[rootA] = rootB;
          emit(
            opIndex,
            opLabel,
            "insert",
            `Union by Rank: attached shorter root ${rootA} (rank ${rank[rootA]}) under root ${rootB} (rank ${rank[rootB]}).`,
            {
              successIds: [ufNodeId(rootB)],
              pivotIds: [ufNodeId(rootA), ufNodeId(rootB)],
            },
          );
        } else if (rank[rootA] > rank[rootB]) {
          parent[rootB] = rootA;
          emit(
            opIndex,
            opLabel,
            "insert",
            `Union by Rank: attached shorter root ${rootB} (rank ${rank[rootB]}) under root ${rootA} (rank ${rank[rootA]}).`,
            {
              successIds: [ufNodeId(rootA)],
              pivotIds: [ufNodeId(rootA), ufNodeId(rootB)],
            },
          );
        } else {
          parent[rootB] = rootA;
          rank[rootA] += 1;
          emit(
            opIndex,
            opLabel,
            "insert",
            `Union by Rank (tie): attached root ${rootB} under root ${rootA} and bumped rank[${rootA}] → ${rank[rootA]}.`,
            {
              successIds: [ufNodeId(rootA)],
              pivotIds: [ufNodeId(rootA), ufNodeId(rootB)],
            },
          );
        }
      } else {
        // Naive mode: always attach rootA under rootB (builds tall worst-case chains!)
        parent[rootA] = rootB;
        emit(
          opIndex,
          opLabel,
          "insert",
          `Naive Union: attached root ${rootA} directly under root ${rootB} (ignoring tree height).`,
          {
            successIds: [ufNodeId(rootB)],
            pivotIds: [ufNodeId(rootA), ufNodeId(rootB)],
          },
        );
      }
    }
  }

  return frames;
}
