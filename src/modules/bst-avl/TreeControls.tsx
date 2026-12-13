import { useState, type FormEvent } from "react";
import {
  Dices,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { OperationMarker } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import { TREE_PRESETS } from "./presets";
import type { TreeMode, TreeOp, TreePreset } from "./types";

interface TreeControlsProps {
  readonly mode: TreeMode;
  readonly onChangeMode: (mode: TreeMode) => void;
  readonly onRunOp: (op: TreeOp) => void;
  readonly onRunPreset: (preset: TreePreset) => void;
  readonly onClear: () => void;
  readonly onInsertRandom: () => void;
  readonly showBalanceFactors: boolean;
  readonly onToggleBalanceFactors: () => void;
  readonly markers: readonly OperationMarker[];
  readonly activeOpIndex: number;
  readonly onJumpToFrame: (frameIndex: number) => void;
  readonly inputValue: string;
  readonly onInputChange: (val: string) => void;
  readonly hasOps: boolean;
}

export function TreeControls({
  mode,
  onChangeMode,
  onRunOp,
  onRunPreset,
  onClear,
  onInsertRandom,
  showBalanceFactors,
  onToggleBalanceFactors,
  markers,
  activeOpIndex,
  onJumpToFrame,
  inputValue,
  onInputChange,
  hasOps,
}: TreeControlsProps) {
  const [error, setError] = useState<string | null>(null);

  const parseValue = (): number | null => {
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setError("Enter an integer between -999 and 999.");
      return null;
    }
    const num = Number(trimmed);
    if (!Number.isInteger(num) || num < -999 || num > 999) {
      setError("Use a whole number from -999 to 999.");
      return null;
    }
    setError(null);
    return num;
  };

  const trigger = (type: TreeOp["type"]) => {
    const value = parseValue();
    if (value === null) return;
    onRunOp({ type, value });
    onInputChange("");
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    trigger("insert");
  };

  const historyMarkers = markers.filter((m) => m.opIndex > 0);

  return (
    <aside className="flex flex-col gap-3.5">
      {/* Mode Toggle Card */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Tree Mode
          </span>
          <span className="text-[11px] font-mono text-ink-muted">
            {mode === "avl" ? "Self-Balancing" : "Unbalanced"}
          </span>
        </div>

        <div
          className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-subtle p-1"
          role="group"
          aria-label="Tree structure mode"
        >
          <button
            type="button"
            onClick={() => onChangeMode("bst")}
            className={cn(
              "py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all",
              mode === "bst"
                ? "bg-panel text-ink shadow-xs"
                : "text-ink-muted hover:text-ink",
            )}
          >
            Plain BST
          </button>
          <button
            type="button"
            onClick={() => onChangeMode("avl")}
            className={cn(
              "py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all",
              mode === "avl"
                ? "bg-panel text-accent shadow-xs"
                : "text-ink-muted hover:text-ink",
            )}
          >
            AVL Tree
          </button>
        </div>

        <p className="mt-2.5 text-[11.5px] leading-relaxed text-ink-secondary">
          {hasOps
            ? "Flip modes anytime to replay your exact session and compare height & rotations."
            : mode === "avl"
              ? "Automatically rotates whenever any node's Balance Factor leaves [-1, +1]."
              : "No rotations — sorted inputs degenerate into an O(n) chain."}
        </p>

        {/* Balance Factor visibility toggle */}
        <button
          type="button"
          onClick={onToggleBalanceFactors}
          className="mt-3 w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-line bg-subtle/50 hover:bg-subtle text-xs text-ink-secondary hover:text-ink transition-colors"
        >
          <span className="flex items-center gap-1.5 font-medium">
            {showBalanceFactors ? (
              <Eye className="h-3.5 w-3.5 text-accent" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 text-ink-muted" />
            )}
            Balance Factor (BF)
          </span>
          <span className="font-mono text-[10.5px] text-ink-muted">
            h(L) − h(R)
          </span>
        </button>
      </div>

      {/* Operations Card */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Operations
          </span>
          <button
            type="button"
            onClick={onInsertRandom}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
            title="Insert a random unique integer"
          >
            <Dices className="h-3.5 w-3.5" />
            Random
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2">
          <input
            type="number"
            inputMode="numeric"
            value={inputValue}
            onChange={(e) => {
              onInputChange(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Value (e.g. 42)"
            aria-label="Node numeric value"
            className={cn(
              "w-full h-9 px-3 rounded-[var(--radius-control)] border bg-canvas text-sm font-mono text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/35 focus:border-accent transition-colors",
              error ? "border-danger" : "border-line-strong/70",
            )}
          />

          {error && <p className="text-[11px] text-danger">{error}</p>}

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 h-8.5 px-2 rounded-lg bg-accent text-white text-xs font-medium hover:brightness-110 active:scale-[0.98] transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
              Insert
            </button>
            <button
              type="button"
              onClick={() => trigger("search")}
              className="inline-flex items-center justify-center gap-1 h-8.5 px-2 rounded-lg border border-line bg-subtle/60 hover:bg-subtle text-xs font-medium text-ink transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              Search
            </button>
            <button
              type="button"
              onClick={() => trigger("delete")}
              className="inline-flex items-center justify-center gap-1 h-8.5 px-2 rounded-lg border border-line bg-subtle/60 hover:bg-danger-soft hover:text-danger hover:border-danger/30 text-xs font-medium text-ink transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </form>
      </div>

      {/* Curated "Aha!" Presets */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center gap-1.5 mb-2.5">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Guided Presets
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {TREE_PRESETS.map((preset) => (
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

      {/* Session Operation History + Clear */}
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
            Every insert, search, and delete is recorded here so you can time-travel freely.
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
