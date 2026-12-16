import { motion } from "motion/react";
import { InteractiveViewport } from "../../components/ui/InteractiveViewport";
import type { StepFrame } from "../../core/engine/types";
import type { SortState } from "./types";

const VIEW_W = 820;
const VIEW_H = 390;
const BASELINE_Y = 312;
const MAX_BAR_H = 222;

const SPRING = {
  type: "spring" as const,
  stiffness: 310,
  damping: 26,
  mass: 0.8,
};

interface SortingCanvasProps {
  readonly frame: StepFrame<SortState>;
}

const DEFAULT_STAGE_LABELS = {
  quicksort: "QUICKSORT (LOMUTO PARTITION) · DIVIDE & CONQUER IN-PLACE",
  mergesort: "MERGESORT · GUARANTEED O(n log n) STABLE MERGE",
  insertionsort: "INSERTIONSORT · ADAPTIVE SORTED LEFT HAND",
  heapsort: "HEAPSORT · IN-PLACE MAX-HEAP EXTRACTION",
} as const;

export function SortingCanvas({ frame }: SortingCanvasProps) {
  const { state, phase } = frame;
  const {
    algorithm,
    bars,
    activeRange,
    pivotIndex,
    boundaryIndex,
    scanIndex,
    lockedIndices,
    swapPair,
    stageLabel,
  } = state;

  const isVictory = phase === "complete";
  const lockedSet = new Set(lockedIndices);
  const maxVal = Math.max(10, ...bars.map((b) => b.value));
  const count = Math.max(1, bars.length);

  const barGap = count > 12 ? 10 : 14;
  const usableW = VIEW_W - 96;
  const barW = Math.min(
    54,
    Math.floor((usableW - (count - 1) * barGap) / count),
  );
  const totalW = count * barW + (count - 1) * barGap;
  const startX = (VIEW_W - totalW) / 2;

  const getBarX = (idx: number) => startX + idx * (barW + barGap);
  const getBarHeight = (val: number) =>
    Math.max(24, Math.round((val / maxVal) * MAX_BAR_H));

  const showPivotLine = algorithm === "quicksort";
  const pivotBar =
    showPivotLine && pivotIndex !== null && bars[pivotIndex]
      ? bars[pivotIndex]
      : null;
  const pivotLineY = pivotBar
    ? BASELINE_Y - getBarHeight(pivotBar.value)
    : null;

  return (
    <InteractiveViewport className="min-h-[380px] sm:min-h-[440px]">
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
        role="img"
        aria-label={`${algorithm} visualization of ${bars.length} bars`}
      >
        {/* Top Section Header */}
        <text
          x={VIEW_W / 2}
          y={24}
          textAnchor="middle"
          fill={isVictory ? "var(--state-success)" : "var(--ink-muted)"}
          fontSize={10}
          fontWeight={600}
          letterSpacing="0.08em"
          fontFamily="var(--font-mono)"
        >
          {stageLabel ?? DEFAULT_STAGE_LABELS[algorithm]}
        </text>

        {/* Active Range Highlight Backdrop */}
        {activeRange && !isVictory && (
          <motion.rect
            initial={false}
            animate={{
              x: getBarX(activeRange[0]) - 8,
              width:
                getBarX(activeRange[1]) +
                barW -
                getBarX(activeRange[0]) +
                16,
            }}
            transition={SPRING}
            y={46}
            height={BASELINE_Y - 40}
            rx={12}
            fill="var(--accent-soft)"
            fillOpacity={0.35}
            stroke="var(--accent)"
            strokeOpacity={0.3}
            strokeWidth={1.25}
            strokeDasharray="5 4"
          />
        )}

        {/* Horizontal Pivot Reference Threshold Line (QuickSort) */}
        {pivotLineY !== null && activeRange && pivotBar && !isVictory && (
          <motion.g
            initial={false}
            animate={{ y: pivotLineY }}
            transition={SPRING}
          >
            <line
              x1={getBarX(activeRange[0]) - 12}
              y1={0}
              x2={getBarX(activeRange[1]) + barW + 12}
              y2={0}
              stroke="var(--state-warn)"
              strokeWidth={1.75}
              strokeDasharray="5 4"
            />
            <rect
              x={getBarX(activeRange[1]) + barW + 16}
              y={-10}
              width={66}
              height={20}
              rx={6}
              fill="var(--state-warn-soft)"
              stroke="var(--state-warn)"
              strokeWidth={1}
            />
            <text
              x={getBarX(activeRange[1]) + barW + 49}
              y={0}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--state-warn)"
              fontSize={9.5}
              fontWeight={700}
              fontFamily="var(--font-mono)"
            >
              pivot={pivotBar.value}
            </text>
          </motion.g>
        )}

        {/* Baseline */}
        <line
          x1={startX - 16}
          y1={BASELINE_Y}
          x2={startX + totalW + 16}
          y2={BASELINE_Y}
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />

        {/* Animated Gliding Bars + Option B Victory Shimmer Ripple */}
        <g>
          {bars.map((bar, idx) => {
            const x = getBarX(idx);
            const h = getBarHeight(bar.value);
            const y = BASELINE_Y - h;

            const isLocked = isVictory || lockedSet.has(idx);
            const isPivot = pivotIndex === idx && !isLocked;
            const isSwapping =
              !isVictory &&
              swapPair !== null &&
              (swapPair[0] === idx || swapPair[1] === idx);
            const isScanning = !isVictory && scanIndex === idx;
            const inRange =
              isVictory ||
              !activeRange ||
              (idx >= activeRange[0] && idx <= activeRange[1]);

            const fill = isLocked
              ? "var(--state-success-soft)"
              : isSwapping
                ? "var(--state-rotate-soft)"
                : isPivot
                  ? "var(--state-warn-soft)"
                  : isScanning
                    ? "var(--accent-soft)"
                    : "var(--node-fill)";

            const stroke = isLocked
              ? "var(--state-success)"
              : isSwapping
                ? "var(--state-rotate)"
                : isPivot
                  ? "var(--state-warn)"
                  : isScanning
                    ? "var(--accent)"
                    : "var(--node-stroke)";

            return (
              <motion.g
                key={bar.id}
                initial={false}
                animate={{
                  x,
                  y: isVictory ? [0, -11, 0] : 0,
                  opacity: inRange ? 1 : 0.45,
                }}
                transition={
                  isVictory
                    ? {
                        x: SPRING,
                        y: {
                          duration: 0.38,
                          delay: idx * 0.048,
                          ease: "easeOut",
                        },
                      }
                    : SPRING
                }
              >
                <rect
                  y={y}
                  width={barW}
                  height={h}
                  rx={8}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={
                    isPivot || isSwapping || isScanning || isLocked ? 2.25 : 1.5
                  }
                  className="studio-svg-entity"
                />
                <text
                  x={barW / 2}
                  y={y - 9}
                  textAnchor="middle"
                  fill={
                    isLocked
                      ? "var(--state-success)"
                      : isPivot
                        ? "var(--state-warn)"
                        : "var(--node-text)"
                  }
                  fontSize={12}
                  fontWeight={700}
                  fontFamily="var(--font-mono)"
                >
                  {bar.value}
                </text>
              </motion.g>
            );
          })}
        </g>

        {/* Fixed Index Labels & Pointer Tags */}
        <g>
          {bars.map((bar, idx) => {
            const cx = getBarX(idx) + barW / 2;
            const tags: Array<{ text: string; color: string }> = [];
            if (!isVictory) {
              if (boundaryIndex === idx) {
                tags.push({
                  text: algorithm === "mergesort" ? "L" : "i",
                  color: "var(--state-rotate)",
                });
              }
              if (scanIndex === idx) {
                tags.push({
                  text: algorithm === "mergesort" ? "R" : "j",
                  color: "var(--accent)",
                });
              }
              if (pivotIndex === idx && !lockedSet.has(idx)) {
                tags.push({
                  text:
                    algorithm === "insertionsort"
                      ? "key"
                      : algorithm === "heapsort"
                        ? "max"
                        : "P",
                  color: "var(--state-warn)",
                });
              }
            }

            return (
              <g key={`idx-${bar.id}-${idx}`}>
                <text
                  x={cx}
                  y={BASELINE_Y + 18}
                  textAnchor="middle"
                  fill={isVictory ? "var(--state-success)" : "var(--ink-muted)"}
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                >
                  [{idx}]
                </text>

                {tags.length > 0 && (
                  <g transform={`translate(${cx}, ${BASELINE_Y + 38})`}>
                    <rect
                      x={-(Math.max(22, tags.map((t) => t.text).join("·").length * 8 + 10) / 2)}
                      y={-10}
                      width={Math.max(22, tags.map((t) => t.text).join("·").length * 8 + 10)}
                      height={20}
                      rx={6}
                      fill="var(--surface-panel)"
                      stroke={tags[0].color}
                      strokeWidth={1.25}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={tags[0].color}
                      fontSize={9.5}
                      fontWeight={700}
                      fontFamily="var(--font-mono)"
                    >
                      {tags.map((t) => t.text).join("·")}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </InteractiveViewport>
  );
}
