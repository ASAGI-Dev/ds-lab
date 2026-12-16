import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Maximize2, Minus, Move, Plus } from "lucide-react";
import { soundEngine } from "../../core/audio/soundEngine";
import { useI18n } from "../../core/i18n/useI18n";
import { cn } from "../../core/utils/cn";

const MIN_ZOOM = 0.55;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 0.2;
const DRAG_THRESHOLD_PX = 4;

interface InteractiveViewportProps {
  readonly children: ReactNode;
  readonly className?: string;
  readonly onBackgroundClick?: () => void;
  /** Compact hides the helper caption pill (e.g. inside side-by-side Race Mode cards). */
  readonly compact?: boolean;
}

function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(z * 100) / 100));
}

/**
 * Zero-dependency Figma/React-Flow style pan & zoom viewport.
 * Preserves inner SVG auto-fit 100% at default zoom=1, pan=(0,0) while letting
 * users freely roam, zoom in on rotations/wires, and snap back with 1 click.
 */
export function InteractiveViewport({
  children,
  className,
  onBackgroundClick,
  compact = false,
}: InteractiveViewportProps) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    moved: boolean;
  } | null>(null);

  const isTransformed = zoom !== 1 || pan.x !== 0 || pan.y !== 0;

  const resetView = useCallback(() => {
    soundEngine.playClick(1.06);
    setPan({ x: 0, y: 0 });
    setZoom(1);
  }, []);

  const stepZoom = useCallback((delta: number) => {
    soundEngine.playClick(delta > 0 ? 1.08 : 0.94);
    setZoom((z) => clampZoom(z + delta));
  }, []);

  // Native non-passive wheel listener for smooth Ctrl+Scroll / trackpad pinch zoom
  // without hijacking regular vertical page scrolling
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const factor = event.deltaY < 0 ? 0.12 : -0.12;
      setZoom((prev) => clampZoom(prev + factor));
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    // Let floating viewport toolbar buttons handle their own clicks cleanly
    if ((event.target as HTMLElement).closest("[data-viewport-control]")) {
      return;
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originPanX: pan.x,
      originPanY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
      drag.moved = true;
      setIsDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    if (drag.moved) {
      setPan({
        x: drag.originPanX + dx,
        y: drag.originPanY + dy,
      });
    }
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.moved && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    if (isDragging) {
      setIsDragging(false);
    }
  };

  const handleClick = () => {
    if (isDragging) return;
    onBackgroundClick?.();
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClick={handleClick}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest("[data-viewport-control]")) {
          return;
        }
        if (isTransformed) {
          resetView();
        }
      }}
      style={{
        backgroundPosition: `${pan.x}px ${pan.y}px`,
      }}
      className={cn(
        "relative w-full h-full studio-dot-grid select-none overflow-hidden touch-none",
        isDragging ? "cursor-grabbing" : "cursor-grab",
        className,
      )}
    >
      {/* GPU-accelerated transformed canvas layer (identity at zoom=1, pan=0 -> 100% auto-fit!) */}
      <div
        className={cn(
          "w-full h-full origin-center will-change-transform",
          !isDragging && "transition-transform duration-150 ease-out",
        )}
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
        }}
      >
        {children}
      </div>

      {/* Floating Viewport Controls (Top-Right) */}
      <div
        data-viewport-control="true"
        onClick={(e) => e.stopPropagation()}
        className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 rounded-[var(--radius-control)] border border-line bg-panel/90 backdrop-blur-md p-1 shadow-xs"
      >
        {!compact && (
          <span
            className="hidden md:inline-flex items-center gap-1 px-1.5 text-[10px] font-mono text-ink-muted"
            title="Drag canvas to pan · Ctrl/Cmd + Scroll (or pinch) to zoom · Double-click to fit"
          >
            <Move className="h-2.5 w-2.5" />
            {t("viewport.hint")}
          </span>
        )}

        <button
          type="button"
          onClick={() => stepZoom(-ZOOM_STEP)}
          disabled={zoom <= MIN_ZOOM}
          title="Zoom out"
          aria-label="Zoom out canvas"
          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-35 disabled:pointer-events-none transition-colors"
        >
          <Minus className="h-3 w-3" />
        </button>

        <span className="font-mono text-[10.5px] font-medium text-ink-secondary tabular-nums min-w-[36px] text-center">
          {Math.round(zoom * 100)}%
        </span>

        <button
          type="button"
          onClick={() => stepZoom(ZOOM_STEP)}
          disabled={zoom >= MAX_ZOOM}
          title="Zoom in"
          aria-label="Zoom in canvas"
          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-35 disabled:pointer-events-none transition-colors"
        >
          <Plus className="h-3 w-3" />
        </button>

        <button
          type="button"
          onClick={resetView}
          disabled={!isTransformed}
          title="Reset to auto-fit (or double-click canvas)"
          aria-label="Reset canvas to auto-fit"
          className={cn(
            "inline-flex h-6 items-center gap-1 px-1.5 rounded-md font-mono text-[10px] font-semibold transition-colors disabled:opacity-35 disabled:pointer-events-none",
            isTransformed
              ? "bg-accent-soft text-accent-ink hover:brightness-110"
              : "text-ink-muted",
          )}
        >
          <Maximize2 className="h-2.5 w-2.5" />
          {t("viewport.fit")}
        </button>
      </div>
    </div>
  );
}
