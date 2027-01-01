import { useMemo, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useKitMotion } from "@/components/kit/kitMotion";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type Metric = { value: number; prefix?: string; suffix?: string; label: string };

type MetricsPhotoGrowProps = {
  tag?: string;
  title?: string;
  imageSrc?: string;
  imageAlt?: string;
  items?: Metric[];
  ariaLabel?: string;
  className?: string;
};

type RangeKey = "1M" | "3M" | "1Y" | "ALL";
type ChartMode = "candles" | "line";

type CandlePoint = {
  id: string;
  index: number;
  x: number;
  openNorm: number;
  highNorm: number;
  lowNorm: number;
  closeNorm: number;
  maNorm: number;
  openY: number;
  highY: number;
  lowY: number;
  closeY: number;
  maY: number;
  up: boolean;
  volume: number;
};

type ChartLayout = {
  w: number;
  h: number;
  padL: number;
  padR: number;
  padT: number;
  plotW: number;
  priceTop: number;
  priceH: number;
  sepY: number;
  volTop: number;
  volH: number;
  bodyRatio: number;
  maxBodyW: number;
};

const defaults: Metric[] = [
  { value: 120, suffix: "+", label: "Launches" },
  { value: 14, label: "Years in practice" },
  { value: 9, label: "Design awards" },
  { value: 38, label: "Founders served" },
];

const RANGE_OPTIONS: { key: RangeKey; bars: number }[] = [
  { key: "1M", bars: 16 },
  { key: "3M", bars: 24 },
  { key: "1Y", bars: 32 },
  { key: "ALL", bars: 40 },
];

// 40-bar illustrative OHLCV close curves (normalized 0..1, ending at 1.0)
const CURVE_PRESETS: number[][] = [
  [
    0.16, 0.19, 0.17, 0.22, 0.25, 0.21, 0.24, 0.28, 0.26, 0.31,
    0.35, 0.32, 0.38, 0.42, 0.39, 0.46, 0.44, 0.51, 0.55, 0.49,
    0.53, 0.58, 0.62, 0.57, 0.64, 0.68, 0.65, 0.71, 0.75, 0.70,
    0.76, 0.81, 0.78, 0.85, 0.88, 0.84, 0.91, 0.95, 0.93, 1.0,
  ],
  [
    0.64, 0.68, 0.65, 0.67, 0.72, 0.70, 0.69, 0.74, 0.77, 0.73,
    0.76, 0.80, 0.78, 0.82, 0.79, 0.84, 0.86, 0.83, 0.87, 0.85,
    0.88, 0.90, 0.86, 0.89, 0.91, 0.88, 0.92, 0.94, 0.91, 0.93,
    0.95, 0.92, 0.96, 0.94, 0.97, 0.95, 0.98, 0.96, 0.98, 1.0,
  ],
  [
    0.91, 0.95, 0.92, 0.96, 0.94, 0.98, 0.93, 0.97, 0.95, 0.99,
    0.94, 0.98, 0.96, 1.0, 0.95, 0.97, 0.94, 0.99, 0.96, 0.98,
    0.95, 1.0, 0.97, 0.94, 0.98, 0.96, 0.99, 0.95, 0.97, 1.0,
    0.96, 0.98, 0.95, 0.99, 0.97, 1.0, 0.96, 0.99, 0.97, 1.0,
  ],
  [
    0.22, 0.27, 0.24, 0.30, 0.28, 0.34, 0.39, 0.35, 0.42, 0.40,
    0.45, 0.50, 0.46, 0.52, 0.48, 0.56, 0.61, 0.57, 0.63, 0.59,
    0.65, 0.69, 0.64, 0.71, 0.74, 0.70, 0.76, 0.79, 0.75, 0.82,
    0.85, 0.80, 0.87, 0.89, 0.86, 0.92, 0.94, 0.91, 0.96, 1.0,
  ],
];

const VOLUME_PATTERN = [
  0.34, 0.52, 0.29, 0.66, 0.48, 0.39, 0.78, 0.55, 0.43, 0.71,
  0.86, 0.46, 0.62, 0.81, 0.38, 0.68, 0.74, 0.51, 0.89, 0.64,
  0.56, 0.92, 0.42, 0.77, 0.61, 0.84, 0.49, 0.73, 0.66, 0.90,
  0.54, 0.79, 0.45, 0.87, 0.70, 0.58, 0.94, 0.76, 0.63, 0.98,
];

const DESKTOP_LAYOUT: ChartLayout = {
  w: 680,
  h: 310,
  padL: 10,
  padR: 10,
  padT: 14,
  plotW: 660,
  priceTop: 18,
  priceH: 204,
  sepY: 236,
  volTop: 248,
  volH: 54,
  bodyRatio: 0.58,
  maxBodyW: 11,
};

const COMPACT_LAYOUT: ChartLayout = {
  w: 360,
  h: 240,
  padL: 6,
  padR: 6,
  padT: 12,
  plotW: 348,
  priceTop: 14,
  priceH: 156,
  sepY: 180,
  volTop: 190,
  volH: 42,
  bodyRatio: 0.58,
  maxBodyW: 8,
};

const COMPACT_QUERY = "(max-width: 639px)";

const subscribeCompact = (onStoreChange: () => void) => {
  const mq = window.matchMedia(COMPACT_QUERY);
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
};

