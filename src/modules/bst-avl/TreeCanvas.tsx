import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { InteractiveViewport } from "../../components/ui/InteractiveViewport";
import type { StepFrame } from "../../core/engine/types";
import { computeTreeLayout, NODE_RADIUS } from "./layout";
import type { TreeState } from "./types";

const NODE_SPRING = {
  type: "spring" as const,
  stiffness: 310,
  damping: 29,
  mass: 0.85,
};

interface TreeCanvasProps {
  readonly frame: StepFrame<TreeState>;
  readonly showBalanceFactors: boolean;
  readonly selectedNodeId: string | null;
  readonly onSelectNode: (nodeId: string | null) => void;
  readonly className?: string;
}

type NodeTone =
  | "default"
  | "path"
  | "active"
  | "pivot"
  | "success"
  | "danger";

function resolveNodeTone(
  id: string,
  highlights: StepFrame<TreeState>["highlights"],
): NodeTone {
  if (highlights.dangerIds?.includes(id)) return "danger";
  if (highlights.pivotIds?.includes(id)) return "pivot";
  if (highlights.successIds?.includes(id)) return "success";
  if (highlights.activeIds?.includes(id)) return "active";
  if (highlights.pathIds?.includes(id)) return "path";
  return "default";
}

function getTonePaint(tone: NodeTone): {
  fill: string;
  stroke: string;
  strokeWidth: number;
  ring?: string;
} {
  switch (tone) {
    case "danger":
      return {
        fill: "var(--state-danger-soft)",
        stroke: "var(--state-danger)",
        strokeWidth: 2.5,
        ring: "var(--state-danger)",
      };
    case "pivot":
      return {
        fill: "var(--state-rotate-soft)",
        stroke: "var(--state-rotate)",
        strokeWidth: 2.5,
        ring: "var(--state-rotate)",
      };
    case "success":
      return {
        fill: "var(--state-success-soft)",
        stroke: "var(--state-success)",
        strokeWidth: 2.5,
        ring: "var(--state-success)",
      };
    case "active":
      return {
        fill: "var(--accent-soft)",
        stroke: "var(--accent)",
        strokeWidth: 2.5,
        ring: "var(--accent)",
      };
    case "path":
      return {
        fill: "var(--node-fill)",
        stroke: "var(--accent)",
        strokeWidth: 2,
      };
    default:
      return {
        fill: "var(--node-fill)",
        stroke: "var(--node-stroke)",
        strokeWidth: 1.75,
      };
  }
}

