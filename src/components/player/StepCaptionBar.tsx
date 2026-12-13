import type { StepFrame, StepPhase } from "../../core/engine/types";
import { cn } from "../../core/utils/cn";

interface PhaseStyle {
  readonly label: string;
  readonly toneClass: string;
}

const PHASE_META: Record<StepPhase, PhaseStyle> = {
  idle: {
    label: "Ready",
    toneClass: "bg-subtle text-ink-secondary border-line",
  },
  traverse: {
    label: "Traverse",
    toneClass: "bg-accent-soft text-accent-ink border-accent/25",
  },
  compare: {
    label: "Compare",
    toneClass: "bg-accent-soft text-accent-ink border-accent/25",
  },
  insert: {
    label: "Insert",
    toneClass: "bg-success-soft text-success border-success/30",
  },
  delete: {
    label: "Delete",
    toneClass: "bg-danger-soft text-danger border-danger/30",
  },
  imbalance: {
    label: "Imbalance",
    toneClass: "bg-warn-soft text-warn border-warn/35",
  },
  "rotate-ll": {
    label: "LL · Right Rotate",
    toneClass: "bg-rotate-soft text-rotate border-rotate/35",
  },
  "rotate-rr": {
    label: "RR · Left Rotate",
    toneClass: "bg-rotate-soft text-rotate border-rotate/35",
  },
  "rotate-lr": {
    label: "LR · Double Rotate",
    toneClass: "bg-rotate-soft text-rotate border-rotate/35",
  },
  "rotate-rl": {
    label: "RL · Double Rotate",
    toneClass: "bg-rotate-soft text-rotate border-rotate/35",
  },
  promote: {
    label: "Promote MRU",
    toneClass: "bg-rotate-soft text-rotate border-rotate/35",
  },
  evict: {
    label: "Evict LRU",
    toneClass: "bg-warn-soft text-warn border-warn/35",
  },
  swap: {
    label: "Sift Swap",
    toneClass: "bg-rotate-soft text-rotate border-rotate/35",
  },
  extract: {
    label: "Extract Root",
    toneClass: "bg-warn-soft text-warn border-warn/35",
  },
  found: {
    label: "Found",
    toneClass: "bg-success-soft text-success border-success/30",
  },
  "not-found": {
    label: "Not Found",
    toneClass: "bg-danger-soft text-danger border-danger/30",
  },
  complete: {
    label: "Done",
    toneClass: "bg-subtle text-ink border-line-strong",
  },
};

interface StepCaptionBarProps<TState> {
  readonly frame: StepFrame<TState> | null;
  readonly className?: string;
}

export function StepCaptionBar<TState>({
  frame,
  className,
}: StepCaptionBarProps<TState>) {
  const phase: StepPhase = frame?.phase ?? "idle";
  const meta = PHASE_META[phase];

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2.5 px-3.5 py-2.5 border-b border-line bg-panel/75",
        className,
      )}
    >
      <span
        className={cn(
          "inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-mono font-semibold uppercase tracking-wide shrink-0",
          meta.toneClass,
        )}
      >
        {meta.label}
      </span>

      <p className="text-sm text-ink font-medium leading-snug min-w-0 flex-1 truncate sm:whitespace-normal">
        {frame?.caption ?? "Insert a value or pick a preset workload to begin."}
      </p>

      {frame && frame.opIndex > 0 && (
        <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-subtle text-[11px] font-mono text-ink-secondary shrink-0">
          <span className="text-ink-muted">#{frame.opIndex}</span>
          <span>{frame.opLabel}</span>
        </span>
      )}
    </div>
  );
}
