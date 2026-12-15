import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Swords } from "lucide-react";
import { TimelinePlayer } from "../../components/player/TimelinePlayer";
import { soundEngine } from "../../core/audio/soundEngine";
import { useTimelinePlayer } from "../../core/engine/useTimelinePlayer";
import { cn } from "../../core/utils/cn";
import { runTreeOperations } from "../bst-avl/engine";
import { TreeCanvas } from "../bst-avl/TreeCanvas";
import { runLruOperations } from "../lru-cache/engine";
import { LruCanvas } from "../lru-cache/LruCanvas";
import { EChartBox, type ChartThemeTokens } from "./EChartBox";
import { runFifoOperations } from "./fifoEngine";
import {
  CACHE_RACE_WORKLOADS,
  TREE_RACE_WORKLOADS,
  type RaceMatchupId,
} from "./presets";
import { pairRaceTimelines } from "./raceSync";

function computeHitRate(hits: number, misses: number): number {
  const total = hits + misses;
  return total > 0 ? Math.round((hits / total) * 100) : 0;
}

export function VisualRaceArena() {
  const [matchup, setMatchup] = useState<RaceMatchupId>("bst-vs-avl");
  const [treeWorkloadId, setTreeWorkloadId] = useState(TREE_RACE_WORKLOADS[0].id);
  const [cacheWorkloadId, setCacheWorkloadId] = useState(
    CACHE_RACE_WORKLOADS[0].id,
  );

  const activeTreeWorkload =
    TREE_RACE_WORKLOADS.find((w) => w.id === treeWorkloadId) ??
    TREE_RACE_WORKLOADS[0];
  const activeCacheWorkload =
    CACHE_RACE_WORKLOADS.find((w) => w.id === cacheWorkloadId) ??
    CACHE_RACE_WORKLOADS[0];

  // Build paired timelines for the active matchup
  const treePaired = useMemo(() => {
    const left = runTreeOperations("bst", activeTreeWorkload.ops);
    const right = runTreeOperations("avl", activeTreeWorkload.ops);
    return pairRaceTimelines(left, right);
  }, [activeTreeWorkload]);

  const cachePaired = useMemo(() => {
    const left = runFifoOperations(
      activeCacheWorkload.capacity,
      activeCacheWorkload.ops,
    );
    const right = runLruOperations(
      activeCacheWorkload.capacity,
      activeCacheWorkload.ops,
    );
    return pairRaceTimelines(left, right);
  }, [activeCacheWorkload]);

  const treePlayer = useTimelinePlayer(treePaired, {
    enableKeyboard: matchup === "bst-vs-avl",
  });
  const cachePlayer = useTimelinePlayer(cachePaired, {
    enableKeyboard: matchup === "fifo-vs-lru",
  });

  const pendingPlayRef = useRef(false);
  const skipInitialAudioRef = useRef(true);

  useEffect(() => {
    if (!pendingPlayRef.current) return;
    pendingPlayRef.current = false;
    skipInitialAudioRef.current = false;
    if (matchup === "bst-vs-avl") {
      treePlayer.jumpAndPlay(0);
    } else {
      cachePlayer.jumpAndPlay(0);
    }
  }, [matchup, treePaired, cachePaired, treePlayer, cachePlayer]);

  // Audio feedback synced with active race frame
  const activeIndex =
    matchup === "bst-vs-avl" ? treePlayer.currentIndex : cachePlayer.currentIndex;
  const activePhase =
    matchup === "bst-vs-avl"
      ? (treePlayer.currentFrame?.phase ?? "idle")
      : (cachePlayer.currentFrame?.phase ?? "idle");

  const lastAudioRef = useRef<{ matchup: RaceMatchupId; idx: number } | null>(
    null,
  );
  useEffect(() => {
    const prev = lastAudioRef.current;
    lastAudioRef.current = { matchup, idx: activeIndex };
    if (!prev) return;
    if (prev.matchup === matchup && prev.idx === activeIndex) return;
    if (skipInitialAudioRef.current) {
      skipInitialAudioRef.current = false;
      return;
    }
    soundEngine.playPhase(activePhase, 1);
  }, [activeIndex, activePhase, matchup]);

  const handleSelectMatchup = (next: RaceMatchupId) => {
    if (next === matchup) return;
    soundEngine.playClick(1.08);
    treePlayer.pause();
    cachePlayer.pause();
    setMatchup(next);
  };

  const handleReplay = () => {
    soundEngine.playClick(1.1);
    skipInitialAudioRef.current = false;
    if (matchup === "bst-vs-avl") {
      treePlayer.jumpAndPlay(0);
    } else {
      cachePlayer.jumpAndPlay(0);
    }
  };

  // Build live per-op telemetry arrays up to the current opIndex for ECharts
  const treeCurrentOp = treePlayer.currentFrame?.opIndex ?? 0;
  const treeTelemetry = useMemo(() => {
    const labels: string[] = [];
    const bstHeights: number[] = [];
    const avlHeights: number[] = [];
    const bstComps: number[] = [];
    const avlComps: number[] = [];

    const byOp = new Map<number, (typeof treePaired)[number]>();
    for (const f of treePaired) {
      byOp.set(f.opIndex, f);
    }

    for (let op = 1; op <= treeCurrentOp; op++) {
      const f = byOp.get(op);
      if (!f) continue;
      labels.push(`#${op}`);
      bstHeights.push(f.state.leftFrame.metrics.height);
      avlHeights.push(f.state.rightFrame.metrics.height);
      bstComps.push(f.state.leftFrame.metrics.comparisons);
      avlComps.push(f.state.rightFrame.metrics.comparisons);
    }
    return { labels, bstHeights, avlHeights, bstComps, avlComps };
  }, [treeCurrentOp, treePaired]);

  const cacheCurrentOp = cachePlayer.currentFrame?.opIndex ?? 0;
  const cacheTelemetry = useMemo(() => {
    const labels: string[] = [];
    const fifoHitRates: number[] = [];
    const lruHitRates: number[] = [];

    const byOp = new Map<number, (typeof cachePaired)[number]>();
    for (const f of cachePaired) {
      byOp.set(f.opIndex, f);
    }

    for (let op = 1; op <= cacheCurrentOp; op++) {
      const f = byOp.get(op);
      if (!f) continue;
      const lf = f.state.leftFrame.metrics.extra;
      const rf = f.state.rightFrame.metrics.extra;
      labels.push(`#${op}`);
      fifoHitRates.push(computeHitRate(lf?.hits ?? 0, lf?.misses ?? 0));
      lruHitRates.push(computeHitRate(rf?.hits ?? 0, rf?.misses ?? 0));
    }
    return { labels, fifoHitRates, lruHitRates };
  }, [cacheCurrentOp, cachePaired]);

  const buildTreeChartOption = useCallback(
    (tokens: ChartThemeTokens) => ({
      backgroundColor: "transparent",
      animationDuration: 220,
      tooltip: {
        trigger: "axis",
        backgroundColor: tokens.panel,
        borderColor: tokens.line,
        textStyle: { color: tokens.ink, fontSize: 12, fontFamily: "JetBrains Mono, monospace" },
      },
      legend: { top: 0, textStyle: { color: tokens.muted, fontSize: 11 } },
      grid: { left: 44, right: 18, top: 34, bottom: 28 },
      xAxis: {
        type: "category",
        data: treeTelemetry.labels,
        axisLabel: { color: tokens.muted, fontFamily: "JetBrains Mono, monospace", fontSize: 10.5 },
        axisLine: { lineStyle: { color: tokens.line } },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: tokens.muted, fontFamily: "JetBrains Mono, monospace", fontSize: 10.5 },
        splitLine: { lineStyle: { color: tokens.line, type: "dashed" } },
      },
      series: [
        {
          name: "BST Height",
          type: "line",
          smooth: true,
          data: treeTelemetry.bstHeights,
          itemStyle: { color: tokens.danger },
          lineStyle: { width: 2.5 },
        },
        {
          name: "AVL Height",
          type: "line",
          smooth: true,
          data: treeTelemetry.avlHeights,
          itemStyle: { color: tokens.success },
          lineStyle: { width: 2.5 },
        },
        {
          name: "BST Comparisons",
          type: "line",
          smooth: true,
          data: treeTelemetry.bstComps,
          itemStyle: { color: tokens.warn },
          lineStyle: { width: 2, type: "dashed" },
        },
        {
          name: "AVL Comparisons",
          type: "line",
          smooth: true,
          data: treeTelemetry.avlComps,
          itemStyle: { color: tokens.accent },
          lineStyle: { width: 2, type: "dashed" },
        },
      ],
    }),
    [treeTelemetry],
  );

  const buildCacheChartOption = useCallback(
    (tokens: ChartThemeTokens) => ({
      backgroundColor: "transparent",
      animationDuration: 220,
      tooltip: {
        trigger: "axis",
        backgroundColor: tokens.panel,
        borderColor: tokens.line,
        textStyle: { color: tokens.ink, fontSize: 12, fontFamily: "JetBrains Mono, monospace" },
        valueFormatter: (v: unknown) => `${v}%`,
      },
      legend: { top: 0, textStyle: { color: tokens.muted, fontSize: 11 } },
      grid: { left: 46, right: 18, top: 34, bottom: 28 },
      xAxis: {
        type: "category",
        data: cacheTelemetry.labels,
        axisLabel: { color: tokens.muted, fontFamily: "JetBrains Mono, monospace", fontSize: 10.5 },
        axisLine: { lineStyle: { color: tokens.line } },
      },
      yAxis: {
        type: "value",
        min: 0,
        max: 100,
        axisLabel: {
          color: tokens.muted,
          fontFamily: "JetBrains Mono, monospace",
          fontSize: 10.5,
          formatter: "{value}%",
        },
        splitLine: { lineStyle: { color: tokens.line, type: "dashed" } },
      },
      series: [
        {
          name: "Naive FIFO Hit Rate %",
          type: "line",
          smooth: true,
          data: cacheTelemetry.fifoHitRates,
          itemStyle: { color: tokens.danger },
          lineStyle: { width: 2.5 },
        },
        {
          name: "LRU Cache Hit Rate %",
          type: "line",
          smooth: true,
          data: cacheTelemetry.lruHitRates,
          itemStyle: { color: tokens.success },
          lineStyle: { width: 2.75 },
        },
      ],
    }),
    [cacheTelemetry],
  );

  const treeFrame = treePlayer.currentFrame ?? treePaired[0];
  const cacheFrame = cachePlayer.currentFrame ?? cachePaired[0];

  return (
    <div className="space-y-4">
      {/* Matchup & Workload Bar */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-3.5 shadow-[var(--shadow-panel)] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink mr-1">
            <Swords className="h-4 w-4 text-accent" />
            Matchup:
          </span>
          <div className="inline-flex gap-1 rounded-[var(--radius-control)] bg-subtle p-1">
            <button
              type="button"
              onClick={() => handleSelectMatchup("bst-vs-avl")}
              className={cn(
                "px-3 py-1 rounded-md text-xs font-semibold transition-colors",
                matchup === "bst-vs-avl"
                  ? "bg-panel text-accent shadow-xs"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              Plain BST vs. AVL Tree
            </button>
            <button
              type="button"
              onClick={() => handleSelectMatchup("fifo-vs-lru")}
              className={cn(
                "px-3 py-1 rounded-md text-xs font-semibold transition-colors",
                matchup === "fifo-vs-lru"
                  ? "bg-panel text-accent shadow-xs"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              Naive FIFO vs. LRU Cache
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {matchup === "bst-vs-avl"
            ? TREE_RACE_WORKLOADS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick(1.05);
                    pendingPlayRef.current = true;
                    setTreeWorkloadId(w.id);
                  }}
                  className={cn(
                    "px-2.5 py-1.5 rounded-[var(--radius-control)] border text-xs font-medium transition-colors",
                    treeWorkloadId === w.id
                      ? "bg-accent-soft border-accent/40 text-accent-ink font-semibold"
                      : "bg-canvas/60 border-line text-ink-secondary hover:text-ink hover:bg-subtle",
                  )}
                >
                  {w.name}
                </button>
              ))
            : CACHE_RACE_WORKLOADS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick(1.05);
                    pendingPlayRef.current = true;
                    setCacheWorkloadId(w.id);
                  }}
                  className={cn(
                    "px-2.5 py-1.5 rounded-[var(--radius-control)] border text-xs font-medium transition-colors",
                    cacheWorkloadId === w.id
                      ? "bg-accent-soft border-accent/40 text-accent-ink font-semibold"
                      : "bg-canvas/60 border-line text-ink-secondary hover:text-ink hover:bg-subtle",
                  )}
                >
                  {w.name}
                </button>
              ))}

          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[var(--radius-control)] bg-accent text-white text-xs font-semibold hover:brightness-110 transition-all"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Race!
          </button>
        </div>
      </div>

      {/* Side-by-Side Contender Canvases */}
      {matchup === "bst-vs-avl" ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left: Plain BST */}
            <div className="rounded-[var(--radius-panel)] border border-line bg-canvas shadow-[var(--shadow-panel)] overflow-hidden flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-line bg-panel/80">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-danger" />
                  <span className="text-xs font-semibold text-ink">
                    Plain BST (Unbalanced)
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span className="text-ink-muted">
                    Height{" "}
                    <strong className="text-danger">
                      {treeFrame.state.leftFrame.metrics.height}
                    </strong>
                  </span>
                  <span className="text-ink-muted">
                    Comps{" "}
                    <strong className="text-ink">
                      {treeFrame.state.leftFrame.metrics.comparisons}
                    </strong>
                  </span>
                </div>
              </div>
              <div className="h-[360px]">
                <TreeCanvas
                  frame={treeFrame.state.leftFrame}
                  showBalanceFactors={false}
                  selectedNodeId={null}
                  onSelectNode={() => {}}
                  className="min-h-0"
                />
              </div>
            </div>

            {/* Right: AVL Tree */}
            <div className="rounded-[var(--radius-panel)] border border-line bg-canvas shadow-[var(--shadow-panel)] overflow-hidden flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-line bg-panel/80">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-success" />
                  <span className="text-xs font-semibold text-ink">
                    AVL Tree (Self-Balancing)
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span className="text-ink-muted">
                    Height{" "}
                    <strong className="text-success">
                      {treeFrame.state.rightFrame.metrics.height}
                    </strong>
                  </span>
                  <span className="text-ink-muted">
                    Comps{" "}
                    <strong className="text-ink">
                      {treeFrame.state.rightFrame.metrics.comparisons}
                    </strong>
                  </span>
                  <span className="text-ink-muted">
                    Rotations{" "}
                    <strong className="text-rotate">
                      {treeFrame.state.rightFrame.metrics.rotations}
                    </strong>
                  </span>
                </div>
              </div>
              <div className="h-[360px]">
                <TreeCanvas
                  frame={treeFrame.state.rightFrame}
                  showBalanceFactors={true}
                  selectedNodeId={null}
                  onSelectNode={() => {}}
                  className="min-h-0"
                />
              </div>
            </div>
          </div>

          <TimelinePlayer player={treePlayer} />

          {/* Live ECharts Telemetry Curve */}
          <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-4 shadow-[var(--shadow-panel)]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-ink">
                Live Race Telemetry · Height &amp; Cumulative Comparisons
              </span>
              <span className="font-mono text-[11px] text-ink-muted">
                {activeTreeWorkload.summary}
              </span>
            </div>
            <EChartBox buildOption={buildTreeChartOption} heightClass="h-[220px]" />
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left: Naive FIFO */}
            <div className="rounded-[var(--radius-panel)] border border-line bg-canvas shadow-[var(--shadow-panel)] overflow-hidden flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-line bg-panel/80">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-danger" />
                  <span className="text-xs font-semibold text-ink">
                    Naive FIFO Cache (No Promotion)
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span className="text-ink-muted">
                    Hits{" "}
                    <strong className="text-ink">
                      {cacheFrame.state.leftFrame.metrics.extra?.hits ?? 0}
                    </strong>
                  </span>
                  <span className="text-ink-muted">
                    Misses{" "}
                    <strong className="text-danger">
                      {cacheFrame.state.leftFrame.metrics.extra?.misses ?? 0}
                    </strong>
                  </span>
                  <span className="text-ink-muted">
                    Hit Rate{" "}
                    <strong className="text-danger">
                      {computeHitRate(
                        cacheFrame.state.leftFrame.metrics.extra?.hits ?? 0,
                        cacheFrame.state.leftFrame.metrics.extra?.misses ?? 0,
                      )}
                      %
                    </strong>
                  </span>
                </div>
              </div>
              <div className="h-[360px]">
                <LruCanvas
                  frame={cacheFrame.state.leftFrame}
                  selectedNodeId={null}
                  onSelectNode={() => {}}
                  className="min-h-0"
                />
              </div>
            </div>

            {/* Right: LRU Cache */}
            <div className="rounded-[var(--radius-panel)] border border-line bg-canvas shadow-[var(--shadow-panel)] overflow-hidden flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-line bg-panel/80">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-success" />
                  <span className="text-xs font-semibold text-ink">
                    LRU Cache (Promotes Hot Keys)
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span className="text-ink-muted">
                    Hits{" "}
                    <strong className="text-success">
                      {cacheFrame.state.rightFrame.metrics.extra?.hits ?? 0}
                    </strong>
                  </span>
                  <span className="text-ink-muted">
                    Misses{" "}
                    <strong className="text-ink">
                      {cacheFrame.state.rightFrame.metrics.extra?.misses ?? 0}
                    </strong>
                  </span>
                  <span className="text-ink-muted">
                    Hit Rate{" "}
                    <strong className="text-success">
                      {computeHitRate(
                        cacheFrame.state.rightFrame.metrics.extra?.hits ?? 0,
                        cacheFrame.state.rightFrame.metrics.extra?.misses ?? 0,
                      )}
                      %
                    </strong>
                  </span>
                </div>
              </div>
              <div className="h-[360px]">
                <LruCanvas
                  frame={cacheFrame.state.rightFrame}
                  selectedNodeId={null}
                  onSelectNode={() => {}}
                  className="min-h-0"
                />
              </div>
            </div>
          </div>

          <TimelinePlayer player={cachePlayer} />

          {/* Live ECharts Hit Rate Curve */}
          <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-4 shadow-[var(--shadow-panel)]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-ink">
                Live Race Telemetry · Cache Hit Rate (%)
              </span>
              <span className="font-mono text-[11px] text-ink-muted">
                {activeCacheWorkload.summary}
              </span>
            </div>
            <EChartBox buildOption={buildCacheChartOption} heightClass="h-[220px]" />
          </div>
        </>
      )}
    </div>
  );
}
