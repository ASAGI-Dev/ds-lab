import { useCallback, useEffect, useMemo, useState } from "react";
import {
  extractOperationMarkers,
  type OperationMarker,
  type PlaybackSpeed,
  type StepFrame,
} from "./types";

const BASE_FRAME_MS = 720;

export interface TimelinePlayerApi<TState> {
  readonly frames: readonly StepFrame<TState>[];
  readonly currentIndex: number;
  readonly currentFrame: StepFrame<TState> | null;
  readonly totalFrames: number;
  readonly isPlaying: boolean;
  readonly speed: PlaybackSpeed;
  readonly markers: readonly OperationMarker[];
  readonly canStepBack: boolean;
  readonly canStepForward: boolean;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  stepForward: () => void;
  stepBackward: () => void;
  seek: (index: number) => void;
  jumpToStart: () => void;
  jumpToEnd: () => void;
  jumpToPrevOp: () => void;
  jumpToNextOp: () => void;
  setSpeed: (speed: PlaybackSpeed) => void;
  jumpAndPlay: (startIndex: number) => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function useTimelinePlayer<TState>(
  frames: readonly StepFrame<TState>[],
  options?: { enableKeyboard?: boolean },
): TimelinePlayerApi<TState> {
  const enableKeyboard = options?.enableKeyboard ?? true;
  const [rawIndex, setRawIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const totalFrames = frames.length;
  const maxIndex = Math.max(0, totalFrames - 1);
  const currentIndex = Math.min(rawIndex, maxIndex);
  const currentFrame = frames[currentIndex] ?? null;
  const effectivePlaying = isPlaying && currentIndex < maxIndex;

  const markers = useMemo(() => extractOperationMarkers(frames), [frames]);

  const pause = useCallback(() => setIsPlaying(false), []);

  const play = useCallback(() => {
    if (totalFrames <= 1) return;
    setRawIndex((prev) => (prev >= maxIndex ? 0 : prev));
    setIsPlaying(true);
  }, [maxIndex, totalFrames]);

  const togglePlay = useCallback(() => {
    if (effectivePlaying) {
      setIsPlaying(false);
    } else {
      play();
    }
  }, [effectivePlaying, play]);

  const seek = useCallback(
    (index: number) => {
      setIsPlaying(false);
      setRawIndex(Math.max(0, Math.min(index, maxIndex)));
    },
    [maxIndex],
  );

  const stepForward = useCallback(() => {
    setIsPlaying(false);
    setRawIndex((prev) => Math.min(prev + 1, maxIndex));
  }, [maxIndex]);

  const stepBackward = useCallback(() => {
    setIsPlaying(false);
    setRawIndex((prev) => Math.max(prev - 1, 0));
  }, []);

  const jumpToStart = useCallback(() => {
    setIsPlaying(false);
    setRawIndex(0);
  }, []);

  const jumpToEnd = useCallback(() => {
    setIsPlaying(false);
    setRawIndex(maxIndex);
  }, [maxIndex]);

  const jumpToPrevOp = useCallback(() => {
    setIsPlaying(false);
    setRawIndex((prev) => {
      for (let i = markers.length - 1; i >= 0; i--) {
        if (markers[i].startFrame < prev) {
          return markers[i].startFrame;
        }
      }
      return 0;
    });
  }, [markers]);

  const jumpToNextOp = useCallback(() => {
    setIsPlaying(false);
    setRawIndex((prev) => {
      for (let i = 0; i < markers.length; i++) {
        if (markers[i].startFrame > prev) {
          return markers[i].startFrame;
        }
      }
      return maxIndex;
    });
  }, [markers, maxIndex]);

  const jumpAndPlay = useCallback(
    (startIndex: number) => {
      const clamped = Math.max(0, Math.min(startIndex, maxIndex));
      setRawIndex(clamped);
      setIsPlaying(clamped < maxIndex);
    },
    [maxIndex],
  );

  // Adaptive playback pacing: give imbalance & rotation beats slightly more breathing room
  useEffect(() => {
    if (!effectivePlaying) return;

    const phase = frames[currentIndex]?.phase;
    const phaseMultiplier =
      phase === "imbalance"
        ? 1.45
        : phase?.startsWith("rotate-")
          ? 1.35
          : phase === "insert" || phase === "delete"
            ? 1.1
            : 1;

    const delay = Math.max(120, Math.round((BASE_FRAME_MS * phaseMultiplier) / speed));
    const timer = window.setTimeout(() => {
      setRawIndex((prev) => {
        const next = prev + 1;
        if (next >= maxIndex) {
          setIsPlaying(false);
          return maxIndex;
        }
        return next;
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [currentIndex, effectivePlaying, frames, maxIndex, speed]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!enableKeyboard) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableElement(event.target)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.code === "Space") {
        event.preventDefault();
        togglePlay();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        if (event.shiftKey) {
          jumpToNextOp();
        } else {
          stepForward();
        }
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (event.shiftKey) {
          jumpToPrevOp();
        } else {
          stepBackward();
        }
      } else if (event.key === "Home") {
        event.preventDefault();
        jumpToStart();
      } else if (event.key === "End") {
        event.preventDefault();
        jumpToEnd();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    enableKeyboard,
    jumpToEnd,
    jumpToNextOp,
    jumpToPrevOp,
    jumpToStart,
    stepBackward,
    stepForward,
    togglePlay,
  ]);

  return {
    frames,
    currentIndex,
    currentFrame,
    totalFrames,
    isPlaying: effectivePlaying,
    speed,
    markers,
    canStepBack: currentIndex > 0,
    canStepForward: currentIndex < maxIndex,
    play,
    pause,
    togglePlay,
    stepForward,
    stepBackward,
    seek,
    jumpToStart,
    jumpToEnd,
    jumpToPrevOp,
    jumpToNextOp,
    setSpeed,
    jumpAndPlay,
  };
}
