import { useCallback, useEffect, useState } from "react";
import { soundEngine } from "./soundEngine";

const STORAGE_KEY = "ds-lab-sound";

function readInitialSound(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "off") return false;
    if (saved === "on") return true;
  } catch {
    // Ignore restricted storage
  }
  return true;
}

export function useSound() {
  const [soundEnabled, setSoundEnabled] = useState<boolean>(readInitialSound);

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
    try {
      window.localStorage.setItem(STORAGE_KEY, soundEnabled ? "on" : "off");
    } catch {
      // Ignore restricted storage
    }
  }, [soundEnabled]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.playClick(1.15);
      }
      return next;
    });
  }, []);

  return { soundEnabled, toggleSound };
}
