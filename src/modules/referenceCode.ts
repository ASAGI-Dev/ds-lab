import type { StructureReferenceSpec } from "../components/ui/ReferenceCodeView";

export const BST_AVL_REFERENCE: StructureReferenceSpec = {
  memoryModel: "Heap Objects ({ value, left, right })",
  complexity: [
    { op: "Search", avg: "O(log n)", worst: "O(log n)" },
    { op: "Insert", avg: "O(log n)", worst: "O(log n)" },
    { op: "Delete", avg: "O(log n)", worst: "O(log n)" },
  ],
  strengths: [
    "Always sorted: instant range queries ($20–$50) & nearest neighbors.",
    "Strict height balance prevents O(n) worst-case collapse on sorted inputs.",
  ],
  tradeoffs: [
    "Extra memory per node for left/right pointers & height metadata.",
    "Slightly slower than JS Map for pure exact-ID lookups.",
  ],
  files: [
    {
      filename: "avl-tree.ts",
      code: `interface AvlNode {
  value: number;
  left: AvlNode | null;
  right: AvlNode | null;
  height: number;
}

const h = (n: AvlNode | null) => (n ? n.height : 0);

function rotateRight(y: AvlNode): AvlNode {
  const x = y.left!;
  y.left = x.right;
  x.right = y;
  y.height = 1 + Math.max(h(y.left), h(y.right));
  x.height = 1 + Math.max(h(x.left), h(x.right));
  return x;
}

function rotateLeft(x: AvlNode): AvlNode {
  const y = x.right!;
  x.right = y.left;
  y.left = x;
  x.height = 1 + Math.max(h(x.left), h(x.right));
  y.height = 1 + Math.max(h(y.left), h(y.right));
  return y;
}

export function insertAvl(node: AvlNode | null, value: number): AvlNode {
  if (!node) return { value, left: null, right: null, height: 1 };
  if (value < node.value) node.left = insertAvl(node.left, value);
  else if (value > node.value) node.right = insertAvl(node.right, value);
  else return node;

  node.height = 1 + Math.max(h(node.left), h(node.right));
  const bf = h(node.left) - h(node.right);

  if (bf > 1 && value < node.left!.value) return rotateRight(node);       // LL
  if (bf < -1 && value > node.right!.value) return rotateLeft(node);      // RR
  if (bf > 1 && value > node.left!.value) {                               // LR
    node.left = rotateLeft(node.left!);
    return rotateRight(node);
  }
  if (bf < -1 && value < node.right!.value) {                             // RL
    node.right = rotateRight(node.right!);
    return rotateLeft(node);
  }
  return node;
}`,
    },
  ],
};

export const LRU_REFERENCE: StructureReferenceSpec = {
  memoryModel: "HashMap + Doubly Linked List",
  complexity: [
    { op: "get(key)", avg: "O(1)", worst: "O(1)" },
    { op: "put(k, v)", avg: "O(1)", worst: "O(1)" },
    { op: "Evict Tail", avg: "O(1)", worst: "O(1)" },
  ],
  strengths: [
    "Guaranteed O(1) lookup, recency promotion, and eviction at any scale.",
    "Protects hot items from eviction under tight memory caps.",
  ],
  tradeoffs: [
    "Maintains two structures (Map + prev/next pointers) per cached entry.",
    "One-off full-table scans can flush hot items unless guarded (e.g. LRU-K).",
  ],
  files: [
    {
      filename: "lru-cache.ts",
      code: `interface DllNode<V> {
  key: string;
  value: V;
  prev: DllNode<V> | null;
  next: DllNode<V> | null;
}

export class LruCache<V> {
  private map = new Map<string, DllNode<V>>();
  private head: DllNode<V> | null = null;
  private tail: DllNode<V> | null = null;
  private capacity: number;

  constructor(capacity: number) {
    this.capacity = capacity;
  }

  get(key: string): V | undefined {
    const node = this.map.get(key);
    if (!node) return undefined;
    this.moveToHead(node); // Promote hot item to MRU
    return node.value;
  }

  put(key: string, value: V): void {
    const existing = this.map.get(key);
    if (existing) {
      existing.value = value;
      this.moveToHead(existing);
      return;
    }
    if (this.map.size >= this.capacity && this.tail) {
      this.map.delete(this.tail.key); // Evict LRU tail in O(1)
      this.unlink(this.tail);
    }
    const created: DllNode<V> = { key, value, prev: null, next: null };
    this.insertHead(created);
    this.map.set(key, created);
  }

  private unlink(n: DllNode<V>): void {
    if (n.prev) n.prev.next = n.next; else this.head = n.next;
    if (n.next) n.next.prev = n.prev; else this.tail = n.prev;
    n.prev = n.next = null;
  }

  private insertHead(n: DllNode<V>): void {
    n.next = this.head;
    if (this.head) this.head.prev = n; else this.tail = n;
    this.head = n;
  }

  private moveToHead(n: DllNode<V>): void {
    if (n === this.head) return;
    this.unlink(n);
    this.insertHead(n);
  }
}`,
    },
  ],
};

