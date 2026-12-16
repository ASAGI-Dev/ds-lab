import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Code2,
  Copy,
  Cpu,
  FileCode2,
  Lightbulb,
  Navigation,
  Timer,
} from "lucide-react";
import { ReferenceCodeView } from "../../components/ui/ReferenceCodeView";
import { soundEngine } from "../../core/audio/soundEngine";
import type { StepFrame } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import { HEAP_REFERENCE } from "../referenceCode";
import {
  getLeftChildIndex,
  getParentIndex,
  getRightChildIndex,
  type HeapState,
} from "./types";

type TabId = "array" | "why" | "code";

interface HeapUnderTheHoodPanelProps {
  readonly frame: StepFrame<HeapState>;
  readonly selectedItemId: string | null;
  readonly onSelectItem: (id: string | null) => void;
}

export function HeapUnderTheHoodPanel({
  frame,
  selectedItemId,
  onSelectItem,
}: HeapUnderTheHoodPanelProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("array");
  const [copied, setCopied] = useState(false);

  const { items } = frame.state;
  const selectedIdx = selectedItemId
    ? items.findIndex((i) => i.id === selectedItemId)
    : items.length > 1
      ? 1
      : items.length === 1
        ? 0
        : -1;

  const inspectItem = selectedIdx >= 0 ? items[selectedIdx] : null;
  const parentIdx = selectedIdx > 0 ? getParentIndex(selectedIdx) : null;
  const leftIdx =
    selectedIdx >= 0 && getLeftChildIndex(selectedIdx) < items.length
      ? getLeftChildIndex(selectedIdx)
      : null;
  const rightIdx =
    selectedIdx >= 0 && getRightChildIndex(selectedIdx) < items.length
      ? getRightChildIndex(selectedIdx)
      : null;

  const handleCopy = () => {
    const arr = items.map((i) => i.value);
    void navigator.clipboard?.writeText(JSON.stringify(arr));
    soundEngine.playClick(1.15);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <section
      aria-label="Binary Heap under the hood and comparison with BST"
      className="rounded-[var(--radius-panel)] border border-line bg-panel shadow-[var(--shadow-panel)] overflow-hidden"
    >
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick(open ? 0.92 : 1.08);
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-subtle/50 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft text-accent shrink-0">
            <Code2 className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-ink block">
              Under the Hood &amp; How Heap Differs From BST
            </span>
            <span className="text-[11px] text-ink-muted block truncate">
              Live flat <code className="font-mono">number[]</code> index math (<code className="font-mono">2i + 1</code>) &amp; why Dijkstra&apos;s Pathfinding uses a Heap
            </span>
          </div>
        </div>

        <ChevronDown
          className={cn(
            "h-4 w-4 text-ink-muted shrink-0 transition-transform duration-200",
            open && "rotate-180 text-ink",
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden border-t border-line"
          >
            <div className="flex items-center gap-1 px-4 pt-3 pb-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick(1.04);
                  setTab("array");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                  tab === "array"
                    ? "bg-subtle text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                <Code2 className="h-3.5 w-3.5 text-accent" />
                Live Flat Array &amp; Math
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick(1.04);
                  setTab("why");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                  tab === "why"
                    ? "bg-subtle text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                <Lightbulb className="h-3.5 w-3.5 text-warn" />
                Why Heap ≠ BST?
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick(1.04);
                  setTab("code");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                  tab === "code"
                    ? "bg-subtle text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                <FileCode2 className="h-3.5 w-3.5 text-success" />
                Reference Code (TS)
              </button>
            </div>

            <div className="p-4 pt-3">
              {tab === "code" ? (
                <ReferenceCodeView spec={HEAP_REFERENCE} />
              ) : tab === "array" ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11.5px] text-ink-secondary">
                      Zero <code className="font-mono text-ink">.left</code> or{" "}
                      <code className="font-mono text-ink">.right</code> objects! The entire tree above lives inside this plain array — click any element to inspect its index math:
                    </p>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-line bg-subtle/60 hover:bg-subtle text-[11px] font-mono text-ink-secondary hover:text-ink transition-colors shrink-0"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3 text-success" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy Array
                        </>
                      )}
                    </button>
                  </div>

                  {/* Literal JS Array */}
                  <div className="rounded-xl border border-line bg-canvas/90 p-3 font-mono text-xs overflow-x-auto">
                    <span className="text-rotate">const</span>{" "}
                    <span className="text-ink font-semibold">heap</span>
                    <span className="text-ink-muted">: number[] = [</span>
                    {items.map((item, idx) => {
                      const isSel = idx === selectedIdx;
                      return (
                        <span key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick(1.05);
                              onSelectItem(
                                selectedItemId === item.id ? null : item.id,
                              );
                            }}
                            className={cn(
                              "px-1.5 py-0.5 rounded transition-colors",
                              isSel
                                ? "bg-accent-soft text-accent-ink font-bold"
                                : "text-success hover:bg-subtle",
                            )}
                          >
                            {item.value}
                          </button>
                          {idx < items.length - 1 && (
                            <span className="text-ink-muted">, </span>
                          )}
                        </span>
                      );
                    })}
                    <span className="text-ink-muted">];</span>
                  </div>

                  {/* Live Index Math Formula Inspector */}
                  {inspectItem && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11.5px]">
                      <div className="rounded-lg bg-subtle/60 border border-line px-3 py-2">
                        <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                          Parent of [{selectedIdx}] ({inspectItem.value})
                        </span>
                        {parentIdx !== null ? (
                          <span className="text-ink font-semibold">
                            ⌊({selectedIdx}−1)/2⌋ = [{parentIdx}] →{" "}
                            <span className="text-accent">
                              {items[parentIdx].value}
                            </span>
                          </span>
                        ) : (
                          <span className="text-success font-semibold">
                            None (Root at [0])
                          </span>
                        )}
                      </div>

                      <div className="rounded-lg bg-subtle/60 border border-line px-3 py-2">
                        <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                          Left Child of [{selectedIdx}]
                        </span>
                        {leftIdx !== null ? (
                          <span className="text-ink font-semibold">
                            2({selectedIdx})+1 = [{leftIdx}] →{" "}
                            <span className="text-accent">
                              {items[leftIdx].value}
                            </span>
                          </span>
                        ) : (
                          <span className="text-ink-muted italic">
                            2({selectedIdx})+1 = [{getLeftChildIndex(selectedIdx)}] (empty)
                          </span>
                        )}
                      </div>

                      <div className="rounded-lg bg-subtle/60 border border-line px-3 py-2">
                        <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                          Right Child of [{selectedIdx}]
                        </span>
                        {rightIdx !== null ? (
                          <span className="text-ink font-semibold">
                            2({selectedIdx})+2 = [{rightIdx}] →{" "}
                            <span className="text-accent">
                              {items[rightIdx].value}
                            </span>
                          </span>
                        ) : (
                          <span className="text-ink-muted italic">
                            2({selectedIdx})+2 = [{getRightChildIndex(selectedIdx)}] (empty)
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {/* BST vs Heap crisp contrast */}
                  <div className="space-y-2.5">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium block">
                      BST / AVL vs. Binary Heap
                    </span>
                    <div className="rounded-lg border border-line bg-canvas/70 overflow-hidden text-[11.5px]">
                      <div className="grid grid-cols-3 bg-subtle/80 px-3 py-1.5 font-mono text-[10.5px] text-ink-muted font-semibold">
                        <span>Trait</span>
                        <span>BST / AVL</span>
                        <span className="text-accent">Binary Heap</span>
                      </div>
                      <CompareRow
                        trait="Memory"
                        bst="Nested { left, right }"
                        heap="Flat JS array [...]"
                      />
                      <CompareRow
                        trait="Order Rule"
                        bst="left < parent < right"
                        heap="parent ≤ both children"
                      />
                      <CompareRow
                        trait="Best At"
                        bst="Search any key / range"
                        heap="Grab #1 min/max in O(1)"
                      />
                    </div>
                  </div>

                  {/* Real-World Uses */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium block">
                      Where Priority Queues Power Real Apps
                    </span>
                    <UseCase
                      icon={<Navigation className="h-3.5 w-3.5 text-accent" />}
                      title="Dijkstra & A* Pathfinding (Games & Maps)"
                      body="Always pops the unvisited tile with the smallest distance next — the exact engine inside pathfinding visualizers!"
                    />
                    <UseCase
                      icon={<Timer className="h-3.5 w-3.5 text-success" />}
                      title="Event Loops & Scheduled Timers"
                      body="Node.js, Go, and game engines track 'which timer fires soonest?' at heap[0] in O(1)."
                    />
                    <UseCase
                      icon={<Cpu className="h-3.5 w-3.5 text-rotate" />}
                      title="OS Task Priority & Top-K Streams"
                      body="Schedules urgent CPU tasks first or tracks the Top 100 trending items across millions of live events."
                    />
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function CompareRow({
  trait,
  bst,
  heap,
}: {
  readonly trait: string;
  readonly bst: string;
  readonly heap: string;
}) {
  return (
    <div className="grid grid-cols-3 px-3 py-2 border-t border-line items-center gap-2">
      <span className="font-mono text-ink-muted">{trait}</span>
      <span className="text-ink-secondary">{bst}</span>
      <span className="text-ink font-medium">{heap}</span>
    </div>
  );
}

function UseCase({
  icon,
  title,
  body,
}: {
  readonly icon: React.ReactNode;
  readonly title: string;
  readonly body: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-subtle/45 px-2.5 py-2">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-ink leading-snug">{title}</p>
        <p className="text-[11px] text-ink-secondary leading-snug mt-0.5">
          {body}
        </p>
      </div>
    </div>
  );
}
