import { useState } from "react";
import { Cpu, Swords } from "lucide-react";
import { soundEngine } from "../../core/audio/soundEngine";
import { cn } from "../../core/utils/cn";
import { CpuBenchmarkPanel } from "./CpuBenchmarkPanel";
import { VisualRaceArena } from "./VisualRaceArena";

type ArenaTab = "visual-race" | "cpu-benchmark";

export function RaceModeModule() {
  const [tab, setTab] = useState<ArenaTab>("visual-race");

  return (
    <div className="flex-1 flex flex-col gap-4">
      {/* Arena Header Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-ink">
            Side-by-Side Race &amp; Real CPU Benchmark Arena
          </h1>
          <p className="text-xs text-ink-secondary">
            Watch two algorithms battle frame-by-frame in lockstep, or stress-test up to 15,000 real records on your CPU in a Web Worker.
          </p>
        </div>

        <div
          className="inline-flex gap-1 rounded-[var(--radius-control)] border border-line bg-panel p-1 shadow-[var(--shadow-panel)]"
          role="tablist"
          aria-label="Race arena mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "visual-race"}
            onClick={() => {
              soundEngine.playClick(1.05);
              setTab("visual-race");
            }}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
              tab === "visual-race"
                ? "bg-accent text-white shadow-xs"
                : "text-ink-secondary hover:text-ink hover:bg-subtle",
            )}
          >
            <Swords className="h-3.5 w-3.5" />
            Visual Step Race
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "cpu-benchmark"}
            onClick={() => {
              soundEngine.playClick(1.08);
              setTab("cpu-benchmark");
            }}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
              tab === "cpu-benchmark"
                ? "bg-accent text-white shadow-xs"
                : "text-ink-secondary hover:text-ink hover:bg-subtle",
            )}
          >
            <Cpu className="h-3.5 w-3.5" />
            Real CPU Benchmark
          </button>
        </div>
      </div>

      {tab === "visual-race" ? <VisualRaceArena /> : <CpuBenchmarkPanel />}
    </div>
  );
}

export default RaceModeModule;