export const HEAP_REFERENCE: StructureReferenceSpec = {
  memoryModel: "Contiguous Flat Array (Zero Pointers)",
  complexity: [
    { op: "peek()", avg: "O(1)", worst: "O(1)" },
    { op: "push()", avg: "O(log n)", worst: "O(log n)" },
    { op: "extract()", avg: "O(log n)", worst: "O(log n)" },
  ],
  strengths: [
    "Zero pointer overhead & super CPU cache-friendly flat JS array.",
    "Always keeps #1 highest/lowest priority item ready at heap[0].",
  ],
  tradeoffs: [
    "Searching an arbitrary middle value is O(n) (not sorted like a BST).",
    "Only gives fast access to the top priority element.",
  ],
  files: [
    {
      filename: "min-heap.ts",
      code: `export class MinHeap {
  private data: number[] = [];

  peek(): number | undefined {
    return this.data[0]; // Always the minimum in O(1)
  }

  push(value: number): void {
    this.data.push(value);
    let i = this.data.length - 1;
    // Sift up using pure index math: parent = floor((i - 1) / 2)
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (this.data[i] >= this.data[p]) break;
      [this.data[i], this.data[p]] = [this.data[p], this.data[i]];
      i = p;
    }
  }

  extractMin(): number | undefined {
    if (this.data.length === 0) return undefined;
    const min = this.data[0];
    const last = this.data.pop()!;
    if (this.data.length > 0) {
      this.data[0] = last;
      this.siftDown(0);
    }
    return min;
  }

  private siftDown(i: number): void {
    while (true) {
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      let best = i;
      if (l < this.data.length && this.data[l] < this.data[best]) best = l;
      if (r < this.data.length && this.data[r] < this.data[best]) best = r;
      if (best === i) break;
      [this.data[i], this.data[best]] = [this.data[best], this.data[i]];
      i = best;
    }
  }
}`,
    },
  ],
};

export const TRIE_REFERENCE: StructureReferenceSpec = {
  memoryModel: "N-ary Character Map (0..26 children)",
  complexity: [
    { op: "insert(w)", avg: "O(L)", worst: "O(L)" },
    { op: "search(w)", avg: "O(L)", worst: "O(L)" },
    { op: "prefix(p)", avg: "O(L + k)", worst: "O(L + k)" },
  ],
  strengths: [
    "Lookup depends only on word length L — independent of dictionary size!",
    "Shares common prefixes across thousands of words automatically.",
  ],
  tradeoffs: [
    "Higher memory footprint than flat arrays if words share few prefixes.",
    "Production engines often compress single-child chains into a Radix Trie.",
  ],
  files: [
    {
      filename: "prefix-trie.ts",
      code: `interface TrieNode {
  children: Map<string, TrieNode>;
  isWord: boolean;
}

export class PrefixTrie {
  private root: TrieNode = { children: new Map(), isWord: false };

  insert(word: string): void {
    let curr = this.root;
    for (const ch of word) {
      let next = curr.children.get(ch);
      if (!next) {
        next = { children: new Map(), isWord: false };
        curr.children.set(ch, next);
      }
      curr = next;
    }
    curr.isWord = true;
  }

  autocomplete(prefix: string): string[] {
    let curr = this.root;
    for (const ch of prefix) {
      const next = curr.children.get(ch);
      if (!next) return [];
      curr = next;
    }
    const results: string[] = [];
    const dfs = (node: TrieNode, path: string) => {
      if (node.isWord) results.push(path);
      for (const [ch, child] of node.children) dfs(child, path + ch);
    };
    dfs(curr, prefix);
    return results;
  }
}`,
    },
  ],
};

export const UNION_FIND_REFERENCE: StructureReferenceSpec = {
  memoryModel: "Two Flat Int Arrays (parent[] & rank[])",
  complexity: [
    { op: "find(x)", avg: "O(α(n))", worst: "O(α(n))" },
    { op: "union(a,b)", avg: "O(α(n))", worst: "O(α(n))" },
    { op: "connected", avg: "O(α(n))", worst: "O(α(n))" },
  ],
  strengths: [
    "Near-constant O(α(n)) ≤ 4 hops even across billions of nodes!",
    "Tiny memory footprint: just two flat integer arrays.",
  ],
  tradeoffs: [
    "Standard Union-Find supports merging sets, not splitting/deleting edges.",
    "Does not store exact shortest paths between nodes — only connectivity.",
  ],
  files: [
    {
      filename: "union-find.ts",
      code: `export class UnionFind {
  private parent: number[];
  private rank: number[];

  constructor(size: number) {
    this.parent = Array.from({ length: size }, (_, i) => i);
    this.rank = new Array(size).fill(0);
  }

  // Find root + Path Compression (caches shortcut straight to root!)
  find(x: number): number {
    if (this.parent[x] !== x) {
      this.parent[x] = this.find(this.parent[x]);
    }
    return this.parent[x];
  }

  // Union by Rank: attach shorter tree under taller tree
  union(a: number, b: number): boolean {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) return false; // Already connected (would form cycle)

    if (this.rank[rootA] < this.rank[rootB]) {
      this.parent[rootA] = rootB;
    } else if (this.rank[rootA] > this.rank[rootB]) {
      this.parent[rootB] = rootA;
    } else {
      this.parent[rootB] = rootA;
      this.rank[rootA] += 1;
    }
    return true;
  }

  connected(a: number, b: number): boolean {
    return this.find(a) === this.find(b);
  }
}`,
    },
  ],
};