const getCompactSnapshot = () => window.matchMedia(COMPACT_QUERY).matches;
const getCompactServerSnapshot = () => false;

const useIsCompact = () =>
  useSyncExternalStore(subscribeCompact, getCompactSnapshot, getCompactServerSnapshot);

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const expoOut = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

const formatValue = (value: number, item: Metric) => {
  const decimals = (String(item.value).split(".")[1] ?? "").length;
  return `${item.prefix ?? ""}${value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${item.suffix ?? ""}`;
};

const formatTick = (value: number, item: Metric) => {
  const rounded = item.value >= 20 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${item.prefix ?? ""}${rounded.toLocaleString("en-US")}${item.suffix ?? ""}`;
};

const deriveTicker = (label: string, index: number) => {
  const firstWord = label.trim().split(/\s+/)[0]?.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() ?? "";
  if (!firstWord) return `IDX${String(index + 1).padStart(2, "0")}`;
  if (firstWord.length <= 5) return firstWord;
  const compressed = `${firstWord[0]}${firstWord.slice(1).replace(/[AEIOU]/g, "")}`;
  return (compressed.length >= 3 ? compressed : firstWord).slice(0, 5);
};

const computeSeriesStats = (seriesIndex: number, barCount: number) => {
  const full = CURVE_PRESETS[seriesIndex % CURVE_PRESETS.length];
  const slice = full.slice(-barCount);
  const first = slice[0] ?? 1;
  const last = slice[slice.length - 1] ?? 1;
  const high = Math.max(...slice);
  const low = Math.min(...slice);
  const avg = slice.reduce((acc, v) => acc + v, 0) / Math.max(1, slice.length);
  const pctChange = first > 0 ? ((last - first) / first) * 100 : 0;
  const rangePos = high > low ? clamp01((last - low) / (high - low)) : 1;
  return { slice, first, last, high, low, avg, pctChange, rangePos };
};

const buildCandles = (seriesIndex: number, barCount: number, layout: ChartLayout) => {
  const full = CURVE_PRESETS[seriesIndex % CURVE_PRESETS.length];
  const startOffset = Math.max(0, full.length - barCount);
  const raw = full.slice(startOffset);

  const rawPoints = raw.map((closeNorm, i) => {
    const absIdx = startOffset + i;
    const openNorm = absIdx === 0 ? Math.max(0.05, closeNorm - 0.035) : full[absIdx - 1];
    const spread = 0.018 + ((absIdx * 7 + seriesIndex * 3) % 5) * 0.008;
    const highNorm = Math.min(1.03, Math.max(openNorm, closeNorm) + spread * 0.72);
    const lowNorm = Math.max(0.02, Math.min(openNorm, closeNorm) - spread);
    // 7-bar simple moving average from full curve for continuity
    const maStart = Math.max(0, absIdx - 6);
    const maWindow = full.slice(maStart, absIdx + 1);
    const maNorm = maWindow.reduce((sum, n) => sum + n, 0) / maWindow.length;
    return {
      absIdx,
      openNorm,
      highNorm,
      lowNorm,
      closeNorm,
      maNorm,
      up: closeNorm >= openNorm,
      volume: VOLUME_PATTERN[absIdx % VOLUME_PATTERN.length],
    };
  });

  const minRaw = Math.min(...rawPoints.map((p) => p.lowNorm));
  const maxRaw = Math.max(...rawPoints.map((p) => p.highNorm));
  const span = Math.max(0.08, maxRaw - minRaw);
  const minVal = Math.max(0, minRaw - span * 0.14);
  const maxVal = maxRaw + span * 0.08;
  const domain = Math.max(0.1, maxVal - minVal);

  const yFor = (n: number) =>
    layout.priceTop + (1 - clamp01((n - minVal) / domain)) * layout.priceH;

  const candles: CandlePoint[] = rawPoints.map((p, i) => {
    const x =
      rawPoints.length === 1
        ? layout.padL + layout.plotW / 2
        : layout.padL + (i / (rawPoints.length - 1)) * layout.plotW;
    return {
      id: `bar-${seriesIndex}-${barCount}-${i}`,
      index: i,
      x,
      openNorm: p.openNorm,
      highNorm: p.highNorm,
      lowNorm: p.lowNorm,
      closeNorm: p.closeNorm,
      maNorm: p.maNorm,
      openY: yFor(p.openNorm),
      highY: yFor(p.highNorm),
      lowY: yFor(p.lowNorm),
      closeY: yFor(p.closeNorm),
      maY: yFor(p.maNorm),
      up: p.up,
      volume: p.volume,
    };
  });

  return { candles, minVal, maxVal, domain, yFor };
};

const Sparkline = ({ seriesIndex, barCount, active }: { seriesIndex: number; barCount: number; active: boolean }) => {
  const { slice } = useMemo(() => computeSeriesStats(seriesIndex, barCount), [seriesIndex, barCount]);
  const w = 56;
  const h = 20;
  const min = Math.min(...slice);
  const max = Math.max(...slice);
  const span = Math.max(0.05, max - min);
  const coords = slice.map((v, i) => {
    const x = (i / Math.max(1, slice.length - 1)) * (w - 3) + 1;
    const y = h - 2 - ((v - min) / span) * (h - 4);
    return { x, y };
  });
  const d = coords.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
  const last = coords[coords.length - 1];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="h-[1.25rem] w-[3.5rem] shrink-0 overflow-visible">
      <path
        d={d}
        fill="none"
        stroke={active ? "var(--accent)" : "var(--foreground)"}
        strokeOpacity={active ? 1 : 0.45}
        strokeWidth={1.35}
        strokeLinejoin="miter"
      />
      {last && (
        <circle
          cx={last.x}
          cy={last.y}
          r={2}
          fill={active ? "var(--accent)" : "var(--foreground)"}
          fillOpacity={active ? 1 : 0.6}
        />
      )}
    </svg>
  );
};

const MarketChartPanel = ({
  items,
  activeIndex,
  range,
  onRangeChange,
  live,
}: {
  items: Metric[];
  activeIndex: number;
  range: RangeKey;
  onRangeChange: (next: RangeKey) => void;
  live: boolean;
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const inView = useInView(panelRef, { once: true, amount: 0.2 });
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [mode, setMode] = useState<ChartMode>("candles");
  const isCompact = useIsCompact();
  const layout = isCompact ? COMPACT_LAYOUT : DESKTOP_LAYOUT;
  const { ease } = useKitMotion();

  const barCount = RANGE_OPTIONS.find((r) => r.key === range)?.bars ?? 40;
  const activeItem = items[activeIndex] ?? items[0];
  const ticker = deriveTicker(activeItem.label, activeIndex);

  const { candles, minVal, domain } = useMemo(
    () => buildCandles(activeIndex, barCount, layout),
    [activeIndex, barCount, layout],
  );
  const stats = useMemo(
    () => computeSeriesStats(activeIndex, barCount),
    [activeIndex, barCount],
  );

  const linePath = useMemo(
    () => candles.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.closeY.toFixed(1)}`).join(" "),
    [candles],
  );
  const maPath = useMemo(
    () => candles.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.maY.toFixed(1)}`).join(" "),
    [candles],
  );
  const areaPath = useMemo(() => {
    if (!candles.length) return "";
    const base = layout.priceTop + layout.priceH;
    const first = candles[0];
    const last = candles[candles.length - 1];
    return `${linePath} L${last.x.toFixed(1)},${base.toFixed(1)} L${first.x.toFixed(1)},${base.toFixed(1)} Z`;
  }, [candles, layout.priceTop, layout.priceH, linePath]);

  const lastIndex = Math.max(0, candles.length - 1);
  const focusPoint = hoveredIndex !== null ? candles[hoveredIndex] : candles[lastIndex];
  const latestPoint = candles[lastIndex];
  const isCurrentPoint = hoveredIndex === null || hoveredIndex === lastIndex;
  const readoutText = isCurrentPoint
    ? formatValue(activeItem.value, activeItem)
    : formatTick(activeItem.value * (focusPoint?.closeNorm ?? 1), activeItem);

  const barDeltaPct = focusPoint && focusPoint.openNorm > 0
    ? ((focusPoint.closeNorm - focusPoint.openNorm) / focusPoint.openNorm) * 100
    : stats.pctChange;
  const displayDeltaPct = isCurrentPoint ? stats.pctChange : barDeltaPct;
  const isPositive = displayDeltaPct >= 0;

  const yFractions = [0, 0.25, 0.5, 0.75, 1];
  const xTickIndices = useMemo(() => {
    if (candles.length <= 1) return [0];
    const steps = isCompact ? 3 : 4;
    const out: number[] = [];
    for (let s = 0; s <= steps; s++) {
      out.push(Math.round((s / steps) * (candles.length - 1)));
    }
    return out;
  }, [candles.length, isCompact]);

  const stepW = layout.plotW / Math.max(1, candles.length - 1);
  const bodyW = Math.min(layout.maxBodyW, Math.max(3, stepW * layout.bodyRatio));
  const volBarW = Math.max(2.5, bodyW * 0.9);
  const show = !live || inView;
  const gradId = `market-area-${activeIndex}-${range}`;

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * layout.w;
    const t = clamp01((relX - layout.padL) / layout.plotW);
    setHoveredIndex(Math.round(t * lastIndex));
  };

  const handlePointerLeave = () => setHoveredIndex(null);

  const formatBarLabel = (idx: number) => {
    const remaining = lastIndex - idx;
    if (remaining === 0) return "NOW";
    return `T-${String(remaining).padStart(2, "0")}`;
  };

  const latestClosePct = latestPoint ? (latestPoint.closeY / layout.h) * 100 : 20;
  const focusClosePct = focusPoint ? (focusPoint.closeY / layout.h) * 100 : latestClosePct;
  const focusXPct = focusPoint ? (focusPoint.x / layout.w) * 100 : 100;

  return (
    <div
      ref={panelRef}
      className="relative flex min-w-0 flex-col bg-background lg:col-span-8"
    >
      {/* Terminal header */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-foreground/10 px-[clamp(0.875rem,1.6vw,1.375rem)] py-[clamp(0.75rem,1.3vw,1rem)]">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[length:var(--text-label)] uppercase leading-none tracking-[var(--label-tracking)]">
            <span className="bg-accent px-1.5 py-[0.2rem] text-accent-foreground">
              {ticker}
            </span>
            <span className="truncate text-muted-foreground">{activeItem.label}</span>
            <span className="text-foreground/30">/</span>
            <span className="text-muted-foreground">{range}</span>
          </div>
          <div className="flex flex-wrap items-baseline gap-3">
            <p className="font-mono text-[length:clamp(1.625rem,1.1rem+1.6vw,2.375rem)] leading-none tracking-[-0.04em] tabular-nums text-foreground">
              {readoutText}
            </p>
            <span
              className={cn(
                "font-mono text-[length:var(--text-label)] leading-none tracking-[var(--label-tracking)] tabular-nums",
                isPositive ? "text-accent" : "text-muted-foreground",
              )}
            >
              {isPositive ? "▲ +" : "▼ "}
              {Math.abs(displayDeltaPct).toFixed(1)}%
            </span>
            <span className="font-mono text-[0.6875rem] uppercase leading-none tracking-[var(--label-tracking)] text-muted-foreground">
              {isCurrentPoint ? "Current" : formatBarLabel(focusPoint?.index ?? lastIndex)}
            </span>
          </div>
        </div>

        {/* Controls: Range + Chart Mode */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center border border-foreground/15" role="group" aria-label="Chart range">
            {RANGE_OPTIONS.map((opt) => {
              const selected = opt.key === range;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    onRangeChange(opt.key);
                    setHoveredIndex(null);
                  }}
                  className={cn(
                    "h-[1.875rem] px-2.5 font-mono text-[0.6875rem] uppercase leading-none tracking-[var(--label-tracking)] transition-colors duration-150",
                    selected
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
                  )}
                >
                  {opt.key}
                </button>
              );
            })}
          </div>

          <div className="flex items-center border border-foreground/15" role="group" aria-label="Chart style">
            <button
              type="button"
              aria-pressed={mode === "candles"}
              aria-label="Candlestick view"
              title="Candles"
              onClick={() => setMode("candles")}
              className={cn(
                "flex h-[1.875rem] w-[2rem] items-center justify-center transition-colors duration-150",
                mode === "candles"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
              )}
            >
              <svg viewBox="0 0 14 14" aria-hidden="true" className="size-[0.875rem]" fill="none" stroke="currentColor" strokeWidth="1.2">
                <path d="M4 2v10M10 3v8" />
                <rect x="2.5" y="4.5" width="3" height="4" fill="currentColor" stroke="none" />
                <rect x="8.5" y="5" width="3" height="4.5" />
              </svg>
            </button>
            <button
              type="button"
              aria-pressed={mode === "line"}
              aria-label="Line view"
              title="Line"
              onClick={() => setMode("line")}
              className={cn(
                "flex h-[1.875rem] w-[2rem] items-center justify-center transition-colors duration-150",
                mode === "line"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
              )}
            >
              <svg viewBox="0 0 14 14" aria-hidden="true" className="size-[0.875rem]" fill="none" stroke="currentColor" strokeWidth="1.3">
                <path d="M1.5 10.5L5 7l2.5 2L12.5 3.5" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* OHLC telemetry bar */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-foreground/10 bg-foreground/[0.02] px-[clamp(0.875rem,1.6vw,1.375rem)] py-1.5 font-mono text-[0.6875rem] uppercase leading-none tracking-[var(--label-tracking)] tabular-nums">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-muted-foreground">
            O <span className="text-foreground">{formatTick(activeItem.value * (focusPoint?.openNorm ?? 1), activeItem)}</span>
          </span>
          <span className="text-muted-foreground">
            H <span className="text-foreground">{formatTick(activeItem.value * (focusPoint?.highNorm ?? 1), activeItem)}</span>
          </span>
          <span className="text-muted-foreground">
            L <span className="text-foreground">{formatTick(activeItem.value * (focusPoint?.lowNorm ?? 1), activeItem)}</span>
          </span>
          <span className="text-muted-foreground">
            C <span className={cn(focusPoint?.up ? "text-accent" : "text-foreground")}>{formatTick(activeItem.value * (focusPoint?.closeNorm ?? 1), activeItem)}</span>
          </span>
          <span className="hidden text-muted-foreground sm:inline">
            MA7 <span className="text-foreground/80">{formatTick(activeItem.value * (focusPoint?.maNorm ?? 1), activeItem)}</span>
          </span>
        </div>
        <span className="hidden text-muted-foreground sm:inline">
          BAR {String((focusPoint?.index ?? lastIndex) + 1).padStart(2, "0")}/{String(candles.length).padStart(2, "0")}
        </span>
      </div>

      {/* Chart body */}
      <div className="relative flex-1 px-[clamp(0.625rem,1.2vw,1rem)] py-[clamp(0.625rem,1.1vw,0.875rem)]">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-x-1.5 gap-y-1.5 sm:gap-x-2">
          <div className="relative min-w-0">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${layout.w} ${layout.h}`}
              className="block h-auto w-full touch-pan-y select-none overflow-visible"
              role="img"
              aria-label={`${activeItem.label} chart showing ${formatValue(activeItem.value, activeItem)}`}
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity={mode === "line" ? "0.34" : "0.14"} />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Horizontal price grid */}
              {yFractions.map((frac) => {
                const y = layout.priceTop + (1 - frac) * layout.priceH;
                return (
                  <line
                    key={`hy-${frac}`}
                    x1={layout.padL}
                    x2={layout.w - layout.padR}
                    y1={y}
                    y2={y}
                    stroke="var(--foreground)"
                    strokeOpacity={0.07}
                    strokeDasharray="2 4"
                    strokeWidth={1}
                  />
                );
              })}

              {/* Vertical time grid */}
              {xTickIndices.map((idx) => {
                const pt = candles[idx];
                if (!pt) return null;
                return (
                  <line
                    key={`vx-${idx}`}
                    x1={pt.x}
                    x2={pt.x}
                    y1={layout.priceTop}
                    y2={layout.volTop + layout.volH}
                    stroke="var(--foreground)"
                    strokeOpacity={0.05}
                    strokeWidth={1}
                  />
                );
              })}

              {/* Pane separator */}
              <line
                x1={layout.padL}
                x2={layout.w - layout.padR}
                y1={layout.sepY}
                y2={layout.sepY}
                stroke="var(--foreground)"
                strokeOpacity={0.12}
                strokeWidth={1}
              />
              <text
                x={layout.padL}
                y={layout.volTop - 2}
                fill="var(--muted-foreground)"
                fontSize={isCompact ? 8 : 9}
                fontFamily="var(--font-label)"
                letterSpacing="0.06em"
                opacity={0.75}
              >
                VOL
              </text>

              {/* Area glow */}
              <motion.path
                key={`area-${activeIndex}-${range}-${mode}`}
                d={areaPath}
                fill={`url(#${gradId})`}
                initial={live ? { opacity: 0 } : false}
                animate={show ? { opacity: 1 } : undefined}
                transition={{ duration: 0.7, ease }}
              />

              {/* Moving average curve */}
              <motion.path
                key={`ma-${activeIndex}-${range}`}
                d={maPath}
                fill="none"
                stroke="var(--foreground)"
                strokeOpacity={0.38}
                strokeWidth={1}
                strokeDasharray="3 3"
                initial={live ? { pathLength: 0 } : false}
                animate={show ? { pathLength: 1 } : undefined}
                transition={{ duration: 0.9, ease }}
              />

              {/* Candles mode */}
              {mode === "candles" &&
                candles.map((pt, i) => {
                  const bodyTop = Math.min(pt.openY, pt.closeY);
                  const bodyH = Math.max(2, Math.abs(pt.closeY - pt.openY));
                  const isActive = hoveredIndex === i;
                  const dimmed = hoveredIndex !== null && !isActive;
                  return (
                    <g key={pt.id} style={{ opacity: dimmed ? 0.38 : 1 }}>
                      <motion.g
                        initial={live ? { opacity: 0 } : false}
                        animate={show ? { opacity: 1 } : undefined}
                        transition={{ duration: 0.3, delay: live ? i * 0.01 : 0 }}
                      >
                        <line
                          x1={pt.x}
                          x2={pt.x}
                          y1={pt.highY}
                          y2={pt.lowY}
                          stroke={pt.up ? "var(--accent)" : "var(--foreground)"}
                          strokeOpacity={pt.up ? 0.95 : 0.6}
                          strokeWidth={1}
                        />
                        <rect
                          x={pt.x - bodyW / 2}
                          y={bodyTop}
                          width={bodyW}
                          height={bodyH}
                          fill={pt.up ? "var(--accent)" : "var(--background)"}
                          stroke={pt.up ? "var(--accent)" : "var(--foreground)"}
                          strokeOpacity={pt.up ? 1 : 0.7}
                          strokeWidth={1}
                        />
                      </motion.g>
                    </g>
                  );
                })}

              {/* Line mode */}
              {mode === "line" && (
                <motion.path
                  key={`line-${activeIndex}-${range}`}
                  d={linePath}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  strokeLinejoin="miter"
                  initial={live ? { pathLength: 0, opacity: 0.4 } : false}
                  animate={show ? { pathLength: 1, opacity: 1 } : undefined}
                  transition={{ duration: 0.95, ease }}
                />
              )}

              {/* Volume bars */}
              {candles.map((pt, i) => {
                const barH = pt.volume * layout.volH;
                const baselineY = layout.volTop + layout.volH;
                const barY = baselineY - barH;
                const isActive = hoveredIndex === i;
                return (
                  <g
                    key={`vol-${pt.id}`}
                    style={{ opacity: isActive ? 0.9 : pt.up ? 0.38 : 0.2 }}
                  >
                    <motion.rect
                      x={pt.x - volBarW / 2}
                      width={volBarW}
                      fill={pt.up ? "var(--accent)" : "var(--foreground)"}
                      initial={live ? { opacity: 0, y: baselineY, height: 0 } : false}
                      animate={show ? { opacity: 1, y: barY, height: barH } : undefined}
                      transition={{ duration: 0.38, ease, delay: live ? i * 0.008 : 0 }}
                    />
                  </g>
                );
              })}

              {/* Current price reference line */}
              {latestPoint && (
                <line
                  x1={layout.padL}
                  x2={layout.w - layout.padR}
                  y1={latestPoint.closeY}
                  y2={latestPoint.closeY}
                  stroke="var(--accent)"
                  strokeOpacity={0.55}
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
              )}

              {/* Interactive crosshair & focus point */}
              {focusPoint && (
                <g>
                  {hoveredIndex !== null && (
                    <>
                      <line
                        x1={focusPoint.x}
                        x2={focusPoint.x}
                        y1={layout.priceTop}
                        y2={layout.volTop + layout.volH}
                        stroke="var(--foreground)"
                        strokeOpacity={0.38}
                        strokeDasharray="3 3"
                        strokeWidth={1}
                      />
                      <line
                        x1={layout.padL}
                        x2={layout.w - layout.padR}
                        y1={focusPoint.closeY}
                        y2={focusPoint.closeY}
                        stroke="var(--foreground)"
                        strokeOpacity={0.32}
                        strokeDasharray="3 3"
                        strokeWidth={1}
                      />
                    </>
                  )}
                  <circle
                    cx={focusPoint.x}
                    cy={focusPoint.closeY}
                    r={isCompact ? 7 : 8}
                    fill="var(--accent)"
                    fillOpacity={0.22}
                  />
                  <circle
                    cx={focusPoint.x}
                    cy={focusPoint.closeY}
                    r={3.25}
                    fill="var(--accent)"
                    stroke="var(--background)"
                    strokeWidth={1.5}
                  />
                </g>
              )}
            </svg>
          </div>

          {/* Right Y-axis with pinned price tag */}
          <div
            aria-hidden="true"
            className="relative min-w-[3.5rem] select-none font-mono text-[0.6875rem] leading-none tracking-[var(--label-tracking)] text-muted-foreground tabular-nums sm:min-w-[4rem]"
          >
            {/* Non-absolute sizer keeps the auto track wide enough for the widest tick or padded flag */}
            <div className="invisible flex h-0 flex-col overflow-hidden whitespace-nowrap px-1.5">
              <span>{formatValue(activeItem.value, activeItem)}</span>
              {yFractions.map((frac) => (
                <span key={`ys-${frac}`}>
                  {formatTick(activeItem.value * (minVal + frac * domain), activeItem)}
                </span>
              ))}
              {candles.map((pt) => (
                <span key={`yh-${pt.id}`}>
                  {formatTick(activeItem.value * pt.closeNorm, activeItem)}
                </span>
              ))}
            </div>

            {yFractions.map((frac) => {
              const y = layout.priceTop + (1 - frac) * layout.priceH;
              const rawVal = minVal + frac * domain;
              return (
                <span
                  key={`yl-${frac}`}
                  style={{ top: `${(y / layout.h) * 100}%` }}
                  className="absolute left-0.5 -translate-y-1/2 whitespace-nowrap"
                >
                  {formatTick(activeItem.value * rawVal, activeItem)}
                </span>
              );
            })}

            {/* Current value axis flag */}
            <span
              style={{ top: `${latestClosePct}%` }}
              className="absolute left-0 -translate-y-1/2 whitespace-nowrap bg-accent px-1.5 py-[0.2rem] text-accent-foreground"
            >
              {formatValue(activeItem.value, activeItem)}
            </span>

            {/* Hover value axis flag */}
            {hoveredIndex !== null && hoveredIndex !== lastIndex && focusPoint && (
              <span
                style={{ top: `${focusClosePct}%` }}
                className="absolute left-0 -translate-y-1/2 whitespace-nowrap bg-foreground px-1.5 py-[0.2rem] text-background"
              >
                {formatTick(activeItem.value * focusPoint.closeNorm, activeItem)}
              </span>
            )}
          </div>

          {/* Bottom X-axis */}
          <div
            aria-hidden="true"
            className="relative h-4 select-none font-mono text-[0.6875rem] uppercase leading-none tracking-[var(--label-tracking)] text-muted-foreground tabular-nums"
          >
            {xTickIndices.map((idx, pos) => {
              const pt = candles[idx];
              if (!pt) return null;
              return (
                <span
                  key={`xl-${idx}`}
                  style={{ left: `${(pt.x / layout.w) * 100}%` }}
                  className={cn(
                    "absolute top-0 whitespace-nowrap",
                    pos === 0 && "translate-x-0",
                    pos > 0 && pos < xTickIndices.length - 1 && "-translate-x-1/2",
                    pos === xTickIndices.length - 1 && "-translate-x-full",
                  )}
                >
                  {formatBarLabel(idx)}
                </span>
              );
            })}

            {hoveredIndex !== null && focusPoint && (
              <span
                style={{ left: `${focusXPct}%` }}
                className={cn(
                  "absolute -top-[0.1rem] whitespace-nowrap bg-foreground px-1.5 py-[0.15rem] text-background",
                  focusXPct < 12 ? "translate-x-0" : focusXPct > 88 ? "-translate-x-full" : "-translate-x-1/2",
                )}
              >
                {formatBarLabel(focusPoint.index)}
              </span>
            )}
          </div>
          <div aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};

