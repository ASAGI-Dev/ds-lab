import type {
  BenchmarkPoint,
  BenchmarkRequest,
  BenchmarkWorkerResponse,
} from "./benchmarkTypes";

interface FastNode {
  key: number;
  left: FastNode | null;
  right: FastNode | null;
  height: number;
}

// Deterministic fast PRNG (Mulberry32) so benchmark runs are fair & reproducible
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateKeys(n: number, order: "sorted" | "random"): number[] {
  const keys = Array.from({ length: n }, (_, i) => i + 1);
  if (order === "random") {
    const rand = mulberry32(1337 + n);
    for (let i = keys.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = keys[i];
      keys[i] = keys[j];
      keys[j] = tmp;
    }
  }
  return keys;
}

// Iterative Plain BST insert (never overflows call stack even on 15,000 sorted keys!)
function buildPlainBst(keys: readonly number[]): {
  root: FastNode | null;
  height: number;
} {
  let root: FastNode | null = null;
  let maxDepth = 0;

  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const node: FastNode = { key: k, left: null, right: null, height: 1 };
    if (!root) {
      root = node;
      maxDepth = 1;
      continue;
    }

    let curr = root;
    let depth = 1;
    while (true) {
      depth += 1;
      if (k < curr.key) {
        if (!curr.left) {
          curr.left = node;
          break;
        }
        curr = curr.left;
      } else {
        if (!curr.right) {
          curr.right = node;
          break;
        }
        curr = curr.right;
      }
    }
    if (depth > maxDepth) maxDepth = depth;
  }

  return { root, height: maxDepth };
}

function searchTreeIterative(root: FastNode | null, target: number): boolean {
  let curr = root;
  while (curr) {
    if (target === curr.key) return true;
    curr = target < curr.key ? curr.left : curr.right;
  }
  return false;
}

function h(n: FastNode | null): number {
  return n ? n.height : 0;
}

function rotateRight(y: FastNode): FastNode {
  const x = y.left!;
  const t2 = x.right;
  x.right = y;
  y.left = t2;
  y.height = 1 + Math.max(h(y.left), h(y.right));
  x.height = 1 + Math.max(h(x.left), h(x.right));
  return x;
}

function rotateLeft(x: FastNode): FastNode {
  const y = x.right!;
  const t2 = y.left;
  y.left = x;
  x.right = t2;
  x.height = 1 + Math.max(h(x.left), h(x.right));
  y.height = 1 + Math.max(h(y.left), h(y.right));
  return y;
}

function insertAvl(node: FastNode | null, key: number): FastNode {
  if (!node) return { key, left: null, right: null, height: 1 };
  if (key < node.key) {
    node.left = insertAvl(node.left, key);
  } else if (key > node.key) {
    node.right = insertAvl(node.right, key);
  } else {
    return node;
  }

  node.height = 1 + Math.max(h(node.left), h(node.right));
  const bf = h(node.left) - h(node.right);

  if (bf > 1 && node.left) {
    if (key < node.left.key) return rotateRight(node);
    node.left = rotateLeft(node.left);
    return rotateRight(node);
  }
  if (bf < -1 && node.right) {
    if (key > node.right.key) return rotateLeft(node);
    node.right = rotateRight(node.right);
    return rotateLeft(node);
  }
  return node;
}

function buildAvl(keys: readonly number[]): {
  root: FastNode | null;
  height: number;
} {
  let root: FastNode | null = null;
  for (let i = 0; i < keys.length; i++) {
    root = insertAvl(root, keys[i]);
  }
  return { root, height: h(root) };
}

function roundMs(ms: number): number {
  return Math.round(ms * 1000) / 1000;
}

function measureSize(
  size: number,
  order: "sorted" | "random",
  lookupCount: number,
): BenchmarkPoint {
  const keys = generateKeys(size, order);
  const records = keys.map((id) => ({ id }));
  const map = new Map<number, { id: number }>();
  for (const r of records) {
    map.set(r.id, r);
  }

  const bst = buildPlainBst(keys);
  const avl = buildAvl(keys);

  // Pick realistic lookup targets biased slightly toward deeper/late elements so worst-case skew shows honestly
  const rand = mulberry32(9901 + size);
  const queries: number[] = [];
  for (let i = 0; i < lookupCount; i++) {
    const idx =
      order === "sorted"
        ? Math.floor((0.55 + rand() * 0.45) * size)
        : Math.floor(rand() * size);
    queries.push(keys[Math.min(size - 1, idx)]);
  }

  // Prevent dead-code elimination with a checksum accumulator
  let sink = 0;

  const tArr0 = performance.now();
  for (let i = 0; i < queries.length; i++) {
    const q = queries[i];
    if (records.find((r) => r.id === q)) sink += 1;
  }
  const arraySearchMs = performance.now() - tArr0;

  const tBst0 = performance.now();
  for (let i = 0; i < queries.length; i++) {
    if (searchTreeIterative(bst.root, queries[i])) sink += 1;
  }
  const bstSearchMs = performance.now() - tBst0;

  const tAvl0 = performance.now();
  for (let i = 0; i < queries.length; i++) {
    if (searchTreeIterative(avl.root, queries[i])) sink += 1;
  }
  const avlSearchMs = performance.now() - tAvl0;

  const tMap0 = performance.now();
  for (let i = 0; i < queries.length; i++) {
    if (map.get(queries[i])) sink += 1;
  }
  const mapSearchMs = performance.now() - tMap0;

  // Use sink subtly so engines cannot optimize away loops
  if (sink < 0) {
    throw new Error("Unreachable");
  }

  return {
    size,
    arraySearchMs: roundMs(arraySearchMs),
    bstSearchMs: roundMs(bstSearchMs),
    avlSearchMs: roundMs(avlSearchMs),
    mapSearchMs: roundMs(mapSearchMs),
    bstHeight: bst.height,
    avlHeight: avl.height,
  };
}

self.onmessage = (event: MessageEvent<BenchmarkRequest>) => {
  const { runId, order, sizes, lookupCount } = event.data;

  for (let i = 0; i < sizes.length; i++) {
    const point = measureSize(sizes[i], order, lookupCount);
    const msg: BenchmarkWorkerResponse = {
      type: "progress",
      runId,
      completed: i + 1,
      total: sizes.length,
      point,
    };
    self.postMessage(msg);
  }

  const doneMsg: BenchmarkWorkerResponse = { type: "done", runId };
  self.postMessage(doneMsg);
};
