import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Code2,
  Copy,
  FileCode2,
  Lightbulb,
  Route,
  Search,
  Terminal,
} from "lucide-react";
import { ReferenceCodeView } from "../../components/ui/ReferenceCodeView";
import { soundEngine } from "../../core/audio/soundEngine";
import type { StepFrame } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import { TRIE_REFERENCE } from "../referenceCode";
import type { TrieState } from "./types";

type TabId = "memory" | "why" | "code";

interface TrieUnderTheHoodPanelProps {
  readonly frame: StepFrame<TrieState>;
  readonly selectedNodeId: string | null;
  readonly onSelectNode: (id: string | null) => void;
}

function buildPlainTrieJson(
  state: TrieState,
  id: string,
): Record<string, unknown> {
  const node = state.nodes[id];
  if (!node) return {};
  const children: Record<string, unknown> = {};
  for (const cid of node.childrenIds) {
    const child = state.nodes[cid];
    if (child) {
      children[child.char] = buildPlainTrieJson(state, cid);
    }
  }
  return {
    ...(node.isWord ? { isWord: true } : {}),
    children,
  };
}

function TrieObjectLines({
  nodeId,
  depth,
  trailingComma,
  frame,
  selectedNodeId,
  onSelectNode,
}: {
  readonly nodeId: string;
  readonly depth: number;
  readonly trailingComma: boolean;
  readonly frame: StepFrame<TrieState>;
  readonly selectedNodeId: string | null;
  readonly onSelectNode: (id: string | null) => void;
}) {
  const node = frame.state.nodes[nodeId];
  if (!node) return null;

  const indent = depth * 16;
  const isRoot = nodeId === frame.state.rootId;
  const isLeaf = node.childrenIds.length === 0;
  const isSelected = selectedNodeId === nodeId;
  const isSuccess =
    frame.highlights.successIds?.includes(nodeId) ||
    frame.state.matchedWordNodeIds.includes(nodeId);
  const isActive = frame.highlights.activeIds?.includes(nodeId);
  const isDanger = frame.highlights.dangerIds?.includes(nodeId);

  const rowClass = isDanger
    ? "bg-danger-soft/90 border-danger"
    : isSuccess
      ? "bg-success-soft/85 border-success"
      : isActive || isSelected
        ? "bg-accent-soft/85 border-accent"
        : "border-transparent hover:bg-subtle/60";

  if (isLeaf && !isRoot) {
    return (
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick(1.05);
          onSelectNode(isSelected ? null : nodeId);
        }}
        className={cn(
          "w-full text-left px-2 py-0.5 rounded-sm border-l-2 leading-relaxed whitespace-pre transition-colors block",
          rowClass,
        )}
        style={{ paddingLeft: `${indent + 8}px` }}
      >
        <span className="text-accent-ink">&quot;{node.char}&quot;</span>
        <span className="text-ink-muted">: {"{ "}</span>
        <span className="text-accent-ink">isWord</span>
        <span className="text-ink-muted">: </span>
        <span className={node.isWord ? "text-success font-semibold" : "text-ink-muted"}>
          {String(node.isWord)}
        </span>
        <span className="text-ink-muted">, children: {"{}"} {"}"}</span>
        {trailingComma && <span className="text-ink-muted">,</span>}
        {node.isWord && (
          <span className="text-success/85 ml-2">{`// "${node.prefix}"`}</span>
        )}
      </button>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick(1.05);
          onSelectNode(isSelected ? null : nodeId);
        }}
        className={cn(
          "w-full text-left px-2 py-0.5 rounded-sm border-l-2 leading-relaxed whitespace-pre transition-colors block",
          rowClass,
        )}
        style={{ paddingLeft: `${indent + 8}px` }}
      >
        {!isRoot && (
          <>
            <span className="text-accent-ink">&quot;{node.char}&quot;</span>
            <span className="text-ink-muted">: </span>
          </>
        )}
        <span className="text-ink-muted">{"{"}</span>
        {!isRoot && node.isWord && (
          <>
            <span className="text-accent-ink"> isWord</span>
            <span className="text-ink-muted">: </span>
            <span className="text-success font-semibold">true</span>
            <span className="text-ink-muted">,</span>
            <span className="text-success/85 ml-2">{`// "${node.prefix}"`}</span>
          </>
        )}
        {isRoot && node.childrenIds.length === 0 && (
          <span className="text-ink-muted italic"> {"/* empty */"} </span>
        )}
      </button>

      {node.childrenIds.map((cid, idx) => (
        <TrieObjectLines
          key={cid}
          nodeId={cid}
          depth={depth + 1}
          trailingComma={idx < node.childrenIds.length - 1}
          frame={frame}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
      ))}

      <div
        className="px-2 py-0.5 leading-relaxed whitespace-pre text-ink-muted"
        style={{ paddingLeft: `${indent + 8}px` }}
      >
        {"}"}
        {trailingComma ? "," : ""}
      </div>
    </div>
  );
}

