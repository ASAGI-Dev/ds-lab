export type TreeMode = "bst" | "avl";

export type TreeOp =
  | { readonly type: "insert"; readonly value: number }
  | { readonly type: "search"; readonly value: number }
  | { readonly type: "delete"; readonly value: number };

export interface TreeNodeSnapshot {
  readonly id: string;
  readonly value: number;
  readonly leftId: string | null;
  readonly rightId: string | null;
  readonly height: number;
  readonly balanceFactor: number; // height(left) - height(right)
}

export interface RotationCue {
  readonly pivotId: string;
  readonly childId: string;
  readonly direction: "left" | "right";
  readonly kind: "LL" | "RR" | "LR" | "RL";
  readonly label: string;
}

export interface TreeState {
  readonly mode: TreeMode;
  readonly rootId: string | null;
  readonly nodes: Readonly<Record<string, TreeNodeSnapshot>>;
  readonly rotationCue: RotationCue | null;
}

export interface TreePreset {
  readonly id: string;
  readonly name: string;
  readonly badge: string;
  readonly summary: string;
  readonly recommendedMode?: TreeMode;
  readonly ops: readonly TreeOp[];
}

export function formatTreeOp(op: TreeOp): string {
  switch (op.type) {
    case "insert":
      return `Insert ${op.value}`;
    case "search":
      return `Search ${op.value}`;
    case "delete":
      return `Delete ${op.value}`;
  }
}
