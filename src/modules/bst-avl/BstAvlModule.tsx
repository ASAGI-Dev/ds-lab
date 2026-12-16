import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, Trash2, X } from "lucide-react";
import { LabWorkspace } from "../../components/layout/LabWorkspace";
import { TimelinePlayer } from "../../components/player/TimelinePlayer";
import { soundEngine } from "../../core/audio/soundEngine";
import { useTimelinePlayer } from "../../core/engine/useTimelinePlayer";
import { cn } from "../../core/utils/cn";
import { runTreeOperations } from "./engine";
import { TreeCanvas } from "./TreeCanvas";
import { TreeControls } from "./TreeControls";
import type { TreeMode, TreeOp, TreePreset } from "./types";
import { WhyItMattersPanel } from "./WhyItMattersPanel";

const INITIAL_OPS: readonly TreeOp[] = [
  { type: "insert", value: 30 },
  { type: "insert", value: 15 },
  { type: "insert", value: 45 },
];

export function BstAvlModule() {
  const [mode, setMode] = useState<TreeMode>("avl");
  const [ops, setOps] = useState<readonly TreeOp[]>(INITIAL_OPS);
  const [showBalanceFactors, setShowBalanceFactors] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");

  // Compute complete deterministic timeline for the current mode & session ops
  const frames = useMemo(() => runTreeOperations(mode, ops), [mode, ops]);
  const player = useTimelinePlayer(frames);

  // Track pending auto-play start frame whenever ops or mode change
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

  const handleRunOp = useCallback(
    (op: TreeOp) => {
      setSelectedNodeId(null);
      setOps((prev) => {
        const next = [...prev, op];
        pendingActionRef.current = { kind: "play-from-op", opIndex: next.length };
        return next;
      });
    },
    [],
  );

  const handleRunPreset = useCallback((preset: TreePreset) => {
    setSelectedNodeId(null);
    if (preset.recommendedMode) {
      setMode(preset.recommendedMode);
      setShowBalanceFactors(preset.recommendedMode === "avl");
    }
    pendingActionRef.current = { kind: "play-from-start" };
    setOps(preset.ops);
  }, []);

  const handleChangeMode = useCallback(
    (nextMode: TreeMode) => {
      if (nextMode === mode) return;
      soundEngine.playClick(nextMode === "avl" ? 1.12 : 0.92);
      setSelectedNodeId(null);
      setMode(nextMode);
      if (nextMode === "avl") {
        setShowBalanceFactors(true);
      }
      if (ops.length > 0) {
        pendingActionRef.current = { kind: "play-from-start" };
      }
    },
    [mode, ops.length],
  );

  const handleClear = useCallback(() => {
    soundEngine.playDelete();
    setSelectedNodeId(null);
    pendingActionRef.current = { kind: "jump-end" };
    setOps([]);
  }, []);

  const currentFrame = player.currentFrame ?? frames[0];

  // Play subtle semantic audio cues whenever the user steps, scrubs, or plays to a new frame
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

  const handleInsertRandom = useCallback(() => {
    const existing = new Set(
      Object.values(currentFrame.state.nodes).map((n) => n.value),
    );
    let candidate = Math.floor(Math.random() * 95) + 5;
    for (let attempt = 0; attempt < 120 && existing.has(candidate); attempt++) {
      candidate = Math.floor(Math.random() * 99) + 1;
    }
    handleRunOp({ type: "insert", value: candidate });
  }, [currentFrame.state.nodes, handleRunOp]);

  const selectedNode =
    selectedNodeId && currentFrame.state.nodes[selectedNodeId]
      ? currentFrame.state.nodes[selectedNodeId]
      : null;

  const { height, nodeCount, comparisons, rotations } = currentFrame.metrics;
  const isSkewed = mode === "bst" && nodeCount >= 5 && height >= nodeCount - 1;

  return (
    <LabWorkspace
      player={player}
      controls={
        <TreeControls
          mode={mode}
          onChangeMode={handleChangeMode}
          onRunOp={handleRunOp}
          onRunPreset={handleRunPreset}
          onClear={handleClear}
          onInsertRandom={handleInsertRandom}
          showBalanceFactors={showBalanceFactors}
          onToggleBalanceFactors={() => setShowBalanceFactors((v) => !v)}
          markers={player.markers}
          activeOpIndex={currentFrame.opIndex}
          onJumpToFrame={player.seek}
          inputValue={inputValue}
          onInputChange={setInputValue}
          hasOps={ops.length > 0}
        />
      }
      stage={({ transcriptOpen, onToggleTranscript }) => (
        <>
        <div className="relative rounded-[var(--radius-panel)] border border-line bg-canvas shadow-[var(--shadow-panel)] overflow-hidden flex flex-col">
          {/* Top-left Live Engineering Telemetry HUD */}
          <div className="z-10 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-line bg-panel/75 backdrop-blur-xs">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  mode === "avl" ? "bg-success" : isSkewed ? "bg-danger" : "bg-accent",
                )}
              />
              <h1 className="text-xs font-semibold tracking-tight text-ink">
                {mode === "avl" ? "AVL Self-Balancing Tree" : "Binary Search Tree (Unbalanced)"}
              </h1>
              {isSkewed && (
                <span className="px-1.5 py-0.5 rounded bg-danger-soft text-danger font-mono text-[10px] font-semibold">
                  Skewed · O(n)
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
              <MetricPill label="Nodes" value={nodeCount} />
              <MetricPill
                label="Height"
                value={height}
                tone={isSkewed ? "danger" : "default"}
              />
              <MetricPill label="Comparisons" value={comparisons} />
              <MetricPill
                label="Rotations"
                value={rotations}
                tone={rotations > 0 ? "rotate" : "default"}
              />
            </div>
          </div>

          {/* Interactive SVG Canvas */}
          <div className="relative flex-1">
            <TreeCanvas
              frame={currentFrame}
              showBalanceFactors={showBalanceFactors}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => {
                if (id) soundEngine.playClick(1.05);
                setSelectedNodeId(id);
                if (id && currentFrame.state.nodes[id]) {
                  setInputValue(String(currentFrame.state.nodes[id].value));
                }
              }}
            />

            {/* Floating Selected Node Inspector */}
            {selectedNode && (
              <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2.5 px-3 py-2 rounded-xl border border-line-strong bg-panel/95 backdrop-blur-md shadow-md">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="font-semibold text-ink">
                    Node {selectedNode.value}
                  </span>
                  <span className="text-ink-muted">·</span>
                  <span className="text-ink-secondary">
                    h={selectedNode.height}
                  </span>
                  <span className="text-ink-muted">·</span>
                  <span
                    className={cn(
                      Math.abs(selectedNode.balanceFactor) > 1
                        ? "text-danger font-semibold"
                        : "text-ink-secondary",
                    )}
                  >
                    BF=
                    {selectedNode.balanceFactor > 0
                      ? `+${selectedNode.balanceFactor}`
                      : selectedNode.balanceFactor}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleRunOp({ type: "search", value: selectedNode.value })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-subtle hover:bg-accent-soft hover:text-accent text-[11px] font-medium transition-colors"
                  >
                    <Search className="h-3 w-3" />
                    Search
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleRunOp({ type: "delete", value: selectedNode.value })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-subtle hover:bg-danger-soft hover:text-danger text-[11px] font-medium transition-colors"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(null)}
                    aria-label="Close node inspector"
                    className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Subtle Color Legend (bottom-right) */}
            <div className="pointer-events-none hidden sm:flex items-center gap-3 absolute bottom-3 right-3 px-2.5 py-1.5 rounded-lg border border-line/80 bg-panel/80 backdrop-blur-xs text-[10.5px] text-ink-muted">
              <LegendDot color="var(--accent)" label="Traverse" />
              <LegendDot color="var(--state-success)" label="Insert / Found" />
              <LegendDot color="var(--state-rotate)" label="Rotate" />
              <LegendDot color="var(--state-danger)" label="Imbalance / Delete" />
            </div>
          </div>
        </div>

        {/* Reusable Time-Travel Execution Player */}
        <TimelinePlayer
          player={player}
          transcriptOpen={transcriptOpen}
          onToggleTranscript={onToggleTranscript}
        />

        {/* Interactive Beginner Mental Model, Live JS Object & Scale Simulator */}
        <WhyItMattersPanel
          frame={currentFrame}
          selectedNodeId={selectedNodeId}
          onSelectNode={(id) => {
            setSelectedNodeId(id);
            if (id && currentFrame.state.nodes[id]) {
              setInputValue(String(currentFrame.state.nodes[id].value));
            }
          }}
        />
        </>
      )}
    />
  );
}

function MetricPill({
  label,
  value,
  tone = "default",
}: {
  readonly label: string;
  readonly value: number;
  readonly tone?: "default" | "danger" | "rotate";
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-ink-muted">{label}</span>
      <span
        className={cn(
          "font-semibold tabular-nums",
          tone === "danger"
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

function LegendDot({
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