const WatchlistRow = ({
  item,
  index,
  count,
  barCount,
  hold,
  live,
  active,
  onSelect,
}: {
  item: Metric;
  index: number;
  count: number;
  barCount: number;
  hold: MotionValue<number>;
  live: boolean;
  active: boolean;
  onSelect: () => void;
}) => {
  const stagger = Math.min(0.08, 0.4 / Math.max(count, 1));
  const from = 0.2 + index * stagger;
  const span = 0.35;
  const clip = useTransform(hold, (p) => `inset(${((1 - expoOut(clamp01((p - from) / span))) * 100).toFixed(2)}% 0 0 0)`);
  const shown = useTransform(hold, (p) => {
    const t = clamp01((p - from) / (span + 0.1));
    return formatValue(Math.round(item.value * expoOut(t) * 10 ** 3) / 10 ** 3, item);
  });
  const settled = formatValue(item.value, item);
  const ticker = deriveTicker(item.label, index);
  const stats = useMemo(() => computeSeriesStats(index, barCount), [index, barCount]);
  const isUp = stats.pctChange >= 0;

  return (
    <motion.li
      style={live ? { clipPath: clip } : undefined}
      className="min-w-0 border-b border-foreground/10 last:border-b-0"
    >
      <button
        type="button"
        onClick={onSelect}
        onMouseEnter={onSelect}
        aria-pressed={active}
        className={cn(
          "group grid w-full min-w-0 grid-cols-[minmax(0,1fr)_3.5rem_5.5rem] items-center gap-3 border-l-2 px-[clamp(0.875rem,1.4vw,1.25rem)] py-[clamp(0.875rem,1.4vw,1.25rem)] text-left transition-colors duration-150",
          active
            ? "border-l-accent bg-foreground/[0.045]"
            : "border-l-transparent bg-transparent hover:bg-foreground/[0.025]",
        )}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-[length:var(--text-label)] uppercase leading-none tracking-[var(--label-tracking)]">
            <span className={cn("font-medium transition-colors", active ? "text-accent" : "text-foreground")}>
              {ticker}
            </span>
          </div>
          <p className="mt-1.5 truncate font-mono text-[0.6875rem] uppercase leading-none tracking-[var(--label-tracking)] text-muted-foreground">
            {item.label}
          </p>
        </div>

        <Sparkline seriesIndex={index} barCount={barCount} active={active} />

        <div className="flex min-w-[5.5rem] flex-col items-end gap-1.5 tabular-nums">
          <p className="sr-only">{settled}</p>
          <motion.p
            aria-hidden="true"
            className="whitespace-nowrap font-mono text-[clamp(1.125rem,0.95rem+0.7vw,1.5rem)] leading-none tracking-[-0.03em] text-foreground"
          >
            {live ? shown : settled}
          </motion.p>
          <span
            className={cn(
              "whitespace-nowrap font-mono text-[0.6875rem] leading-none tracking-[var(--label-tracking)]",
              isUp ? "text-accent" : "text-muted-foreground",
            )}
          >
            {isUp ? "▲ +" : "▼ "}
            {Math.abs(stats.pctChange).toFixed(1)}%
          </span>
        </div>
      </button>
    </motion.li>
  );
};

