import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  Code2,
  FileCode2,
  Globe,
  HardDrive,
  Layers,
  Lightbulb,
} from "lucide-react";
import { ReferenceCodeView } from "../../components/ui/ReferenceCodeView";
import { soundEngine } from "../../core/audio/soundEngine";
import type { StepFrame } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import { LRU_REFERENCE } from "../referenceCode";
import type { LruState } from "./types";

type TabId = "memory" | "why" | "code";

interface LruUnderTheHoodPanelProps {
  readonly frame: StepFrame<LruState>;
  readonly selectedNodeId: string | null;
  readonly onSelectNode: (id: string | null) => void;
}

export function LruUnderTheHoodPanel({
  frame,
  selectedNodeId,
  onSelectNode,
}: LruUnderTheHoodPanelProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("memory");

  const { state, highlights } = frame;

  return (
    <section
      aria-label="LRU cache under the hood and real-world engineering"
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
              Under the Hood &amp; Why Wire Two Structures Together?
            </span>
            <span className="text-[11px] text-ink-muted block truncate">
              Live <code className="font-mono">Map</code> +{" "}
              <code className="font-mono">{"{ prev, next }"}</code> pointers &amp; real-world caches (Redis, Browsers, CDNs)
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
                Live JS Memory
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
                Why Two Structures?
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
                <ReferenceCodeView spec={LRU_REFERENCE} />
              ) : tab === "memory" ? (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5 font-mono text-[12px]">
                  {/* Left: JS Map object */}
                  <div className="rounded-xl border border-line bg-canvas/90 p-3 overflow-x-auto">
                    <div className="text-ink-muted mb-1.5">
                      <span className="text-rotate">const</span>{" "}
                      <span className="text-ink font-semibold">cacheMap</span>{" "}
                      = <span className="text-rotate">new</span>{" "}
                      <span className="text-accent-ink">Map</span>
                      {"<string, DllNode>() // O(1) lookup"}
                    </div>

                    {state.mapKeys.length === 0 ? (
                      <div className="pl-3 text-ink-muted italic">
                        {"// empty Map(0)"}
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        {state.mapKeys.map((key) => {
                          const id = state.mapEntries[key];
                          const node = state.nodes[id];
                          if (!node) return null;
                          const isActive =
                            state.activeWireKey === key ||
                            selectedNodeId === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => {
                                soundEngine.playClick(1.05);
                                onSelectNode(selectedNodeId === id ? null : id);
                              }}
                              className={cn(
                                "w-full text-left px-2 py-0.5 rounded-sm border-l-2 transition-colors block",
                                isActive
                                  ? "bg-accent-soft/85 border-accent"
                                  : "border-transparent hover:bg-subtle/60",
                              )}
                            >
                              <span className="text-success">&quot;{key}&quot;</span>
                              <span className="text-ink-muted"> =&gt; </span>
                              <span className="text-accent-ink font-semibold">
                                Node@{node.addr}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Right: Doubly Linked List objects */}
                  <div className="rounded-xl border border-line bg-canvas/90 p-3 overflow-x-auto">
                    <div className="text-ink-muted mb-1.5">
                      <span className="text-rotate">type</span>{" "}
                      <span className="text-ink font-semibold">DllNode</span> ={" "}
                      {"{ key, value, prev, next } // HEAD → TAIL"}
                    </div>

                    {state.order.length === 0 ? (
                      <div className="pl-3 text-ink-muted italic">
                        {"head = null, tail = null"}
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        {state.order.map((id, idx) => {
                          const node = state.nodes[id];
                          if (!node) return null;
                          const prevNode = node.prevId
                            ? state.nodes[node.prevId]
                            : null;
                          const nextNode = node.nextId
                            ? state.nodes[node.nextId]
                            : null;

                          const isDanger = highlights.dangerIds?.includes(id);
                          const isRotate = highlights.pivotIds?.includes(id);
                          const isSuccess = highlights.successIds?.includes(id);
                          const isActive =
                            highlights.activeIds?.includes(id) ||
                            selectedNodeId === id;

                          const rowClass = isDanger
                            ? "bg-danger-soft/90 border-danger"
                            : isRotate
                              ? "bg-rotate-soft/85 border-rotate"
                              : isSuccess
                                ? "bg-success-soft/85 border-success"
                                : isActive
                                  ? "bg-accent-soft/85 border-accent"
                                  : "border-transparent hover:bg-subtle/60";

                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => {
                                soundEngine.playClick(1.05);
                                onSelectNode(selectedNodeId === id ? null : id);
                              }}
                              className={cn(
                                "w-full text-left px-2 py-0.5 rounded-sm border-l-2 transition-colors whitespace-pre block",
                                rowClass,
                              )}
                            >
                              <span className="text-ink-muted">{node.addr} </span>
                              <span className="text-ink-muted">{"{ "}</span>
                              <span className="text-success">&quot;{node.key}&quot;</span>
                              <span className="text-ink-muted">: </span>
                              <span className="text-ink font-semibold">
                                {node.value}
                              </span>
                              <span className="text-ink-muted">, prev: </span>
                              <span className="text-accent-ink">
                                {prevNode ? prevNode.addr : "null"}
                              </span>
                              <span className="text-ink-muted">, next: </span>
                              <span className="text-accent-ink">
                                {nextNode ? nextNode.addr : "null"}
                              </span>
                              <span className="text-ink-muted">{" }"}</span>
                              {idx === 0 && (
                                <span className="text-success ml-1.5">
                                  {"// HEAD"}
                                </span>
                              )}
                              {idx === state.order.length - 1 && idx > 0 && (
                                <span className="text-danger ml-1.5">
                                  {"// TAIL"}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <div className="space-y-2.5 text-xs text-ink-secondary leading-relaxed">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium block">
                      The O(1) Engineering Combo
                    </span>
                    <div className="rounded-lg bg-subtle/50 p-3 space-y-2">
                      <p>
                        <strong className="text-ink">1. Why not just an Array?</strong>{" "}
                        Finding a key takes <code className="font-mono text-danger">O(n)</code>, and moving a middle item to the front forces shifting every element behind it.
                      </p>
                      <p>
                        <strong className="text-ink">2. Why not just a Linked List?</strong>{" "}
                        Moving a node to <code className="font-mono">HEAD</code> is instant (<code className="font-mono text-success">O(1)</code>), but finding which node holds key <code className="font-mono">&quot;B&quot;</code> still requires walking node by node.
                      </p>
                      <p>
                        <strong className="text-ink">3. Wire HashMap + Doubly Linked List:</strong>{" "}
                        The HashMap teleports straight to the node (<code className="font-mono text-success">O(1)</code>), and <code className="font-mono">prev / next</code> pointers yank it straight to <code className="font-mono">HEAD</code> (<code className="font-mono text-success">O(1)</code>)!
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium block">
                      Where LRU Caches Run Every Day
                    </span>
                    <RealWorldCard
                      icon={<Globe className="h-3.5 w-3.5 text-accent" />}
                      title="Browser & CDN Image Caches"
                      body="Keeps recently viewed assets in fast RAM while automatically evicting pages you haven't opened in days."
                    />
                    <RealWorldCard
                      icon={<Layers className="h-3.5 w-3.5 text-rotate" />}
                      title="Redis & Backend API Caches"
                      body="Redis's maxmemory-policy allkeys-lru keeps hot user profiles blazing fast under fixed memory limits."
                    />
                    <RealWorldCard
                      icon={<HardDrive className="h-3.5 w-3.5 text-success" />}
                      title="CPU Cache & OS Virtual Memory"
                      body="Hardware caches keep active instructions close to the CPU and evict cold memory pages first."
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

function RealWorldCard({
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
