import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ListTree,
  PanelRight,
  PictureInPicture2,
  X,
} from "lucide-react";
import { soundEngine } from "../../core/audio/soundEngine";
import type { StepFrame, StepPhase } from "../../core/engine/types";
import type { TimelinePlayerApi } from "../../core/engine/useTimelinePlayer";
import { useI18n } from "../../core/i18n/useI18n";
import { cn } from "../../core/utils/cn";

const PHASE_DOT_COLOR: Record<StepPhase, string> = {
  idle: "bg-ink-muted",
  traverse: "bg-accent",
  compare: "bg-accent",
  insert: "bg-success",
  delete: "bg-danger",
  imbalance: "bg-warn",
  "rotate-ll": "bg-rotate",
  "rotate-rr": "bg-rotate",
  "rotate-lr": "bg-rotate",
  "rotate-rl": "bg-rotate",
  promote: "bg-rotate",
  evict: "bg-warn",
  swap: "bg-rotate",
  extract: "bg-warn",
  found: "bg-success",
  "not-found": "bg-danger",
  complete: "bg-ink-secondary",
};

interface ExecutionTranscriptProps<TState> {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly player: TimelinePlayerApi<TState>;
  /** When true, embeds directly into the page grid (no canvas overlap). */
  readonly docked?: boolean;
  /** Shows the Dock <-> Float toggle button when viewport is wide enough. */
  readonly canDock?: boolean;
  readonly onToggleDock?: () => void;
}

/**
 * Responsive live execution transcript.
 * Embeds cleanly as a 3rd column on wide PC monitors (1380px+) and
 * falls back to a floating slide-over drawer on narrower screens.
 */
export function ExecutionTranscript<TState>({
  open,
  onClose,
  player,
  docked = false,
  canDock = false,
  onToggleDock,
}: ExecutionTranscriptProps<TState>) {
  const { t } = useI18n();
  const activeItemRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    activeItemRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [open, player.currentIndex]);

  useEffect(() => {
    if (!open || docked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [docked, open, onClose]);

  const grouped: Array<{
    opIndex: number;
    opLabel: string;
    items: StepFrame<TState>[];
  }> = [];

  for (const frame of player.frames) {
    const last = grouped[grouped.length - 1];
    if (!last || last.opIndex !== frame.opIndex) {
      grouped.push({
        opIndex: frame.opIndex,
        opLabel: frame.opLabel,
        items: [frame],
      });
    } else {
      last.items.push(frame);
    }
  }

  const innerContent = (
    <>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-line bg-panel shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <ListTree className="h-4 w-4 text-accent shrink-0" />
            <div className="min-w-0">
              <h2 className="text-xs font-semibold text-ink leading-tight truncate">
                {t("transcript.title")}
              </h2>
              <p className="text-[10.5px] font-mono text-ink-muted truncate">
                {t("transcript.stepSummary", {
                  current: player.currentIndex + 1,
                  total: player.totalFrames,
                })}
              </p>
            </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {canDock && onToggleDock && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick(1.04);
                onToggleDock();
              }}
              title={docked ? t("transcript.float") : t("transcript.dock")}
              aria-label={docked ? t("transcript.float") : t("transcript.dock")}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
            >
              {docked ? (
                <PictureInPicture2 className="h-3.5 w-3.5" />
              ) : (
                <PanelRight className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick(0.92);
              onClose();
            }}
            aria-label="Close execution transcript"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Step Feed */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
        {grouped.map((group) => (
          <div key={group.opIndex} className="space-y-1">
            <div className="sticky top-0 z-10 flex items-center justify-between px-2 py-1 rounded-md bg-subtle/90 backdrop-blur-xs text-[10.5px] font-mono">
              <span className="font-semibold text-ink truncate">
                {group.opIndex === 0
                  ? t("transcript.initialState")
                  : `#${group.opIndex} · ${group.opLabel}`}
              </span>
              <span className="text-ink-muted shrink-0 ml-2">
                {group.items.length}{" "}
                {group.items.length === 1
                  ? t("transcript.stepSingular")
                  : t("transcript.stepPlural")}
              </span>
            </div>

            <div className="space-y-0.5">
              {group.items.map((frame) => {
                const isActive = frame.index === player.currentIndex;
                const isPast = frame.index < player.currentIndex;
                return (
                  <button
                    key={frame.index}
                    ref={isActive ? activeItemRef : undefined}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick(1.04);
                      player.seek(frame.index);
                    }}
                    className={cn(
                      "w-full text-left flex items-start gap-2 px-2.5 py-1.5 rounded-lg border transition-all text-[11.5px] leading-snug",
                      isActive
                        ? "bg-accent-soft border-accent/40 text-ink font-medium shadow-2xs"
                        : isPast
                          ? "border-transparent text-ink-secondary hover:bg-subtle/60 hover:text-ink"
                          : "border-transparent text-ink-muted hover:bg-subtle/60 hover:text-ink-secondary",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1.5 h-1.5 w-1.5 rounded-full shrink-0",
                        PHASE_DOT_COLOR[frame.phase],
                      )}
                    />
                    <span className="flex-1 min-w-0">{frame.caption}</span>
                    <span className="font-mono text-[10px] text-ink-muted tabular-nums shrink-0 mt-0.5">
                      {frame.index + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </>
  );

  // Embedded 3rd-column mode on wide desktop screens (zero overlap!)
  if (docked) {
    if (!open) return null;
    return (
      <motion.aside
        aria-label="Live execution transcript"
        initial={{ opacity: 0, x: 18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="sticky top-[72px] h-[calc(100dvh-5.75rem)] min-h-[460px] max-h-[760px] rounded-[var(--radius-panel)] border border-line bg-panel shadow-[var(--shadow-panel)] flex flex-col overflow-hidden"
      >
        {innerContent}
      </motion.aside>
    );
  }

  // Floating overlay mode (smaller viewports or user preference)
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          aria-label="Live execution transcript"
          initial={{ x: 360, opacity: 0.6 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 360, opacity: 0 }}
          transition={{ type: "spring", stiffness: 340, damping: 32 }}
          className="fixed top-16 right-3 bottom-3 z-40 w-[min(360px,calc(100vw-24px))] rounded-[var(--radius-panel)] border border-line-strong bg-panel/95 backdrop-blur-md shadow-[var(--shadow-panel)] flex flex-col overflow-hidden"
        >
          {innerContent}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
