import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Code2,
  Copy,
  FileCode2,
  Lightbulb,
  Map as MapIcon,
  Network,
  Users,
} from "lucide-react";
import { ReferenceCodeView } from "../../components/ui/ReferenceCodeView";
import { soundEngine } from "../../core/audio/soundEngine";
import type { StepFrame } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import { UNION_FIND_REFERENCE } from "../referenceCode";
import type { UfState } from "./types";

type TabId = "arrays" | "why" | "code";

interface UnionFindUnderTheHoodPanelProps {
  readonly frame: StepFrame<UfState>;
  readonly selectedIndex: number | null;
  readonly onSelectIndex: (idx: number | null) => void;
}

function traceRootChain(parent: readonly number[], start: number): number[] {
  const chain = [start];
  let curr = start;
  let guard = 0;
  while (parent[curr] !== curr && guard <= parent.length) {
    curr = parent[curr];
    chain.push(curr);
    guard += 1;
  }
  return chain;
}

export function UnionFindUnderTheHoodPanel({
  frame,
  selectedIndex,
  onSelectIndex,
}: UnionFindUnderTheHoodPanelProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("arrays");
  const [copied, setCopied] = useState(false);

  const { parent, rank, mode } = frame.state;
  const inspectIdx = selectedIndex ?? 7;
  const chain = traceRootChain(parent, inspectIdx);

  const handleCopy = () => {
    const snippet = `const parent = ${JSON.stringify(parent)};\nconst rank = ${JSON.stringify(rank)};`;
    void navigator.clipboard?.writeText(snippet);
    soundEngine.playClick(1.15);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <section
      aria-label="Union-Find under the hood and real-world uses"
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
              Under the Hood &amp; Why Path Compression Feels Like O(1)
            </span>
            <span className="text-[11px] text-ink-muted block truncate">
              Two tiny flat arrays (<code className="font-mono">parent[]</code> &amp;{" "}
              <code className="font-mono">rank[]</code>) answering connectivity in near-constant time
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
                  setTab("arrays");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                  tab === "arrays"
                    ? "bg-subtle text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                <Code2 className="h-3.5 w-3.5 text-accent" />
                Live parent[] &amp; rank[]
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
                Why Almost O(1)?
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
                <ReferenceCodeView spec={UNION_FIND_REFERENCE} />
              ) : tab === "arrays" ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11.5px] text-ink-secondary">
                      The entire multi-island forest above is stored in two tiny flat arrays — zero graph edges or nested objects needed. Click any slot to trace its route to its root:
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
                          Copy Arrays
                        </>
                      )}
                    </button>
                  </div>

                  <div className="rounded-xl border border-line bg-canvas/90 p-3 font-mono text-xs space-y-1.5 overflow-x-auto">
                    <div>
                      <span className="text-rotate">const</span>{" "}
                      <span className="text-ink font-semibold">parent</span>
                      <span className="text-ink-muted"> = [</span>
                      {parent.map((p, idx) => (
                        <span key={idx}>
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick(1.05);
                              onSelectIndex(selectedIndex === idx ? null : idx);
                            }}
                            className={cn(
                              "px-1.5 py-0.5 rounded transition-colors",
                              idx === inspectIdx
                                ? "bg-accent-soft text-accent-ink font-bold"
                                : p === idx
                                  ? "text-success font-semibold hover:bg-subtle"
                                  : "text-ink hover:bg-subtle",
                            )}
                          >
                            {p}
                          </button>
                          {idx < parent.length - 1 && (
                            <span className="text-ink-muted">, </span>
                          )}
                        </span>
                      ))}
                      <span className="text-ink-muted">];</span>
                    </div>

                    <div>
                      <span className="text-rotate">const</span>{" "}
                      <span className="text-ink font-semibold">rank</span>
                      <span className="text-ink-muted">{"   = ["}</span>
                      {rank.map((r, idx) => (
                        <span key={idx}>
                          <span
                            className={cn(
                              "px-1.5 py-0.5",
                              mode === "optimized"
                                ? "text-ink-secondary"
                                : "text-ink-muted/60",
                            )}
                          >
                            {mode === "optimized" ? r : 0}
                          </span>
                          {idx < rank.length - 1 && (
                            <span className="text-ink-muted">, </span>
                          )}
                        </span>
                      ))}
                      <span className="text-ink-muted">];</span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-subtle/60 border border-line px-3 py-2 font-mono text-[11.5px] text-ink-secondary">
                    Route for <strong className="text-ink">find({inspectIdx})</strong>:{" "}
                    <span className="text-accent font-semibold">
                      {chain.join(" → ")}
                    </span>{" "}
                    <span className="text-ink-muted">
                      ({chain.length - 1} {chain.length - 1 === 1 ? "hop" : "hops"} to root {chain[chain.length - 1]})
                    </span>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <div className="space-y-2.5 text-xs text-ink-secondary leading-relaxed">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium block">
                      Two Tiny Tricks = Near-Constant O(α(n))
                    </span>
                    <div className="rounded-lg bg-subtle/50 p-3 space-y-2">
                      <p>
                        <strong className="text-ink">1. Union by Rank:</strong>{" "}
                        When merging two islands, attach the <em>shorter</em> tree under the <em>taller</em> tree&apos;s root so height stays tiny (≤ log₂ n).
                      </p>
                      <p>
                        <strong className="text-ink">2. Path Compression (Route Caching!):</strong>{" "}
                        Whenever <code className="font-mono text-ink">find(x)</code> walks up to the root, every visited node rewires its <code className="font-mono text-ink">parent[i]</code> straight to the root — turning deep branches into a 1-hop fan!
                      </p>
                      <p>
                        <strong className="text-ink">Combined speed:</strong>{" "}
                        <code className="font-mono text-success">O(α(n))</code> — for all practical datasets on Earth (even billions of nodes), <code className="font-mono text-success">α(n) ≤ 4</code>!
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium block">
                      Where Union-Find Powers Real Engineering
                    </span>
                    <UseCase
                      icon={<Network className="h-3.5 w-3.5 text-accent" />}
                      title="Kruskal's Minimum Spanning Tree & Cycle Detection"
                      body="Connects cities, power grids, or fiber cables at lowest cost by skipping any edge whose endpoints already share a root."
                    />
                    <UseCase
                      icon={<Users className="h-3.5 w-3.5 text-success" />}
                      title="Social Friend Circles & Network Clusters"
                      body="Instantly answers 'are User A and User B in the same connected cluster?' across millions of edges."
                    />
                    <UseCase
                      icon={<MapIcon className="h-3.5 w-3.5 text-rotate" />}
                      title="Game Maps, Mazes & Image Flood-Fill"
                      body="Generates guaranteed-solvable mazes and merges connected terrain islands or pixel regions on the fly."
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
