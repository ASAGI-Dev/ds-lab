export type StepPhase =
  | "idle"
  | "traverse"
  | "compare"
  | "insert"
  | "delete"
  | "imbalance"
  | "rotate-ll"
  | "rotate-rr"
  | "rotate-lr"
  | "rotate-rl"
  | "promote"
  | "evict"
  | "swap"
  | "extract"
  | "found"
  | "not-found"
  | "complete";

export interface StepMetrics {
  comparisons: number;
  rotations: number;
  height: number;
  nodeCount: number;
  extra?: Readonly<Record<string, number>>;
}

export interface StepHighlights {
  activeIds?: readonly string[];
  pathIds?: readonly string[];
  pivotIds?: readonly string[];
  successIds?: readonly string[];
  dangerIds?: readonly string[];
}

export interface StepFrame<TState> {
  readonly index: number;
  readonly opIndex: number;
  readonly opLabel: string;
  readonly phase: StepPhase;
  readonly caption: string;
  readonly hint?: string;
  readonly state: TState;
  readonly highlights: StepHighlights;
  readonly metrics: StepMetrics;
}

export interface OperationMarker {
  readonly opIndex: number;
  readonly opLabel: string;
  readonly startFrame: number;
  readonly endFrame: number;
}

export const PLAYBACK_SPEEDS = [0.5, 1, 1.5, 2, 3] as const;
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

export interface LabModuleMeta {
  readonly id: string;
  readonly title: string;
  readonly shortTitle: string;
  readonly tagline: string;
  readonly status: "ready" | "planned";
  readonly badge?: string;
}

export function extractOperationMarkers<TState>(
  frames: readonly StepFrame<TState>[],
): OperationMarker[] {
  const markers: OperationMarker[] = [];
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    const last = markers[markers.length - 1];
    if (!last || last.opIndex !== frame.opIndex) {
      markers.push({
        opIndex: frame.opIndex,
        opLabel: frame.opLabel,
        startFrame: i,
        endFrame: i,
      });
    } else {
      markers[markers.length - 1] = {
        ...last,
        endFrame: i,
      };
    }
  }
  return markers;
}
