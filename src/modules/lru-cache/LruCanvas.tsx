import { AnimatePresence, motion } from "motion/react";
import { InteractiveViewport } from "../../components/ui/InteractiveViewport";
import type { StepFrame } from "../../core/engine/types";
import type { LruState } from "./types";

const CARD_W = 132;
const CARD_H = 82;
const CARD_GAP = 42;
const PITCH = CARD_W + CARD_GAP;

const DLL_Y = 82;
const MAP_BOX_Y = 276;
const MAP_CARD_W = 122;
const MAP_CARD_H = 54;
const MAP_GAP = 22;

const SPRING = {
  type: "spring" as const,
  stiffness: 290,
  damping: 27,
  mass: 0.85,
};

interface LruCanvasProps {
  readonly frame: StepFrame<LruState>;
  readonly selectedNodeId: string | null;
  readonly onSelectNode: (id: string | null) => void;
  readonly className?: string;
}

type CardTone = "default" | "active" | "pivot" | "success" | "danger";

function resolveTone(
  id: string,
  highlights: StepFrame<LruState>["highlights"],
): CardTone {
  if (highlights.dangerIds?.includes(id)) return "danger";
  if (highlights.pivotIds?.includes(id)) return "pivot";
  if (highlights.successIds?.includes(id)) return "success";
  if (highlights.activeIds?.includes(id)) return "active";
  return "default";
}

function getToneColors(tone: CardTone): {
  fill: string;
  stroke: string;
  accent: string;
  strokeWidth: number;
} {
  switch (tone) {
    case "danger":
      return {
        fill: "var(--state-danger-soft)",
        stroke: "var(--state-danger)",
        accent: "var(--state-danger)",
        strokeWidth: 2.25,
      };
    case "pivot":
      return {
        fill: "var(--state-rotate-soft)",
        stroke: "var(--state-rotate)",
        accent: "var(--state-rotate)",
        strokeWidth: 2.25,
      };
    case "success":
      return {
        fill: "var(--state-success-soft)",
        stroke: "var(--state-success)",
        accent: "var(--state-success)",
        strokeWidth: 2.25,
      };
    case "active":
      return {
        fill: "var(--accent-soft)",
        stroke: "var(--accent)",
        accent: "var(--accent)",
        strokeWidth: 2.25,
      };
    default:
      return {
        fill: "var(--node-fill)",
        stroke: "var(--node-stroke)",
        accent: "var(--ink-muted)",
        strokeWidth: 1.5,
      };
  }
}