export function TrieUnderTheHoodPanel({
  frame,
  selectedNodeId,
  onSelectNode,
}: TrieUnderTheHoodPanelProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("memory");
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const obj = buildPlainTrieJson(frame.state, frame.state.rootId);
    void navigator.clipboard?.writeText(JSON.stringify(obj, null, 2));
    soundEngine.playClick(1.15);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <section
      aria-label="Prefix Trie under the hood and real-world uses"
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
              Under the Hood &amp; Why Trie Beats{" "}
              <code className="font-mono text-accent">words.filter(startsWith)</code>
            </span>
            <span className="text-[11px] text-ink-muted block truncate">
              N-ary <code className="font-mono">Record&lt;char, TrieNode&gt;</code> dictionary &amp; O(L) prefix lookup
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
                Live JS Character Map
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
                Why Not array.filter()?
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
                <ReferenceCodeView spec={TRIE_REFERENCE} />
              ) : tab === "memory" ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11.5px] text-ink-secondary">
                      Not a binary tree! Instead of <code className="font-mono text-ink">.left / .right</code>, each node stores a dictionary of{" "}
                      <code className="font-mono text-ink">a–z</code> child keys plus an <code className="font-mono text-success">isWord</code> flag.
                    </p>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-line bg-subtle/60 hover:bg-subtle text-[11px] font-mono text-ink-secondary hover:text-ink transition-colors shrink-0"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3 text-success" />
                          Copied JSON
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy JSON
                        </>
                      )}
                    </button>
                  </div>

                  <div className="rounded-xl border border-line bg-canvas/90 p-3 font-mono text-[12px] overflow-x-auto max-h-[300px] overflow-y-auto">
                    <div className="px-2 pb-1 text-ink-muted">
                      <span className="text-rotate">const</span>{" "}
                      <span className="text-ink font-semibold">trieRoot</span>
                      <span className="text-ink-muted">
                        : Record&lt;string, TrieNode&gt; =
                      </span>
                    </div>
                    <TrieObjectLines
                      nodeId={frame.state.rootId}
                      depth={0}
                      trailingComma={false}
                      frame={frame}
                      selectedNodeId={selectedNodeId}
                      onSelectNode={onSelectNode}
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <div className="space-y-2.5 text-xs text-ink-secondary leading-relaxed">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium block">
                      O(L) — Independent of Dictionary Size!
                    </span>
                    <div className="rounded-lg bg-subtle/50 p-3 space-y-2">
                      <p>
                        <strong className="text-ink">
                          With <code className="font-mono">words.filter(w =&gt; w.startsWith(&quot;car&quot;))</code>:
                        </strong>{" "}
                        If you have <strong>500,000</strong> words, JavaScript checks all 500,000 strings on every single keystroke.
                      </p>
                      <p>
                        <strong className="text-ink">With a Prefix Trie:</strong>{" "}
                        Typing <code className="font-mono text-success">&quot;car&quot;</code> takes only{" "}
                        <strong className="text-success font-mono">3 letter hops</strong> (<code className="font-mono">c → a → r</code>) — whether your dictionary has 10 words or 500,000 words!
                      </p>
                      <p>
                        <strong className="text-ink">Memory sharing bonus:</strong>{" "}
                        Words sharing prefixes (<code className="font-mono">car, card, care, cart</code>) store <code className="font-mono">&quot;car&quot;</code> only once.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium block">
                      Where Prefix Tries Run in Production
                    </span>
                    <UseCase
                      icon={<Search className="h-3.5 w-3.5 text-accent" />}
                      title="Search Bar Autocomplete & Typeahead"
                      body="Google Search, e-commerce search bars, and contact lists resolve prefix completions in microseconds per keystroke."
                    />
                    <UseCase
                      icon={<Route className="h-3.5 w-3.5 text-success" />}
                      title="High-Speed HTTP Routers (Fastify, Hono, Go)"
                      body="Matches URL paths like /api/v1/users/:id by walking shared route segments in a compressed Radix Trie!"
                    />
                    <UseCase
                      icon={<Terminal className="h-3.5 w-3.5 text-rotate" />}
                      title="IDE IntelliSense & Spellcheckers"
                      body="Instantly suggests symbols, CSS properties, and CLI flags sharing your typed prefix."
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
