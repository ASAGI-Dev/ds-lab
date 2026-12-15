import { AnimatePresence, motion } from "motion/react";
import { InteractiveViewport } from "../../components/ui/InteractiveViewport";
import type { StepFrame } from "../../core/engine/types";
import {
  getLeftChildIndex,
  getParentIndex,
  getRightChildIndex,
  type HeapState,
} from "./types";

const VIEW_W = 820;
const VIEW_H = 440;

const TREE_LEFT = 46;
const TREE_W = VIEW_W - TREE_LEFT * 2;
const TREE_TOP = 70;
const TREE_LEVEL_GAP = 64;
const NODE_R = 20;

const ARRAY_Y = 336;
const CELL_H = 44;

const SPRING = {
  type: "spring" as const,
  stiffness: 300,
  damping: 27,
  mass: 0.85,
};

interface HeapCanvasProps {
  readonly frame: StepFrame<HeapState>;
  readonly selectedItemId: string | null;
  readonly onSelectItem: (id: string | null) => void;
}

type ItemTone = "default" | "active" | "pivot" | "success" | "danger";

function resolveTone(
  id: string,
  highlights: StepFrame<HeapState>["highlights"],
): ItemTone {
  if (highlights.dangerIds?.includes(id)) return "danger";
  if (highlights.pivotIds?.includes(id)) return "pivot";
  if (highlights.successIds?.includes(id)) return "success";
  if (highlights.activeIds?.includes(id)) return "active";
  return "default";
}

function getTonePaint(tone: ItemTone): {
  fill: string;
  stroke: string;
  strokeWidth: number;
} {
  switch (tone) {
    case "danger":
      return {
        fill: "var(--state-danger-soft)",
        stroke: "var(--state-danger)",
        strokeWidth: 2.4,
      };
    case "pivot":
      return {
        fill: "var(--state-rotate-soft)",
        stroke: "var(--state-rotate)",
        strokeWidth: 2.4,
      };
    case "success":
      return {
        fill: "var(--state-success-soft)",
        stroke: "var(--state-success)",
        strokeWidth: 2.4,
      };
    case "active":
      return {
        fill: "var(--accent-soft)",
        stroke: "var(--accent)",
        strokeWidth: 2.4,
      };
    default:
      return {
        fill: "var(--node-fill)",
        stroke: "var(--node-stroke)",
        strokeWidth: 1.65,
      };
  }
}

function getTreePos(index: number): { x: number; y: number } {
  const level = Math.floor(Math.log2(index + 1));
  const firstInLevel = (1 << level) - 1;
  const posInLevel = index - firstInLevel;
  const countInLevel = 1 << level;

  const x = TREE_LEFT + ((posInLevel + 0.5) / countInLevel) * TREE_W;
  const y = TREE_TOP + level * TREE_LEVEL_GAP;
  return { x, y };
}