export function TreeCanvas({
  frame,
  showBalanceFactors,
  selectedNodeId,
  onSelectNode,
  className,
}: TreeCanvasProps) {
  const layout = useMemo(() => computeTreeLayout(frame.state), [frame.state]);
  const { highlights } = frame;
  const pathSet = useMemo(
    () =>
      new Set<string>([
        ...(highlights.pathIds ?? []),
        ...(highlights.activeIds ?? []),
        ...(highlights.successIds ?? []),
        ...(highlights.pivotIds ?? []),
      ]),
    [highlights],
  );

  const cue = frame.state.rotationCue;
  const cuePivot = cue ? layout.nodeMap[cue.pivotId] : undefined;

  const { viewBox } = layout;
  const viewBoxStr = `${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`;

  return (
    <InteractiveViewport
      className={className ?? "min-h-[380px] sm:min-h-[450px]"}
      compact={Boolean(className)}
      onBackgroundClick={() => onSelectNode(null)}
    >
      {layout.nodes.length === 0 ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
          <div className="w-14 h-14 rounded-2xl border border-dashed border-line-strong bg-panel/70 flex items-center justify-center mb-3">
            <span className="font-mono text-xs text-ink-muted">null</span>
          </div>
          <p className="text-sm font-medium text-ink">Tree is empty</p>
          <p className="text-xs text-ink-muted mt-1 max-w-xs">
            Insert a number on the left or run{" "}
            <span className="font-medium text-ink-secondary">
              Sorted Worst Case (1..8)
            </span>{" "}
            to watch the tree take shape.
          </p>
        </div>
      ) : (
        <svg
          viewBox={viewBoxStr}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full block"
          role="img"
          aria-label={`${frame.state.mode.toUpperCase()} tree visualization with ${layout.nodes.length} nodes`}
        >
          <defs>
            <marker
              id="ds-rotate-arrow"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--state-rotate)" />
            </marker>
          </defs>

          {/* Edges layer */}
          <g>
            <AnimatePresence initial={false}>
              {layout.edges.map((edge) => {
                const isHighlighted =
                  pathSet.has(edge.parentId) && pathSet.has(edge.childId);
                const isPivotEdge =
                  highlights.pivotIds?.includes(edge.parentId) &&
                  highlights.pivotIds?.includes(edge.childId);

                const stroke = isPivotEdge
                  ? "var(--state-rotate)"
                  : isHighlighted
                    ? "var(--edge-active)"
                    : "var(--edge-stroke)";

                return (
                  <motion.line
                    key={edge.key}
                    initial={{
                      x1: edge.x1,
                      y1: edge.y1,
                      x2: edge.x1,
                      y2: edge.y1,
                      opacity: 0,
                    }}
                    animate={{
                      x1: edge.x1,
                      y1: edge.y1,
                      x2: edge.x2,
                      y2: edge.y2,
                      opacity: 1,
                    }}
                    exit={{ opacity: 0 }}
                    transition={NODE_SPRING}
                    stroke={stroke}
                    strokeWidth={isPivotEdge || isHighlighted ? 2.5 : 1.75}
                    strokeLinecap="round"
                  />
                );
              })}
            </AnimatePresence>
          </g>

          {/* Rotation direction arc overlay (2-beat "Aha!" choreography) */}
          <AnimatePresence>
            {cue && cuePivot && (
              <motion.g
                key={`cue-${cue.pivotId}-${cue.direction}-${cue.label}`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.22 }}
                style={{ originX: `${cuePivot.x}px`, originY: `${cuePivot.y}px` }}
              >
                {(() => {
                  const r = NODE_RADIUS + 14;
                  // Right rotation = clockwise arc across top; Left rotation = counter-clockwise arc across top
                  const startX =
                    cue.direction === "right"
                      ? cuePivot.x - r * 0.88
                      : cuePivot.x + r * 0.88;
                  const endX =
                    cue.direction === "right"
                      ? cuePivot.x + r * 0.88
                      : cuePivot.x - r * 0.88;
                  const startY = cuePivot.y - r * 0.32;
                  const endY = cuePivot.y - r * 0.32;
                  const sweepFlag = cue.direction === "right" ? 1 : 0;
                  const d = `M ${startX} ${startY} A ${r} ${r} 0 0 ${sweepFlag} ${endX} ${endY}`;

                  return (
                    <>
                      <path
                        d={d}
                        fill="none"
                        stroke="var(--state-rotate)"
                        strokeWidth={2.25}
                        strokeDasharray="4 3"
                        markerEnd="url(#ds-rotate-arrow)"
                      />
                      <g
                        transform={`translate(${cuePivot.x}, ${cuePivot.y - NODE_RADIUS - 32})`}
                      >
                        <rect
                          x={-72}
                          y={-12}
                          width={144}
                          height={22}
                          rx={7}
                          fill="var(--surface-panel)"
                          stroke="var(--state-rotate)"
                          strokeWidth={1.25}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          y={-1}
                          fill="var(--state-rotate)"
                          fontSize={10.5}
                          fontWeight={600}
                          fontFamily="var(--font-mono)"
                        >
                          {cue.label}
                        </text>
                      </g>
                    </>
                  );
                })()}
              </motion.g>
            )}
          </AnimatePresence>

          {/* Nodes layer */}
          <g>
            <AnimatePresence initial={false}>
              {layout.nodes.map((node) => {
                const tone = resolveNodeTone(node.id, highlights);
                const paint = getTonePaint(tone);
                const isSelected = selectedNodeId === node.id;
                const bf = node.snapshot.balanceFactor;
                const isImbalanced = Math.abs(bf) > 1;
                const bfText = bf > 0 ? `+${bf}` : `${bf}`;

                return (
                  <motion.g
                    key={node.id}
                    initial={{ x: node.x, y: node.y - 18, opacity: 0, scale: 0.72 }}
                    animate={{ x: node.x, y: node.y, opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={NODE_SPRING}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNode(isSelected ? null : node.id);
                    }}
                  >
                    {/* Focus / Selection halo */}
                    {(paint.ring || isSelected) && (
                      <circle
                        r={NODE_RADIUS + 5.5}
                        fill="none"
                        stroke={isSelected ? "var(--accent)" : paint.ring}
                        strokeWidth={isSelected ? 1.75 : 1.5}
                        strokeDasharray={isSelected ? "3 3" : undefined}
                        opacity={0.6}
                      />
                    )}

                    {/* Main node circle */}
                    <circle
                      r={NODE_RADIUS}
                      fill={paint.fill}
                      stroke={paint.stroke}
                      strokeWidth={paint.strokeWidth}
                      className="studio-svg-entity"
                    />

                    {/* Node numeric value */}
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="var(--node-text)"
                      fontSize={node.snapshot.value >= 100 || node.snapshot.value <= -10 ? 12.5 : 14}
                      fontWeight={600}
                      fontFamily="var(--font-mono)"
                    >
                      {node.snapshot.value}
                    </text>

                    {/* Live Balance Factor badge */}
                    {showBalanceFactors && (
                      <g transform={`translate(${NODE_RADIUS - 3}, ${-NODE_RADIUS + 2})`}>
                        <rect
                          x={-13}
                          y={-9}
                          width={26}
                          height={17}
                          rx={6}
                          fill={
                            isImbalanced
                              ? "var(--state-danger)"
                              : bf === 0
                                ? "var(--surface-panel)"
                                : "var(--surface-elevated)"
                          }
                          stroke={
                            isImbalanced
                              ? "var(--state-danger)"
                              : "var(--border-strong)"
                          }
                          strokeWidth={1.1}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          y={-0.25}
                          fill={
                            isImbalanced
                              ? "#ffffff"
                              : bf === 0
                                ? "var(--ink-muted)"
                                : "var(--ink-primary)"
                          }
                          fontSize={9.5}
                          fontWeight={600}
                          fontFamily="var(--font-mono)"
                        >
                          {bfText}
                        </text>
                      </g>
                    )}
                  </motion.g>
                );
              })}
            </AnimatePresence>
          </g>
        </svg>
      )}
    </InteractiveViewport>
  );
}
