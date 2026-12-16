import { useState, type ReactNode } from "react";
import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  safePolygon,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useHover,
  useInteractions,
  useRole,
} from "@floating-ui/react";
import {
  Check,
  Copy,
  Cpu,
  FileCode2,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { soundEngine } from "../../core/audio/soundEngine";
import { cn } from "../../core/utils/cn";

export interface CodeTip {
  /** Exact expression or token in the code line to underline & annotate. */
  readonly match: string;
  readonly title: string;
  readonly badge?: string;
  /** Stacked explanatory notes rendered inside the Floating UI popover. */
  readonly notes: readonly string[];
}

export interface CodeFileTab {
  readonly filename: string;
  readonly code: string;
  readonly tips?: readonly CodeTip[];
}

export interface StructureReferenceSpec {
  readonly complexity: readonly {
    readonly op: string;
    readonly avg: string;
    readonly worst: string;
  }[];
  readonly memoryModel: string;
  readonly strengths: readonly string[];
  readonly tradeoffs: readonly string[];
  readonly files: readonly CodeFileTab[];
}

const TS_KEYWORDS = new Set([
  "class",
  "interface",
  "type",
  "const",
  "let",
  "return",
  "if",
  "else",
  "while",
  "for",
  "new",
  "private",
  "public",
  "readonly",
  "null",
  "true",
  "false",
  "undefined",
  "this",
  "of",
  "in",
  "export",
  "function",
]);

const TS_TYPES = new Set([
  "number",
  "string",
  "boolean",
  "void",
  "Map",
  "Record",
  "Math",
  "Node",
  "AvlNode",
  "DllNode",
  "TrieNode",
]);

function highlightCodeSegment(segment: string, keyPrefix: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const regex = /("[^"]*"|'[^']*')|(\b\d+\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(segment)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(
        <span key={`${keyPrefix}-${key++}`} className="text-ink-muted">
          {segment.slice(lastIndex, match.index)}
        </span>,
      );
    }

    const [full, strLit, numLit, ident] = match;
    if (strLit) {
      tokens.push(
        <span key={`${keyPrefix}-${key++}`} className="text-success">
          {strLit}
        </span>,
      );
    } else if (numLit) {
      tokens.push(
        <span key={`${keyPrefix}-${key++}`} className="text-warn">
          {numLit}
        </span>,
      );
    } else if (ident) {
      if (TS_KEYWORDS.has(ident)) {
        tokens.push(
          <span
            key={`${keyPrefix}-${key++}`}
            className="text-rotate font-medium"
          >
            {ident}
          </span>,
        );
      } else if (TS_TYPES.has(ident)) {
        tokens.push(
          <span key={`${keyPrefix}-${key++}`} className="text-accent-ink">
            {ident}
          </span>,
        );
      } else {
        tokens.push(
          <span key={`${keyPrefix}-${key++}`} className="text-ink">
            {ident}
          </span>,
        );
      }
    } else {
      tokens.push(<span key={`${keyPrefix}-${key++}`}>{full}</span>);
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < segment.length) {
    tokens.push(
      <span key={`${keyPrefix}-${key++}`} className="text-ink-muted">
        {segment.slice(lastIndex)}
      </span>,
    );
  }

  return tokens;
}

/** Floating UI hover/click popover for an annotated inline code token. */
function InlineCodeTip({
  tip,
  children,
}: {
  readonly tip: CodeTip;
  readonly children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: "top",
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(8),
      flip({ fallbackAxisSideDirection: "start", padding: 12 }),
      shift({ padding: 12 }),
    ],
  });

  const hover = useHover(context, {
    delay: { open: 110, close: 90 },
    handleClose: safePolygon(),
  });
  const click = useClick(context);
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: "tooltip" });

  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    click,
    dismiss,
    role,
  ]);

  return (
    <>
      <span
        ref={refs.setReference}
        {...getReferenceProps()}
        tabIndex={0}
        className={cn(
          "inline rounded-xs px-0.5 cursor-help underline decoration-dotted decoration-accent underline-offset-[3px] transition-colors",
          open ? "bg-accent-soft" : "bg-accent-soft/35 hover:bg-accent-soft/75",
        )}
      >
        {children}
      </span>

      {open && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={floatingStyles}
            {...getFloatingProps()}
            className="z-[70] w-72 max-w-[calc(100vw-24px)] rounded-[var(--radius-panel)] border border-line-strong bg-panel p-3 shadow-[var(--shadow-panel)] font-sans text-left"
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-semibold text-ink leading-tight">
                {tip.title}
              </span>
              {tip.badge && (
                <span className="px-1.5 py-0.5 rounded bg-accent-soft text-accent-ink font-mono text-[10px] font-semibold shrink-0">
                  {tip.badge}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              {tip.notes.map((note, idx) => (
                <p
                  key={idx}
                  className={cn(
                    "text-[11.5px] leading-relaxed",
                    idx === 0
                      ? "text-ink-secondary"
                      : "text-ink-muted pt-1.5 border-t border-line/70",
                  )}
                >
                  {note}
                </p>
              ))}
            </div>
          </div>
        </FloatingPortal>
      )}
    </>
  );
}

