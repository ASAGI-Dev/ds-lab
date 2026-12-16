import { useEffect, useState, type ReactNode } from "react";
import type { TimelinePlayerApi } from "../../core/engine/useTimelinePlayer";
import { cn } from "../../core/utils/cn";
import { ExecutionTranscript } from "../player/ExecutionTranscript";

const WIDE_QUERY = "(min-width: 1380px)";

function readIsWide(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(WIDE_QUERY).matches;
}

interface LabWorkspaceProps<TState> {
  readonly controls: ReactNode;
  readonly stage: (opts: {
    transcriptOpen: boolean;
    onToggleTranscript: () => void;
  }) => ReactNode;
  readonly player: TimelinePlayerApi<TState>;
}

/**
 * Responsive Studio Lab grid:
 * - Standard: 2 columns (Controls | Canvas + Player)
 * - Wide PC (>= 1380px) with docked Transcript open: 3 embedded columns (zero overlap!)
 * - Narrower screens or Float mode: keeps 2 columns + sleek slide-over Transcript
 */
export function LabWorkspace<TState>({
  controls,
  stage,
  player,
}: LabWorkspaceProps<TState>) {
  const [isWide, setIsWide] = useState(readIsWide);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [preferDocked, setPreferDocked] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia(WIDE_QUERY);
    const onChange = () => setIsWide(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const isDocked = isWide && preferDocked;

  return (
    <div
      className={cn(
        "flex-1 grid grid-cols-1 gap-4 items-start",
        isDocked && transcriptOpen
          ? "lg:grid-cols-[300px_minmax(0,1fr)_325px]"
          : "lg:grid-cols-[310px_minmax(0,1fr)]",
      )}
    >
      {controls}

      <div className="flex flex-col gap-3.5 min-w-0">
        {stage({
          transcriptOpen,
          onToggleTranscript: () => setTranscriptOpen((v) => !v),
        })}
      </div>

      <ExecutionTranscript
        open={transcriptOpen}
        onClose={() => setTranscriptOpen(false)}
        player={player}
        docked={isDocked}
        canDock={isWide}
        onToggleDock={() => setPreferDocked((v) => !v)}
      />
    </div>
  );
}
