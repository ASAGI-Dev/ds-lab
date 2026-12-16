<div align="center">
  <img src="./public/favicon.svg" alt="DS-Lab Logo" width="68" height="68" />
  <h1>DS-Lab</h1>
  <p><strong>An open-source, ad-free Interactive Data Structures &amp; Algorithms Engineering Studio</strong></p>
  <p>
    Built under <a href="https://github.com/ASAGI-Dev">ASAGI-Dev</a> · 100% Client-Side ($0 Backend) · React 19 + TypeScript + Tailwind CSS v4 + Motion + ECharts + Web Workers
  </p>
</div>

---

## Philosophy

Most algorithm visualizers show moving circles without explaining *what actually lives in memory* or *why an engineer would reach for a balanced tree over `array.find()`*.

**DS-Lab** pairs tactile 60fps SVG choreography with real engineering mental models:
- **Time-Travel Execution Engine (`StepFrame<TState>`)**: Every operation produces pure, immutable snapshots so you can **Play, Pause, Step ±1, Jump Operations, Scrub**, and inspect a responsive **Execution Transcript** (embedded as a 3rd column on wide PC screens, auto-floating on smaller viewports, with a Dock ↔ Float toggle).
- **Under the Hood & Hoverable Reference Code (TS)**: Every lab lets you inspect the *actual* live JS memory shape (`{ value, left, right }`, `Map + { prev, next }`, flat `number[]` arrays, N-ary character maps, `parent[]`/`rank[]`), compare tradeoffs, and hover underlined TypeScript tokens for stacked **Floating UI** explanations.
- **Side-by-Side Race Mode + Real CPU Benchmark**: Watch two algorithms run the exact same workload in lockstep—and run **real `performance.now()` CPU benchmarks (1K → 15K records)** off the main thread in a Web Worker, plotted live with tree-shaken ECharts.
- **Tactile Studio Craft**: 4 zero-breakage visual skins (**Studio Dark**, **Studio Light**, **Playful Pop**, **Blueprint**), Figma-style drag-to-pan & zoom viewports that preserve auto-fit, and a zero-dependency procedural **Web Audio synthesizer**.

---

## Showcase

### BST & AVL Lab + Live Execution Transcript (Studio Dark)
![BST and AVL Lab with Execution Transcript](./docs/bst-avl-transcript.png)

### LRU Cache — HashMap + Doubly Linked List Wires (Playful Pop Theme)
![LRU Cache in Playful Pop Theme](./docs/lru-playful-pop.png)

### Side-by-Side Race Mode — Plain BST vs. AVL Tree
![Side-by-Side Race Mode BST vs AVL](./docs/race-bst-vs-avl.png)

### Real CPU Field-Test Benchmark (Web Worker + Tree-Shaken ECharts)
![Real CPU Field-Test Benchmark](./docs/race-cpu-benchmark.png)

---

## Interactive Lab Modules

| Module | Core "Aha!" Mechanic | Actual Memory Shape | Time Complexity |
| :--- | :--- | :--- | :--- |
| **BST / AVL** | Live Balance Factors (`h(L) − h(R)`), 2-beat imbalance → rotation arrows (`LL`, `RR`, `LR`, `RL`), BST ↔ AVL live replay | Nested objects (`{ value, left, right }`) | `O(log n)` balanced (`O(n)` worst BST) |
| **LRU Cache** | HashMap + Doubly Linked List connected by animated S-curve SVG wires & hex pointers (`0x17`), 2-beat tail eviction | `Map<key, Node*>` + `{ prev, next }` | `O(1)` `get`, `put`, & eviction |
| **Heap / PQ** | Dual synchronized **Complete Binary Tree + Flat JS Array** swapping in lockstep with live `2i+1` / `2i+2` index math | Flat contiguous `number[]` (zero pointers) | `O(1)` peek · `O(log n)` push / extract |
| **Prefix Trie** | N-ary curved-branch character tree (`0..26` children), double-ring terminal word tags, real-time type-to-autocomplete | N-ary `Record<char, TrieNode>` map | `O(L)` lookup (independent of dictionary size) |
| **Disjoint Set** | Multi-island forest with upward parent arrows, **Path Compression** fan snap, and Naive ↔ Optimized comparison | Flat `parent[]` & `rank[]` arrays | `O(α(n))` (near-constant ≤ 4 hops) |
| **Sorting Lab** | In-place **QuickSort (Lomuto)** with live pivot threshold line, partition brackets, gliding bars, & pitch-mapped audio *(more sorts on roadmap)* | In-place flat `number[]` array | `O(n log n)` avg · `O(n²)` worst |
| **Race Mode** | Lockstep side-by-side **BST vs. AVL** & **FIFO vs. LRU** arenas + off-thread **Web Worker CPU Benchmark** (`1K → 15K`) | Live comparison + real CPU timings | Real `performance.now()` measurements |

