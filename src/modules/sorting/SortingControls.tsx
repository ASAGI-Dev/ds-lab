import { Dices, RotateCcw, Sparkles } from "lucide-react";
import { cn } from "../../core/utils/cn";
import { SORT_PRESETS } from "./presets";
import { SORT_ALGORITHMS, type SortPreset } from "./types";

interface SortingControlsProps {
  readonly activePresetId: string | null;
  readonly onSelectPreset: (preset: SortPreset) => void;
  readonly onShuffleRandom: () => void;
  readonly onReplay: () => void;
}

export function SortingControls({
  activePresetId,
  onSelectPreset,
  onShuffleRandom,
  onReplay,
}: SortingControlsProps) {
  return (
    <aside className="flex flex-col gap-3.5">
      {/* Extensible Algorithm Selector */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium">
            Algorithm
          </span>
          <span className="text-[10.5px] font-mono text-accent">
            v1.1 Sample
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {SORT_ALGORITHMS.map((algo) => {
            const isReady = algo.status === "ready";
            return (
              <button
                key={algo.id}
                type="button"
                disabled={!isReady}
                className={cn(
                  "flex items-center justify-between gap-1 px-2.5 py-2 rounded-[var(--radius-control)] border text-xs font-medium transition-colors text-left",
                  isReady
                    ? "bg-accent-soft border-accent/40 text-accent-ink font-semibold"
                    : "bg-subtle/40 border-line text-ink-muted/65 cursor-not-allowed",
                )}
              >
                <span className="truncate">{algo.label}</span>
                {!isReady && (
                  <span className="text-[9px] font-mono uppercase text-ink-muted">
                    Soon
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-2.5 text-[11.5px] leading-relaxed text-ink-secondary">
          Starting with <strong className="text-ink">QuickSort (Lomuto)</strong> so we can tune the visual bars, pivot line, and audio feel before adding Merge, Insertion, and HeapSort!
        </p>
      </div>

      {/* Quick Actions */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)]">
        <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-medium block mb-2.5">
          Dataset Actions
        </span>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onShuffleRandom}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg bg-accent text-white text-xs font-semibold hover:brightness-110 active:scale-[0.98] transition-all"
          >
            <Dices className="h-3.5 w-3.5" />
            New Random
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg border border-line bg-subtle/60 hover:bg-subtle text-xs font-medium text-ink transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay
          </button>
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
          {SORT_PRESETS.map((preset) => {
            const active = preset.id === activePresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={cn(
                  "group text-left p-2.5 rounded-[var(--radius-control)] border transition-all",
                  active
                    ? "border-accent/45 bg-accent-soft/45"
                    : "border-line bg-canvas/55 hover:bg-subtle/70 hover:border-line-strong",
                )}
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
            );
          })}
        </div>
      </div>
    </aside>
  );
}
