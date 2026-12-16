import { Compass, ExternalLink, MessageSquarePlus } from "lucide-react";
import { useI18n } from "../../core/i18n/useI18n";
import type { LabModuleId } from "../../modules/registry";

interface ModuleNote {
  readonly authorNote: string;
  readonly recommendation: string;
}

const LAB_NOTES: Partial<Record<LabModuleId, ModuleNote>> = {
  "bst-avl": {
    authorNote:
      "Built to close the gap between 'moving circles' and real memory: a tree isn't a hidden array — it's nested { value, left, right } objects that rewire themselves so searching 1,000,000 items takes ~20 checks.",
    recommendation:
      "Try running Sorted Worst Case (1..8) in Plain BST, open 'Live JS Object' below the player, then flip to AVL Tree to see the object depth shrink in real time.",
  },
  "lru-cache": {
    authorNote:
      "The rule is simple (evict the stalest item when full), and in real apps each value holds rich JSON objects or API responses. Wiring HashMap + Doubly Linked List is how Redis and browsers do it in O(1).",
    recommendation:
      "Run Classic Eviction Rescue, then click '3 slots' capacity to watch how a tighter cache changes hit rate and eviction timing.",
  },
  "binary-heap": {
    authorNote:
      "Unlike BST/AVL, a Binary Heap isn't built from nested { left, right } objects — it's literally a flat JavaScript array using index math (2i+1, 2i+2). It powers Dijkstra's shortest-path engine and OS task schedulers.",
    recommendation:
      "Run Dijkstra Shortest-Path Queue, click any node or array slot to inspect its parent/child indices, and watch 'Out: 4 → 8 → 12' pop out in exact priority order.",
  },
  trie: {
    authorNote:
      "Not a binary tree! Each node branches into up to 26 letter keys so words like 'car', 'card', and 'care' merge into one shared prefix trunk — giving O(L) autocomplete no matter how huge the dictionary grows.",
    recommendation:
      "Type 'ca' into the Live Autocomplete bar on the left to watch matching paths glow in real time, then run Safe Shared-Prefix Delete to see why deleting 'code' never breaks 'coder'.",
  },
  "union-find": {
    authorNote:
      "Tracks connected groups using just two tiny flat arrays (parent[] and rank[]). Path Compression acts like caching the route straight to the root — turning deep chains into flat 1-hop fans.",
    recommendation:
      "Run Path Compression Snap! to watch node 7 snap directly into root 0, then try Worst-Case Chain and flip Naive ↔ Optimized to see the depth difference.",
  },
  sorting: {
    authorNote:
      "Our v1.1 Sorting Lab kicks off with Lomuto QuickSort — watch the horizontal pivot threshold line split bars in-place, locking each pivot into its permanent sorted seat.",
    recommendation:
      "Compare Random Unsorted (10) against Reverse Worst Case (8) to see why production QuickSort randomizes its pivot, and hover underlined code in Reference Code (TS) for inline tips!",
  },
  "race-mode": {
    authorNote:
      "Small animations build intuition, and real CPU timings prove why it matters at scale. Every benchmark runs off the main thread in a Web Worker while ECharts stays cleanly lazy-loaded inside this tab.",
    recommendation:
      "Start with Hot Key 'A' Massacre (FIFO vs. LRU) to see Hit Rate diverge live, then switch to 'Real CPU Benchmark' on Sorted Keys (1K → 15K) to measure actual ms on your machine.",
  },
};

const DEFAULT_NOTE: ModuleNote = {
  authorNote:
    "DS-Lab is an open-source, ad-free interactive notebook for building real data-structure intuition slice by slice.",
  recommendation:
    "Use Space to play/pause and ← / → to scrub frame-by-frame through every pointer change.",
};

interface StudioFooterProps {
  readonly activeModuleId: LabModuleId;
}

export function StudioFooter({ activeModuleId }: StudioFooterProps) {
  const { t } = useI18n();
  const note = LAB_NOTES[activeModuleId] ?? DEFAULT_NOTE;

  return (
    <footer className="mt-8 border-t border-line bg-panel/55">
      <div className="mx-auto max-w-[1720px] px-4 sm:px-6 py-5 space-y-4">
        {/* Quiet Lab Notebook Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-[var(--radius-panel)] border border-line bg-panel px-3.5 py-3 shadow-[var(--shadow-panel)]">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-flex h-5 px-1.5 items-center justify-center rounded-md bg-accent-soft text-accent font-mono text-[10px] font-semibold tracking-wide">
                ASAGI · Lab Note
              </span>
              <span className="text-[11px] font-mono text-ink-muted">
                {t("footer.whyBuilt")}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              {note.authorNote}
            </p>
          </div>

          <div className="rounded-[var(--radius-panel)] border border-line bg-panel px-3.5 py-3 shadow-[var(--shadow-panel)]">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Compass className="h-3.5 w-3.5 text-success" />
              <span className="text-[11px] font-mono font-semibold text-ink uppercase tracking-wider">
                {t("footer.suggestedExperiment")}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              {note.recommendation}
            </p>
          </div>
        </div>

        {/* Open-Source Colophon & Feedback Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11.5px] text-ink-muted">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-ink">DS-Lab</span>
            <span>·</span>
            <span>{t("footer.colophon")}</span>
            {/* <span className="hidden sm:inline">·</span> */}
            {/* <span className="hidden sm:inline">{t("footer.free")}</span> */}
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://github.com/ASAGI-Dev/ds-lab/issues/new"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-ink-secondary hover:text-accent transition-colors"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              <span>{t("footer.feedback")}</span>
            </a>
            <a
              href="https://github.com/ASAGI-Dev/ds-lab"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink transition-colors"
            >
              <span>GitHub</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
