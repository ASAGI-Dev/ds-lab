import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { StepFrame } from "../../core/engine/types";
import { soundEngine } from "../../core/audio/soundEngine";
import { cn } from "../../core/utils/cn";
import type { TreeState } from "./types";

interface TreeCodeLensProps {
  readonly frame: StepFrame<TreeState>;
  readonly selectedNodeId: string | null;
  readonly onSelectNode: (id: string | null) => void;
}

function resolveHighlightClass(
  nodeId: string,
  frame: StepFrame<TreeState>,
  selectedNodeId: string | null,
): string {
  const { highlights } = frame;
  if (highlights.dangerIds?.includes(nodeId)) {
    return "bg-danger-soft/90 border-l-2 border-danger";
  }
  if (highlights.pivotIds?.includes(nodeId)) {
    return "bg-rotate-soft/85 border-l-2 border-rotate";
  }
  if (highlights.successIds?.includes(nodeId)) {
    return "bg-success-soft/85 border-l-2 border-success";
  }
  if (highlights.activeIds?.includes(nodeId) || selectedNodeId === nodeId) {
    return "bg-accent-soft/85 border-l-2 border-accent";
  }
  return "border-l-2 border-transparent hover:bg-subtle/60";
}

function buildPlainObject(
  state: TreeState,
  id: string | null,
): Record<string, unknown> | null {
  if (!id || !state.nodes[id]) return null;
  const node = state.nodes[id];
  return {
    value: node.value,
    height: node.height,
    bf: node.balanceFactor,
    left: buildPlainObject(state, node.leftId),
    right: buildPlainObject(state, node.rightId),
  };
}

function NodeObjectLines({
  nodeId,
  propName,
  depth,
  trailingComma,
  frame,
  selectedNodeId,
  onSelectNode,
}: {
  readonly nodeId: string | null;
  readonly propName?: "left" | "right";
  readonly depth: number;
  readonly trailingComma: boolean;
  readonly frame: StepFrame<TreeState>;
  readonly selectedNodeId: string | null;
  readonly onSelectNode: (id: string | null) => void;
}) {
  const indent = depth * 16;

  if (!nodeId || !frame.state.nodes[nodeId]) {
    return (
      <div
        className="px-2 py-0.5 leading-relaxed whitespace-pre"
        style={{ paddingLeft: `${indent + 8}px` }}
      >
        {propName && (
          <>
            <span className="text-accent-ink">{propName}</span>
            <span className="text-ink-muted">: </span>
          </>
        )}
        <span className="text-ink-muted italic">null</span>
        {trailingComma && <span className="text-ink-muted">,</span>}
      </div>
    );
  }

  const node = frame.state.nodes[nodeId];
  const isLeaf = !node.leftId && !node.rightId;
  const hlClass = resolveHighlightClass(node.id, frame, selectedNodeId);
  const bfLabel =
    node.balanceFactor > 0 ? `+${node.balanceFactor}` : `${node.balanceFactor}`;

  // Compact single-line representation for leaves keeps deep trees readable!
  if (isLeaf) {
    return (
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick(1.05);
          onSelectNode(selectedNodeId === node.id ? null : node.id);
        }}
        className={cn(
          "w-full text-left px-2 py-0.5 rounded-sm leading-relaxed whitespace-pre transition-colors block",
          hlClass,
        )}
        style={{ paddingLeft: `${indent + 8}px` }}
      >
        {propName && (
          <>
            <span className="text-accent-ink">{propName}</span>
            <span className="text-ink-muted">: </span>
          </>
        )}
        <span className="text-ink-muted">{"{ "}</span>
        <span className="text-accent-ink">value</span>
        <span className="text-ink-muted">: </span>
        <span className="text-success font-semibold">{node.value}</span>
        <span className="text-ink-muted">, </span>
        <span className="text-accent-ink">left</span>
        <span className="text-ink-muted">: </span>
        <span className="text-ink-muted italic">null</span>
        <span className="text-ink-muted">, </span>
        <span className="text-accent-ink">right</span>
        <span className="text-ink-muted">: </span>
        <span className="text-ink-muted italic">null</span>
        <span className="text-ink-muted">{" }"}</span>
        {trailingComma && <span className="text-ink-muted">,</span>}
        <span className="text-ink-muted/75 ml-2">
          {"// h=1, bf=0"}
        </span>
      </button>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick(1.05);
          onSelectNode(selectedNodeId === node.id ? null : node.id);
        }}
        className={cn(
          "w-full text-left px-2 py-0.5 rounded-sm leading-relaxed whitespace-pre transition-colors block",
          hlClass,
        )}
        style={{ paddingLeft: `${indent + 8}px` }}
      >
        {propName && (
          <>
            <span className="text-accent-ink">{propName}</span>
            <span className="text-ink-muted">: </span>
          </>
        )}
        <span className="text-ink-muted">{"{ "}</span>
        <span className="text-accent-ink">value</span>
        <span className="text-ink-muted">: </span>
        <span className="text-success font-semibold">{node.value}</span>
        <span className="text-ink-muted">,</span>
        <span
          className={cn(
            "ml-2",
            Math.abs(node.balanceFactor) > 1
              ? "text-danger font-semibold"
              : "text-ink-muted/75",
          )}
        >
          {`// h=${node.height}, bf=${bfLabel}`}
        </span>
      </button>

      <NodeObjectLines
        nodeId={node.leftId}
        propName="left"
        depth={depth + 1}
        trailingComma={true}
        frame={frame}
        selectedNodeId={selectedNodeId}
        onSelectNode={onSelectNode}
      />
      <NodeObjectLines
        nodeId={node.rightId}
        propName="right"
        depth={depth + 1}
        trailingComma={false}
        frame={frame}
        selectedNodeId={selectedNodeId}
        onSelectNode={onSelectNode}
      />

      <div
        className="px-2 py-0.5 leading-relaxed whitespace-pre text-ink-muted"
        style={{ paddingLeft: `${indent + 8}px` }}
      >
        {"}"}
        {trailingComma ? "," : ""}
      </div>
    </div>
  );
}

export function TreeCodeLens({
  frame,
  selectedNodeId,
  onSelectNode,
}: TreeCodeLensProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const obj = buildPlainObject(frame.state, frame.state.rootId);
    void navigator.clipboard?.writeText(JSON.stringify(obj, null, 2));
    soundEngine.playClick(1.15);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] text-ink-secondary">
          Not an array — each circle above is literally a nested JS object pointing to{" "}
          <code className="font-mono text-ink">.left</code> (smaller) and{" "}
          <code className="font-mono text-ink">.right</code> (larger). Click any line to select that node.
        </p>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-line bg-subtle/60 hover:bg-subtle text-[11px] font-mono text-ink-secondary hover:text-ink transition-colors shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-success" />
              Copied JSON
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy JSON
            </>
          )}
        </button>
      </div>

      {/* Live Syntax-Colored Memory Snapshot */}
      <div className="rounded-xl border border-line bg-canvas/90 p-3 font-mono text-[12px] overflow-x-auto max-h-[300px] overflow-y-auto">
        <div className="px-2 pb-1 text-ink-muted">
          <span className="text-rotate">const</span>{" "}
          <span className="text-ink font-semibold">
            {frame.state.mode === "avl" ? "avlRoot" : "bstRoot"}
          </span>
          <span className="text-ink-muted">: TreeNode | null =</span>
        </div>

        <NodeObjectLines
          nodeId={frame.state.rootId}
          depth={1}
          trailingComma={false}
          frame={frame}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
      </div>
    </div>
  );
}
