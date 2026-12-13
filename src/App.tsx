import { lazy, Suspense, useState } from "react";
import { MotionConfig } from "motion/react";
import { StudioShell } from "./components/layout/StudioShell";
import { soundEngine } from "./core/audio/soundEngine";
import { useSound } from "./core/audio/useSound";
import { useTheme } from "./core/theme/useTheme";
import { BstAvlModule } from "./modules/bst-avl/BstAvlModule";
import type { LabModuleId } from "./modules/registry";

// Code-split additional lab modules into their own lazy chunks
const LruCacheModule = lazy(() => import("./modules/lru-cache/LruCacheModule"));

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { soundEnabled, toggleSound } = useSound();
  const [activeModuleId, setActiveModuleId] = useState<LabModuleId>("bst-avl");

  const handleToggleTheme = () => {
    soundEngine.playClick(theme === "dark" ? 1.1 : 0.9);
    toggleTheme();
  };

  const handleSelectModule = (id: LabModuleId) => {
    if (id === activeModuleId) return;
    soundEngine.playClick(1.06);
    setActiveModuleId(id);
  };

  return (
    <MotionConfig reducedMotion="user">
      <StudioShell
        activeModuleId={activeModuleId}
        onSelectModule={handleSelectModule}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
      >
        {activeModuleId === "bst-avl" && <BstAvlModule />}
        {activeModuleId === "lru-cache" && (
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-xs font-mono text-ink-muted">
                Loading LRU Cache Lab…
              </div>
            }
          >
            <LruCacheModule />
          </Suspense>
        )}
      </StudioShell>
    </MotionConfig>
  );
}

export default App;
