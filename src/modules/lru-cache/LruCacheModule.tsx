import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { LabWorkspace } from "../../components/layout/LabWorkspace";
import { TimelinePlayer } from "../../components/player/TimelinePlayer";
import { soundEngine } from "../../core/audio/soundEngine";
import { useTimelinePlayer } from "../../core/engine/useTimelinePlayer";
import { cn } from "../../core/utils/cn";
import { runLruOperations } from "./engine";
import { LruCanvas } from "./LruCanvas";
import { LruControls } from "./LruControls";
import { LruUnderTheHoodPanel } from "./LruUnderTheHoodPanel";
import type { LruOp, LruPreset } from "./types";

const INITIAL_LRU_OPS: readonly LruOp[] = [
  { type: "put", key: "A", value: "10" },
  { type: "put", key: "B", value: "20" },
  { type: "put", key: "C", value: "30" },
];

const SAMPLE_KEYS = ["A", "B", "C", "D", "E", "F", "G", "H", "X", "Y"];

export function LruCacheModule() {
  const [capacity, setCapacity] = useState(4);
  const [ops, setOps] = useState<readonly LruOp[]>(INITIAL_LRU_OPS);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState("");
  const [valueInput, setValueInput] = useState("");

  const frames = useMemo(
    () => runLruOperations(capacity, ops),
    [capacity, ops],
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

    soundEngine.playPhase(currentFrame.phase, 1);
  }, [currentFrame, frames, player.currentIndex]);

  const handleRunOp = useCallback((op: LruOp) => {
    setSelectedNodeId(null);
    setOps((prev) => {
      const next = [...prev, op];
      pendingActionRef.current = { kind: "play-from-op", opIndex: next.length };
      return next;
    });
  }, []);

  const handleRunPreset = useCallback((preset: LruPreset) => {
    setSelectedNodeId(null);
    setCapacity(preset.capacity);
    pendingActionRef.current = { kind: "play-from-start" };
    setOps(preset.ops);
  }, []);

  const handleChangeCapacity = useCallback(
    (nextCap: number) => {
      if (nextCap === capacity) return;
      soundEngine.playClick(1.06);
      setSelectedNodeId(null);
      setCapacity(nextCap);
      if (ops.length > 0) {
        pendingActionRef.current = { kind: "play-from-start" };
      }
    },
    [capacity, ops.length],
  );

  const handleClear = useCallback(() => {
    soundEngine.playDelete();
    setSelectedNodeId(null);
    pendingActionRef.current = { kind: "jump-end" };
    setOps([]);
  }, []);

  const handleQuickPutRandom = useCallback(() => {
    const existingKeys = new Set(currentFrame.state.mapKeys);
    const unused = SAMPLE_KEYS.find((k) => !existingKeys.has(k));
    const key =
      unused ?? `k${Math.floor(Math.random() * 89) + 10}`;
    const value = String(Math.floor(Math.random() * 90) + 10);
    handleRunOp({ type: "put", key, value });
  }, [currentFrame.state.mapKeys, handleRunOp]);

  const selectedNode =
    selectedNodeId && currentFrame.state.nodes[selectedNodeId]
      ? currentFrame.state.nodes[selectedNodeId]
      : null;

  const hits = currentFrame.metrics.extra?.hits ?? 0;
  const misses = currentFrame.metrics.extra?.misses ?? 0;
  const evictions = currentFrame.metrics.extra?.evictions ?? 0;
  const totalReads = hits + misses;
  const hitRate = totalReads > 0 ? Math.round((hits / totalReads) * 100) : 0;
  const isFull = currentFrame.state.order.length >= currentFrame.state.capacity;

  return (
    <LabWorkspace
      player={player}
      controls={
        <LruControls
          capacity={capacity}
          onChangeCapacity={handleChangeCapacity}
          onRunOp={handleRunOp}
          onRunPreset={handleRunPreset}
          onClear={handleClear}
          onQuickPutRandom={handleQuickPutRandom}
          markers={player.markers}
          activeOpIndex={currentFrame.opIndex}
          onJumpToFrame={player.seek}
          keyInput={keyInput}
          valueInput={valueInput}
          onKeyChange={setKeyInput}
          onValueChange={setValueInput}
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
                  isFull ? "bg-warn" : "bg-success",
                )}
              />
              <h1 className="text-xs font-semibold tracking-tight text-ink">
                LRU Cache · HashMap + Doubly Linked List
              </h1>
              {isFull && (
                <span className="px-1.5 py-0.5 rounded bg-warn-soft text-warn font-mono text-[10px] font-semibold">
                  Full · Next put evicts TAIL
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
              <HudStat
                label="Size"
                value={`${currentFrame.state.order.length}/${currentFrame.state.capacity}`}
                tone={isFull ? "warn" : "default"}
              />
              <HudStat label="Hits" value={String(hits)} tone="success" />
              <HudStat label="Misses" value={String(misses)} />
              <HudStat
                label="Hit Rate"
                value={totalReads > 0 ? `${hitRate}%` : "—"}
              />
              <HudStat
                label="Evictions"
                value={String(evictions)}
                tone={evictions > 0 ? "danger" : "default"}
              />
            </div>
          </div>

          {/* Interactive SVG Canvas */}
          <div className="relative flex-1">
            <LruCanvas
              frame={currentFrame}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => {
                if (id) soundEngine.playClick(1.05);
                setSelectedNodeId(id);
                if (id && currentFrame.state.nodes[id]) {
                  setKeyInput(currentFrame.state.nodes[id].key);
                }
              }}
            />

            {/* Floating Selected Node Inspector */}
            {selectedNode && (
              <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2.5 px-3 py-2 rounded-xl border border-line-strong bg-panel/95 backdrop-blur-md shadow-md">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="font-semibold text-ink">
                    &quot;{selectedNode.key}&quot; = {selectedNode.value}
                  </span>
                  <span className="text-ink-muted">·</span>
                  <span className="text-ink-secondary">{selectedNode.addr}</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleRunOp({ type: "get", key: selectedNode.key })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-subtle hover:bg-accent-soft hover:text-accent text-[11px] font-medium transition-colors"
                  >
                    <Search className="h-3 w-3" />
                    get(&quot;{selectedNode.key}&quot;) · Promote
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

            {/* Legend */}
            <div className="pointer-events-none hidden sm:flex items-center gap-3 absolute bottom-3 right-3 px-2.5 py-1.5 rounded-lg border border-line/80 bg-panel/80 backdrop-blur-xs text-[10.5px] text-ink-muted">
              <Dot color="var(--accent)" label="O(1) Lookup" />
              <Dot color="var(--state-rotate)" label="Promote → HEAD" />
              <Dot color="var(--state-success)" label="Insert / Hit" />
              <Dot color="var(--state-danger)" label="Evict TAIL" />
            </div>
          </div>
        </div>

        {/* Reusable Time-Travel Execution Player */}
        <TimelinePlayer
          player={player}
          transcriptOpen={transcriptOpen}
          onToggleTranscript={onToggleTranscript}
        />

        {/* Under the Hood & Why Two Structures */}
        <LruUnderTheHoodPanel
          frame={currentFrame}
          selectedNodeId={selectedNodeId}
          onSelectNode={(id) => {
            setSelectedNodeId(id);
            if (id && currentFrame.state.nodes[id]) {
              setKeyInput(currentFrame.state.nodes[id].key);
            }
          }}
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
  readonly tone?: "default" | "success" | "warn" | "danger";
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-ink-muted">{label}</span>
      <span
        className={cn(
          "font-semibold tabular-nums",
          tone === "success"
            ? "text-success"
            : tone === "warn"
              ? "text-warn"
              : tone === "danger"
                ? "text-danger"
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

export default LruCacheModule;