/** Splits a TypeScript line around annotated tip expressions while preserving syntax coloring. */
function renderHighlightedLine(
  line: string,
  lineIdx: number,
  tips?: readonly CodeTip[],
): ReactNode {
  const commentIdx = line.indexOf("//");
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : "";

  const nodes: ReactNode[] = [];

  if (tips && tips.length > 0 && codePart.length > 0) {
    // Find earliest non-overlapping tip matches in codePart
    let cursor = 0;
    let segIdx = 0;

    while (cursor < codePart.length) {
      let bestMatchIdx = -1;
      let bestTip: CodeTip | null = null;

      for (const tip of tips) {
        if (!tip.match) continue;
        const foundAt = codePart.indexOf(tip.match, cursor);
        if (
          foundAt !== -1 &&
          (bestMatchIdx === -1 ||
            foundAt < bestMatchIdx ||
            (foundAt === bestMatchIdx &&
              tip.match.length > (bestTip?.match.length ?? 0)))
        ) {
          bestMatchIdx = foundAt;
          bestTip = tip;
        }
      }

      if (bestMatchIdx === -1 || !bestTip) {
        nodes.push(
          ...highlightCodeSegment(
            codePart.slice(cursor),
            `l${lineIdx}-s${segIdx++}`,
          ),
        );
        break;
      }

      if (bestMatchIdx > cursor) {
        nodes.push(
          ...highlightCodeSegment(
            codePart.slice(cursor, bestMatchIdx),
            `l${lineIdx}-s${segIdx++}`,
          ),
        );
      }

      const matchedText = codePart.slice(
        bestMatchIdx,
        bestMatchIdx + bestTip.match.length,
      );
      nodes.push(
        <InlineCodeTip key={`l${lineIdx}-tip-${segIdx++}`} tip={bestTip}>
          {highlightCodeSegment(matchedText, `l${lineIdx}-t${segIdx}`)}
        </InlineCodeTip>,
      );

      cursor = bestMatchIdx + bestTip.match.length;
    }
  } else if (codePart.length > 0) {
    nodes.push(...highlightCodeSegment(codePart, `l${lineIdx}-raw`));
  }

  if (commentPart) {
    nodes.push(
      <span key={`l${lineIdx}-cmt`} className="text-ink-muted/80 italic">
        {commentPart}
      </span>,
    );
  }

  return nodes.length > 0 ? nodes : " ";
}

interface ReferenceCodeViewProps {
  readonly spec: StructureReferenceSpec;
}

export function ReferenceCodeView({ spec }: ReferenceCodeViewProps) {
  const [fileIdx, setFileIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const activeFile = spec.files[fileIdx] ?? spec.files[0];
  const tipCount = activeFile.tips?.length ?? 0;

  const handleCopy = () => {
    void navigator.clipboard?.writeText(activeFile.code);
    soundEngine.playClick(1.15);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="space-y-3.5">
      {/* Top Engineering Summary: Complexity + Memory + Pros/Cons */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <div className="rounded-xl border border-line bg-canvas/75 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-mono uppercase tracking-wider text-ink-muted font-semibold">
              Time Complexity &amp; Memory
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-subtle text-[10px] font-mono text-ink-secondary">
              <Cpu className="h-3 w-3 text-accent" />
              {spec.memoryModel}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
            {spec.complexity.map((row) => (
              <div
                key={row.op}
                className="rounded-lg bg-subtle/60 px-2.5 py-1.5 border border-line/70"
              >
                <span className="text-[10px] text-ink-muted block">
                  {row.op}
                </span>
                <span className="text-success font-semibold">{row.avg}</span>
                {row.worst !== row.avg && (
                  <span className="text-[10px] text-ink-muted block">
                    worst {row.worst}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-canvas/75 p-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11.5px]">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-mono uppercase tracking-wider text-success font-semibold">
              <ThumbsUp className="h-3 w-3" />
              Strengths
            </span>
            <ul className="space-y-1 text-ink-secondary leading-snug list-disc pl-4">
              {spec.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-mono uppercase tracking-wider text-warn font-semibold">
              <ThumbsDown className="h-3 w-3" />
              Tradeoffs
            </span>
            <ul className="space-y-1 text-ink-secondary leading-snug list-disc pl-4">
              {spec.tradeoffs.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* File Tabs + Interactive Tips Hint + Copy Button + Highlighted TS Code */}
      <div className="rounded-xl border border-line bg-canvas/95 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 border-b border-line bg-subtle/50">
          <div className="flex items-center gap-1 overflow-x-auto">
            {spec.files.map((file, idx) => (
              <button
                key={file.filename}
                type="button"
                onClick={() => {
                  soundEngine.playClick(1.04);
                  setFileIdx(idx);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-mono text-[11px] transition-colors shrink-0",
                  idx === fileIdx
                    ? "bg-panel text-ink font-semibold shadow-2xs border border-line"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                <FileCode2 className="h-3 w-3 text-accent" />
                {file.filename}
              </button>
            ))}

            {tipCount > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1 ml-1.5 px-2 py-0.5 rounded-md bg-accent-soft/60 text-accent-ink text-[10.5px] font-mono">
                <Sparkles className="h-3 w-3" />
                Hover underlined code ({tipCount} tips)
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-line bg-panel hover:bg-subtle text-[11px] font-mono text-ink-secondary hover:text-ink transition-colors shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-success" />
                Copied TS
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                Copy TS
              </>
            )}
          </button>
        </div>

        <pre className="p-3 font-mono text-[11.5px] leading-relaxed overflow-x-auto max-h-[320px] overflow-y-auto m-0">
          <code>
            {activeFile.code.split("\n").map((line, idx) => (
              <div key={idx} className="flex">
                <span className="select-none w-7 pr-3 text-right text-ink-muted/50 shrink-0 tabular-nums">
                  {idx + 1}
                </span>
                <span className="whitespace-pre">
                  {renderHighlightedLine(line, idx, activeFile.tips)}
                </span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
