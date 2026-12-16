import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { LabWorkspace } from "../../components/layout/LabWorkspace";
import { TimelinePlayer } from "../../components/player/TimelinePlayer";
import { soundEngine } from "../../core/audio/soundEngine";
import { useTimelinePlayer } from "../../core/engine/useTimelinePlayer";
import { cn } from "../../core/utils/cn";
import { runUnionFindOperations } from "./engine";
import {
  UF_NODE_COUNT,
  type UfMode,
  type UfOp,
  type UfPreset,
} from "./types";
import { UnionFindCanvas } from "./UnionFindCanvas";
import { UnionFindControls } from "./UnionFindControls";
import { UnionFindUnderTheHoodPanel } from "./UnionFindUnderTheHoodPanel";

const INITIAL_UF_OPS: readonly UfOp[] = [
  { type: "union", a: 0, b: 1 },
  { type: "union", a: 2, b: 3 },
  { type: "union", a: 0, b: 2 },
  { type: "union", a: 4, b: 5 },
];

export function UnionFindModule() {
  const [mode, setMode] = useState<UfMode>("optimized");
  const [ops, setOps] = useState<readonly UfOp[]>(INITIAL_UF_OPS);
  const [nodeA, setNodeA] = useState(3);
  const [nodeB, setNodeB] = useState(4);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const frames = useMemo(
    () => runUnionFindOperations(mode, ops, UF_NODE_COUNT),
    [mode, ops],
  );
  const player = useTimelinePlayer(frames);

  const pendingActionRef = useRef<
    | { kind: "play-from-op"; opIndex: number }
    | { kind: "play-from-start" }
    | { kind: "jump-end" }
    | null
  >({ kind: "jump-end" });

  const skipInitialAudioRef = useRef(true);

  useEffect(() => {
    const action = pendingActionRef.current;
    if (!action) return;
    pendingActionRef.current = null;

    if (action.kind === "jump-end") {
      skipInitialAudioRef.current = true;
      player.jumpToEnd();
    } else if (action.kind === "play-from-start") {
      skipInitialAudioRef.current = false;
      player.jumpAndPlay(0);
    } else if (action.kind === "play-from-op") {
      skipInitialAudioRef.current = false;
      const startIdx = frames.findIndex((f) => f.opIndex === action.opIndex);
      player.jumpAndPlay(startIdx >= 0 ? startIdx : 0);
    }
  }, [frames, player]);

  const currentFrame = player.currentFrame ?? frames[0];

  const lastAudioFrameRef = useRef<{ framesRef: typeof frames; index: number } | null>(
    null,
  );
  useEffect(() => {
    const prev = lastAudioFrameRef.current;
    lastAudioFrameRef.current = { framesRef: frames, index: player.currentIndex };

    if (!prev) return;
    if (prev.framesRef === frames && prev.index === player.currentIndex) return;
    if (skipInitialAudioRef.current) {
      skipInitialAudioRef.current = false;
      return;
    }

    const depth = Math.max(0, (currentFrame.highlights.pathIds?.length ?? 1) - 1);
    soundEngine.playPhase(currentFrame.phase, depth);
  }, [currentFrame, frames, player.currentIndex]);

  const handleRunOp = useCallback((op: UfOp) => {
    setSelectedIndex(null);
    setOps((prev) => {
      const next = [...prev, op];
      pendingActionRef.current = { kind: "play-from-op", opIndex: next.length };
      return next;
    });
  }, []);

  const handleRunPreset = useCallback((preset: UfPreset) => {
    setSelectedIndex(null);
    if (preset.recommendedMode) {
      setMode(preset.recommendedMode);
    }
    pendingActionRef.current = { kind: "play-from-start" };
    setOps(preset.ops);
  }, []);

  const handleChangeMode = useCallback(
    (nextMode: UfMode) => {
      if (nextMode === mode) return;
      soundEngine.playClick(nextMode === "optimized" ? 1.12 : 0.92);
      setSelectedIndex(null);
      setMode(nextMode);
      if (ops.length > 0) {
        pendingActionRef.current = { kind: "play-from-start" };
      }
    },
    [mode, ops.length],
  );

  const handleClear = useCallback(() => {
    soundEngine.playDelete();
    setSelectedIndex(null);
    pendingActionRef.current = { kind: "jump-end" };
    setOps([]);
  }, []);

  const handleRandomUnion = useCallback(() => {
    const { groupRoot, size } = currentFrame.state;
    // Prefer merging two nodes from different islands if more than 1 island remains
    const candidates: Array<[number, number]> = [];
    for (let a = 0; a < size; a++) {
      for (let b = a + 1; b < size; b++) {
        if (groupRoot[a] !== groupRoot[b]) {
          candidates.push([a, b]);
        }
      }
    }
    if (candidates.length > 0) {
      const [a, b] = candidates[Math.floor(Math.random() * candidates.length)];
      setNodeA(a);
      setNodeB(b);
      handleRunOp({ type: "union", a, b });
    } else {
      const x = Math.floor(Math.random() * size);
      setNodeA(x);
      handleRunOp({ type: "find", x });
    }
  }, [currentFrame.state, handleRunOp]);

  const { componentCount, parent, groupRoot } = currentFrame.state;
  const compressions = currentFrame.metrics.extra?.compressions ?? 0;
  const maxDepth = currentFrame.metrics.height;

  return (
    <LabWorkspace
      player={player}
      controls={
        <UnionFindControls
          mode={mode}
          onChangeMode={handleChangeMode}
          nodeA={nodeA}
          nodeB={nodeB}
          onChangeNodeA={setNodeA}
          onChangeNodeB={setNodeB}
          onRunOp={handleRunOp}
          onRunPreset={handleRunPreset}
          onClear={handleClear}
          onRandomUnion={handleRandomUnion}
          markers={player.markers}
          activeOpIndex={currentFrame.opIndex}
          onJumpToFrame={player.seek}
          hasOps={ops.length > 0}
        />
      }
      stage={({ transcriptOpen, onToggleTranscript }) => (
        <>
        <div className="relative rounded-[var(--radius-panel)] border border-line bg-canvas shadow-[var(--shadow-panel)] overflow-hidden flex flex-col">
          {/* Live Telemetry HUD */}
          <div className="z-10 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-line bg-panel/75 backdrop-blur-xs">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  mode === "optimized"
                    ? "bg-success"
                    : maxDepth >= 4
                      ? "bg-danger"
                      : "bg-accent",
                )}
              />
              <h1 className="text-xs font-semibold tracking-tight text-ink">
                Union-Find ·{" "}
                {mode === "optimized"
                  ? "Rank + Path Compression"
                  : "Naive (Uncompressed)"}
              </h1>
              {mode === "naive" && maxDepth >= 4 && (
                <span className="px-1.5 py-0.5 rounded bg-danger-soft text-danger font-mono text-[10px] font-semibold">
                  Tall Chain · Depth {maxDepth}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
              <HudStat label="Islands" value={String(componentCount)} tone="accent" />
              <HudStat
                label="Max Depth"
                value={String(maxDepth)}
                tone={mode === "naive" && maxDepth >= 4 ? "danger" : "default"}
              />
              <HudStat
                label="Find Hops"
                value={String(currentFrame.metrics.comparisons)}
              />
              <HudStat
                label="Compressions"
                value={String(compressions)}
                tone={compressions > 0 ? "rotate" : "default"}
              />
            </div>
          </div>

          {/* Forest + parent[]/rank[] Canvas */}
          <div className="relative flex-1">
            <UnionFindCanvas
              frame={currentFrame}
              selectedIndex={selectedIndex}
              onSelectIndex={(idx) => {
                if (idx !== null) {
                  soundEngine.playClick(1.05);
                  setNodeA(idx);
                }
                setSelectedIndex(idx);
              }}
            />

            {/* Floating Selected Node Inspector */}
            {selectedIndex !== null && (
              <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2.5 px-3 py-2 rounded-xl border border-line-strong bg-panel/95 backdrop-blur-md shadow-md">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="font-semibold text-ink">
                    Node {selectedIndex}
                  </span>
                  <span className="text-ink-muted">·</span>
                  <span className="text-ink-secondary">
                    parent={parent[selectedIndex]}
                  </span>
                  <span className="text-ink-muted">·</span>
                  <span className="text-ink-secondary">
                    root={groupRoot[selectedIndex]}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleRunOp({ type: "find", x: selectedIndex })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-subtle hover:bg-accent-soft hover:text-accent text-[11px] font-medium transition-colors"
                  >
                    <Search className="h-3 w-3" />
                    find({selectedIndex})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(null)}
                    aria-label="Close node inspector"
                    className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Legend */}
            <div className="pointer-events-none hidden sm:flex items-center gap-3 absolute bottom-3 right-3 px-2.5 py-1.5 rounded-lg border border-line/80 bg-panel/80 backdrop-blur-xs text-[10.5px] text-ink-muted">
              <Dot color="var(--accent)" label="Traverse Up" />
              <Dot color="var(--state-rotate)" label="Path Compress" />
              <Dot color="var(--state-success)" label="Root / Connected" />
            </div>
          </div>
        </div>

        {/* Reusable Time-Travel Execution Player */}
        <TimelinePlayer
          player={player}
          transcriptOpen={transcriptOpen}
          onToggleTranscript={onToggleTranscript}
        />

        {/* Under the Hood: parent[] & rank[] + Why Almost O(1) */}
        <UnionFindUnderTheHoodPanel
          frame={currentFrame}
          selectedIndex={selectedIndex}
          onSelectIndex={setSelectedIndex}
        />
        </>
      )}
    />
  );
}

function HudStat({
  label,
  value,
  tone = "default",
}: {
  readonly label: string;
  readonly value: string;
  readonly tone?: "default" | "accent" | "danger" | "rotate";
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-ink-muted">{label}</span>
      <span
        className={cn(
          "font-semibold tabular-nums",
          tone === "accent"
            ? "text-accent"
            : tone === "danger"
              ? "text-danger"
              : tone === "rotate"
                ? "text-rotate"
                : "text-ink",
        )}
      >
        {value}
      </span>
    </div>
  );
}

function Dot({
  color,
  label,
}: {
  readonly color: string;
  readonly label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span>{label}</span>
    </span>
  );
}

export default UnionFindModule;
