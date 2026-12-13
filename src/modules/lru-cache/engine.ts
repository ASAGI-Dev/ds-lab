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
} from "./types";

interface MutableDllNode {
  id: string;
  addr: string;
  key: string;
  value: string;
  prev: MutableDllNode | null;
  next: MutableDllNode | null;
}

function makeHexAddr(seq: number): string {
  const num = 0x10 + ((seq * 7) % 0xe0);
  return `0x${num.toString(16).toUpperCase().padStart(2, "0")}`;
}

export function runLruOperations(
  capacity: number,
  ops: readonly LruOp[],
): StepFrame<LruState>[] {
  const safeCap = Math.max(2, Math.min(6, Math.floor(capacity)));
  const map = new Map<string, MutableDllNode>();
  const list: { head: MutableDllNode | null; tail: MutableDllNode | null } = {
    head: null,
    tail: null,
  };
  let nextSeq = 1;

  let lookups = 0;
  let promotions = 0;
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
        rotations: promotions,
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

  const removeNode = (node: MutableDllNode): void => {
    if (node.prev) {
      node.prev.next = node.next;
    } else {
      list.head = node.next;
    }
    if (node.next) {
      node.next.prev = node.prev;
    } else {
      list.tail = node.prev;
    }
    node.prev = null;
    node.next = null;
  };

  const insertAtHead = (node: MutableDllNode): void => {
    node.prev = null;
    node.next = list.head;
    if (list.head) {
      list.head.prev = node;
    } else {
      list.tail = node;
    }
    list.head = node;
  };

  // Frame 0: initial empty state
  emit(
    0,
    "Initial",
    "idle",
    `Empty LRU Cache (capacity ${safeCap}). Put entries or run a preset to watch HashMap + Doubly Linked List work in O(1).`,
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
          `Cache MISS: HashMap has no entry for "${op.key}". Caller must fetch from slow storage.`,
        );
        continue;
      }

      hits += 1;
      emit(
        opIndex,
        opLabel,
        "compare",
        `Cache HIT! HashMap["${op.key}"] points straight to ${existing.addr} (value: ${existing.value}) in O(1).`,
        { activeIds: [existing.id] },
        op.key,
      );

      if (existing === list.head) {
        emit(
          opIndex,
          opLabel,
          "found",
          `"${op.key}" is already at HEAD (Most Recently Used). Returning ${existing.value}.`,
          { successIds: [existing.id] },
          op.key,
        );
      } else {
        removeNode(existing);
        insertAtHead(existing);
        promotions += 1;
        emit(
          opIndex,
          opLabel,
          "promote",
          `Promoted "${op.key}" to HEAD (Most Recently Used) by rewiring prev/next pointers in O(1).`,
          { pivotIds: [existing.id], successIds: [existing.id] },
          op.key,
        );
      }
    } else {
      // op.type === "put"
      lookups += 1;
      const existing = map.get(op.key);

      if (existing) {
        hits += 1;
        emit(
          opIndex,
          opLabel,
          "compare",
          `Key "${op.key}" already exists at ${existing.addr} — updating value from ${existing.value} → ${op.value}.`,
          { activeIds: [existing.id] },
          op.key,
        );

        existing.value = op.value;

        if (existing === list.head) {
          emit(
            opIndex,
            opLabel,
            "found",
            `Updated "${op.key}" = ${op.value} in place (already at HEAD).`,
            { successIds: [existing.id] },
            op.key,
          );
        } else {
          removeNode(existing);
          insertAtHead(existing);
          promotions += 1;
          emit(
            opIndex,
            opLabel,
            "promote",
            `Updated "${op.key}" = ${op.value} and promoted it to HEAD (Most Recently Used).`,
            { pivotIds: [existing.id], successIds: [existing.id] },
            op.key,
          );
        }
        continue;
      }

      // New key: check capacity first
      if (map.size >= safeCap && list.tail) {
        const victim = list.tail;
        emit(
          opIndex,
          opLabel,
          "evict",
          `Cache is full (${safeCap}/${safeCap})! TAIL node "${victim.key}" (${victim.addr}) is Least Recently Used — marked for eviction.`,
          { dangerIds: [victim.id] },
          victim.key,
        );

        removeNode(victim);
        map.delete(victim.key);
        evictions += 1;
        lastEvicted = { key: victim.key, value: victim.value };

        emit(
          opIndex,
          opLabel,
          "delete",
          `Evicted "${victim.key}" from TAIL and deleted HashMap["${victim.key}"] in O(1).`,
        );
      }

      const seq = nextSeq++;
      const created: MutableDllNode = {
        id: `c-${seq}`,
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
        `Inserted "${op.key}" = ${op.value} at HEAD (${created.addr}) and wired HashMap["${op.key}"] → ${created.addr}.`,
        { successIds: [created.id] },
        op.key,
      );
    }
  }

  return frames;
}
