import { useState, type FormEvent } from "react";
import {
  ArrowUpFromLine,
  Dices,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { OperationMarker } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import { HEAP_PRESETS } from "./presets";
import {
  MAX_HEAP_VISUAL_SIZE,
  type HeapMode,
  type HeapOp,
  type HeapPreset,
} from "./types";

interface HeapControlsProps {
  readonly mode: HeapMode;
  readonly onChangeMode: (mode: HeapMode) => void;
  readonly onRunOp: (op: HeapOp) => void;
  readonly onRunPreset: (preset: HeapPreset) => void;
  readonly onClear: () => void;
  readonly onPushRandom: () => void;
  readonly markers: readonly OperationMarker[];
  readonly activeOpIndex: number;
  readonly onJumpToFrame: (frameIndex: number) => void;
  readonly inputValue: string;
  readonly onInputChange: (val: string) => void;
  readonly currentSize: number;
  readonly hasOps: boolean;
}

export function HeapControls({
  mode,
  onChangeMode,
  onRunOp,
  onRunPreset,
  onClear,
  onPushRandom,
  markers,
  activeOpIndex,
  onJumpToFrame,
  inputValue,
  onInputChange,
  currentSize,
  hasOps,
}: HeapControlsProps) {
  const [error, setError] = useState<string | null>(null);
  const isAtCap = currentSize >= MAX_HEAP_VISUAL_SIZE;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isAtCap) {
      setError(`Visual cap (${MAX_HEAP_VISUAL_SIZE} items) reached — extract first.`);
      return;
    }
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setError("Enter a priority number (-999 to 999).");
      return;
    }
    const num = Number(trimmed);
    if (!Number.isInteger(num) || num < -999 || num > 999) {
      setError("Use a whole number from -999 to 999.");
      return;
    }
    setError(null);
    onRunOp({ type: "push", value: num });
    onInputChange("");
  };

  const historyMarkers = markers.filter((m) => m.opIndex > 0);

  return (
    <aside className="flex flex-col gap-3.5">
      {/* Min-Heap vs Max-Heap Toggle */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Heap Order
          </span>
          <span className="text-[11px] font-mono text-ink-muted">
            {mode === "min" ? "Smallest First" : "Largest First"}
          </span>
        </div>

        <div
          className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-subtle p-1"
          role="group"
          aria-label="Heap priority order"
        >
          <button
            type="button"
            onClick={() => onChangeMode("min")}
            className={cn(
              "py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all",
              mode === "min"
                ? "bg-panel text-accent shadow-xs"
                : "text-ink-muted hover:text-ink",
            )}
          >
            Min-Heap
          </button>
          <button
            type="button"
            onClick={() => onChangeMode("max")}
            className={cn(
              "py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all",
              mode === "max"
                ? "bg-panel text-accent shadow-xs"
                : "text-ink-muted hover:text-ink",
            )}
          >
            Max-Heap
          </button>
        </div>

        <p className="mt-2.5 text-[11.5px] leading-relaxed text-ink-secondary">
          {mode === "min"
            ? "Every parent ≤ its children. The smallest value always floats to heap[0] (ideal for Dijkstra & timers)."
            : "Every parent ≥ its children. The largest value always floats to heap[0] (ideal for top scores & job priority)."}
        </p>
      </div>

      {/* Push & Extract Operations */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Priority Queue Ops
          </span>
          <button
            type="button"
            onClick={onPushRandom}
            disabled={isAtCap}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline disabled:opacity-40 disabled:pointer-events-none"
            title="Push a random priority number"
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
            placeholder="Priority (e.g. 14)"
            aria-label="Priority numeric value"
            className={cn(
              "w-full h-9 px-3 rounded-[var(--radius-control)] border bg-canvas text-sm font-mono text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/35 focus:border-accent transition-colors",
              error ? "border-danger" : "border-line-strong/70",
            )}
          />

          {error && <p className="text-[11px] text-danger">{error}</p>}

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="submit"
              disabled={isAtCap}
              className="inline-flex items-center justify-center gap-1.5 h-8.5 px-2.5 rounded-lg bg-accent text-white text-xs font-medium hover:brightness-110 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
              Push
            </button>
            <button
              type="button"
              disabled={currentSize === 0}
              onClick={() => onRunOp({ type: "extract" })}
              className="inline-flex items-center justify-center gap-1.5 h-8.5 px-2.5 rounded-lg border border-line bg-subtle/60 hover:bg-warn-soft hover:text-warn hover:border-warn/35 text-xs font-medium text-ink disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ArrowUpFromLine className="h-3.5 w-3.5" />
              Extract {mode === "min" ? "Min" : "Max"}
            </button>
          </div>
        </form>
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
          {HEAP_PRESETS.map((preset) => (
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
            Push and extract operations are recorded here for time-travel scrubbing.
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
