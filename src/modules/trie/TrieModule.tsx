import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, Trash2, X } from "lucide-react";
import { LabWorkspace } from "../../components/layout/LabWorkspace";
import { TimelinePlayer } from "../../components/player/TimelinePlayer";
import { soundEngine } from "../../core/audio/soundEngine";
import { useTimelinePlayer } from "../../core/engine/useTimelinePlayer";
import { cn } from "../../core/utils/cn";
import { runTrieOperations } from "./engine";
import { TrieCanvas } from "./TrieCanvas";
import { TrieControls } from "./TrieControls";
import { TrieUnderTheHoodPanel } from "./TrieUnderTheHoodPanel";
import {
  queryTriePrefix,
  sanitizeWord,
  type TrieOp,
  type TriePreset,
} from "./types";

const INITIAL_TRIE_OPS: readonly TrieOp[] = [
  { type: "insert", word: "cat" },
  { type: "insert", word: "car" },
  { type: "insert", word: "card" },
  { type: "insert", word: "care" },
  { type: "insert", word: "dog" },
];

const SAMPLE_WORDS = [
  "cart",
  "cave",
  "code",
  "coder",
  "door",
  "dot",
  "app",
  "apple",
  "data",
  "dart",
];

export function TrieModule() {
  const [ops, setOps] = useState<readonly TrieOp[]>(INITIAL_TRIE_OPS);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [wordInput, setWordInput] = useState("");
  const [liveQuery, setLiveQuery] = useState("");

  const frames = useMemo(() => runTrieOperations(ops), [ops]);
  const player = useTimelinePlayer(frames);

  const pendingActionRef = useRef<
    | { kind: "play-from-op"; opIndex: number }
    | { kind: "play-from-start" }
    | { kind: "jump-end" }
    | null
  >({ kind: "jump-end" });

  const skipInitialAudioRef = useRef(true);

  useEffect(() => {
    const action = pendingActionRef.current;
    if (!action) return;
    pendingActionRef.current = null;

    if (action.kind === "jump-end") {
      skipInitialAudioRef.current = true;
      player.jumpToEnd();
    } else if (action.kind === "play-from-start") {
      skipInitialAudioRef.current = false;
      player.jumpAndPlay(0);
    } else if (action.kind === "play-from-op") {
      skipInitialAudioRef.current = false;
      const startIdx = frames.findIndex((f) => f.opIndex === action.opIndex);
      player.jumpAndPlay(startIdx >= 0 ? startIdx : 0);
    }
  }, [frames, player]);

  const currentFrame = player.currentFrame ?? frames[0];

  const lastAudioFrameRef = useRef<{ framesRef: typeof frames; index: number } | null>(
    null,
  );
  useEffect(() => {
    const prev = lastAudioFrameRef.current;
    lastAudioFrameRef.current = { framesRef: frames, index: player.currentIndex };

    if (!prev) return;
    if (prev.framesRef === frames && prev.index === player.currentIndex) return;
    if (skipInitialAudioRef.current) {
      skipInitialAudioRef.current = false;
      return;
    }

    const depth = Math.max(0, currentFrame.state.activePrefix.length - 1);
    soundEngine.playPhase(currentFrame.phase, depth);
  }, [currentFrame, frames, player.currentIndex]);

  const handleRunOp = useCallback((op: TrieOp) => {
    setSelectedNodeId(null);
    setLiveQuery("");
    setOps((prev) => {
      const next = [...prev, op];
      pendingActionRef.current = { kind: "play-from-op", opIndex: next.length };
      return next;
    });
  }, []);

  const handleRunPreset = useCallback((preset: TriePreset) => {
    setSelectedNodeId(null);
    setLiveQuery("");
    pendingActionRef.current = { kind: "play-from-start" };
    setOps(preset.ops);
  }, []);

  const handleClear = useCallback(() => {
    soundEngine.playDelete();
    setSelectedNodeId(null);
    setLiveQuery("");
    pendingActionRef.current = { kind: "jump-end" };
    setOps([]);
  }, []);

  const handleInsertSample = useCallback(() => {
    const existingWords = new Set(
      Object.values(currentFrame.state.nodes)
        .filter((n) => n.isWord)
        .map((n) => n.prefix),
    );
    const nextWord =
      SAMPLE_WORDS.find((w) => !existingWords.has(w)) ??
      SAMPLE_WORDS[Math.floor(Math.random() * SAMPLE_WORDS.length)];
    handleRunOp({ type: "insert", word: nextWord });
  }, [currentFrame.state.nodes, handleRunOp]);

  const liveMatches = useMemo(() => {
    const clean = sanitizeWord(liveQuery);
    if (!clean) return [];
    return queryTriePrefix(currentFrame.state, clean).words;
  }, [currentFrame.state, liveQuery]);

  const selectedNode =
    selectedNodeId && currentFrame.state.nodes[selectedNodeId]
      ? currentFrame.state.nodes[selectedNodeId]
      : null;

  const wordCount = currentFrame.state.totalWords;
  const letterNodes = Math.max(0, currentFrame.metrics.nodeCount - 1);
  const sharedReuses = currentFrame.metrics.extra?.sharedReuses ?? 0;

  return (
    <LabWorkspace
      player={player}
      controls={
        <TrieControls
          liveQuery={liveQuery}
          onLiveQueryChange={setLiveQuery}
          liveMatches={liveMatches}
          onRunOp={handleRunOp}
          onRunPreset={handleRunPreset}
          onClear={handleClear}
          onInsertSample={handleInsertSample}
          markers={player.markers}
          activeOpIndex={currentFrame.opIndex}
          onJumpToFrame={player.seek}
          wordInput={wordInput}
          onWordInputChange={setWordInput}
          hasOps={ops.length > 0}
        />
      }
      stage={({ transcriptOpen, onToggleTranscript }) => (
        <>
        <div className="relative rounded-[var(--radius-panel)] border border-line bg-canvas shadow-[var(--shadow-panel)] overflow-hidden flex flex-col">
          {/* Live Telemetry HUD */}
          <div className="z-10 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-line bg-panel/75 backdrop-blur-xs">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-success" />
              <h1 className="text-xs font-semibold tracking-tight text-ink">
                Prefix Trie · N-ary Autocomplete Tree
              </h1>
              {sanitizeWord(liveQuery) && (
                <span className="px-2 py-0.5 rounded bg-accent-soft text-accent-ink font-mono text-[10px] font-semibold">
                  Live: &quot;{sanitizeWord(liveQuery)}*&quot; ({liveMatches.length})
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
              <HudStat label="Words" value={String(wordCount)} tone="success" />
              <HudStat label="Letter Nodes" value={String(letterNodes)} />
              <HudStat
                label="Shared Reuses"
                value={String(sharedReuses)}
                tone={sharedReuses > 0 ? "accent" : "default"}
              />
              <HudStat
                label="Char Hops"
                value={String(currentFrame.metrics.comparisons)}
              />
            </div>
          </div>

          {/* Interactive N-ary SVG Canvas */}
          <div className="relative flex-1">
            <TrieCanvas
              frame={currentFrame}
              livePrefixQuery={liveQuery}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => {
                if (id) soundEngine.playClick(1.05);
                setSelectedNodeId(id);
                if (id && currentFrame.state.nodes[id]?.prefix) {
                  setWordInput(currentFrame.state.nodes[id].prefix);
                }
              }}
            />

            {/* Floating Selected Node Inspector */}
            {selectedNode && selectedNode.id !== currentFrame.state.rootId && (
              <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2.5 px-3 py-2 rounded-xl border border-line-strong bg-panel/95 backdrop-blur-md shadow-md">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="font-semibold text-ink">
                    prefix: &quot;{selectedNode.prefix}&quot;
                  </span>
                  <span className="text-ink-muted">·</span>
                  <span
                    className={cn(
                      selectedNode.isWord
                        ? "text-success font-semibold"
                        : "text-ink-muted",
                    )}
                  >
                    {selectedNode.isWord ? "complete word" : "shared prefix"}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleRunOp({
                        type: "prefix",
                        prefix: selectedNode.prefix,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-subtle hover:bg-accent-soft hover:text-accent text-[11px] font-medium transition-colors"
                  >
                    <Search className="h-3 w-3" />
                    Autocomplete
                  </button>
                  {selectedNode.isWord && (
                    <button
                      type="button"
                      onClick={() =>
                        handleRunOp({
                          type: "delete",
                          word: selectedNode.prefix,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-subtle hover:bg-danger-soft hover:text-danger text-[11px] font-medium transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(null)}
                    aria-label="Close node inspector"
                    className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Legend */}
            <div className="pointer-events-none hidden sm:flex items-center gap-3 absolute bottom-3 right-3 px-2.5 py-1.5 rounded-lg border border-line/80 bg-panel/80 backdrop-blur-xs text-[10.5px] text-ink-muted">
              <Dot color="var(--accent)" label="Prefix Path" />
              <Dot color="var(--state-success)" label="Complete Word (Ring)" />
              <Dot color="var(--state-danger)" label="Miss / Delete" />
            </div>
          </div>
        </div>

        {/* Reusable Time-Travel Execution Player */}
        <TimelinePlayer
          player={player}
          transcriptOpen={transcriptOpen}
          onToggleTranscript={onToggleTranscript}
        />

        {/* Under the Hood: Character Map & Why Not array.filter */}
        <TrieUnderTheHoodPanel
          frame={currentFrame}
          selectedNodeId={selectedNodeId}
          onSelectNode={(id) => {
            setSelectedNodeId(id);
            if (id && currentFrame.state.nodes[id]?.prefix) {
              setWordInput(currentFrame.state.nodes[id].prefix);
            }
          }}
        />
        </>
      )}
    />
  );
}

function HudStat({
  label,
  value,
  tone = "default",
}: {
  readonly label: string;
  readonly value: string;
  readonly tone?: "default" | "success" | "accent";
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-ink-muted">{label}</span>
      <span
        className={cn(
          "font-semibold tabular-nums",
          tone === "success"
            ? "text-success"
            : tone === "accent"
              ? "text-accent"
              : "text-ink",
        )}
      >
        {value}
      </span>
    </div>
  );
}

function Dot({
  color,
  label,
}: {
  readonly color: string;
  readonly label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span>{label}</span>
    </span>
  );
}

export default TrieModule;