---

## Architecture Highlights

```text
src/
├── core/
│   ├── engine/       # Pure StepFrame<TState> contracts & useTimelinePlayer (keyboard shortcuts)
│   ├── audio/        # Zero-dependency Web Audio API procedural sound engine
│   ├── theme/        # Extensible [data-theme] token manager (Dark, Light, Playful, Blueprint)
│   └── utils/        # cn() helper (clsx + tailwind-merge)
├── components/
│   ├── layout/       # StudioShell & context-aware Lab Notebook StudioFooter
│   ├── player/       # TimelinePlayer, StepCaptionBar, & slide-over ExecutionTranscript
│   └── ui/           # ThemePicker, InteractiveViewport (pan/zoom), ReferenceCodeView
├── modules/          # Self-contained, React.lazy()-split interactive lab modules
│   ├── bst-avl/      # Pure BST/AVL engine, tidy-tree layout, SVG canvas, Live JS Object lens
│   ├── lru-cache/    # O(1) HashMap + DLL engine, curved Bezier wire canvas
│   ├── binary-heap/  # Min/Max Heap engine, dual synchronized Tree + Array canvas
│   ├── trie/         # N-ary Prefix Trie engine, live autocomplete playground
│   ├── union-find/   # Disjoint Set engine, multi-island forest + parent[]/rank[] canvas
│   ├── sorting/      # Extensible Sorting Lab (QuickSort Lomuto sample + pitch-mapped bars)
│   └── race-mode/    # Lockstep synchronizer, FIFO challenger, Web Worker CPU bench + ECharts
└── styles/
    └── themes.css    # Semantic CSS variables powering both React UI and SVG canvases
```

- **Code Splitting & Caching**: Each non-default lab module is lazy-loaded via `React.lazy()`. `vite.config.ts` splits `vendor-react`, `vendor-motion`, and `vendor-echarts` cleanly so ECharts is **only** fetched when opening **Race Mode**.
- **Keyboard Shortcuts**: `Space` (Play/Pause) · `←` / `→` (Step ±1) · `Shift + ←/→` (Jump Operation) · `Home` / `End` · `Drag` + `Ctrl/Cmd + Scroll` (Pan & Zoom canvas) · `Double-click` (Auto-Fit).

---

## Local Development

```bash
# Install dependencies
yarn install

# Start development server
yarn dev

# Run linter (oxlint)
yarn lint

# Type-check & build for production
yarn build

# Preview production bundle locally
yarn preview
```

## Deploying to Vercel

DS-Lab is 100% static (`$0` backend) and deploys directly to Vercel's free tier:
- **Framework Preset**: Vite
- **Build Command**: `yarn build`
- **Output Directory**: `dist`

---

## Roadmap

- **DS-Lab `v1.1` (In Progress)**
  - [x] Responsive Docked/Floating Execution Transcript (`≥ 1380px` embedded 3rd column)
  - [x] Floating UI hoverable inline code tips inside `Reference Code (TS)`
  - [x] Sorting Lab — **QuickSort**, **MergeSort**, **InsertionSort**, & **HeapSort** with Victory Shimmer Wave + ascending chime
  - [x] Type-safe **`useI18n()`** localization scaffold (`en` + starter `id`) with header Language Picker
  - [ ] Sorting Race Mode matchup & Lightweight TypeScript Code-Typing Practice mode
- **Future Sister Project (`ASAGI-Dev/crypto-lab`)**
  - A dedicated interactive Cryptography & E2EE visual studio (Public/Private Keys, Diffie-Hellman key exchange, Discord-style Privacy Codes, and real Web Crypto API `PBKDF2-HMAC` derivations) kept in its own focused repository.

---

## License & Contributing

Open-source and ad-free for education. Feedback, bug reports, and new lab module ideas are always welcome via [GitHub Issues](https://github.com/ASAGI-Dev/ds-lab/issues).
