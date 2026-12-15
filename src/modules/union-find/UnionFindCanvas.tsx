import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { InteractiveViewport } from "../../components/ui/InteractiveViewport";
import type { StepFrame } from "../../core/engine/types";
import {
  computeUfForestLayout,
  UF_NODE_R,
  UF_VIEW_H,
  UF_VIEW_W,
} from "./layout";
import { ufNodeId, type UfState } from "./types";

const SPRING = {
  type: "spring" as const,
  stiffness: 295,
  damping: 26,
  mass: 0.85,
};

// Harmonious island accent hues mapped by root index (0..7)
const ISLAND_COLORS = [
  "#3b82f6", // blue
  "#10b981", // emerald
  "#8b5cf6", // violet
  "#f59e0b", // amber
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#f97316", // orange
  "#14b8a6", // teal
] as const;

interface UnionFindCanvasProps {
  readonly frame: StepFrame<UfState>;
  readonly selectedIndex: number | null;
  readonly onSelectIndex: (idx: number | null) => void;
}

type Tone = "default" | "path" | "active" | "pivot" | "success" | "danger";

function resolveTone(
  idx: number,
  highlights: StepFrame<UfState>["highlights"],
): Tone {
  const id = ufNodeId(idx);
  if (highlights.dangerIds?.includes(id)) return "danger";
  if (highlights.pivotIds?.includes(id)) return "pivot";
  if (highlights.successIds?.includes(id)) return "success";
  if (highlights.activeIds?.includes(id)) return "active";
  if (highlights.pathIds?.includes(id)) return "path";
  return "default";
}

function getTonePaint(
  tone: Tone,
  islandColor: string,
): {
  fill: string;
  stroke: string;
  strokeWidth: number;
} {
  switch (tone) {
    case "danger":
      return {
        fill: "var(--state-danger-soft)",
        stroke: "var(--state-danger)",
        strokeWidth: 2.5,
      };
    case "pivot":
      return {
        fill: "var(--state-rotate-soft)",
        stroke: "var(--state-rotate)",
        strokeWidth: 2.5,
      };
    case "success":
      return {
        fill: "var(--state-success-soft)",
        stroke: "var(--state-success)",
        strokeWidth: 2.5,
      };
    case "active":
      return {
        fill: "var(--accent-soft)",
        stroke: "var(--accent)",
        strokeWidth: 2.5,
      };
    case "path":
      return {
        fill: "var(--node-fill)",
        stroke: "var(--accent)",
        strokeWidth: 2.1,
      };
    default:
      return {
        fill: "var(--node-fill)",
        stroke: islandColor,
        strokeWidth: 2,
      };
  }
}

