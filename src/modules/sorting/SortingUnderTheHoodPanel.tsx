import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  Code2,
  FileCode2,
  Lightbulb,
} from "lucide-react";
import { ReferenceCodeView } from "../../components/ui/ReferenceCodeView";
import { soundEngine } from "../../core/audio/soundEngine";
import type { StepFrame } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import { QUICKSORT_REFERENCE } from "../referenceCode";
import type { SortState } from "./types";

type TabId = "array" | "why" | "code";

interface SortingUnderTheHoodPanelProps {
  readonly frame: StepFrame<SortState>;
}

export function SortingUnderTheHoodPanel({
  frame,
}: SortingUnderTheHoodPanelProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("code");

  const { bars, lockedIndices, pivotIndex } = frame.state;
  const lockedSet = new Set(lockedIndices);

  return (
    <section
      aria-label="Sorting algorithm under the hood and reference code"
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
              Under the Hood &amp; QuickSort Reference Code (TS)
            </span>
            <span className="text-[11px] text-ink-muted block truncate">
              In-place array state, Divide &amp; Conquer intuition, and interactive hoverable code tips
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
                Live In-Place Array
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
                How QuickSort Works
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
                <ReferenceCodeView spec={QUICKSORT_REFERENCE} />
              ) : tab === "array" ? (
                <div className="rounded-xl border border-line bg-canvas/90 p-3 font-mono text-xs overflow-x-auto">
                  <span className="text-rotate">const</span>{" "}
                  <span className="text-ink font-semibold">arr</span>
                  <span className="text-ink-muted"> = [</span>
                  {bars.map((b, idx) => (
                    <span key={b.id}>
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded",
                          lockedSet.has(idx)
                            ? "bg-success-soft text-success font-bold"
                            : pivotIndex === idx
                              ? "bg-warn-soft text-warn font-bold"
                              : "text-ink",
                        )}
                      >
                        {b.value}
                      </span>
                      {idx < bars.length - 1 && (
                        <span className="text-ink-muted">, </span>
                      )}
                    </span>
                  ))}
                  <span className="text-ink-muted">];</span>
                </div>
              ) : (
                <div className="rounded-lg bg-subtle/50 p-3.5 space-y-2 text-xs text-ink-secondary leading-relaxed">
                  <p>
                    <strong className="text-ink">1. Pick a Pivot:</strong>{" "}
                    Choose one bar (here, the rightmost bar in the active bracket) and draw a horizontal threshold line.
                  </p>
                  <p>
                    <strong className="text-ink">2. Partition In-Place:</strong>{" "}
                    Walk <code className="font-mono text-ink">j</code> from left to right. Any bar ≤ pivot swaps behind boundary <code className="font-mono text-ink">i</code> — no extra array needed!
                  </p>
                  <p>
                    <strong className="text-ink">3. Lock &amp; Divide:</strong>{" "}
                    Drop the pivot at <code className="font-mono text-ink">i</code>. That pivot is now in its <strong>final sorted position forever</strong> — repeat independently on the left and right halves!
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
