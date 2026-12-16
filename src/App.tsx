import { lazy, Suspense, useState } from "react";
import { MotionConfig } from "motion/react";
import { StudioShell } from "./components/layout/StudioShell";
import { soundEngine } from "./core/audio/soundEngine";
import { useSound } from "./core/audio/useSound";
import { I18nProvider } from "./core/i18n/I18nProvider";
import { useTheme } from "./core/theme/useTheme";
import { BstAvlModule } from "./modules/bst-avl/BstAvlModule";
import type { LabModuleId } from "./modules/registry";

// Code-split additional lab modules into their own lazy chunks
const LruCacheModule = lazy(() => import("./modules/lru-cache/LruCacheModule"));
const BinaryHeapModule = lazy(
  () => import("./modules/binary-heap/BinaryHeapModule"),
);
const TrieModule = lazy(() => import("./modules/trie/TrieModule"));
const UnionFindModule = lazy(
  () => import("./modules/union-find/UnionFindModule"),
);
const SortingModule = lazy(() => import("./modules/sorting/SortingModule"));
const RaceModeModule = lazy(() => import("./modules/race-mode/RaceModeModule"));

export function App() {
  const { theme, setTheme } = useTheme();
  const { soundEnabled, toggleSound } = useSound();
  const [activeModuleId, setActiveModuleId] = useState<LabModuleId>("bst-avl");

  const handleSelectModule = (id: LabModuleId) => {
    if (id === activeModuleId) return;
    soundEngine.playClick(1.06);
    setActiveModuleId(id);
  };

  return (
    <I18nProvider>
      <MotionConfig reducedMotion="user">
        <StudioShell
        activeModuleId={activeModuleId}
        onSelectModule={handleSelectModule}
        theme={theme}
        onSelectTheme={setTheme}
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
        {activeModuleId === "binary-heap" && (
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-xs font-mono text-ink-muted">
                Loading Binary Heap Lab…
              </div>
            }
          >
            <BinaryHeapModule />
          </Suspense>
        )}
        {activeModuleId === "trie" && (
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-xs font-mono text-ink-muted">
                Loading Prefix Trie Lab…
              </div>
            }
          >
            <TrieModule />
          </Suspense>
        )}
        {activeModuleId === "union-find" && (
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-xs font-mono text-ink-muted">
                Loading Union-Find Lab…
              </div>
            }
          >
            <UnionFindModule />
          </Suspense>
        )}
        {activeModuleId === "sorting" && (
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-xs font-mono text-ink-muted">
                Loading Sorting Lab…
              </div>
            }
          >
            <SortingModule />
          </Suspense>
        )}
        {activeModuleId === "race-mode" && (
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-xs font-mono text-ink-muted">
                Loading Race Mode &amp; Benchmark Arena…
              </div>
            }
          >
            <RaceModeModule />
          </Suspense>
        )}
        </StudioShell>
      </MotionConfig>
    </I18nProvider>
  );
}

export default App;
