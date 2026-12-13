export type LruOp =
  | { readonly type: "put"; readonly key: string; readonly value: string }
  | { readonly type: "get"; readonly key: string };

export interface LruNodeSnapshot {
  readonly id: string;
  readonly addr: string; // Visual memory pointer label (e.g. "0x1A")
  readonly key: string;
  readonly value: string;
  readonly prevId: string | null;
  readonly nextId: string | null;
}

export interface LruState {
  readonly capacity: number;
  readonly headId: string | null;
  readonly tailId: string | null;
  /** Ordered from HEAD (Most Recently Used) to TAIL (Least Recently Used). */
  readonly order: readonly string[];
  /** Keys currently registered in the HashMap, in Map insertion order. */
  readonly mapKeys: readonly string[];
  /** Lookup table key -> node id. */
  readonly mapEntries: Readonly<Record<string, string>>;
  readonly nodes: Readonly<Record<string, LruNodeSnapshot>>;
  /** Highlights the active HashMap -> DLL pointer wire on the canvas. */
  readonly activeWireKey: string | null;
  readonly lastEvicted: { readonly key: string; readonly value: string } | null;
}

export interface LruPreset {
  readonly id: string;
  readonly name: string;
  readonly badge: string;
  readonly summary: string;
  readonly capacity: number;
  readonly ops: readonly LruOp[];
}

export function formatLruOp(op: LruOp): string {
  if (op.type === "get") return `get("${op.key}")`;
  return `put("${op.key}", ${op.value})`;
}