const MetricsPhotoGrow = ({
  tag = "06 / In numbers",
  title = "Fourteen years of sharp ideas.",
  items = defaults,
  ariaLabel,
  className,
}: MetricsPhotoGrowProps) => {
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [range, setRange] = useState<RangeKey>("ALL");
  const reduce = !!useReducedMotion();
  const live = !reduce;
  const { ease, slow } = useKitMotion();
  const { scrollYProgress: hold } = useScroll({ target: gridRef, offset: ["start end", "center center"] });
  const words = title.trim().split(/\s+/);
  const typing = Array.from(tag).length;

  const barCount = RANGE_OPTIONS.find((r) => r.key === range)?.bars ?? 40;
  const activeItem = items[activeIndex] ?? items[0];
  const activeStats = useMemo(
    () => computeSeriesStats(activeIndex, barCount),
    [activeIndex, barCount],
  );
  const tickerItems = useMemo(() => [...items, ...items, ...items, ...items], [items]);

  if (!items.length) return null;

  const keyLevels = [
    { label: "Open", value: formatTick(activeItem.value * activeStats.first, activeItem) },
    { label: "High", value: formatTick(activeItem.value * activeStats.high, activeItem) },
    { label: "Low", value: formatTick(activeItem.value * activeStats.low, activeItem) },
    { label: "Avg", value: formatTick(activeItem.value * activeStats.avg, activeItem) },
    { label: "Bars", value: String(barCount) },
    {
      label: "Delta",
      value: `${activeStats.pctChange >= 0 ? "+" : ""}${activeStats.pctChange.toFixed(1)}%`,
      accent: activeStats.pctChange >= 0,
    },
  ];

  return (
    <section
      aria-label={ariaLabel ?? title}
      className={cn("relative py-[var(--section-space)] text-foreground", className)}
    >
      <div className="kit-glass mx-auto flex w-[var(--container)] flex-col p-[1.375rem] lg:p-[clamp(2rem,3vw,3rem)]">
        <motion.div
          initial={live ? "hidden" : false}
          whileInView="shown"
          viewport={{ once: true, amount: 0.4 }}
          className="flex flex-col gap-[1.75rem] lg:gap-[2.5rem]"
        >
          <div className="flex items-center gap-[0.875rem] font-mono text-[length:var(--text-label)] uppercase leading-[1.5] tracking-[var(--label-tracking)]">
            <motion.p
              variants={{
                hidden: { clipPath: "inset(0 100% 0 0)" },
                shown: {
                  clipPath: "inset(0 0% 0 0)",
                  transition: {
                    duration: typing * 0.02,
                    ease: (t: number) => Math.min(1, Math.ceil(t * typing) / typing),
                  },
                },
              }}
              className="whitespace-nowrap"
            >
              {tag}
            </motion.p>
          </div>
          <h2 aria-label={title} className="flex max-w-[14em] flex-wrap gap-x-[0.25em] text-[length:var(--text-h2)]">
            {words.map((word, i) => (
              <div key={`${word}-${i}`} aria-hidden="true" className="[clip-path:inset(-0.3em_0_0)] pb-[0.15em] -mb-[0.15em]">
                <motion.div
                  variants={{
                    hidden: { y: "110%" },
                    shown: { y: "0%", transition: { duration: slow, ease, delay: typing * 0.012 + i * 0.04 } },
                  }}
                  className="whitespace-nowrap"
                >
                  {word}
                </motion.div>
              </div>
            ))}
          </h2>
        </motion.div>

        {/* Terminal frame */}
        <div
          ref={gridRef}
          className="mt-[clamp(1.5rem,3vw,3rem)] overflow-hidden border border-foreground/15 bg-background"
        >
          {/* Scrolling ticker tape */}
          <div className="overflow-hidden border-b border-foreground/10 bg-foreground/[0.02] py-2 [mask-image:linear-gradient(90deg,transparent,black_4%,black_96%,transparent)]">
            <motion.div
              className="flex w-max items-center"
              animate={live ? { x: ["0%", "-50%"] } : undefined}
              transition={live ? { duration: 26, repeat: Infinity, ease: "linear" } : undefined}
            >
              {tickerItems.map((item, i) => {
                const origIdx = i % items.length;
                const code = deriveTicker(item.label, origIdx);
                const s = computeSeriesStats(origIdx, barCount);
                const up = s.pctChange >= 0;
                return (
                  <div
                    key={`${code}-${i}`}
                    className="flex shrink-0 items-center gap-2.5 pr-8 font-mono text-[0.6875rem] uppercase leading-none tracking-[var(--label-tracking)]"
                  >
                    <span className="font-medium text-foreground">{code}</span>
                    <span className="tabular-nums text-foreground/90">{formatValue(item.value, item)}</span>
                    <span className={cn("tabular-nums", up ? "text-accent" : "text-muted-foreground")}>
                      {up ? "▲ +" : "▼ "}
                      {Math.abs(s.pctChange).toFixed(1)}%
                    </span>
                    <span aria-hidden="true" className="ml-5 inline-block h-3 w-px bg-foreground/15" />
                  </div>
                );
              })}
            </motion.div>
          </div>

          {/* Chart + Watchlist split */}
          <div className="grid gap-px bg-foreground/10 lg:grid-cols-12">
            <MarketChartPanel
              items={items}
              activeIndex={activeIndex}
              range={range}
              onRangeChange={setRange}
              live={live}
            />

            {/* Right watchlist + key levels column */}
            <div className="flex min-w-0 flex-col bg-background lg:col-span-4">
              <div className="grid grid-cols-[minmax(0,1fr)_3.5rem_5.5rem] items-center gap-3 border-b border-l-2 border-b-foreground/10 border-l-transparent px-[clamp(0.875rem,1.4vw,1.25rem)] py-2.5 font-mono text-[0.6875rem] uppercase leading-none tracking-[var(--label-tracking)] text-muted-foreground">
                <span>Symbol</span>
                <span className="w-[3.5rem] text-center">Trend</span>
                <span className="min-w-[5.5rem] text-right">Value</span>
              </div>

              <ul className="flex flex-col">
                {items.map((item, index) => (
                  <WatchlistRow
                    key={`${item.label}-${index}`}
                    item={item}
                    index={index}
                    count={items.length}
                    barCount={barCount}
                    hold={hold}
                    live={live}
                    active={activeIndex === index}
                    onSelect={() => setActiveIndex(index)}
                  />
                ))}
              </ul>

              {/* Key levels & range bar */}
              <div className="mt-auto border-t border-foreground/10">
                <div className="grid grid-cols-3 gap-px bg-foreground/10">
                  {keyLevels.map((cell) => (
                    <div
                      key={cell.label}
                      className="flex flex-col gap-1 bg-background px-[clamp(0.75rem,1.2vw,1rem)] py-2.5"
                    >
                      <span className="font-mono text-[0.6875rem] uppercase leading-none tracking-[var(--label-tracking)] text-muted-foreground">
                        {cell.label}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-[length:var(--text-small)] leading-none tracking-[-0.02em] tabular-nums",
                          cell.accent ? "text-accent" : "text-foreground",
                        )}
                      >
                        {cell.value}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-2 border-t border-foreground/10 px-[clamp(0.875rem,1.4vw,1.25rem)] py-3">
                  <div className="flex items-center justify-between font-mono text-[0.6875rem] uppercase leading-none tracking-[var(--label-tracking)] text-muted-foreground tabular-nums">
                    <span>Low {formatTick(activeItem.value * activeStats.low, activeItem)}</span>
                    <span>High {formatTick(activeItem.value * activeStats.high, activeItem)}</span>
                  </div>
                  <div className="relative h-[3px] w-full bg-foreground/15">
                    <div
                      className="absolute inset-y-0 left-0 bg-accent/65"
                      style={{ width: `${(activeStats.rangePos * 100).toFixed(1)}%` }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 bg-accent"
                      style={{ left: `${(activeStats.rangePos * 100).toFixed(1)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MetricsPhotoGrow;
