import type { ReactNode } from "react";
import { FlaskConical, Volume2, VolumeX } from "lucide-react";
import type { TranslationKey } from "../../core/i18n/locales/en";
import { useI18n } from "../../core/i18n/useI18n";
import type { ThemeId } from "../../core/theme/useTheme";
import { cn } from "../../core/utils/cn";
import { LAB_MODULES, type LabModuleId } from "../../modules/registry";
import { LanguagePicker } from "../ui/LanguagePicker";
import { ThemePicker } from "../ui/ThemePicker";
import { StudioFooter } from "./StudioFooter";

interface StudioShellProps {
  readonly activeModuleId: LabModuleId;
  readonly onSelectModule: (id: LabModuleId) => void;
  readonly theme: ThemeId;
  readonly onSelectTheme: (theme: ThemeId) => void;
  readonly soundEnabled: boolean;
  readonly onToggleSound: () => void;
  readonly children: ReactNode;
}

export function StudioShell({
  activeModuleId,
  onSelectModule,
  theme,
  onSelectTheme,
  soundEnabled,
  onToggleSound,
  children,
}: StudioShellProps) {
  const { t } = useI18n();

  return (
    <div className="min-h-dvh flex flex-col bg-app text-ink">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-panel/90 backdrop-blur-md">
        <div className="mx-auto max-w-[1720px] px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="h-8 w-8 rounded-[var(--radius-control)] bg-accent-soft border border-accent/25 flex items-center justify-center text-accent">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold tracking-tight text-sm text-ink">
                  DS-Lab
                </span>
                <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-subtle text-[10px] font-mono text-ink-muted uppercase tracking-wider">
                  Studio
                </span>
              </div>
              <p className="hidden md:block text-[11px] text-ink-muted">
                {t("brand.subtitle")}
              </p>
            </div>
          </div>

          {/* Modular Lab Switcher */}
          <nav
            aria-label="Lab modules"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1 min-w-0"
          >
            {LAB_MODULES.map((mod) => {
              const isActive = mod.id === activeModuleId;
              const isPlanned = mod.status === "planned";

              return (
                <button
                  key={mod.id}
                  type="button"
                  disabled={isPlanned}
                  onClick={() => onSelectModule(mod.id)}
                  title={
                    isPlanned
                      ? `${mod.title} — coming in a future milestone`
                      : mod.tagline
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-control)] text-xs font-medium whitespace-nowrap transition-colors shrink-0",
                    isActive
                      ? "bg-subtle text-ink shadow-xs border border-line-strong/60"
                      : isPlanned
                        ? "text-ink-muted/65 cursor-not-allowed"
                        : "text-ink-secondary hover:text-ink hover:bg-subtle/60",
                  )}
                >
                  <span>{t(`nav.${mod.id}` as TranslationKey)}</span>
                  {isPlanned && (
                    <span className="px-1 py-0.5 rounded bg-subtle/80 text-[9px] font-mono uppercase tracking-wider text-ink-muted">
                      {mod.badge ?? "Soon"}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <span
              className="hidden xl:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-subtle text-[11px] font-mono text-ink-muted"
              title={t("header.shortcutsTitle")}
            >
              Space · ← →
            </span>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={
                soundEnabled ? t("header.soundOn") : t("header.soundOff")
              }
              title={soundEnabled ? t("header.soundOn") : t("header.soundOff")}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border transition-colors",
                soundEnabled
                  ? "border-line bg-panel text-ink-secondary hover:text-ink hover:bg-subtle"
                  : "border-line bg-subtle/60 text-ink-muted hover:text-ink",
              )}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>

            <LanguagePicker />
            <ThemePicker theme={theme} onSelectTheme={onSelectTheme} />
          </div>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="flex-1 mx-auto w-full max-w-[1720px] px-4 sm:px-6 py-4 sm:py-5 flex flex-col min-h-0">
        {children}
      </main>

      {/* Quiet Lab Notebook & Open-Source Feedback Footer */}
      <StudioFooter activeModuleId={activeModuleId} />
    </div>
  );
}
