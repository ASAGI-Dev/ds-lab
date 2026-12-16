import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Code2, FileCode2, Lightbulb } from "lucide-react";
import {
  ReferenceCodeView,
  type StructureReferenceSpec,
} from "../../components/ui/ReferenceCodeView";
import { soundEngine } from "../../core/audio/soundEngine";
import type { StepFrame } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import {
  HEAPSORT_REFERENCE,
  INSERTIONSORT_REFERENCE,
  MERGESORT_REFERENCE,
  QUICKSORT_REFERENCE,
} from "../referenceCode";
import {
  SORT_ALGORITHMS,
  type SortAlgorithmId,
  type SortState,
} from "./types";

type TabId = "array" | "why" | "code";

const SORT_REF_MAP: Record<SortAlgorithmId, StructureReferenceSpec> = {
  quicksort: QUICKSORT_REFERENCE,
  mergesort: MERGESORT_REFERENCE,
  insertionsort: INSERTIONSORT_REFERENCE,
  heapsort: HEAPSORT_REFERENCE,
};

interface SortingUnderTheHoodPanelProps {
  readonly frame: StepFrame<SortState>;
}

export function SortingUnderTheHoodPanel({
  frame,
}: SortingUnderTheHoodPanelProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("code");

  const { algorithm, bars, lockedIndices, pivotIndex } = frame.state;
  const lockedSet = new Set(lockedIndices);
  const meta =
    SORT_ALGORITHMS.find((a) => a.id === algorithm) ?? SORT_ALGORITHMS[0];
  const refSpec = SORT_REF_MAP[algorithm];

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
              Under the Hood &amp; {meta.label} Reference Code (TS)
            </span>
            <span className="text-[11px] text-ink-muted block truncate">
              Live array state, step intuition, and interactive Floating UI code tips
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
                Live Array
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
                How {meta.label} Works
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
                <ReferenceCodeView key={algorithm} spec={refSpec} />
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
                  {meta.howItWorks.map((step) => (
                    <p key={step.title}>
                      <strong className="text-ink">{step.title}:</strong>{" "}
                      {step.body}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
