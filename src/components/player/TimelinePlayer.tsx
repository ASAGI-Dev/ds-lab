import { useState } from "react";
import {
  ChevronFirst,
  ChevronLast,
  ListTree,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
import {
  PLAYBACK_SPEEDS,
  type PlaybackSpeed,
} from "../../core/engine/types";
import { soundEngine } from "../../core/audio/soundEngine";
import { useI18n } from "../../core/i18n/useI18n";
import type { TimelinePlayerApi } from "../../core/engine/useTimelinePlayer";
import { cn } from "../../core/utils/cn";
import { ExecutionTranscript } from "./ExecutionTranscript";
import { StepCaptionBar } from "./StepCaptionBar";

interface TimelinePlayerProps<TState> {
  readonly player: TimelinePlayerApi<TState>;
  readonly className?: string;
  /** Optional external transcript state (used by LabWorkspace for embedded 3-column docking). */
  readonly transcriptOpen?: boolean;
  readonly onToggleTranscript?: () => void;
}

export function TimelinePlayer<TState>({
  player,
  className,
  transcriptOpen: controlledOpen,
  onToggleTranscript,
}: TimelinePlayerProps<TState>) {
  const {
    currentIndex,
    currentFrame,
    totalFrames,
    isPlaying,
    speed,
    markers,
    canStepBack,
    canStepForward,
    togglePlay,
    stepBackward,
    stepForward,
    seek,
    jumpToPrevOp,
    jumpToNextOp,
    setSpeed,
  } = player;

  const { t } = useI18n();
  const [localTranscriptOpen, setLocalTranscriptOpen] = useState(false);
  const isExternallyManaged = typeof onToggleTranscript === "function";
  const transcriptOpen = isExternallyManaged
    ? Boolean(controlledOpen)
    : localTranscriptOpen;

  const handleToggleTranscript = () => {
    soundEngine.playClick(transcriptOpen ? 0.94 : 1.08);
    if (isExternallyManaged) {
      onToggleTranscript();
    } else {
      setLocalTranscriptOpen((v) => !v);
    }
  };

  const maxIndex = Math.max(0, totalFrames - 1);
  const progressPct = maxIndex > 0 ? (currentIndex / maxIndex) * 100 : 0;

  return (
    <>
    <section
      aria-label="Time-travel execution player"
      className={cn(
        "rounded-[var(--radius-panel)] border border-line bg-panel shadow-[var(--shadow-panel)] overflow-hidden",
        className,
      )}
    >
      <StepCaptionBar frame={currentFrame} />

      <div className="flex flex-col gap-3 px-3.5 py-3 sm:flex-row sm:items-center sm:gap-4">
        {/* Transport Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={jumpToPrevOp}
            disabled={!canStepBack}
            title={t("player.prevOp")}
            aria-label={t("player.prevOp")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <ChevronFirst className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={stepBackward}
            disabled={!canStepBack}
            title={t("player.stepBack")}
            aria-label={t("player.stepBack")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            disabled={totalFrames <= 1}
            title={isPlaying ? t("player.pause") : t("player.play")}
            aria-label={isPlaying ? t("player.pause") : t("player.play")}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-xl font-medium transition-all disabled:opacity-35 disabled:pointer-events-none",
              "bg-accent text-white hover:brightness-110 active:scale-95 shadow-sm",
            )}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current translate-x-[1px]" />
            )}
          </button>

          <button
            type="button"
            onClick={stepForward}
            disabled={!canStepForward}
            title={t("player.stepForward")}
            aria-label={t("player.stepForward")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <SkipForward className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={jumpToNextOp}
            disabled={!canStepForward}
            title={t("player.nextOp")}
            aria-label={t("player.nextOp")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <ChevronLast className="h-4 w-4" />
          </button>
        </div>

        {/* Scrubber + Operation Tick Marks */}
        <div className="flex flex-1 items-center gap-3 min-w-0">
          <div className="relative flex-1 flex items-center h-7">
            {/* Base track */}
            <div className="w-full h-1.5 rounded-full bg-subtle overflow-hidden pointer-events-none">
              <div
                className="h-full bg-accent rounded-full transition-[width] duration-100"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Operation boundary ticks */}
            {maxIndex > 0 && markers.length > 2 && (
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 pointer-events-none">
                {markers.slice(1).map((marker) => {
                  const pct = (marker.startFrame / maxIndex) * 100;
                  return (
                    <span
                      key={marker.opIndex}
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-2.5 w-[2px] rounded-full bg-line-strong/80"
                      style={{ left: `${pct}%` }}
                    />
                  );
                })}
              </div>
            )}

            <input
              type="range"
              min={0}
              max={maxIndex}
              value={currentIndex}
              disabled={totalFrames <= 1}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Timeline step scrubber"
              className={cn(
                "absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default",
              )}
            />

            {/* Visual thumb */}
            {totalFrames > 1 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full bg-panel border-2 border-accent shadow-sm transition-[left] duration-100"
                style={{ left: `${progressPct}%` }}
              />
            )}
          </div>

          <span className="font-mono text-xs text-ink-secondary tabular-nums shrink-0 min-w-[58px] text-right">
            {totalFrames > 0 ? `${currentIndex + 1} / ${totalFrames}` : "0 / 0"}
          </span>
        </div>

        {/* Speed Selector & Transcript Drawer Toggle */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <div
            className="flex items-center gap-0.5 rounded-lg bg-subtle p-0.5"
            role="group"
            aria-label="Playback speed"
          >
            {PLAYBACK_SPEEDS.map((option: PlaybackSpeed) => {
              const active = speed === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick(0.9 + option * 0.12);
                    setSpeed(option);
                  }}
                  className={cn(
                    "px-2 py-1 rounded-md font-mono text-[11px] font-medium transition-colors",
                    active
                      ? "bg-panel text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  {option}×
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleToggleTranscript}
            aria-pressed={transcriptOpen}
            title={t("player.toggleTranscript")}
            className={cn(
              "inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-medium transition-colors",
              transcriptOpen
                ? "bg-accent-soft border-accent/40 text-accent-ink"
                : "border-line bg-panel text-ink-secondary hover:text-ink hover:bg-subtle",
            )}
          >
            <ListTree className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{t("player.transcript")}</span>
          </button>
        </div>
      </div>
    </section>

    {!isExternallyManaged && (
      <ExecutionTranscript
        open={transcriptOpen}
        onClose={() => setLocalTranscriptOpen(false)}
        player={player}
      />
    )}
    </>
  );
}
