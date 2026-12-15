import {
  Dices,
  GitMerge,
  Link2,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import type { OperationMarker } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import { UF_PRESETS } from "./presets";
import { UF_NODE_COUNT, type UfMode, type UfOp, type UfPreset } from "./types";

const NODE_INDICES = Array.from({ length: UF_NODE_COUNT }, (_, i) => i);

interface UnionFindControlsProps {
  readonly mode: UfMode;
  readonly onChangeMode: (mode: UfMode) => void;
  readonly nodeA: number;
  readonly nodeB: number;
  readonly onChangeNodeA: (val: number) => void;
  readonly onChangeNodeB: (val: number) => void;
  readonly onRunOp: (op: UfOp) => void;
  readonly onRunPreset: (preset: UfPreset) => void;
  readonly onClear: () => void;
  readonly onRandomUnion: () => void;
  readonly markers: readonly OperationMarker[];
  readonly activeOpIndex: number;
  readonly onJumpToFrame: (frameIndex: number) => void;
  readonly hasOps: boolean;
}

export function UnionFindControls({
  mode,
  onChangeMode,
  nodeA,
  nodeB,
  onChangeNodeA,
  onChangeNodeB,
  onRunOp,
  onRunPreset,
  onClear,
  onRandomUnion,
  markers,
  activeOpIndex,
  onJumpToFrame,
  hasOps,
}: UnionFindControlsProps) {
  const historyMarkers = markers.filter((m) => m.opIndex > 0);

  return (
    <aside className="flex flex-col gap-3.5">
      {/* Optimization Mode Switcher */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Strategy Mode
          </span>
          <span className="text-[11px] font-mono text-ink-muted">
            {mode === "optimized" ? "Rank + Compress" : "Unoptimized"}
          </span>
        </div>

        <div
          className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-subtle p-1"
          role="group"
          aria-label="Union-Find strategy mode"
        >
          <button
            type="button"
            onClick={() => onChangeMode("naive")}
            className={cn(
              "py-1.5 px-2 rounded-lg text-xs font-semibold transition-all",
              mode === "naive"
                ? "bg-panel text-ink shadow-xs"
                : "text-ink-muted hover:text-ink",
            )}
          >
            Naive Chain
          </button>
          <button
            type="button"
            onClick={() => onChangeMode("optimized")}
            className={cn(
              "py-1.5 px-2 rounded-lg text-xs font-semibold transition-all",
              mode === "optimized"
                ? "bg-panel text-accent shadow-xs"
                : "text-ink-muted hover:text-ink",
            )}
          >
            Optimized
          </button>
        </div>

        <p className="mt-2.5 text-[11.5px] leading-relaxed text-ink-secondary">
          {mode === "optimized"
            ? "Uses Union by Rank + Path Compression so find() caches shortcuts straight to the root."
            : "Attaches roots directly without rank or compression — chains grow tall like linked lists."}
        </p>
      </div>

      {/* Union / Find / Connected Operations */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Set Operations
          </span>
          <button
            type="button"
            onClick={onRandomUnion}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
            title="Merge two random separate islands"
          >
            <Dices className="h-3.5 w-3.5" />
            Random Union
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-2.5">
          <label className="block">
            <span className="text-[10.5px] font-mono text-ink-muted block mb-1">
              Node A
            </span>
            <select
              value={nodeA}
              onChange={(e) => onChangeNodeA(Number(e.target.value))}
              aria-label="Node A index"
              className="w-full h-9 px-2.5 rounded-[var(--radius-control)] border border-line-strong/70 bg-canvas text-xs font-mono font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 focus:border-accent"
            >
              {NODE_INDICES.map((n) => (
                <option key={n} value={n}>
                  Node {n}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[10.5px] font-mono text-ink-muted block mb-1">
              Node B
            </span>
            <select
              value={nodeB}
              onChange={(e) => onChangeNodeB(Number(e.target.value))}
              aria-label="Node B index"
              className="w-full h-9 px-2.5 rounded-[var(--radius-control)] border border-line-strong/70 bg-canvas text-xs font-mono font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 focus:border-accent"
            >
              {NODE_INDICES.map((n) => (
                <option key={n} value={n}>
                  Node {n}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => onRunOp({ type: "union", a: nodeA, b: nodeB })}
            className="w-full inline-flex items-center justify-center gap-1.5 h-8.5 px-2.5 rounded-lg bg-accent text-white text-xs font-medium hover:brightness-110 active:scale-[0.98] transition-all"
          >
            <GitMerge className="h-3.5 w-3.5" />
            Union ({nodeA}, {nodeB})
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onRunOp({ type: "find", x: nodeA })}
              className="inline-flex items-center justify-center gap-1 h-8.5 px-2 rounded-lg border border-line bg-subtle/60 hover:bg-subtle text-xs font-medium text-ink transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              Find ({nodeA})
            </button>
            <button
              type="button"
              onClick={() => onRunOp({ type: "connected", a: nodeA, b: nodeB })}
              className="inline-flex items-center justify-center gap-1 h-8.5 px-2 rounded-lg border border-line bg-subtle/60 hover:bg-subtle text-xs font-medium text-ink transition-colors"
            >
              <Link2 className="h-3.5 w-3.5" />
              Connected?
            </button>
          </div>
        </div>
      </div>

      {/* Curated Presets */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center gap-1.5 mb-2.5">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Guided Presets
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {UF_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onRunPreset(preset)}
              className="group text-left p-2.5 rounded-[var(--radius-control)] border border-line bg-canvas/55 hover:bg-subtle/70 hover:border-line-strong transition-all"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink group-hover:text-accent transition-colors">
                  {preset.name}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-subtle text-[10px] font-mono text-ink-muted shrink-0">
                  {preset.badge}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                {preset.summary}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Session History */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Session History ({historyMarkers.length})
          </span>
          <button
            type="button"
            onClick={onClear}
            disabled={!hasOps}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-danger disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            Clear
          </button>
        </div>

        {historyMarkers.length === 0 ? (
          <p className="text-[11.5px] text-ink-muted">
            Every union(), find(), and connected() check is recorded here for scrubbing.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-0.5">
            {historyMarkers.map((marker) => {
              const isCurrent = marker.opIndex === activeOpIndex;
              return (
                <button
                  key={marker.opIndex}
                  type="button"
                  onClick={() => onJumpToFrame(marker.startFrame)}
                  className={cn(
                    "px-2 py-0.5 rounded-md font-mono text-[11px] border transition-colors",
                    isCurrent
                      ? "bg-accent-soft text-accent-ink border-accent/35 font-semibold"
                      : "bg-subtle/60 text-ink-secondary border-line hover:text-ink hover:border-line-strong",
                  )}
                >
                  {marker.opLabel}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
