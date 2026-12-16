import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { LabWorkspace } from "../../components/layout/LabWorkspace";
import { TimelinePlayer } from "../../components/player/TimelinePlayer";
import { soundEngine } from "../../core/audio/soundEngine";
import { useTimelinePlayer } from "../../core/engine/useTimelinePlayer";
import { cn } from "../../core/utils/cn";
import { runHeapOperations } from "./engine";
import { HeapCanvas } from "./HeapCanvas";
import { HeapControls } from "./HeapControls";
import { HeapUnderTheHoodPanel } from "./HeapUnderTheHoodPanel";
import {
  getLeftChildIndex,
  getParentIndex,
  getRightChildIndex,
  type HeapMode,
  type HeapOp,
  type HeapPreset,
} from "./types";

const INITIAL_HEAP_OPS: readonly HeapOp[] = [
  { type: "push", value: 24 },
  { type: "push", value: 12 },
  { type: "push", value: 35 },
  { type: "push", value: 8 },
  { type: "push", value: 19 },
];

export function BinaryHeapModule() {
  const [mode, setMode] = useState<HeapMode>("min");
  const [ops, setOps] = useState<readonly HeapOp[]>(INITIAL_HEAP_OPS);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");

  const frames = useMemo(() => runHeapOperations(mode, ops), [mode, ops]);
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

    const activeIdx = currentFrame.state.swapCue
      ? Math.min(
          currentFrame.state.swapCue.indexA,
          currentFrame.state.swapCue.indexB,
        )
      : 0;
    const depth = activeIdx > 0 ? Math.floor(Math.log2(activeIdx + 1)) : 0;
    soundEngine.playPhase(currentFrame.phase, depth);
  }, [currentFrame, frames, player.currentIndex]);

  const handleRunOp = useCallback((op: HeapOp) => {
    setSelectedItemId(null);
    setOps((prev) => {
      const next = [...prev, op];
      pendingActionRef.current = { kind: "play-from-op", opIndex: next.length };
      return next;
    });
  }, []);

  const handleRunPreset = useCallback((preset: HeapPreset) => {
    setSelectedItemId(null);
    if (preset.recommendedMode) {
      setMode(preset.recommendedMode);
    }
    pendingActionRef.current = { kind: "play-from-start" };
    setOps(preset.ops);
  }, []);

  const handleChangeMode = useCallback(
    (nextMode: HeapMode) => {
      if (nextMode === mode) return;
      soundEngine.playClick(nextMode === "min" ? 0.96 : 1.12);
      setSelectedItemId(null);
      setMode(nextMode);
      if (ops.length > 0) {
        pendingActionRef.current = { kind: "play-from-start" };
      }
    },
    [mode, ops.length],
  );

  const handleClear = useCallback(() => {
    soundEngine.playDelete();
    setSelectedItemId(null);
    pendingActionRef.current = { kind: "jump-end" };
    setOps([]);
  }, []);

  const handlePushRandom = useCallback(() => {
    const existing = new Set(currentFrame.state.items.map((i) => i.value));
    let candidate = Math.floor(Math.random() * 90) + 5;
    for (let attempt = 0; attempt < 80 && existing.has(candidate); attempt++) {
      candidate = Math.floor(Math.random() * 95) + 2;
    }
    handleRunOp({ type: "push", value: candidate });
  }, [currentFrame.state.items, handleRunOp]);

  const { items, extractedValues } = currentFrame.state;
  const selectedIndex = selectedItemId
    ? items.findIndex((item) => item.id === selectedItemId)
    : -1;
  const selectedItem = selectedIndex >= 0 ? items[selectedIndex] : null;

  const peekValue = items.length > 0 ? String(items[0].value) : "—";
  const swaps = currentFrame.metrics.extra?.swaps ?? 0;

  return (
    <LabWorkspace
      player={player}
      controls={
        <HeapControls
          mode={mode}
          onChangeMode={handleChangeMode}
          onRunOp={handleRunOp}
          onRunPreset={handleRunPreset}
          onClear={handleClear}
          onPushRandom={handlePushRandom}
          markers={player.markers}
          activeOpIndex={currentFrame.opIndex}
          onJumpToFrame={player.seek}
          inputValue={inputValue}
          onInputChange={setInputValue}
          currentSize={items.length}
          hasOps={ops.length > 0}
        />
      }
      stage={({ transcriptOpen, onToggleTranscript }) => (
        <>
        <div className="relative rounded-[var(--radius-panel)] border border-line bg-canvas shadow-[var(--shadow-panel)] overflow-hidden flex flex-col">
          {/* Live Telemetry HUD */}
          <div className="z-10 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-line bg-panel/75 backdrop-blur-xs">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-success" />
              <h1 className="text-xs font-semibold tracking-tight text-ink">
                {mode === "min"
                  ? "Min-Heap · Priority Queue"
                  : "Max-Heap · Priority Queue"}
              </h1>
              {extractedValues.length > 0 && (
                <span className="px-2 py-0.5 rounded bg-success-soft text-success font-mono text-[10px] font-semibold">
                  Out: {extractedValues.join(" → ")}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
              <HudStat label="Size" value={String(items.length)} />
              <HudStat label="Peek [0]" value={peekValue} tone="success" />
              <HudStat
                label="Comparisons"
                value={String(currentFrame.metrics.comparisons)}
              />
              <HudStat
                label="Swaps"
                value={String(swaps)}
                tone={swaps > 0 ? "rotate" : "default"}
              />
            </div>
          </div>

          {/* Dual Tree + Flat Array SVG Canvas */}
          <div className="relative flex-1">
            <HeapCanvas
              frame={currentFrame}
              selectedItemId={selectedItemId}
              onSelectItem={(id) => {
                if (id) soundEngine.playClick(1.05);
                setSelectedItemId(id);
              }}
            />

            {/* Floating Selected Node Index Math Inspector */}
            {selectedItem && (
              <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2.5 px-3 py-2 rounded-xl border border-line-strong bg-panel/95 backdrop-blur-md shadow-md">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="font-semibold text-ink">
                    heap[{selectedIndex}] = {selectedItem.value}
                  </span>
                  <span className="text-ink-muted">·</span>
                  <span className="text-ink-secondary">
                    parent:{" "}
                    {selectedIndex > 0
                      ? `[${getParentIndex(selectedIndex)}]`
                      : "root"}
                  </span>
                  <span className="text-ink-muted">·</span>
                  <span className="text-ink-secondary">
                    children: [{getLeftChildIndex(selectedIndex)}], [
                    {getRightChildIndex(selectedIndex)}]
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedItemId(null)}
                  aria-label="Close index inspector"
                  className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Legend */}
            <div className="pointer-events-none hidden sm:flex items-center gap-3 absolute bottom-3 right-3 px-2.5 py-1.5 rounded-lg border border-line/80 bg-panel/80 backdrop-blur-xs text-[10.5px] text-ink-muted">
              <Dot color="var(--state-success)" label="Push / Settled" />
              <Dot color="var(--state-rotate)" label="Sift Swap" />
              <Dot color="var(--state-danger)" label="Extract [0]" />
            </div>
          </div>
        </div>

        {/* Reusable Time-Travel Execution Player */}
        <TimelinePlayer
          player={player}
          transcriptOpen={transcriptOpen}
          onToggleTranscript={onToggleTranscript}
        />

        {/* Under the Hood: Flat Array Math & Why Heap != BST */}
        <HeapUnderTheHoodPanel
          frame={currentFrame}
          selectedItemId={selectedItemId}
          onSelectItem={setSelectedItemId}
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
  readonly tone?: "default" | "success" | "rotate";
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-ink-muted">{label}</span>
      <span
        className={cn(
          "font-semibold tabular-nums",
          tone === "success"
            ? "text-success"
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

export default BinaryHeapModule;
