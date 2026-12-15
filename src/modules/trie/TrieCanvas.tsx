import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { InteractiveViewport } from "../../components/ui/InteractiveViewport";
import type { StepFrame } from "../../core/engine/types";
import { computeTrieLayout, TRIE_NODE_R } from "./layout";
import { queryTriePrefix, type TrieState } from "./types";

const SPRING = {
  type: "spring" as const,
  stiffness: 300,
  damping: 28,
  mass: 0.85,
};

interface TrieCanvasProps {
  readonly frame: StepFrame<TrieState>;
  readonly livePrefixQuery: string;
  readonly selectedNodeId: string | null;
  readonly onSelectNode: (id: string | null) => void;
}

type NodeTone = "default" | "path" | "active" | "pivot" | "success" | "danger";

function getTonePaint(tone: NodeTone, isWord: boolean): {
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
    case "path":
      return {
        fill: isWord ? "var(--state-success-soft)" : "var(--node-fill)",
        stroke: isWord ? "var(--state-success)" : "var(--accent)",
        strokeWidth: 2,
      };
    default:
      return {
        fill: "var(--node-fill)",
        stroke: isWord ? "var(--state-success)" : "var(--node-stroke)",
        strokeWidth: isWord ? 2 : 1.6,
      };
  }
}

