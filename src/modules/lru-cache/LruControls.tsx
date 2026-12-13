import { useState, type FormEvent } from "react";
import {
  ArrowDownToLine,
  Dices,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import type { OperationMarker } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import { LRU_PRESETS } from "./presets";
import type { LruOp, LruPreset } from "./types";

const CAPACITIES = [3, 4, 5] as const;

interface LruControlsProps {
  readonly capacity: number;
  readonly onChangeCapacity: (cap: number) => void;
  readonly onRunOp: (op: LruOp) => void;
  readonly onRunPreset: (preset: LruPreset) => void;
  readonly onClear: () => void;
  readonly onQuickPutRandom: () => void;
  readonly markers: readonly OperationMarker[];
  readonly activeOpIndex: number;
  readonly onJumpToFrame: (frameIndex: number) => void;
  readonly keyInput: string;
  readonly valueInput: string;
  readonly onKeyChange: (val: string) => void;
  readonly onValueChange: (val: string) => void;
  readonly hasOps: boolean;
}

export function LruControls({
  capacity,
  onChangeCapacity,
  onRunOp,
  onRunPreset,
  onClear,
  onQuickPutRandom,
  markers,
  activeOpIndex,
  onJumpToFrame,
  keyInput,
  valueInput,
  onKeyChange,
  onValueChange,
  hasOps,
}: LruControlsProps) {
  const [error, setError] = useState<string | null>(null);

  const handlePut = (e: FormEvent) => {
    e.preventDefault();
    const key = keyInput.trim();
    if (!key) {
      setError("Enter a short key (e.g. A, u:1, img).");
      return;
    }
    if (key.length > 8) {
      setError("Keep keys up to 8 characters so cards stay crisp.");
      return;
    }
    const val = valueInput.trim() || String(Math.floor(Math.random() * 90) + 10);
    setError(null);
    onRunOp({ type: "put", key, value: val.slice(0, 8) });
    onKeyChange("");
    onValueChange("");
  };

  const handleGet = () => {
    const key = keyInput.trim();
    if (!key) {
      setError("Enter a key to look up (or click any card on canvas).");
      return;
    }
    setError(null);
    onRunOp({ type: "get", key });
  };

  const historyMarkers = markers.filter((m) => m.opIndex > 0);

  return (
    <aside className="flex flex-col gap-3.5">
      {/* Capacity Selector */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Cache Capacity
          </span>
          <span className="text-[11px] font-mono text-ink-muted">
            {capacity} slots max
          </span>
        </div>

        <div
          className="grid grid-cols-3 gap-1 rounded-[var(--radius-control)] bg-subtle p-1"
          role="group"
          aria-label="LRU cache capacity"
        >
          {CAPACITIES.map((cap) => (
            <button
              key={cap}
              type="button"
              onClick={() => onChangeCapacity(cap)}
              className={cn(
                "py-1.5 rounded-lg text-xs font-mono font-semibold transition-all",
                capacity === cap
                  ? "bg-panel text-accent shadow-xs"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              {cap} slots
            </button>
          ))}
        </div>

        <p className="mt-2.5 text-[11.5px] leading-relaxed text-ink-secondary">
          When full, inserting a new key evicts the{" "}
          <span className="text-danger font-medium">TAIL</span> node (Least Recently Used) in O(1).
        </p>
      </div>

      {/* Put / Get Operations */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Cache Operations
          </span>
          <button
            type="button"
            onClick={onQuickPutRandom}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
            title="Put a sample key/value pair"
          >
            <Dices className="h-3.5 w-3.5" />
            Sample
          </button>
        </div>

        <form onSubmit={handlePut} className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              maxLength={8}
              value={keyInput}
              onChange={(e) => {
                onKeyChange(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Key (e.g. A)"
              aria-label="Cache key"
              className={cn(
                "w-full h-9 px-2.5 rounded-[var(--radius-control)] border bg-canvas text-xs font-mono text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/35 focus:border-accent transition-colors",
                error ? "border-danger" : "border-line-strong/70",
              )}
            />
            <input
              type="text"
              maxLength={8}
              value={valueInput}
              onChange={(e) => onValueChange(e.target.value)}
              placeholder="Val (e.g. 42)"
              aria-label="Cache value"
              className="w-full h-9 px-2.5 rounded-[var(--radius-control)] border border-line-strong/70 bg-canvas text-xs font-mono text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/35 focus:border-accent transition-colors"
            />
          </div>

          {error && <p className="text-[11px] text-danger">{error}</p>}

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 h-8.5 px-2.5 rounded-lg bg-accent text-white text-xs font-medium hover:brightness-110 active:scale-[0.98] transition-all"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" />
              Put (key, val)
            </button>
            <button
              type="button"
              onClick={handleGet}
              className="inline-flex items-center justify-center gap-1.5 h-8.5 px-2.5 rounded-lg border border-line bg-subtle/60 hover:bg-subtle text-xs font-medium text-ink transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              Get (key)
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
          {LRU_PRESETS.map((preset) => (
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
            Every put() and get() call is recorded here so you can scrub backward through evictions.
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