export function LruCanvas({
  frame,
  selectedNodeId,
  onSelectNode,
  className,
}: LruCanvasProps) {
  const { state, highlights } = frame;
  const slots = Math.max(state.capacity, state.order.length);
  const rowWidth = slots * CARD_W + Math.max(0, slots - 1) * CARD_GAP;
  const viewW = Math.max(760, rowWidth + 128);
  const viewH = 400;

  const startX = (viewW - rowWidth) / 2;

  // Map each DLL nodeId -> center X coordinate
  const cardCenterById: Record<string, number> = {};
  state.order.forEach((id, idx) => {
    cardCenterById[id] = startX + idx * PITCH + CARD_W / 2;
  });

  // HashMap bucket horizontal layout centered below the DLL
  const mapCount = state.mapKeys.length;
  const mapPitch = MAP_CARD_W + MAP_GAP;
  const mapRowW =
    mapCount > 0 ? mapCount * MAP_CARD_W + (mapCount - 1) * MAP_GAP : 0;
  const mapStartX = (viewW - mapRowW) / 2;
  const mapBoxPaddingX = 28;
  const mapContainerW = Math.max(460, Math.min(viewW - 48, mapRowW + mapBoxPaddingX * 2));
  const mapContainerX = (viewW - mapContainerW) / 2;

  const mapCenterByKey: Record<string, number> = {};
  state.mapKeys.forEach((key, idx) => {
    mapCenterByKey[key] = mapStartX + idx * mapPitch + MAP_CARD_W / 2;
  });

  const tailIndex = state.order.length - 1;
  const tailCenterX =
    tailIndex >= 0 ? startX + tailIndex * PITCH + CARD_W / 2 : null;
  const headCenterX = state.order.length > 0 ? startX + CARD_W / 2 : null;

  return (
    <InteractiveViewport
      className={className ?? "min-h-[390px] sm:min-h-[450px]"}
      compact={Boolean(className)}
      onBackgroundClick={() => onSelectNode(null)}
    >
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
        role="img"
        aria-label={`LRU Cache visualization with ${state.order.length} of ${state.capacity} slots used`}
      >
        <defs>
          <marker
            id="lru-arrow-right"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--border-strong)" />
          </marker>
          <marker
            id="lru-arrow-left"
            viewBox="0 0 10 10"
            refX="3"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto"
          >
            <path d="M 10 1.5 L 1 5 L 10 8.5 z" fill="var(--border-strong)" />
          </marker>
          <marker
            id="lru-wire-active"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--accent)" />
          </marker>
          <marker
            id="lru-wire-rotate"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--state-rotate)" />
          </marker>
          <marker
            id="lru-wire-danger"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--state-danger)" />
          </marker>
        </defs>

        {/* Section Header: Doubly Linked List */}
        <text
          x={viewW / 2}
          y={26}
          textAnchor="middle"
          fill="var(--ink-muted)"
          fontSize={10.5}
          fontWeight={600}
          letterSpacing="0.08em"
          fontFamily="var(--font-mono)"
        >
          DOUBLY LINKED LIST · RECENCY ORDER (O(1) POINTER REWIRE)
        </text>

        {/* Capacity Slot Outlines */}
        <g>
          {Array.from({ length: slots }).map((_, idx) => {
            const x = startX + idx * PITCH;
            return (
              <g key={`slot-${idx}`}>
                <rect
                  x={x}
                  y={DLL_Y}
                  width={CARD_W}
                  height={CARD_H}
                  rx={12}
                  fill="var(--surface-panel)"
                  fillOpacity={0.4}
                  stroke="var(--border-subtle)"
                  strokeWidth={1.25}
                  strokeDasharray="5 4"
                />
                <text
                  x={x + CARD_W / 2}
                  y={DLL_Y + CARD_H / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="var(--ink-muted)"
                  fillOpacity={0.5}
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                >
                  slot {idx + 1}
                </text>
              </g>
            );
          })}
        </g>

        {/* HEAD / TAIL Role Pointers above occupied slots */}
        <AnimatePresence>
          {headCenterX !== null && (
            <motion.g
              key="head-marker"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <rect
                x={headCenterX - 58}
                y={46}
                width={116}
                height={20}
                rx={6}
                fill="var(--state-success-soft)"
                stroke="var(--state-success)"
                strokeWidth={1}
                strokeOpacity={0.45}
              />
              <text
                x={headCenterX}
                y={56}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--state-success)"
                fontSize={9.5}
                fontWeight={600}
                fontFamily="var(--font-mono)"
              >
                HEAD · Most Recent
              </text>
            </motion.g>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {tailCenterX !== null && tailIndex > 0 && (
            <motion.g
              key="tail-marker"
              initial={{ opacity: 0, x: tailCenterX }}
              animate={{ opacity: 1, x: tailCenterX }}
              exit={{ opacity: 0 }}
              transition={SPRING}
            >
              <rect
                x={-58}
                y={46}
                width={116}
                height={20}
                rx={6}
                fill="var(--state-danger-soft)"
                stroke="var(--state-danger)"
                strokeWidth={1}
                strokeOpacity={0.45}
              />
              <text
                x={0}
                y={56}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--state-danger)"
                fontSize={9.5}
                fontWeight={600}
                fontFamily="var(--font-mono)"
              >
                TAIL · Evict Next
              </text>
            </motion.g>
          )}
        </AnimatePresence>

        {/* Doubly Linked List prev <-> next connectors between occupied slots */}
        <g>
          {state.order.slice(0, -1).map((id, idx) => {
            const x1 = startX + idx * PITCH + CARD_W + 4;
            const x2 = startX + (idx + 1) * PITCH - 4;
            const midY = DLL_Y + CARD_H / 2;
            return (
              <g key={`link-${id}-${idx}`}>
                <line
                  x1={x1}
                  y1={midY - 6}
                  x2={x2}
                  y2={midY - 6}
                  stroke="var(--border-strong)"
                  strokeWidth={1.5}
                  markerEnd="url(#lru-arrow-right)"
                />
                <line
                  x1={x1}
                  y1={midY + 6}
                  x2={x2}
                  y2={midY + 6}
                  stroke="var(--border-strong)"
                  strokeWidth={1.5}
                  markerStart="url(#lru-arrow-left)"
                />
              </g>
            );
          })}
        </g>

        {/* Animated Curved Pointer Wires: HashMap Bucket -> DLL Node */}
        <g>
          <AnimatePresence initial={false}>
            {state.mapKeys.map((key) => {
              const targetId = state.mapEntries[key];
              const x1 = mapCenterByKey[key];
              const x2 = cardCenterById[targetId];
              if (x1 === undefined || x2 === undefined) return null;

              const y1 = MAP_BOX_Y + 26; // Top of HashMap bucket card
              const y2 = DLL_Y + CARD_H + 5; // Bottom port of DLL node card
              const cY1 = y1 - 54;
              const cY2 = y2 + 54;
              const d = `M ${x1} ${y1} C ${x1} ${cY1}, ${x2} ${cY2}, ${x2} ${y2}`;

              const isActive = state.activeWireKey === key;
              const isDanger =
                isActive && highlights.dangerIds?.includes(targetId);
              const isRotate =
                isActive && highlights.pivotIds?.includes(targetId);

              const stroke = isDanger
                ? "var(--state-danger)"
                : isRotate
                  ? "var(--state-rotate)"
                  : isActive
                    ? "var(--accent)"
                    : "var(--edge-stroke)";

              const markerEnd = isDanger
                ? "url(#lru-wire-danger)"
                : isRotate
                  ? "url(#lru-wire-rotate)"
                  : isActive
                    ? "url(#lru-wire-active)"
                    : undefined;

              return (
                <motion.path
                  key={`wire-${targetId}`}
                  initial={{ opacity: 0, d }}
                  animate={{ opacity: isActive ? 1 : 0.42, d }}
                  exit={{ opacity: 0 }}
                  transition={SPRING}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isActive ? 2.6 : 1.4}
                  strokeDasharray={isActive ? undefined : "4 3"}
                  markerEnd={markerEnd}
                />
              );
            })}
          </AnimatePresence>
        </g>

        {/* Gliding Doubly Linked List Node Cards */}
        <g>
          <AnimatePresence initial={false}>
            {state.order.map((id, idx) => {
              const node = state.nodes[id];
              if (!node) return null;
              const x = startX + idx * PITCH;
              const tone = resolveTone(id, highlights);
              const paint = getToneColors(tone);
              const isSelected = selectedNodeId === id;

              return (
                <motion.g
                  key={node.id}
                  initial={{ x, y: DLL_Y - 26, opacity: 0, scale: 0.82 }}
                  animate={{ x, y: DLL_Y, opacity: 1, scale: 1 }}
                  exit={{ y: DLL_Y - 24, opacity: 0, scale: 0.78 }}
                  transition={SPRING}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectNode(isSelected ? null : node.id);
                  }}
                >
                  {/* Selection halo */}
                  {isSelected && (
                    <rect
                      x={-4}
                      y={-4}
                      width={CARD_W + 8}
                      height={CARD_H + 8}
                      rx={15}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth={1.75}
                      strokeDasharray="4 3"
                    />
                  )}

                  {/* Card body */}
                  <rect
                    width={CARD_W}
                    height={CARD_H}
                    rx={12}
                    fill={paint.fill}
                    stroke={paint.stroke}
                    strokeWidth={paint.strokeWidth}
                    className="studio-svg-entity"
                  />

                  {/* Top metadata strip: memory address + index */}
                  <text
                    x={11}
                    y={18}
                    fill="var(--ink-muted)"
                    fontSize={9.5}
                    fontFamily="var(--font-mono)"
                  >
                    {node.addr}
                  </text>
                  <text
                    x={CARD_W - 11}
                    y={18}
                    textAnchor="end"
                    fill={paint.accent}
                    fontSize={9}
                    fontWeight={600}
                    fontFamily="var(--font-mono)"
                  >
                    {idx === 0
                      ? "MRU"
                      : idx === state.order.length - 1
                        ? "LRU"
                        : `#${idx + 1}`}
                  </text>

                  {/* Divider */}
                  <line
                    x1={10}
                    y1={26}
                    x2={CARD_W - 10}
                    y2={26}
                    stroke="var(--border-subtle)"
                    strokeWidth={1}
                  />

                  {/* Key & Value */}
                  <text
                    x={CARD_W / 2}
                    y={46}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="var(--node-text)"
                    fontSize={13.5}
                    fontWeight={700}
                    fontFamily="var(--font-mono)"
                  >
                    &quot;{node.key}&quot;
                  </text>
                  <text
                    x={CARD_W / 2}
                    y={66}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="var(--ink-secondary)"
                    fontSize={11}
                    fontFamily="var(--font-mono)"
                  >
                    val: {node.value}
                  </text>

                  {/* Bottom wire port anchor */}
                  <circle
                    cx={CARD_W / 2}
                    cy={CARD_H}
                    r={3.5}
                    fill={
                      state.activeWireKey === node.key
                        ? paint.stroke
                        : "var(--surface-panel)"
                    }
                    stroke={paint.stroke}
                    strokeWidth={1.5}
                  />
                </motion.g>
              );
            })}
          </AnimatePresence>
        </g>

        {/* HashMap Container Panel (Bottom) */}
        <g>
          <rect
            x={mapContainerX}
            y={MAP_BOX_Y}
            width={mapContainerW}
            height={102}
            rx={14}
            fill="var(--surface-panel)"
            fillOpacity={0.78}
            stroke="var(--border-subtle)"
            strokeWidth={1.25}
          />
          <text
            x={viewW / 2}
            y={MAP_BOX_Y + 90}
            textAnchor="middle"
            fill="var(--ink-muted)"
            fontSize={10}
            fontWeight={600}
            letterSpacing="0.08em"
            fontFamily="var(--font-mono)"
          >
            HASHMAP · Map&lt;key, Node*&gt; (O(1) DIRECT LOOKUP)
          </text>

          {state.mapKeys.length === 0 ? (
            <text
              x={viewW / 2}
              y={MAP_BOX_Y + 48}
              textAnchor="middle"
              fill="var(--ink-muted)"
              fontSize={11.5}
              fontFamily="var(--font-mono)"
            >
              {"Map(0) { } — run a preset or put(key, val)"}
            </text>
          ) : (
            <AnimatePresence initial={false}>
              {state.mapKeys.map((key, idx) => {
                const targetId = state.mapEntries[key];
                const targetNode = state.nodes[targetId];
                if (!targetNode) return null;

                const x = mapStartX + idx * mapPitch;
                const y = MAP_BOX_Y + 26;
                const isActive = state.activeWireKey === key;
                const isDanger =
                  isActive && highlights.dangerIds?.includes(targetId);
                const isRotate =
                  isActive && highlights.pivotIds?.includes(targetId);

                const stroke = isDanger
                  ? "var(--state-danger)"
                  : isRotate
                    ? "var(--state-rotate)"
                    : isActive
                      ? "var(--accent)"
                      : "var(--border-strong)";

                const fill = isDanger
                  ? "var(--state-danger-soft)"
                  : isRotate
                    ? "var(--state-rotate-soft)"
                    : isActive
                      ? "var(--accent-soft)"
                      : "var(--surface-canvas)";

                return (
                  <motion.g
                    key={`map-${targetId}`}
                    initial={{ x, y: y + 12, opacity: 0, scale: 0.9 }}
                    animate={{ x, y, opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={SPRING}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNode(
                        selectedNodeId === targetId ? null : targetId,
                      );
                    }}
                  >
                    <rect
                      width={MAP_CARD_W}
                      height={MAP_CARD_H}
                      rx={10}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isActive ? 2 : 1.25}
                      className="studio-svg-entity"
                    />
                    {/* Top port dot */}
                    <circle
                      cx={MAP_CARD_W / 2}
                      cy={0}
                      r={3.5}
                      fill={isActive ? stroke : "var(--surface-panel)"}
                      stroke={stroke}
                      strokeWidth={1.5}
                    />
                    <text
                      x={MAP_CARD_W / 2}
                      y={21}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="var(--node-text)"
                      fontSize={12}
                      fontWeight={600}
                      fontFamily="var(--font-mono)"
                    >
                      &quot;{key}&quot;
                    </text>
                    <text
                      x={MAP_CARD_W / 2}
                      y={40}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={isActive ? stroke : "var(--ink-muted)"}
                      fontSize={10}
                      fontFamily="var(--font-mono)"
                    >
                      → {targetNode.addr}
                    </text>
                  </motion.g>
                );
              })}
            </AnimatePresence>
          )}
        </g>
      </svg>
    </InteractiveViewport>
  );
}
