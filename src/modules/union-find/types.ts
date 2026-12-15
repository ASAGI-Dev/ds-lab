export type UfMode = "optimized" | "naive";

export type UfOp =
  | { readonly type: "union"; readonly a: number; readonly b: number }
  | { readonly type: "find"; readonly x: number }
  | { readonly type: "connected"; readonly a: number; readonly b: number };

export interface UfCompressCue {
  readonly nodeIds: readonly number[];
  readonly rootId: number;
}

export interface UfState {
  readonly mode: UfMode;
  readonly size: number;
  /** parent[i] === i means node i is the root of its island/component. */
  readonly parent: readonly number[];
  readonly rank: readonly number[];
  /** Current root representative for each element (used for island tinting). */
  readonly groupRoot: readonly number[];
  readonly componentCount: number;
  readonly compressCue: UfCompressCue | null;
}

export interface UfPreset {
  readonly id: string;
  readonly name: string;
  readonly badge: string;
  readonly summary: string;
  readonly recommendedMode?: UfMode;
  readonly ops: readonly UfOp[];
}

export const UF_NODE_COUNT = 8;

export function ufNodeId(index: number): string {
  return `u-${index}`;
}

export function formatUfOp(op: UfOp): string {
  switch (op.type) {
    case "union":
      return `union(${op.a}, ${op.b})`;
    case "find":
      return `find(${op.x})`;
    case "connected":
      return `connected(${op.a}, ${op.b})`;
  }
}