export function UnionFindCanvas({
  frame,
  selectedIndex,
  onSelectIndex,
}: UnionFindCanvasProps) {
  const { state, highlights } = frame;
  const layout = useMemo(() => computeUfForestLayout(state), [state]);

  const pathSet = useMemo(
    () =>
      new Set<string>([
        ...(highlights.pathIds ?? []),
        ...(highlights.activeIds ?? []),
        ...(highlights.pivotIds ?? []),
        ...(highlights.successIds ?? []),
      ]),
    [highlights],
  );

  // Flat parent[] & rank[] array strip coordinates
  const cellW = 68;
  const cellGap = 10;
  const rowW = state.size * cellW + (state.size - 1) * cellGap;
  const rowStartX = (UF_VIEW_W - rowW) / 2;
  const parentRowY = 334;
  const rankRowY = 384;

  return (
    <InteractiveViewport
      className="min-h-[410px] sm:min-h-[470px]"
      onBackgroundClick={() => onSelectIndex(null)}
    >
      <svg
        viewBox={`0 0 ${UF_VIEW_W} ${UF_VIEW_H}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
        role="img"
        aria-label={`Union-Find forest with ${state.componentCount} connected components`}
      >
        <defs>
          <marker
            id="uf-parent-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--edge-stroke)" />
          </marker>
          <marker
            id="uf-parent-arrow-active"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--edge-active)" />
          </marker>
          <marker
            id="uf-compress-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--state-rotate)" />
          </marker>
        </defs>

        {/* Top Section Header */}
        <text
          x={UF_VIEW_W / 2}
          y={20}
          textAnchor="middle"
          fill="var(--ink-muted)"
          fontSize={10}
          fontWeight={600}
          letterSpacing="0.08em"
          fontFamily="var(--font-mono)"
        >
          MULTI-ISLAND FOREST · ARROWS POINT UP TO parent[i] ({state.componentCount}{" "}
          {state.componentCount === 1 ? "ISLAND" : "ISLANDS"})
        </text>

        {/* Soft Island Grouping Auras (only shown for multi-node islands) */}
        <g>
          <AnimatePresence initial={false}>
            {layout.islands
              .filter((isl) => isl.size > 1)
              .map((isl) => {
                const color = ISLAND_COLORS[isl.rootIndex % ISLAND_COLORS.length];
                return (
                  <motion.rect
                    key={`island-${isl.rootIndex}`}
                    initial={{
                      x: isl.x,
                      y: isl.y,
                      width: isl.width,
                      height: isl.height,
                      opacity: 0,
                    }}
                    animate={{
                      x: isl.x,
                      y: isl.y,
                      width: isl.width,
                      height: isl.height,
                      opacity: 1,
                    }}
                    exit={{ opacity: 0 }}
                    transition={SPRING}
                    rx={18}
                    fill={color}
                    fillOpacity={0.07}
                    stroke={color}
                    strokeOpacity={0.28}
                    strokeWidth={1.25}
                    strokeDasharray="5 4"
                  />
                );
              })}
          </AnimatePresence>
        </g>

        {/* Upward Child -> Parent Edges */}
        <g>
          <AnimatePresence initial={false}>
            {layout.edges.map((edge) => {
              const dx = edge.x2 - edge.x1;
              const dy = edge.y2 - edge.y1;
              const dist = Math.hypot(dx, dy) || 1;
              const ux = dx / dist;
              const uy = dy / dist;

              const sx = edge.x1 + ux * (UF_NODE_R + 2);
              const sy = edge.y1 + uy * (UF_NODE_R + 2);
              const ex = edge.x2 - ux * (UF_NODE_R + 4);
              const ey = edge.y2 - uy * (UF_NODE_R + 4);

              const isLit =
                pathSet.has(ufNodeId(edge.childIndex)) &&
                pathSet.has(ufNodeId(edge.parentIndex));

              return (
                <motion.line
                  key={edge.key}
                  initial={{ x1: sx, y1: sy, x2: ex, y2: ey, opacity: 0 }}
                  animate={{ x1: sx, y1: sy, x2: ex, y2: ey, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={SPRING}
                  stroke={isLit ? "var(--edge-active)" : "var(--edge-stroke)"}
                  strokeWidth={isLit ? 2.4 : 1.7}
                  strokeLinecap="round"
                  markerEnd={
                    isLit
                      ? "url(#uf-parent-arrow-active)"
                      : "url(#uf-parent-arrow)"
                  }
                />
              );
            })}
          </AnimatePresence>
        </g>

        {/* Path Compression Shortcut Arcs (Beat 1 Preview!) */}
        <AnimatePresence>
          {state.compressCue &&
            state.compressCue.nodeIds.map((nodeIdx, i) => {
              const from = layout.nodeMap[nodeIdx];
              const to = layout.nodeMap[state.compressCue!.rootId];
              if (!from || !to) return null;

              const curveOffset = (i % 2 === 0 ? 1 : -1) * 46;
              const midX = (from.x + to.x) / 2 + curveOffset;
              const midY = (from.y + to.y) / 2;
              const d = `M ${from.x} ${from.y - UF_NODE_R} Q ${midX} ${midY} ${to.x + (curveOffset > 0 ? 12 : -12)} ${to.y + UF_NODE_R + 2}`;

              return (
                <motion.path
                  key={`compress-${nodeIdx}-${to.index}`}
                  initial={{ opacity: 0, pathLength: 0 }}
                  animate={{ opacity: 1, pathLength: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.28 }}
                  d={d}
                  fill="none"
                  stroke="var(--state-rotate)"
                  strokeWidth={2.4}
                  strokeDasharray="5 3"
                  markerEnd="url(#uf-compress-arrow)"
                />
              );
            })}
        </AnimatePresence>

        {/* Forest Nodes */}
        <g>
          {layout.nodes.map((node) => {
            const islandColor =
              ISLAND_COLORS[node.groupRoot % ISLAND_COLORS.length];
            const tone = resolveTone(node.index, highlights);
            const paint = getTonePaint(tone, islandColor);
            const isSelected = selectedIndex === node.index;

            return (
              <motion.g
                key={node.id}
                initial={false}
                animate={{ x: node.x, y: node.y }}
                transition={SPRING}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectIndex(isSelected ? null : node.index);
                }}
              >
                {isSelected && (
                  <circle
                    r={UF_NODE_R + 6}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth={1.8}
                    strokeDasharray="3 3"
                  />
                )}

                {/* Root pill indicator */}
                {node.isRoot && (
                  <g transform={`translate(0, ${-UF_NODE_R - 12})`}>
                    <rect
                      x={-20}
                      y={-7}
                      width={40}
                      height={14}
                      rx={5}
                      fill="var(--surface-panel)"
                      stroke={islandColor}
                      strokeWidth={1}
                      strokeOpacity={0.75}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={islandColor}
                      fontSize={8}
                      fontWeight={700}
                      fontFamily="var(--font-mono)"
                    >
                      ROOT
                    </text>
                  </g>
                )}

                <circle
                  r={UF_NODE_R}
                  fill={paint.fill}
                  stroke={paint.stroke}
                  strokeWidth={paint.strokeWidth}
                  className="studio-svg-entity"
                />

                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="var(--node-text)"
                  fontSize={14}
                  fontWeight={700}
                  fontFamily="var(--font-mono)"
                >
                  {node.index}
                </text>

                {/* Tiny rank badge on roots in Optimized mode */}
                {state.mode === "optimized" && node.isRoot && node.rank > 0 && (
                  <g transform={`translate(${UF_NODE_R - 1}, ${UF_NODE_R - 2})`}>
                    <rect
                      x={-11}
                      y={-7}
                      width={22}
                      height={14}
                      rx={5}
                      fill="var(--surface-panel)"
                      stroke="var(--border-strong)"
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="var(--ink-secondary)"
                      fontSize={8}
                      fontWeight={600}
                      fontFamily="var(--font-mono)"
                    >
                      r{node.rank}
                    </text>
                  </g>
                )}
              </motion.g>
            );
          })}
        </g>

        {/* Section Divider */}
        <line
          x1={32}
          y1={290}
          x2={UF_VIEW_W - 32}
          y2={290}
          stroke="var(--border-subtle)"
          strokeWidth={1}
          strokeDasharray="4 4"
        />
        <text
          x={UF_VIEW_W / 2}
          y={310}
          textAnchor="middle"
          fill="var(--ink-muted)"
          fontSize={10}
          fontWeight={600}
          letterSpacing="0.08em"
          fontFamily="var(--font-mono)"
        >
          ACTUAL MEMORY · FLAT parent[] &amp; rank[] ARRAYS (parent[i] === i MEANS ROOT)
        </text>

        {/* Row Labels on Left */}
        <text
          x={rowStartX - 12}
          y={parentRowY + 18}
          textAnchor="end"
          dominantBaseline="central"
          fill="var(--ink-muted)"
          fontSize={10.5}
          fontWeight={600}
          fontFamily="var(--font-mono)"
        >
          parent
        </text>
        <text
          x={rowStartX - 12}
          y={rankRowY + 14}
          textAnchor="end"
          dominantBaseline="central"
          fill="var(--ink-muted)"
          fontSize={10.5}
          fontWeight={600}
          fontFamily="var(--font-mono)"
        >
          rank
        </text>

        {/* Flat parent[] & rank[] Cells */}
        <g>
          {state.parent.map((pVal, idx) => {
            const x = rowStartX + idx * (cellW + cellGap);
            const isRoot = pVal === idx;
            const islandColor =
              ISLAND_COLORS[state.groupRoot[idx] % ISLAND_COLORS.length];
            const tone = resolveTone(idx, highlights);
            const paint = getTonePaint(tone, islandColor);
            const isSelected = selectedIndex === idx;

            return (
              <g
                key={`arr-col-${idx}`}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectIndex(isSelected ? null : idx);
                }}
              >
                {/* parent[idx] cell */}
                <rect
                  x={x}
                  y={parentRowY}
                  width={cellW}
                  height={36}
                  rx={8}
                  fill={paint.fill}
                  stroke={isSelected ? "var(--accent)" : paint.stroke}
                  strokeWidth={isSelected ? 2.4 : tone !== "default" ? 2.2 : 1.5}
                  className="studio-svg-entity"
                />
                <text
                  x={x + cellW / 2}
                  y={parentRowY + 18}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="var(--node-text)"
                  fontSize={13.5}
                  fontWeight={700}
                  fontFamily="var(--font-mono)"
                >
                  {pVal}
                </text>
                {isRoot && (
                  <circle
                    cx={x + cellW - 8}
                    cy={parentRowY + 8}
                    r={3}
                    fill={islandColor}
                  />
                )}

                {/* rank[idx] cell */}
                <rect
                  x={x}
                  y={rankRowY}
                  width={cellW}
                  height={28}
                  rx={6}
                  fill="var(--surface-panel)"
                  fillOpacity={state.mode === "optimized" ? 0.9 : 0.45}
                  stroke="var(--border-subtle)"
                  strokeWidth={1.1}
                />
                <text
                  x={x + cellW / 2}
                  y={rankRowY + 14}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={
                    state.mode === "optimized"
                      ? "var(--ink-secondary)"
                      : "var(--ink-muted)"
                  }
                  fontSize={11.5}
                  fontWeight={600}
                  fontFamily="var(--font-mono)"
                >
                  {state.mode === "optimized" ? state.rank[idx] : "—"}
                </text>

                {/* Index label */}
                <text
                  x={x + cellW / 2}
                  y={rankRowY + 42}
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
      </svg>
    </InteractiveViewport>
  );
}
