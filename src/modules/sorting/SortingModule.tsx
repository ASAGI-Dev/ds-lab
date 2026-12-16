import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LabWorkspace } from "../../components/layout/LabWorkspace";
import { TimelinePlayer } from "../../components/player/TimelinePlayer";
import { soundEngine } from "../../core/audio/soundEngine";
import { useTimelinePlayer } from "../../core/engine/useTimelinePlayer";
import { cn } from "../../core/utils/cn";
import { runSortAlgorithm } from "./algorithms";
import { SORT_PRESETS } from "./presets";
import { SortingCanvas } from "./SortingCanvas";
import { SortingControls } from "./SortingControls";
import { SortingUnderTheHoodPanel } from "./SortingUnderTheHoodPanel";
import {
  SORT_ALGORITHMS,
  type SortAlgorithmId,
  type SortPreset,
} from "./types";

function makeRandomValues(count = 10): number[] {
  const pool = new Set<number>();
  while (pool.size < count) {
    pool.add(Math.floor(Math.random() * 82) + 12);
  }
  return [...pool];
}

export function SortingModule() {
  const [algorithm, setAlgorithm] = useState<SortAlgorithmId>("quicksort");
  const [values, setValues] = useState<readonly number[]>(SORT_PRESETS[0].values);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    SORT_PRESETS[0].id,
  );

  const frames = useMemo(
    () => runSortAlgorithm(algorithm, values),
    [algorithm, values],
  );
  const player = useTimelinePlayer(frames);

  const pendingPlayRef = useRef(false);
  const skipInitialAudioRef = useRef(true);

  useEffect(() => {
    if (!pendingPlayRef.current) return;
    pendingPlayRef.current = false;
    skipInitialAudioRef.current = false;
    player.jumpAndPlay(0);
  }, [frames, player]);

  const currentFrame = player.currentFrame ?? frames[0];

  // Musical pitch-mapped audio + Option B Ascending Victory Chime on complete!
  const lastAudioRef = useRef<{ framesRef: typeof frames; idx: number } | null>(
    null,
  );
  useEffect(() => {
    const prev = lastAudioRef.current;
    lastAudioRef.current = { framesRef: frames, idx: player.currentIndex };
    if (!prev) return;
    if (prev.framesRef === frames && prev.idx === player.currentIndex) return;
    if (skipInitialAudioRef.current) {
      skipInitialAudioRef.current = false;
      return;
    }

    if (currentFrame.phase === "complete") {
      soundEngine.playVictoryWave(currentFrame.state.bars.length);
      return;
    }

    const { bars, scanIndex, pivotIndex } = currentFrame.state;
    const focusIdx = scanIndex ?? pivotIndex ?? 0;
    const val = bars[focusIdx]?.value ?? 50;
    const pitchLevel = Math.min(7, Math.max(0, Math.floor((val / 100) * 8)));
    soundEngine.playPhase(currentFrame.phase, pitchLevel);
  }, [currentFrame, frames, player.currentIndex]);

  const handleChangeAlgorithm = useCallback(
    (next: SortAlgorithmId) => {
      if (next === algorithm) return;
      soundEngine.playClick(1.08);
      setAlgorithm(next);
      pendingPlayRef.current = true;
    },
    [algorithm],
  );

  const handleSelectPreset = useCallback((preset: SortPreset) => {
    soundEngine.playClick(1.06);
    setActivePresetId(preset.id);
    pendingPlayRef.current = true;
    setValues(preset.values);
  }, []);

  const handleShuffleRandom = useCallback(() => {
    soundEngine.playClick(1.1);
    setActivePresetId(null);
    pendingPlayRef.current = true;
    setValues(makeRandomValues(10));
  }, []);

  const handleReplay = useCallback(() => {
    soundEngine.playClick(1.08);
    skipInitialAudioRef.current = false;
    player.jumpAndPlay(0);
  }, [player]);

  const activeMeta =
    SORT_ALGORITHMS.find((a) => a.id === algorithm) ?? SORT_ALGORITHMS[0];
  const swaps = currentFrame.metrics.extra?.swaps ?? 0;
  const lockedCount = currentFrame.state.lockedIndices.length;

  return (
    <LabWorkspace
      player={player}
      controls={
        <SortingControls
          algorithm={algorithm}
          onChangeAlgorithm={handleChangeAlgorithm}
          activePresetId={activePresetId}
          onSelectPreset={handleSelectPreset}
          onShuffleRandom={handleShuffleRandom}
          onReplay={handleReplay}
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
                  Sorting Lab · {activeMeta.subtitle}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                <Stat
                  label="Locked"
                  value={`${lockedCount}/${currentFrame.state.bars.length}`}
                  tone={
                    lockedCount === currentFrame.state.bars.length
                      ? "success"
                      : "default"
                  }
                />
                <Stat
                  label="Comparisons"
                  value={String(currentFrame.metrics.comparisons)}
                />
                <Stat
                  label={algorithm === "mergesort" ? "Placements" : "Swaps"}
                  value={String(swaps)}
                  tone={swaps > 0 ? "rotate" : "default"}
                />
              </div>
            </div>

            {/* Animated Bars Canvas */}
            <div className="relative flex-1">
              <SortingCanvas frame={currentFrame} />

              <div className="pointer-events-none hidden sm:flex items-center gap-3 absolute bottom-3 right-3 px-2.5 py-1.5 rounded-lg border border-line/80 bg-panel/80 backdrop-blur-xs text-[10.5px] text-ink-muted">
                <Legend
                  color="var(--state-warn)"
                  label={
                    algorithm === "insertionsort"
                      ? "Active Key"
                      : algorithm === "heapsort"
                        ? "Heap Max [0]"
                        : "Pivot (P)"
                  }
                />
                <Legend color="var(--accent)" label="Compare" />
                <Legend color="var(--state-rotate)" label="Swap / Move" />
                <Legend color="var(--state-success)" label="Sorted" />
              </div>
            </div>
          </div>

          <TimelinePlayer
            player={player}
            transcriptOpen={transcriptOpen}
            onToggleTranscript={onToggleTranscript}
          />

          <SortingUnderTheHoodPanel frame={currentFrame} />
        </>
      )}
    />
  );
}

function Stat({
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

function Legend({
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

export default SortingModule;