export function TrieCanvas({
  frame,
  livePrefixQuery,
  selectedNodeId,
  onSelectNode,
}: TrieCanvasProps) {
  const layout = useMemo(() => computeTrieLayout(frame.state), [frame.state]);

  // If the user is actively typing in the Live Autocomplete box, override canvas highlights live!
  const liveResult = useMemo(
    () =>
      livePrefixQuery.trim()
        ? queryTriePrefix(frame.state, livePrefixQuery)
        : null,
    [frame.state, livePrefixQuery],
  );

  const highlightSets = useMemo(() => {
    if (liveResult) {
      const pathSet = new Set([
        ...liveResult.pathNodeIds,
        ...liveResult.subtreeNodeIds,
      ]);
      const prefixTip = liveResult.pathNodeIds[liveResult.pathNodeIds.length - 1];
      return {
        danger: new Set(
          !liveResult.found && prefixTip ? [prefixTip] : [],
        ),
        pivot: new Set(
          liveResult.found && prefixTip && prefixTip !== frame.state.rootId
            ? [prefixTip]
            : [],
        ),
        success: new Set(liveResult.wordNodeIds),
        active: new Set(liveResult.pathNodeIds),
        path: pathSet,
      };
    }

    const h = frame.highlights;
    return {
      danger: new Set(h.dangerIds ?? []),
      pivot: new Set(h.pivotIds ?? []),
      success: new Set([
        ...(h.successIds ?? []),
        ...frame.state.matchedWordNodeIds,
      ]),
      active: new Set(h.activeIds ?? []),
      path: new Set([
        ...(h.pathIds ?? []),
        ...(h.activeIds ?? []),
        ...(h.successIds ?? []),
        ...(h.pivotIds ?? []),
        ...frame.state.matchedWordNodeIds,
      ]),
    };
  }, [frame.highlights, frame.state.matchedWordNodeIds, frame.state.rootId, liveResult]);

  const { viewBox } = layout;
  const viewBoxStr = `${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`;

  return (
    <InteractiveViewport
      className="min-h-[390px] sm:min-h-[455px]"
      onBackgroundClick={() => onSelectNode(null)}
    >
      <svg
        viewBox={viewBoxStr}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
        role="img"
        aria-label={`Prefix Trie with ${frame.state.totalWords} words and ${layout.nodes.length} nodes`}
      >
        {/* Curved N-ary Branch Edges */}
        <g>
          <AnimatePresence initial={false}>
            {layout.edges.map((edge) => {
              const isLit =
                highlightSets.path.has(edge.parentId) &&
                highlightSets.path.has(edge.childId);
              const isSuccessBranch =
                highlightSets.success.has(edge.childId) && isLit;

              const midY = (edge.y1 + edge.y2) / 2;
              const d = `M ${edge.x1} ${edge.y1} C ${edge.x1} ${midY}, ${edge.x2} ${midY}, ${edge.x2} ${edge.y2}`;

              const stroke = isSuccessBranch
                ? "var(--state-success)"
                : isLit
                  ? "var(--edge-active)"
                  : "var(--edge-stroke)";

              return (
                <motion.path
                  key={edge.key}
                  initial={{ opacity: 0, d }}
                  animate={{ opacity: 1, d }}
                  exit={{ opacity: 0 }}
                  transition={SPRING}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isLit ? 2.5 : 1.65}
                  strokeLinecap="round"
                />
              );
            })}
          </AnimatePresence>
        </g>

        {/* Nodes Layer */}
        <g>
          <AnimatePresence initial={false}>
            {layout.nodes.map((node) => {
              const isRoot = node.id === frame.state.rootId;
              const { isWord, char, prefix, childrenIds } = node.snapshot;
              const isSelected = selectedNodeId === node.id;

              const tone: NodeTone = highlightSets.danger.has(node.id)
                ? "danger"
                : highlightSets.pivot.has(node.id)
                  ? "pivot"
                  : highlightSets.success.has(node.id)
                    ? "success"
                    : highlightSets.active.has(node.id)
                      ? "active"
                      : highlightSets.path.has(node.id)
                        ? "path"
                        : "default";

              const paint = getTonePaint(tone, isWord);
              const isLeaf = childrenIds.length === 0;

              return (
                <motion.g
                  key={node.id}
                  initial={{ x: node.x, y: node.y - 16, opacity: 0, scale: 0.72 }}
                  animate={{ x: node.x, y: node.y, opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={SPRING}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectNode(isSelected ? null : node.id);
                  }}
                >
                  {isRoot ? (
                    <>
                      <rect
                        x={-30}
                        y={-16}
                        width={60}
                        height={32}
                        rx={10}
                        fill="var(--surface-panel)"
                        stroke={
                          isSelected || tone !== "default"
                            ? "var(--accent)"
                            : "var(--node-stroke)"
                        }
                        strokeWidth={isSelected ? 2.4 : 1.8}
                        className="studio-svg-entity"
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="var(--ink-secondary)"
                        fontSize={10.5}
                        fontWeight={700}
                        letterSpacing="0.06em"
                        fontFamily="var(--font-mono)"
                      >
                        ROOT
                      </text>
                    </>
                  ) : (
                    <>
                      {/* Selection ring */}
                      {isSelected && (
                        <circle
                          r={TRIE_NODE_R + 7}
                          fill="none"
                          stroke="var(--accent)"
                          strokeWidth={1.75}
                          strokeDasharray="3 3"
                        />
                      )}

                      {/* Terminal Word Double-Ring Halo (isWord = true) */}
                      {isWord && (
                        <circle
                          r={TRIE_NODE_R + 4}
                          fill="none"
                          stroke="var(--state-success)"
                          strokeWidth={1.6}
                          opacity={0.85}
                        />
                      )}

                      {/* Main Letter Circle */}
                      <circle
                        r={TRIE_NODE_R}
                        fill={paint.fill}
                        stroke={paint.stroke}
                        strokeWidth={paint.strokeWidth}
                        className="studio-svg-entity"
                      />

                      {/* Single Character */}
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="var(--node-text)"
                        fontSize={15}
                        fontWeight={700}
                        fontFamily="var(--font-mono)"
                      >
                        {char}
                      </text>

                      {/* Complete Word Pill Tag */}
                      {isWord && (
                        <g
                          transform={
                            isLeaf
                              ? `translate(0, ${TRIE_NODE_R + 17})`
                              : `translate(${TRIE_NODE_R + 28}, 0)`
                          }
                        >
                          <rect
                            x={-(Math.max(36, prefix.length * 6.8 + 14) / 2)}
                            y={-9}
                            width={Math.max(36, prefix.length * 6.8 + 14)}
                            height={18}
                            rx={6}
                            fill="var(--state-success-soft)"
                            stroke="var(--state-success)"
                            strokeWidth={1}
                            strokeOpacity={0.55}
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="var(--state-success)"
                            fontSize={9.5}
                            fontWeight={600}
                            fontFamily="var(--font-mono)"
                          >
                            {prefix}
                          </text>
                        </g>
                      )}
                    </>
                  )}
                </motion.g>
              );
            })}
          </AnimatePresence>
        </g>
      </svg>
    </InteractiveViewport>
  );
}