export function HeapCanvas({
  frame,
  selectedItemId,
  onSelectItem,
}: HeapCanvasProps) {
  const { state, highlights } = frame;
  const { items, swapCue, mode } = state;

  const selectedIndex = selectedItemId
    ? items.findIndex((item) => item.id === selectedItemId)
    : -1;
  const selectedParent =
    selectedIndex > 0 ? getParentIndex(selectedIndex) : -1;
  const selectedLeft =
    selectedIndex >= 0 ? getLeftChildIndex(selectedIndex) : -1;
  const selectedRight =
    selectedIndex >= 0 ? getRightChildIndex(selectedIndex) : -1;

  // Flat array geometry
  const slotCount = Math.max(7, items.length);
  const cellGap = slotCount > 11 ? 5 : 8;
  const maxRowW = VIEW_W - 64;
  const cellW = Math.min(
    56,
    Math.floor((maxRowW - (slotCount - 1) * cellGap) / slotCount),
  );
  const totalArrayW = slotCount * cellW + (slotCount - 1) * cellGap;
  const arrayStartX = (VIEW_W - totalArrayW) / 2;
  const getCellX = (idx: number) => arrayStartX + idx * (cellW + cellGap);
  const getCellCenterX = (idx: number) => getCellX(idx) + cellW / 2;

  return (
    <InteractiveViewport
      className="min-h-[410px] sm:min-h-[470px]"
      onBackgroundClick={() => onSelectItem(null)}
    >
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
        role="img"
        aria-label={`${mode === "min" ? "Min-Heap" : "Max-Heap"} synchronized tree and flat array visualization with ${items.length} elements`}
      >
        <defs>
          <marker
            id="heap-swap-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--state-rotate)" />
          </marker>
        </defs>

        {/* Top Section Header */}
        <text
          x={VIEW_W / 2}
          y={20}
          textAnchor="middle"
          fill="var(--ink-muted)"
          fontSize={10}
          fontWeight={600}
          letterSpacing="0.08em"
          fontFamily="var(--font-mono)"
        >
          CONCEPTUAL COMPLETE BINARY TREE · {mode === "min" ? "MIN" : "MAX"}-HEAP INVARIANT
        </text>

        {items.length === 0 ? (
          <g>
            <text
              x={VIEW_W / 2}
              y={155}
              textAnchor="middle"
              fill="var(--ink-primary)"
              fontSize={13.5}
              fontWeight={600}
            >
              Heap is empty
            </text>
            <text
              x={VIEW_W / 2}
              y={176}
              textAnchor="middle"
              fill="var(--ink-muted)"
              fontSize={11.5}
            >
              Push a priority or run Dijkstra Shortest-Path Queue to watch Tree &amp; Array sync.
            </text>
          </g>
        ) : (
          <>
            {/* Root PEEK label */}
            <g transform={`translate(${VIEW_W / 2}, 36)`}>
              <rect
                x={-68}
                y={-9}
                width={136}
                height={18}
                rx={6}
                fill="var(--state-success-soft)"
                stroke="var(--state-success)"
                strokeWidth={1}
                strokeOpacity={0.45}
              />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--state-success)"
                fontSize={9.5}
                fontWeight={600}
                fontFamily="var(--font-mono)"
              >
                heap[0] · Next {mode === "min" ? "Min" : "Max"}
              </text>
            </g>

            {/* Tree Edges */}
            <g>
              {items.map((item, idx) => {
                if (idx === 0) return null;
                const parentIdx = getParentIndex(idx);
                const pPos = getTreePos(parentIdx);
                const cPos = getTreePos(idx);

                const isSwapEdge =
                  swapCue !== null &&
                  ((swapCue.indexA === idx && swapCue.indexB === parentIdx) ||
                    (swapCue.indexB === idx && swapCue.indexA === parentIdx));

                const isSelectedRelation =
                  selectedIndex >= 0 &&
                  ((selectedIndex === idx && selectedParent === parentIdx) ||
                    (selectedIndex === parentIdx &&
                      (selectedLeft === idx || selectedRight === idx)));

                const stroke = isSwapEdge
                  ? "var(--state-rotate)"
                  : isSelectedRelation
                    ? "var(--accent)"
                    : "var(--edge-stroke)";

                return (
                  <line
                    key={`edge-${item.id}-${idx}`}
                    x1={pPos.x}
                    y1={pPos.y}
                    x2={cPos.x}
                    y2={cPos.y}
                    stroke={stroke}
                    strokeWidth={isSwapEdge ? 3 : isSelectedRelation ? 2.4 : 1.65}
                    strokeDasharray={isSwapEdge ? "5 3" : undefined}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>

            {/* Tree Nodes */}
            <g>
              <AnimatePresence initial={false}>
                {items.map((item, idx) => {
                  const pos = getTreePos(idx);
                  const tone = resolveTone(item.id, highlights);
                  const paint = getTonePaint(tone);
                  const isSelected = selectedItemId === item.id;
                  const isFamily =
                    selectedIndex >= 0 &&
                    (idx === selectedParent ||
                      idx === selectedLeft ||
                      idx === selectedRight);

                  return (
                    <motion.g
                      key={`tree-${item.id}`}
                      initial={{ x: pos.x, y: pos.y - 18, opacity: 0, scale: 0.72 }}
                      animate={{ x: pos.x, y: pos.y, opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.55 }}
                      transition={SPRING}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectItem(isSelected ? null : item.id);
                      }}
                    >
                      {(isSelected || isFamily) && (
                        <circle
                          r={NODE_R + 5}
                          fill="none"
                          stroke="var(--accent)"
                          strokeWidth={isSelected ? 1.85 : 1.25}
                          strokeDasharray={isSelected ? "3 3" : "2 3"}
                          opacity={isSelected ? 0.85 : 0.45}
                        />
                      )}

                      <circle
                        r={NODE_R}
                        fill={paint.fill}
                        stroke={paint.stroke}
                        strokeWidth={paint.strokeWidth}
                        className="studio-svg-entity"
                      />

                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="var(--node-text)"
                        fontSize={item.value >= 100 || item.value <= -10 ? 11.5 : 13.5}
                        fontWeight={700}
                        fontFamily="var(--font-mono)"
                      >
                        {item.value}
                      </text>

                      {/* Array Index Badge [i] on every Tree node */}
                      <g transform={`translate(${NODE_R - 2}, ${-NODE_R + 2})`}>
                        <rect
                          x={-11}
                          y={-8}
                          width={22}
                          height={15}
                          rx={5}
                          fill="var(--surface-panel)"
                          stroke={isSelected ? "var(--accent)" : "var(--border-strong)"}
                          strokeWidth={1.1}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          y={-0.25}
                          fill={isSelected ? "var(--accent)" : "var(--ink-muted)"}
                          fontSize={8.5}
                          fontWeight={600}
                          fontFamily="var(--font-mono)"
                        >
                          [{idx}]
                        </text>
                      </g>
                    </motion.g>
                  );
                })}
              </AnimatePresence>
            </g>
          </>
        )}

        {/* Section Divider */}
        <line
          x1={32}
          y1={296}
          x2={VIEW_W - 32}
          y2={296}
          stroke="var(--border-subtle)"
          strokeWidth={1}
          strokeDasharray="4 4"
        />
        <text
          x={VIEW_W / 2}
          y={314}
          textAnchor="middle"
          fill="var(--ink-muted)"
          fontSize={10}
          fontWeight={600}
          letterSpacing="0.08em"
          fontFamily="var(--font-mono)"
        >
          ACTUAL MEMORY · FLAT JS ARRAY (parent = ⌊(i−1)/2⌋ · left = 2i+1 · right = 2i+2)
        </text>

        {/* Animated Swap Arc over the Array when two indices are swapping */}
        <AnimatePresence>
          {swapCue &&
            swapCue.indexA < items.length &&
            swapCue.indexB < items.length && (
              <motion.g
                key={`arr-swap-${swapCue.indexA}-${swapCue.indexB}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {(() => {
                  const x1 = getCellCenterX(swapCue.indexA);
                  const x2 = getCellCenterX(swapCue.indexB);
                  const midX = (x1 + x2) / 2;
                  const topY = ARRAY_Y - 2;
                  const archY = Math.max(296, topY - Math.min(34, Math.abs(x2 - x1) * 0.25 + 14));
                  const d = `M ${x1} ${topY} Q ${midX} ${archY} ${x2} ${topY}`;
                  return (
                    <path
                      d={d}
                      fill="none"
                      stroke="var(--state-rotate)"
                      strokeWidth={2.2}
                      strokeDasharray="4 3"
                      markerStart="url(#heap-swap-arrow)"
                      markerEnd="url(#heap-swap-arrow)"
                    />
                  );
                })()}
              </motion.g>
            )}
        </AnimatePresence>

        {/* Flat Array Slot Outlines + Fixed Index Labels */}
        <g>
          {Array.from({ length: slotCount }).map((_, idx) => {
            const x = getCellX(idx);
            const isSelected = idx === selectedIndex;
            return (
              <g key={`arr-slot-${idx}`}>
                <rect
                  x={x}
                  y={ARRAY_Y}
                  width={cellW}
                  height={CELL_H}
                  rx={8}
                  fill="var(--surface-panel)"
                  fillOpacity={0.45}
                  stroke="var(--border-subtle)"
                  strokeWidth={1.15}
                  strokeDasharray="4 3"
                />
                <text
                  x={x + cellW / 2}
                  y={ARRAY_Y + CELL_H + 16}
                  textAnchor="middle"
                  fill={isSelected ? "var(--accent)" : "var(--ink-muted)"}
                  fontSize={10}
                  fontWeight={isSelected ? 700 : 500}
                  fontFamily="var(--font-mono)"
                >
                  [{idx}]
                </text>
              </g>
            );
          })}
        </g>

        {/* Gliding Flat Array Element Cells (Synced with Tree IDs!) */}
        <g>
          <AnimatePresence initial={false}>
            {items.map((item, idx) => {
              const x = getCellX(idx);
              const tone = resolveTone(item.id, highlights);
              const paint = getTonePaint(tone);
              const isSelected = selectedItemId === item.id;

              return (
                <motion.g
                  key={`arr-${item.id}`}
                  initial={{ x, y: ARRAY_Y + 14, opacity: 0, scale: 0.85 }}
                  animate={{ x, y: ARRAY_Y, opacity: 1, scale: 1 }}
                  exit={{ y: ARRAY_Y - 14, opacity: 0, scale: 0.78 }}
                  transition={SPRING}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectItem(isSelected ? null : item.id);
                  }}
                >
                  <rect
                    width={cellW}
                    height={CELL_H}
                    rx={8}
                    fill={paint.fill}
                    stroke={isSelected ? "var(--accent)" : paint.stroke}
                    strokeWidth={isSelected ? 2.4 : paint.strokeWidth}
                    className="studio-svg-entity"
                  />
                  <text
                    x={cellW / 2}
                    y={CELL_H / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="var(--node-text)"
                    fontSize={cellW < 48 ? 11.5 : 13.5}
                    fontWeight={700}
                    fontFamily="var(--font-mono)"
                  >
                    {item.value}
                  </text>
                </motion.g>
              );
            })}
          </AnimatePresence>
        </g>
      </svg>
    </InteractiveViewport>
  );
}
