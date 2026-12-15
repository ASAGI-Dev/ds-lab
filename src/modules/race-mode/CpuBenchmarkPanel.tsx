import { useCallback, useEffect, useRef, useState } from "react";
import { Cpu, Play, Square } from "lucide-react";
import { soundEngine } from "../../core/audio/soundEngine";
import { cn } from "../../core/utils/cn";
import {
  BENCHMARK_LOOKUP_COUNT,
  BENCHMARK_SIZES,
  type BenchmarkOrder,
  type BenchmarkPoint,
  type BenchmarkRequest,
  type BenchmarkWorkerResponse,
} from "./benchmarkTypes";
import { EChartBox, type ChartThemeTokens } from "./EChartBox";

export function CpuBenchmarkPanel() {
  const [order, setOrder] = useState<BenchmarkOrder>("sorted");
  const [points, setPoints] = useState<BenchmarkPoint[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<{
    completed: number;
    total: number;
  }>({ completed: 0, total: BENCHMARK_SIZES.length });

  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef(0);

  const stopWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setIsRunning(false);
  }, []);

  useEffect(() => () => stopWorker(), [stopWorker]);

  const startBenchmark = useCallback(
    (targetOrder: BenchmarkOrder) => {
      stopWorker();
      soundEngine.playClick(1.1);

      const nextRunId = runIdRef.current + 1;
      runIdRef.current = nextRunId;

      setPoints([]);
      setProgress({ completed: 0, total: BENCHMARK_SIZES.length });
      setIsRunning(true);

      const worker = new Worker(
        new URL("./benchmark.worker.ts", import.meta.url),
        { type: "module" },
      );
      workerRef.current = worker;

      worker.onmessage = (event: MessageEvent<BenchmarkWorkerResponse>) => {
        const msg = event.data;
        if (msg.runId !== runIdRef.current) return;

        if (msg.type === "progress") {
          soundEngine.playStepTick(msg.completed);
          setPoints((prev) => [...prev, msg.point]);
          setProgress({ completed: msg.completed, total: msg.total });
        } else if (msg.type === "done") {
          soundEngine.playSuccess();
          setIsRunning(false);
          worker.terminate();
          workerRef.current = null;
        }
      };

      const req: BenchmarkRequest = {
        runId: nextRunId,
        order: targetOrder,
        sizes: BENCHMARK_SIZES,
        lookupCount: BENCHMARK_LOOKUP_COUNT,
      };
      worker.postMessage(req);
    },
    [stopWorker],
  );

  const buildSearchChart = useCallback(
    (tokens: ChartThemeTokens) => ({
      backgroundColor: "transparent",
      animationDuration: 350,
      tooltip: {
        trigger: "axis",
        backgroundColor: tokens.panel,
        borderColor: tokens.line,
        textStyle: { color: tokens.ink, fontSize: 12, fontFamily: "JetBrains Mono, monospace" },
        valueFormatter: (v: unknown) =>
          typeof v === "number" ? `${v.toFixed(3)} ms` : String(v),
      },
      legend: {
        top: 0,
        textStyle: { color: tokens.muted, fontSize: 11 },
      },
      grid: { left: 52, right: 20, top: 38, bottom: 32 },
      xAxis: {
        type: "category",
        data: points.map((p) => `${(p.size / 1000).toFixed(p.size % 1000 ? 1 : 0)}K`),
        axisLabel: { color: tokens.muted, fontFamily: "JetBrains Mono, monospace", fontSize: 11 },
        axisLine: { lineStyle: { color: tokens.line } },
      },
      yAxis: {
        type: "value",
        name: "ms",
        nameTextStyle: { color: tokens.muted, fontSize: 10 },
        axisLabel: { color: tokens.muted, fontFamily: "JetBrains Mono, monospace", fontSize: 10.5 },
        splitLine: { lineStyle: { color: tokens.line, type: "dashed" } },
      },
      series: [
        {
          name: "array.find()",
          type: "line",
          smooth: true,
          symbolSize: 7,
          data: points.map((p) => p.arraySearchMs),
          itemStyle: { color: tokens.warn },
          lineStyle: { width: 2.5 },
        },
        {
          name: "Plain BST",
          type: "line",
          smooth: true,
          symbolSize: 7,
          data: points.map((p) => p.bstSearchMs),
          itemStyle: { color: tokens.danger },
          lineStyle: { width: 2.5 },
        },
        {
          name: "AVL Tree",
          type: "line",
          smooth: true,
          symbolSize: 7,
          data: points.map((p) => p.avlSearchMs),
          itemStyle: { color: tokens.success },
          lineStyle: { width: 2.75 },
        },
        {
          name: "JS Map",
          type: "line",
          smooth: true,
          symbolSize: 7,
          data: points.map((p) => p.mapSearchMs),
          itemStyle: { color: tokens.accent },
          lineStyle: { width: 2, type: "dashed" },
        },
      ],
    }),
    [points],
  );

  const buildHeightChart = useCallback(
    (tokens: ChartThemeTokens) => ({
      backgroundColor: "transparent",
      animationDuration: 350,
      tooltip: {
        trigger: "axis",
        backgroundColor: tokens.panel,
        borderColor: tokens.line,
        textStyle: { color: tokens.ink, fontSize: 12, fontFamily: "JetBrains Mono, monospace" },
      },
      legend: {
        top: 0,
        textStyle: { color: tokens.muted, fontSize: 11 },
      },
      grid: { left: 56, right: 20, top: 38, bottom: 32 },
      xAxis: {
        type: "category",
        data: points.map((p) => `${(p.size / 1000).toFixed(p.size % 1000 ? 1 : 0)}K`),
        axisLabel: { color: tokens.muted, fontFamily: "JetBrains Mono, monospace", fontSize: 11 },
        axisLine: { lineStyle: { color: tokens.line } },
      },
      yAxis: {
        type: "value",
        name: "levels",
        nameTextStyle: { color: tokens.muted, fontSize: 10 },
        axisLabel: { color: tokens.muted, fontFamily: "JetBrains Mono, monospace", fontSize: 10.5 },
        splitLine: { lineStyle: { color: tokens.line, type: "dashed" } },
      },
      series: [
        {
          name: "Plain BST Height",
          type: "bar",
          data: points.map((p) => p.bstHeight),
          itemStyle: { color: tokens.danger, borderRadius: [4, 4, 0, 0] },
        },
        {
          name: "AVL Tree Height",
          type: "bar",
          data: points.map((p) => p.avlHeight),
          itemStyle: { color: tokens.success, borderRadius: [4, 4, 0, 0] },
        },
      ],
    }),
    [points],
  );

  const latest = points[points.length - 1];
  const avlVsArraySpeedup =
    latest && latest.avlSearchMs > 0
      ? Math.max(1, Math.round(latest.arraySearchMs / latest.avlSearchMs))
      : null;

  return (
    <div className="space-y-4">
      {/* Control Banner */}
      <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-4 shadow-[var(--shadow-panel)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold text-ink">
              Real CPU Field-Test Benchmark (Web Worker)
            </h2>
            <span className="px-1.5 py-0.5 rounded bg-subtle text-[10px] font-mono text-ink-muted">
              1K → 15K items · {BENCHMARK_LOOKUP_COUNT} lookups
            </span>
          </div>
          <p className="text-xs text-ink-secondary max-w-2xl">
            Measures actual <code className="font-mono text-ink">performance.now()</code> timings on your CPU in a background Web Worker so the UI stays 60fps. Hover over any ECharts point to inspect exact milliseconds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-subtle p-1">
            <button
              type="button"
              disabled={isRunning}
              onClick={() => {
                soundEngine.playClick(1);
                setOrder("sorted");
              }}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-colors disabled:opacity-50",
                order === "sorted"
                  ? "bg-panel text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              Sorted Keys
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={() => {
                soundEngine.playClick(1);
                setOrder("random");
              }}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-colors disabled:opacity-50",
                order === "random"
                  ? "bg-panel text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              Random Keys
            </button>
          </div>

          {isRunning ? (
            <button
              type="button"
              onClick={stopWorker}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[var(--radius-control)] bg-danger text-white text-xs font-semibold hover:brightness-110 transition-all"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Stop ({progress.completed}/{progress.total})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => startBenchmark(order)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[var(--radius-control)] bg-accent text-white text-xs font-semibold hover:brightness-110 active:scale-[0.98] transition-all shadow-xs"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Run Benchmark
            </button>
          )}
        </div>
      </div>

      {/* Charts Grid */}
      {points.length === 0 && !isRunning ? (
        <div className="rounded-[var(--radius-panel)] border border-dashed border-line-strong bg-panel/60 p-10 text-center">
          <p className="text-sm font-semibold text-ink">
            Ready to stress-test your CPU!
          </p>
          <p className="text-xs text-ink-muted mt-1 max-w-md mx-auto">
            Click <strong className="text-ink">Run Benchmark</strong> to insert up to 15,000 real objects and time {BENCHMARK_LOOKUP_COUNT} lookups across <code className="font-mono">array.find()</code>, <code className="font-mono">Plain BST</code>, <code className="font-mono">AVL Tree</code>, and <code className="font-mono">JS Map</code>.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-4 shadow-[var(--shadow-panel)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-ink">
                  Lookup Time ({BENCHMARK_LOOKUP_COUNT} Searches, lower is faster)
                </span>
                <span className="font-mono text-[10.5px] text-ink-muted">
                  {order === "sorted" ? "Sorted 1..N" : "Shuffled"}
                </span>
              </div>
              <EChartBox buildOption={buildSearchChart} heightClass="h-[250px]" />
            </div>

            <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-4 shadow-[var(--shadow-panel)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-ink">
                  Resulting Tree Height (Plain BST vs. AVL)
                </span>
                <span className="font-mono text-[10.5px] text-ink-muted">
                  Real node depth
                </span>
              </div>
              <EChartBox buildOption={buildHeightChart} heightClass="h-[250px]" />
            </div>
          </div>

          {/* Live Measured Summary Strip */}
          {latest && (
            <div className="rounded-[var(--radius-panel)] border border-line bg-panel p-4 shadow-[var(--shadow-panel)] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  Latest CPU Snapshot ({latest.size.toLocaleString()} items)
                </span>
                {avlVsArraySpeedup !== null && (
                  <span className="px-2 py-0.5 rounded-md bg-success-soft text-success font-mono text-[11px] font-semibold">
                    AVL was ~{avlVsArraySpeedup}× faster than array.find()
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
                <ResultTile
                  label="array.find()"
                  value={`${latest.arraySearchMs.toFixed(3)} ms`}
                  sub="Linear O(n)"
                  tone="warn"
                />
                <ResultTile
                  label="Plain BST"
                  value={`${latest.bstSearchMs.toFixed(3)} ms`}
                  sub={`height ${latest.bstHeight.toLocaleString()}`}
                  tone="danger"
                />
                <ResultTile
                  label="AVL Tree"
                  value={`${latest.avlSearchMs.toFixed(3)} ms`}
                  sub={`height ${latest.avlHeight} · sorted`}
                  tone="success"
                />
                <ResultTile
                  label="JS Map"
                  value={`${latest.mapSearchMs.toFixed(3)} ms`}
                  sub="O(1) exact only"
                  tone="accent"
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ResultTile({
  label,
  value,
  sub,
  tone,
}: {
  readonly label: string;
  readonly value: string;
  readonly sub: string;
  readonly tone: "warn" | "danger" | "success" | "accent";
}) {
  return (
    <div className="rounded-lg border border-line bg-canvas/75 px-3 py-2">
      <span className="text-[10.5px] text-ink-muted block">{label}</span>
      <span
        className={cn(
          "text-sm font-bold block mt-0.5 tabular-nums",
          tone === "warn"
            ? "text-warn"
            : tone === "danger"
              ? "text-danger"
              : tone === "success"
                ? "text-success"
                : "text-accent",
        )}
      >
        {value}
      </span>
      <span className="text-[10px] text-ink-muted block mt-0.5">{sub}</span>
    </div>
  );
}
