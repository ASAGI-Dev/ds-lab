import { useEffect, useRef, useState } from "react";
import * as echarts from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { ECBasicOption } from "echarts/types/dist/shared";

echarts.use([
  LineChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  CanvasRenderer,
]);

export interface ChartThemeTokens {
  readonly ink: string;
  readonly muted: string;
  readonly line: string;
  readonly panel: string;
  readonly accent: string;
  readonly success: string;
  readonly warn: string;
  readonly danger: string;
  readonly rotate: string;
}

function readThemeTokens(): ChartThemeTokens {
  if (typeof window === "undefined") {
    return {
      ink: "#f1f5f9",
      muted: "#69758c",
      line: "#222938",
      panel: "#141821",
      accent: "#60a5fa",
      success: "#34d399",
      warn: "#fbbf24",
      danger: "#f87171",
      rotate: "#a78bfa",
    };
  }
  const style = getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback;

  return {
    ink: pick("--ink-primary", "#f1f5f9"),
    muted: pick("--ink-muted", "#69758c"),
    line: pick("--border-subtle", "#222938"),
    panel: pick("--surface-panel", "#141821"),
    accent: pick("--accent", "#60a5fa"),
    success: pick("--state-success", "#34d399"),
    warn: pick("--state-warn", "#fbbf24"),
    danger: pick("--state-danger", "#f87171"),
    rotate: pick("--state-rotate", "#a78bfa"),
  };
}

interface EChartBoxProps {
  readonly buildOption: (tokens: ChartThemeTokens) => ECBasicOption;
  readonly heightClass?: string;
}

export function EChartBox({
  buildOption,
  heightClass = "h-[240px]",
}: EChartBoxProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const [themeRevision, setThemeRevision] = useState(0);

  // Watch data-theme changes on <html> so ECharts re-themes live across all 4 skins
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setThemeRevision((r) => r + 1);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  // Init & ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const instance = echarts.init(el, undefined, { renderer: "canvas" });
    chartRef.current = instance;

    const ro = new ResizeObserver(() => {
      instance.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      instance.dispose();
      chartRef.current = null;
    };
  }, []);

  // Update option whenever data or theme tokens change
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const tokens = readThemeTokens();
    chart.setOption(buildOption(tokens), { notMerge: true });
  }, [buildOption, themeRevision]);

  return <div ref={containerRef} className={`w-full ${heightClass}`} />;
}
