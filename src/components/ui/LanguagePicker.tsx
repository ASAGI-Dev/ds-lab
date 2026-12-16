import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Globe } from "lucide-react";
import { soundEngine } from "../../core/audio/soundEngine";
import { LOCALE_OPTIONS } from "../../core/i18n/context";
import { useI18n } from "../../core/i18n/useI18n";
import { cn } from "../../core/utils/cn";

export function LanguagePicker() {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const current =
    LOCALE_OPTIONS.find((opt) => opt.id === locale) ?? LOCALE_OPTIONS[0];

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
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
        aria-label={`${t("header.languageLabel")}: ${current.nativeLabel}`}
        title={`${t("header.languageLabel")}: ${current.nativeLabel}`}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 px-2 rounded-[var(--radius-control)] border border-line bg-panel text-xs font-mono font-semibold text-ink-secondary hover:text-ink hover:bg-subtle transition-colors",
          open && "bg-subtle text-ink border-line-strong",
        )}
      >
        <Globe className="h-3.5 w-3.5 text-accent" />
        <span>{current.shortLabel}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label={t("header.languageLabel")}
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 mt-2 w-48 rounded-[var(--radius-panel)] border border-line bg-panel p-1.5 shadow-[var(--shadow-panel)] z-50"
          >
            <div className="px-2.5 py-1 text-[10.5px] font-mono uppercase tracking-wider text-ink-muted">
              {t("header.languageLabel")}
            </div>

            <div className="flex flex-col gap-0.5">
              {LOCALE_OPTIONS.map((opt, idx) => {
                const active = opt.id === locale;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      soundEngine.playStepTick(idx + 2);
                      setLocale(opt.id);
                      setOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[var(--radius-control)] text-left transition-colors",
                      active
                        ? "bg-accent-soft text-ink"
                        : "hover:bg-subtle text-ink-secondary hover:text-ink",
                    )}
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-ink block leading-tight">
                        {opt.nativeLabel}
                      </span>
                      <span className="text-[10px] font-mono text-ink-muted">
                        {opt.shortLabel} · {opt.label}
                      </span>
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
