import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Palette } from "lucide-react";
import { soundEngine } from "../../core/audio/soundEngine";
import { THEME_OPTIONS, type ThemeId } from "../../core/theme/useTheme";
import { cn } from "../../core/utils/cn";

interface ThemePickerProps {
  readonly theme: ThemeId;
  readonly onSelectTheme: (theme: ThemeId) => void;
}

export function ThemePicker({ theme, onSelectTheme }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const current =
    THEME_OPTIONS.find((opt) => opt.id === theme) ?? THEME_OPTIONS[0];

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick(open ? 0.94 : 1.06);
          setOpen((v) => !v);
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Change studio theme (current: ${current.label})`}
        title={`Theme: ${current.label}`}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 px-2.5 rounded-[var(--radius-control)] border border-line bg-panel text-xs font-medium text-ink-secondary hover:text-ink hover:bg-subtle transition-colors",
          open && "bg-subtle text-ink border-line-strong",
        )}
      >
        <Palette className="h-3.5 w-3.5 text-accent" />
        <span className="hidden sm:inline">{current.label}</span>
        <span className="flex items-center -space-x-1 ml-0.5" aria-hidden="true">
          {current.swatches.map((hex, i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-full border border-line-strong/80"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label="Select studio theme"
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 mt-2 w-60 rounded-[var(--radius-panel)] border border-line bg-panel p-1.5 shadow-[var(--shadow-panel)] z-50"
          >
            <div className="px-2.5 py-1.5 text-[10.5px] font-mono uppercase tracking-wider text-ink-muted">
              Studio Skin
            </div>

            <div className="flex flex-col gap-0.5">
              {THEME_OPTIONS.map((opt, idx) => {
                const active = opt.id === theme;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      soundEngine.playStepTick(idx + 1);
                      onSelectTheme(opt.id);
                      setOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-[var(--radius-control)] text-left transition-colors",
                      active
                        ? "bg-accent-soft text-ink"
                        : "hover:bg-subtle text-ink-secondary hover:text-ink",
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex items-center -space-x-1 shrink-0"
                        aria-hidden="true"
                      >
                        {opt.swatches.map((hex, i) => (
                          <span
                            key={i}
                            className="h-3.5 w-3.5 rounded-full border border-black/20 shadow-2xs"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-ink block leading-tight">
                          {opt.label}
                        </span>
                        <span className="text-[10.5px] text-ink-muted block truncate">
                          {opt.tagline}
                        </span>
                      </div>
                    </div>

                    {active && (
                      <Check className="h-3.5 w-3.5 text-accent shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
