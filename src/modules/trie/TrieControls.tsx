import { useState, type FormEvent } from "react";
import {
  Dices,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { soundEngine } from "../../core/audio/soundEngine";
import type { OperationMarker } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";
import { TRIE_PRESETS } from "./presets";
import { sanitizeWord, type TrieOp, type TriePreset } from "./types";

interface TrieControlsProps {
  readonly liveQuery: string;
  readonly onLiveQueryChange: (val: string) => void;
  readonly liveMatches: readonly string[];
  readonly onRunOp: (op: TrieOp) => void;
  readonly onRunPreset: (preset: TriePreset) => void;
  readonly onClear: () => void;
  readonly onInsertSample: () => void;
  readonly markers: readonly OperationMarker[];
  readonly activeOpIndex: number;
  readonly onJumpToFrame: (frameIndex: number) => void;
  readonly wordInput: string;
  readonly onWordInputChange: (val: string) => void;
  readonly hasOps: boolean;
}

export function TrieControls({
  liveQuery,
  onLiveQueryChange,
  liveMatches,
  onRunOp,
  onRunPreset,
  onClear,
  onInsertSample,
  markers,
  activeOpIndex,
  onJumpToFrame,
  wordInput,
  onWordInputChange,
  hasOps,
}: TrieControlsProps) {
  const [error, setError] = useState<string | null>(null);

  const parseWord = (): string | null => {
    const clean = sanitizeWord(wordInput);
    if (!clean) {
      setError("Enter letters a–z (up to 10 characters).");
      return null;
    }
    setError(null);
    return clean;
  };

  const trigger = (type: "insert" | "search" | "delete") => {
    const word = parseWord();
    if (!word) return;
    onRunOp({ type, word });
    onWordInputChange("");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    trigger("insert");
  };

  const historyMarkers = markers.filter((m) => m.opIndex > 0);
  const cleanLive = sanitizeWord(liveQuery);

  return (
    <aside className="flex flex-col gap-3.5">
      {/* Live Type-to-Autocomplete Playground */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-accent font-semibold">
            <Wand2 className="h-3.5 w-3.5" />
            Live Autocomplete
          </span>
          <span className="text-[10.5px] font-mono text-ink-muted">
            O(L) real-time
          </span>
        </div>

        <div className="relative">
          <input
            type="text"
            maxLength={10}
            value={liveQuery}
            onChange={(e) => {
              const next = e.target.value;
              if (next.length > liveQuery.length) {
                soundEngine.playStepTick(Math.min(7, next.length));
              }
              onLiveQueryChange(next);
            }}
            placeholder='Type prefix (e.g. "ca")'
            aria-label="Live autocomplete prefix"
            className="w-full h-9 pl-3 pr-8 rounded-[var(--radius-control)] border border-accent/40 bg-canvas text-sm font-mono text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/35 focus:border-accent transition-colors"
          />
          {liveQuery && (
            <button
              type="button"
              onClick={() => onLiveQueryChange("")}
              aria-label="Clear live autocomplete query"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-ink-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {cleanLive ? (
          <div className="mt-2.5 space-y-2">
            {liveMatches.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {liveMatches.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => {
                      onLiveQueryChange("");
                      onRunOp({ type: "search", word });
                    }}
                    title={`Animate search("${word}")`}
                    className="px-2 py-0.5 rounded-md bg-success-soft border border-success/30 font-mono text-[11px] font-semibold text-success hover:brightness-110 transition-all"
                  >
                    <span className="underline">{word.slice(0, cleanLive.length)}</span>
                    {word.slice(cleanLive.length)}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[11px] font-mono text-danger">
                No completions starting with &quot;{cleanLive}&quot;.
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                onRunOp({ type: "prefix", prefix: cleanLive });
                onLiveQueryChange("");
              }}
              className="w-full py-1 px-2 rounded-lg border border-line bg-subtle/60 hover:bg-subtle text-[11px] font-medium text-ink-secondary hover:text-ink transition-colors"
            >
              Step-record prefix(&quot;{cleanLive}&quot;) in timeline
            </button>
          </div>
        ) : (
          <p className="mt-2 text-[11px] text-ink-muted leading-snug">
            Type any prefix above to watch the Trie light up matching branches instantly as you type.
          </p>
        )}
      </div>

      {/* Dictionary Operations Card */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Dictionary Ops
          </span>
          <button
            type="button"
            onClick={onInsertSample}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
            title="Insert a sample English word"
          >
            <Dices className="h-3.5 w-3.5" />
            Sample Word
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2">
          <input
            type="text"
            maxLength={10}
            value={wordInput}
            onChange={(e) => {
              onWordInputChange(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Word (e.g. card)"
            aria-label="Dictionary word"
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

      {/* Guided Presets */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center gap-1.5 mb-2.5">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Guided Presets
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {TRIE_PRESETS.map((preset) => (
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
            Insert, search, prefix, and delete operations appear here for scrubbing.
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
