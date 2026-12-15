import type {
  StepFrame,
  StepHighlights,
  StepPhase,
} from "../../core/engine/types";
import {
  formatLruOp,
  type LruNodeSnapshot,
  type LruOp,
  type LruState,
} from "../lru-cache/types";

interface MutableFifoNode {
  id: string;
  addr: string;
  key: string;
  value: string;
  prev: MutableFifoNode | null;
  next: MutableFifoNode | null;
}

function makeHexAddr(seq: number): string {
  const num = 0x10 + ((seq * 7) % 0xe0);
  return `0x${num.toString(16).toUpperCase().padStart(2, "0")}`;
}

/**
 * Pure step generator for a Naive FIFO (First-In, First-Out) Cache challenger.
 * Emits the exact same LruState contract so it renders side-by-side with LRU Cache!
 * Crucial difference: get() NEVER promotes a key to HEAD — oldest inserted key is always evicted!
 */
export function runFifoOperations(
  capacity: number,
  ops: readonly LruOp[],
): StepFrame<LruState>[] {
  const safeCap = Math.max(2, Math.min(6, Math.floor(capacity)));
  const map = new Map<string, MutableFifoNode>();
  const list: { head: MutableFifoNode | null; tail: MutableFifoNode | null } = {
    head: null,
    tail: null,
  };
  let nextSeq = 1;

  let lookups = 0;
  let hits = 0;
  let misses = 0;
  let evictions = 0;
  let lastEvicted: { key: string; value: string } | null = null;

  const frames: StepFrame<LruState>[] = [];

  const snapshot = (activeWireKey: string | null = null): LruState => {
    const order: string[] = [];
    const nodes: Record<string, LruNodeSnapshot> = {};

    let curr = list.head;
    while (curr) {
      order.push(curr.id);
      nodes[curr.id] = {
        id: curr.id,
        addr: curr.addr,
        key: curr.key,
        value: curr.value,
        prevId: curr.prev ? curr.prev.id : null,
        nextId: curr.next ? curr.next.id : null,
      };
      curr = curr.next;
    }

    const mapKeys: string[] = [];
    const mapEntries: Record<string, string> = {};
    for (const [k, node] of map.entries()) {
      mapKeys.push(k);
      mapEntries[k] = node.id;
    }

    return {
      capacity: safeCap,
      headId: list.head ? list.head.id : null,
      tailId: list.tail ? list.tail.id : null,
      order,
      mapKeys,
      mapEntries,
      nodes,
      activeWireKey,
      lastEvicted,
    };
  };

  const emit = (
    opIndex: number,
    opLabel: string,
    phase: StepPhase,
    caption: string,
    highlights: StepHighlights = {},
    activeWireKey: string | null = null,
  ): void => {
    frames.push({
      index: frames.length,
      opIndex,
      opLabel,
      phase,
      caption,
      state: snapshot(activeWireKey),
      highlights,
      metrics: {
        comparisons: lookups,
        rotations: 0,
        height: safeCap,
        nodeCount: map.size,
        extra: {
          hits,
          misses,
          evictions,
          capacity: safeCap,
        },
      },
    });
  };

  const removeTail = (): MutableFifoNode | null => {
    const victim = list.tail;
    if (!victim) return null;
    if (victim.prev) {
      victim.prev.next = null;
      list.tail = victim.prev;
    } else {
      list.head = null;
      list.tail = null;
    }
    victim.prev = null;
    victim.next = null;
    return victim;
  };

  const insertAtHead = (node: MutableFifoNode): void => {
    node.prev = null;
    node.next = list.head;
    if (list.head) {
      list.head.prev = node;
    } else {
      list.tail = node;
    }
    list.head = node;
  };

  emit(
    0,
    "Initial",
    "idle",
    `Empty Naive FIFO Cache (capacity ${safeCap}). Evicts strictly by insertion age — reads never promote items.`,
  );

  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    const opIndex = i + 1;
    const opLabel = formatLruOp(op);

    if (op.type === "get") {
      lookups += 1;
      const existing = map.get(op.key);
      if (!existing) {
        misses += 1;
        emit(
          opIndex,
          opLabel,
          "not-found",
          `FIFO MISS: "${op.key}" was already evicted (or never inserted).`,
        );
        continue;
      }

      hits += 1;
      emit(
        opIndex,
        opLabel,
        "found",
        `FIFO HIT on "${op.key}" (${existing.value}) — stays in its original queue slot (NOT promoted!).`,
        { successIds: [existing.id] },
        op.key,
      );
    } else {
      lookups += 1;
      const existing = map.get(op.key);
      if (existing) {
        hits += 1;
        existing.value = op.value;
        emit(
          opIndex,
          opLabel,
          "found",
          `FIFO updated "${op.key}" = ${op.value} in place (queue age unchanged).`,
          { successIds: [existing.id] },
          op.key,
        );
        continue;
      }

      if (map.size >= safeCap && list.tail) {
        const victim = list.tail;
        emit(
          opIndex,
          opLabel,
          "evict",
          `FIFO full (${safeCap}/${safeCap})! Evicting oldest-inserted TAIL "${victim.key}" regardless of how hot it was!`,
          { dangerIds: [victim.id] },
          victim.key,
        );

        removeTail();
        map.delete(victim.key);
        evictions += 1;
        lastEvicted = { key: victim.key, value: victim.value };

        emit(
          opIndex,
          opLabel,
          "delete",
          `FIFO evicted "${victim.key}" from TAIL.`,
        );
      }

      const seq = nextSeq++;
      const created: MutableFifoNode = {
        id: `f-${seq}`,
        addr: makeHexAddr(seq),
        key: op.key,
        value: op.value,
        prev: null,
        next: null,
      };
      insertAtHead(created);
      map.set(op.key, created);

      emit(
        opIndex,
        opLabel,
        "insert",
        `FIFO enqueued "${op.key}" = ${op.value} at HEAD.`,
        { successIds: [created.id] },
        op.key,
      );
    }
  }

  return frames;
}
