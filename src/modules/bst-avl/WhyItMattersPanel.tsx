import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  Code2,
  Cpu,
  Database,
  FileCode2,
  Lightbulb,
  Trophy,
} from "lucide-react";
import { ReferenceCodeView } from "../../components/ui/ReferenceCodeView";
import { soundEngine } from "../../core/audio/soundEngine";
import type { StepFrame } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import { BST_AVL_REFERENCE } from "../referenceCode";
import { TreeCodeLens } from "./TreeCodeLens";
import type { TreeState } from "./types";

const SCALE_STOPS = [10, 100, 1_000, 10_000, 100_000, 1_000_000] as const;

type LensTab = "memory" | "why" | "code";

interface WhyItMattersPanelProps {
  readonly frame: StepFrame<TreeState>;
  readonly selectedNodeId: string | null;
  readonly onSelectNode: (id: string | null) => void;
}

function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export function WhyItMattersPanel({
  frame,
  selectedNodeId,
  onSelectNode,
}: WhyItMattersPanelProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<LensTab>("memory");
  const [scaleIndex, setScaleIndex] = useState(5);

  const { mode } = frame.state;
  const { nodeCount: currentNodeCount, height: currentHeight } = frame.metrics;

  const n = SCALE_STOPS[scaleIndex];
  const arrayChecks = n;
  const worstBstChecks = n;
  const avlChecks = Math.ceil(Math.log2(n + 1));
  const speedup = Math.max(1, Math.round(arrayChecks / avlChecks));
  const avlBarPct = Math.max(2.5, (avlChecks / arrayChecks) * 100);

  return (
    <section
      aria-label="Under the hood and real-world intuition"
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
              Under the Hood &amp; Why It Matters
            </span>
            <span className="text-[11px] text-ink-muted block truncate">
              Live JS object shape (<code className="font-mono">{"{ value, left, right }"}</code>) &amp;{" "}
              <code className="font-mono">array.find()</code> 1M-item scale simulator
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
            {/* Tab Switcher */}
            <div className="flex items-center gap-1 px-4 pt-3 pb-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick(1.04);
                  setTab("memory");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                  tab === "memory"
                    ? "bg-subtle text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                <Code2 className="h-3.5 w-3.5 text-accent" />
                Live JS Object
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
                Why Not array.find()?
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
                <ReferenceCodeView spec={BST_AVL_REFERENCE} />
              ) : tab === "memory" ? (
                <TreeCodeLens
                  frame={frame}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={onSelectNode}
                />
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  {/* Left: Interactive Scale Simulator */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
                        Scale Reality Simulator
                      </span>
                      <span className="font-mono text-xs font-semibold text-accent">
                        {formatNumber(n)} items
                      </span>
                    </div>

                    <div className="grid grid-cols-6 gap-1 rounded-lg bg-subtle p-1">
                      {SCALE_STOPS.map((stop, idx) => {
                        const label =
                          stop >= 1_000_000
                            ? "1M"
                            : stop >= 1_000
                              ? `${stop / 1_000}K`
                              : String(stop);
                        const active = idx === scaleIndex;
                        return (
                          <button
                            key={stop}
                            type="button"
                            onClick={() => {
                              soundEngine.playStepTick(idx);
                              setScaleIndex(idx);
                            }}
                            className={cn(
                              "py-1 rounded-md font-mono text-[11px] font-medium transition-colors",
                              active
                                ? "bg-panel text-ink shadow-xs"
                                : "text-ink-muted hover:text-ink",
                            )}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <ScaleBar
                        label="array.find()"
                        detail="Checks items one by one"
                        valueText={`${formatNumber(arrayChecks)} checks`}
                        pct={100}
                        barClass="bg-ink-muted/45"
                      />
                      <ScaleBar
                        label="Plain BST (sorted input)"
                        detail="Collapses into a 1-branch chain"
                        valueText={`${formatNumber(worstBstChecks)} checks`}
                        pct={100}
                        barClass="bg-danger/75"
                      />
                      <ScaleBar
                        label="AVL Tree (self-balancing)"
                        detail="Halves search space every step"
                        valueText={`${formatNumber(avlChecks)} checks`}
                        pct={avlBarPct}
                        barClass="bg-success"
                        highlight
                      />
                    </div>

                    <div className="rounded-lg bg-subtle/60 border border-line px-3 py-2 text-[11.5px] leading-relaxed text-ink-secondary">
                      At <strong className="text-ink font-mono">{formatNumber(n)}</strong>{" "}
                      items, an AVL tree finds any target in at most{" "}
                      <strong className="text-success font-mono">{avlChecks}</strong>{" "}
                      steps — up to{" "}
                      <strong className="text-ink font-mono">
                        {formatNumber(speedup)}×
                      </strong>{" "}
                      fewer checks than <code className="font-mono text-ink">array.find()</code>.
                      {currentNodeCount >= 3 && (
                        <span className="block mt-1 text-ink-muted">
                          Right now on your canvas ({mode.toUpperCase()}):{" "}
                          <span className="font-mono text-ink-secondary">
                            {currentNodeCount} nodes, height {currentHeight}
                          </span>
                          .
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Real-World Uses + JS Cheat Sheet */}
                  <div className="flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium block">
                        Where Balanced Trees Power Real Systems
                      </span>

                      <UseCaseRow
                        icon={<Database className="h-3.5 w-3.5 text-accent" />}
                        title="Database Indexes (PostgreSQL, MySQL, SQLite)"
                        description="Answers range queries like 'products priced $20–$50, sorted cheapest first' without scanning every row."
                      />
                      <UseCaseRow
                        icon={<Trophy className="h-3.5 w-3.5 text-warn" />}
                        title="Live Leaderboards & Matchmaking"
                        description="Inserts new scores continuously while keeping everyone ranked so 'players near rank #500' is instant."
                      />
                      <UseCaseRow
                        icon={<Cpu className="h-3.5 w-3.5 text-rotate" />}
                        title="OS Schedulers & Memory Allocators"
                        description="Finds the next timer to fire or the smallest free memory block ≥ 64 KB in microseconds."
                      />
                    </div>

                    <div className="rounded-lg border border-line bg-canvas/70 p-2.5">
                      <span className="text-[10.5px] font-mono uppercase tracking-wider text-ink-muted block mb-1.5">
                        Quick Rule of Thumb in JS / TS
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
                        <div className="rounded-md bg-subtle/70 px-2 py-1.5">
                          <span className="font-mono font-semibold text-ink block">
                            array.find()
                          </span>
                          <span className="text-ink-muted">Small or unsorted lists</span>
                        </div>
                        <div className="rounded-md bg-subtle/70 px-2 py-1.5">
                          <span className="font-mono font-semibold text-ink block">
                            Map / Set
                          </span>
                          <span className="text-ink-muted">Exact key lookup only</span>
                        </div>
                        <div className="rounded-md bg-success-soft px-2 py-1.5 border border-success/25">
                          <span className="font-mono font-semibold text-success block">
                            Balanced Tree
                          </span>
                          <span className="text-ink-secondary">
                            Sorted + range / nearest
                          </span>
                        </div>
                      </div>
                    </div>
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

function ScaleBar({
  label,
  detail,
  valueText,
  pct,
  barClass,
  highlight = false,
}: {
  readonly label: string;
  readonly detail: string;
  readonly valueText: string;
  readonly pct: number;
  readonly barClass: string;
  readonly highlight?: boolean;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <div className="min-w-0 truncate">
          <span className={cn("font-medium", highlight ? "text-success" : "text-ink")}>
            {label}
          </span>
          <span className="text-[11px] text-ink-muted ml-1.5 hidden sm:inline">
            · {detail}
          </span>
        </div>
        <span
          className={cn(
            "font-mono text-[11px] font-semibold tabular-nums shrink-0",
            highlight ? "text-success" : "text-ink-secondary",
          )}
        >
          {valueText}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-subtle overflow-hidden">
        <motion.div
          className={cn("h-full rounded-full", barClass)}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
        />
      </div>
    </div>
  );
}

function UseCaseRow({
  icon,
  title,
  description,
}: {
  readonly icon: React.ReactNode;
  readonly title: string;
  readonly description: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-subtle/45 px-2.5 py-2">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-ink leading-snug">{title}</p>
        <p className="text-[11px] text-ink-secondary leading-snug mt-0.5">
          {description}
        </p>
      </div>
    </div>
  );
}
