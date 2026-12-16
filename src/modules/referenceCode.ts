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
      tips: [
        {
          match: "y.left = x.right",
          title: "Adopting the Orphan Subtree",
          badge: "O(1) Pointer",
          notes: [
            "When x rotates up to replace y, x's old right child sits strictly between x and y.",
            "Attaching it as y.left preserves the BST ordering rule without moving a single inner node!",
          ],
        },
        {
          match: "const bf = h(node.left) - h(node.right)",
          title: "Balance Factor (BF)",
          badge: "AVL Invariant",
          notes: [
            "Measures how lopsided this node is: +2 means left-heavy, -2 means right-heavy.",
            "Whenever |BF| > 1, one or two O(1) rotations immediately restore height ≤ 1.44 log₂(n).",
          ],
        },
        {
          match: "node.left = rotateLeft(node.left!)",
          title: "LR Double Rotation (Step 1/2)",
          badge: "Zig-Zag Fix",
          notes: [
            "A zig-zag shape (left child leans right) cannot be fixed with a single rotation.",
            "Left-rotating the child first straightens the branch into a clean LL line for Step 2.",
          ],
        },
      ],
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

  if (bf > 1 && value < node.left!.value) return rotateRight(node);
  if (bf < -1 && value > node.right!.value) return rotateLeft(node);
  if (bf > 1 && value > node.left!.value) {
    node.left = rotateLeft(node.left!);
    return rotateRight(node);
  }
  if (bf < -1 && value < node.right!.value) {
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
      tips: [
        {
          match: "private map = new Map<string, DllNode<V>>()",
          title: "O(1) Direct Node Teleport",
          badge: "HashMap",
          notes: [
            "Instead of storing raw values directly, the Map stores references to the Doubly Linked List node objects.",
            "That lets get(key) jump straight to the middle of the list in O(1) without scanning!",
          ],
        },
        {
          match: "this.moveToHead(node)",
          title: "Recency Promotion (MRU)",
          badge: "Hit-Rate Secret",
          notes: [
            "Every read rescues this key from the eviction zone by moving it to HEAD.",
            "Unlike Naive FIFO, hot keys stay safe even when cold traffic churns through TAIL.",
          ],
        },
        {
          match: "this.map.delete(this.tail.key)",
          title: "O(1) Eviction of Stalest Entry",
          badge: "LRU Tail",
          notes: [
            "Because TAIL is always the Least Recently Used item, eviction needs zero scanning.",
            "Deleting from both Map and TAIL keeps memory strictly bounded to capacity.",
          ],
        },
      ],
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
    this.moveToHead(node);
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
      this.map.delete(this.tail.key);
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
      tips: [
        {
          match: "const p = Math.floor((i - 1) / 2)",
          title: "Pointer-Free Parent Lookup",
          badge: "Index Math",
          notes: [
            "Because a Binary Heap is always complete (filled level-by-level with no gaps), every parent index is pure arithmetic!",
            "Zero .left / .right object allocations — the entire tree lives inside one flat JS array.",
          ],
        },
        {
          match: "this.data[0] = last",
          title: "Keeping the Array Gapless",
          badge: "Extract Trick",
          notes: [
            "Removing index 0 directly via shift() would cost O(n) to slide every element left.",
            "Swapping the last element into [0] and sifting down keeps extractMin() strictly O(log n).",
          ],
        },
        {
          match: "const l = 2 * i + 1",
          title: "Left & Right Child Indices",
          badge: "2i + 1 / 2i + 2",
          notes: [
            "For any slot i, its left child is at 2i + 1 and right child is at 2i + 2.",
            "Sift-down always swaps with the smaller child so the parent stays ≤ both children.",
          ],
        },
      ],
      code: `export class MinHeap {
  private data: number[] = [];

  peek(): number | undefined {
    return this.data[0];
  }

  push(value: number): void {
    this.data.push(value);
    let i = this.data.length - 1;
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
      tips: [
        {
          match: "children: Map<string, TrieNode>",
          title: "N-ary Character Branching",
          badge: "Not Binary!",
          notes: [
            "Unlike BST/AVL (.left & .right), each Trie node can branch into up to 26 letter children.",
            "Words sharing a prefix ('car', 'card', 'care') automatically reuse the exact same c → a → r nodes.",
          ],
        },
        {
          match: "curr.isWord = true",
          title: "Terminal Word Flag",
          badge: "Prefix vs Word",
          notes: [
            "Distinguishes a real stored word ('app') from a mere prefix ('ap').",
            "Also makes deleting 'code' safe without breaking 'coder' — you only flip isWord = false!",
          ],
        },
        {
          match: "for (const ch of prefix)",
          title: "O(L) Dictionary-Independent Hop",
          badge: "Autocomplete",
          notes: [
            "Typing 'car' performs only 3 Map lookups whether the dictionary holds 10 words or 500,000 words.",
            "Once at 'r', DFS collects only the completions living in that tiny subtree.",
          ],
        },
      ],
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
      tips: [
        {
          match: "this.parent[x] = this.find(this.parent[x])",
          title: "Path Compression (Route Caching!)",
          badge: "O(α(n))",
          notes: [
            "As recursion returns from the root, every visited node caches parent[x] = root directly.",
            "Deep chains snap flat into a wide 1-hop fan so future lookups finish almost instantly.",
          ],
        },
        {
          match: "if (rootA === rootB) return false",
          title: "Instant Cycle Detection",
          badge: "Kruskal MST",
          notes: [
            "If two nodes already share the same root, adding an edge between them would create a cycle.",
            "This 1-line check is how Kruskal's algorithm builds minimum-cost road & fiber networks.",
          ],
        },
        {
          match: "if (this.rank[rootA] < this.rank[rootB])",
          title: "Union by Rank",
          badge: "Height Guard",
          notes: [
            "Always attaches the shorter tree under the taller tree's root.",
            "Prevents tall linked-list chains from forming in the first place.",
          ],
        },
      ],
      code: `export class UnionFind {
  private parent: number[];
  private rank: number[];

  constructor(size: number) {
    this.parent = Array.from({ length: size }, (_, i) => i);
    this.rank = new Array(size).fill(0);
  }

  find(x: number): number {
    if (this.parent[x] !== x) {
      this.parent[x] = this.find(this.parent[x]);
    }
    return this.parent[x];
  }

  union(a: number, b: number): boolean {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) return false;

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

export const QUICKSORT_REFERENCE: StructureReferenceSpec = {
  memoryModel: "In-Place Flat Array (O(log n) Call Stack)",
  complexity: [
    { op: "Average", avg: "O(n log n)", worst: "O(n²)" },
    { op: "Space", avg: "O(log n)", worst: "O(n)" },
    { op: "In-Place?", avg: "Yes", worst: "Unstable" },
  ],
  strengths: [
    "Sorts directly in-place inside the existing array with great CPU cache locality.",
    "Often the fastest general-purpose sort in practice (average O(n log n)).",
  ],
  tradeoffs: [
    "Already-sorted input degrades to O(n²) with naive last-element pivot (use random/median-of-3 pivot in production).",
    "Not stable — equal values can change relative order during swaps.",
  ],
  files: [
    {
      filename: "quicksort.ts",
      tips: [
        {
          match: "const pivot = arr[hi]",
          title: "Lomuto Pivot Selection",
          badge: "Divide & Conquer",
          notes: [
            "Picks the rightmost element in [lo..hi] as the divider value.",
            "Every element ≤ pivot moves left; every element > pivot stays right.",
          ],
        },
        {
          match: "if (arr[j] <= pivot)",
          title: "Partition Scan",
          badge: "Boundary i",
          notes: [
            "Cursor j scans across the partition while i tracks where the next smaller element belongs.",
            "Swapping arr[i] and arr[j] keeps all values ≤ pivot cleanly packed on the left.",
          ],
        },
        {
          match: "[arr[i], arr[hi]] = [arr[hi], arr[i]]",
          title: "Locking the Pivot Forever",
          badge: "Final Seat!",
          notes: [
            "Drops the pivot directly into index i — its exact, permanent sorted position!",
            "We never have to touch index i again; we only recurse on [lo..i-1] and [i+1..hi].",
          ],
        },
      ],
      code: `function partition(arr: number[], lo: number, hi: number): number {
  const pivot = arr[hi];
  let i = lo;

  for (let j = lo; j < hi; j++) {
    if (arr[j] <= pivot) {
      [arr[i], arr[j]] = [arr[j], arr[i]];
      i += 1;
    }
  }

  [arr[i], arr[hi]] = [arr[hi], arr[i]];
  return i;
}

export function quickSort(arr: number[], lo = 0, hi = arr.length - 1): void {
  if (lo >= hi) return;
  const p = partition(arr, lo, hi);
  quickSort(arr, lo, p - 1);
  quickSort(arr, p + 1, hi);
}`,
    },
  ],
};

export const MERGESORT_REFERENCE: StructureReferenceSpec = {
  memoryModel: "Divide & Conquer (O(n) Merge Buffer)",
  complexity: [
    { op: "Average", avg: "O(n log n)", worst: "O(n log n)" },
    { op: "Space", avg: "O(n)", worst: "O(n)" },
    { op: "Stable?", avg: "Yes", worst: "Guaranteed" },
  ],
  strengths: [
    "Guaranteed O(n log n) even on reverse-sorted or adversarial inputs.",
    "Stable sort: equal keys preserve their original relative order.",
  ],
  tradeoffs: [
    "Allocates O(n) extra buffer memory during merges (not purely in-place).",
    "Slightly higher constant overhead than QuickSort on small in-memory arrays.",
  ],
  files: [
    {
      filename: "mergesort.ts",
      tips: [
        {
          match: "const mid = Math.floor(arr.length / 2)",
          title: "Guaranteed Balanced Split",
          badge: "O(log n) Depth",
          notes: [
            "Always cuts the array strictly in half regardless of input values.",
            "That is why MergeSort can never hit QuickSort's O(n²) worst-case trap!",
          ],
        },
        {
          match: "if (left[i] <= right[j])",
          title: "Stability Preserved by <=",
          badge: "Stable Sort",
          notes: [
            "Using <= (instead of <) picks from the left half first when two values tie.",
            "This keeps original order intact — crucial when sorting table rows by multiple columns!",
          ],
        },
      ],
      code: `function merge(left: number[], right: number[]): number[] {
  const out: number[] = [];
  let i = 0;
  let j = 0;

  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) out.push(left[i++]);
    else out.push(right[j++]);
  }
  return [...out, ...left.slice(i), ...right.slice(j)];
}

export function mergeSort(arr: number[]): number[] {
  if (arr.length <= 1) return arr;
  const mid = Math.floor(arr.length / 2);
  return merge(mergeSort(arr.slice(0, mid)), mergeSort(arr.slice(mid)));
}`,
    },
  ],
};

export const INSERTIONSORT_REFERENCE: StructureReferenceSpec = {
  memoryModel: "In-Place Flat Array (O(1) Space)",
  complexity: [
    { op: "Best", avg: "O(n)", worst: "O(n²)" },
    { op: "Space", avg: "O(1)", worst: "O(1)" },
    { op: "Stable?", avg: "Yes", worst: "Adaptive" },
  ],
  strengths: [
    "Adaptive O(n) on nearly-sorted data — used inside V8's TimSort for small runs!",
    "Zero extra memory (O(1)), stable, and super tiny code.",
  ],
  tradeoffs: [
    "Degrades to O(n²) on large random or reverse-sorted arrays.",
    "Not suitable alone for big datasets (> ~64 elements).",
  ],
  files: [
    {
      filename: "insertionsort.ts",
      tips: [
        {
          match: "while (j >= 0 && arr[j] > key)",
          title: "Early-Exit Adaptive Loop",
          badge: "O(n) Best Case",
          notes: [
            "When the array is nearly sorted, arr[j] > key fails immediately on the first check.",
            "That makes InsertionSort beat QuickSort and MergeSort on small or almost-sorted runs!",
          ],
        },
        {
          match: "arr[j + 1] = key",
          title: "Drop Key Into Exact Seat",
          badge: "In-Place",
          notes: [
            "After shifting taller neighbors one slot right, key drops cleanly into the gap.",
            "No temporary array needed — strictly O(1) extra memory.",
          ],
        },
      ],
      code: `export function insertionSort(arr: number[]): number[] {
  for (let i = 1; i < arr.length; i++) {
    const key = arr[i];
    let j = i - 1;

    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j];
      j -= 1;
    }
    arr[j + 1] = key;
  }
  return arr;
}`,
    },
  ],
};

export const HEAPSORT_REFERENCE: StructureReferenceSpec = {
  memoryModel: "In-Place Max-Heap Array (O(1) Space)",
  complexity: [
    { op: "Average", avg: "O(n log n)", worst: "O(n log n)" },
    { op: "Space", avg: "O(1)", worst: "O(1)" },
    { op: "Stable?", avg: "No", worst: "In-Place" },
  ],
  strengths: [
    "Combines guaranteed O(n log n) worst-case speed with O(1) in-place memory!",
    "Reuses the exact 2i+1 / 2i+2 Binary Heap math with zero node objects.",
  ],
  tradeoffs: [
    "Not stable and jumps around memory more than QuickSort (slightly lower cache locality).",
  ],
  files: [
    {
      filename: "heapsort.ts",
      tips: [
        {
          match: "for (let i = Math.floor(n / 2) - 1; i >= 0; i--)",
          title: "Linear-Time Bottom-Up Heapify",
          badge: "O(n) Build!",
          notes: [
            "Leaves (second half of the array) are already valid 1-node heaps, so we start at n/2 - 1.",
            "Surprisingly, building the entire Max-Heap bottom-up takes only O(n) total time!",
          ],
        },
        {
          match: "[arr[0], arr[end]] = [arr[end], arr[0]]",
          title: "Lock Max Root Into Sorted Back",
          badge: "In-Place Pop",
          notes: [
            "arr[0] is always the maximum of the active heap [0..end].",
            "Swapping it to arr[end] permanently locks that slot and shrinks the heap by 1!",
          ],
        },
      ],
      code: `function siftDown(arr: number[], size: number, i: number): void {
  while (true) {
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    let largest = i;
    if (l < size && arr[l] > arr[largest]) largest = l;
    if (r < size && arr[r] > arr[largest]) largest = r;
    if (largest === i) break;
    [arr[i], arr[largest]] = [arr[largest], arr[i]];
    i = largest;
  }
}

export function heapSort(arr: number[]): number[] {
  const n = arr.length;
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    siftDown(arr, n, i);
  }
  for (let end = n - 1; end > 0; end--) {
    [arr[0], arr[end]] = [arr[end], arr[0]];
    siftDown(arr, end, 0);
  }
  return arr;
}`,
    },
  ],
};
