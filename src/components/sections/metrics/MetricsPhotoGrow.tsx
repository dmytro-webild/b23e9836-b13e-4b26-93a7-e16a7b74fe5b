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

type CandlePoint = {
  id: string;
  index: number;
  x: number;
  y: number;
  openY: number;
  highY: number;
  lowY: number;
  closeNorm: number;
  up: boolean;
  volume: number;
};

type ChartLayout = {
  w: number;
  h: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  plotW: number;
  plotH: number;
  topGap: number;
  volMaxH: number;
  barGap: number;
  bodyW: number;
};

const defaults: Metric[] = [
  { value: 120, suffix: "+", label: "Launches" },
  { value: 14, label: "Years in practice" },
  { value: 9, label: "Design awards" },
  { value: 38, label: "Founders served" },
];

const CURVE_PRESETS: number[][] = [
  [0.14, 0.19, 0.16, 0.24, 0.29, 0.25, 0.34, 0.39, 0.35, 0.44, 0.51, 0.47, 0.56, 0.62, 0.58, 0.66, 0.72, 0.69, 0.78, 0.84, 0.81, 0.9, 0.95, 1.0],
  [0.62, 0.66, 0.64, 0.71, 0.75, 0.72, 0.78, 0.82, 0.79, 0.84, 0.88, 0.85, 0.89, 0.91, 0.88, 0.92, 0.94, 0.91, 0.95, 0.96, 0.94, 0.97, 0.98, 1.0],
  [0.92, 0.96, 0.94, 0.98, 0.95, 1.0, 0.94, 0.99, 0.96, 1.0, 0.95, 0.98, 0.96, 1.0, 0.94, 0.99, 0.97, 1.0, 0.95, 0.99, 0.96, 1.0, 0.98, 1.0],
  [0.2, 0.28, 0.23, 0.33, 0.31, 0.42, 0.48, 0.43, 0.54, 0.58, 0.52, 0.64, 0.68, 0.61, 0.73, 0.77, 0.71, 0.82, 0.86, 0.83, 0.91, 0.94, 0.97, 1.0],
];

const VOLUME_PATTERN = [
  0.32, 0.48, 0.28, 0.62, 0.44, 0.36, 0.74, 0.51,
  0.41, 0.68, 0.82, 0.45, 0.59, 0.77, 0.38, 0.64,
  0.71, 0.49, 0.85, 0.63, 0.54, 0.9, 0.76, 0.95,
];

const DESKTOP_LAYOUT: ChartLayout = {
  w: 660,
  h: 260,
  padL: 8,
  padR: 8,
  padT: 18,
  padB: 10,
  plotW: 644,
  plotH: 232,
  topGap: 18,
  volMaxH: 52,
  barGap: 10,
  bodyW: 6,
};

const COMPACT_LAYOUT: ChartLayout = {
  w: 360,
  h: 210,
  padL: 6,
  padR: 6,
  padT: 14,
  padB: 8,
  plotW: 348,
  plotH: 188,
  topGap: 14,
  volMaxH: 40,
  barGap: 6,
  bodyW: 5,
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

const buildCandles = (seriesIndex: number, layout: ChartLayout): CandlePoint[] => {
  const values = CURVE_PRESETS[seriesIndex % CURVE_PRESETS.length];
  return values.map((norm, i) => {
    const prev = i === 0 ? Math.max(0.05, norm - 0.04) : values[i - 1];
    const x = layout.padL + (i / Math.max(1, values.length - 1)) * layout.plotW;
    const yFor = (n: number) => layout.padT + (1 - clamp01(n)) * (layout.plotH - layout.topGap);
    const wickSpread = 0.025 + ((i * 7 + seriesIndex * 3) % 5) * 0.011;
    const highNorm = Math.min(1, Math.max(norm, prev) + wickSpread * 0.7);
    const lowNorm = Math.max(0.02, Math.min(norm, prev) - wickSpread);
    return {
      id: `pt-${seriesIndex}-${i}`,
      index: i,
      x,
      y: yFor(norm),
      openY: yFor(prev),
      highY: yFor(highNorm),
      lowY: yFor(lowNorm),
      closeNorm: norm,
      up: norm >= prev,
      volume: VOLUME_PATTERN[i % VOLUME_PATTERN.length],
    };
  });
};

const MarketChartPanel = ({
  items,
  activeIndex,
  onSelect,
  live,
}: {
  items: Metric[];
  activeIndex: number;
  onSelect: (index: number) => void;
  live: boolean;
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const inView = useInView(panelRef, { once: true, amount: 0.25 });
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const isCompact = useIsCompact();
  const layout = isCompact ? COMPACT_LAYOUT : DESKTOP_LAYOUT;
  const { ease } = useKitMotion();

  const activeItem = items[activeIndex] ?? items[0];
  const candles = useMemo(() => buildCandles(activeIndex, layout), [activeIndex, layout]);
  const linePath = useMemo(
    () => candles.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" "),
    [candles],
  );
  const areaPath = useMemo(() => {
    if (!candles.length) return "";
    const base = layout.padT + layout.plotH;
    const first = candles[0];
    const last = candles[candles.length - 1];
    return `${linePath} L${last.x.toFixed(1)},${base.toFixed(1)} L${first.x.toFixed(1)},${base.toFixed(1)} Z`;
  }, [candles, layout.padT, layout.plotH, linePath]);

  const lastIndex = Math.max(0, candles.length - 1);
  const focusPoint = hoveredIndex !== null ? candles[hoveredIndex] : candles[lastIndex];
  const focusValue = focusPoint ? activeItem.value * focusPoint.closeNorm : activeItem.value;
  const isCurrentPoint = hoveredIndex === null || hoveredIndex === lastIndex;
  const readoutText = isCurrentPoint ? formatValue(activeItem.value, activeItem) : formatTick(focusValue, activeItem);

  const yTicks = [1, 0.75, 0.5, 0.25, 0];
  const xGridTicks = [0, 5, 11, 17, 23];
  const xAxisLabels = [
    { index: 0, label: "Start", align: "start" as const },
    { index: 11, label: "Mid", align: "center" as const },
    { index: lastIndex, label: "Current", align: "end" as const },
  ];
  const show = !live || inView;
  const gradId = `metrics-area-${activeIndex}`;
  const tickerItems = useMemo(() => [...items, ...items, ...items, ...items], [items]);

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * layout.w;
    const t = clamp01((relX - layout.padL) / layout.plotW);
    const nextIdx = Math.round(t * lastIndex);
    setHoveredIndex(nextIdx);
  };

  const handlePointerLeave = () => setHoveredIndex(null);

  return (
    <div
      ref={panelRef}
      className="kit-card relative flex min-w-0 flex-col justify-between overflow-hidden lg:col-span-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-foreground/10 px-[clamp(1rem,1.8vw,1.5rem)] py-[clamp(0.875rem,1.4vw,1.125rem)]">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 font-mono text-[length:var(--text-label)] uppercase leading-none tracking-[var(--label-tracking)] text-muted-foreground">
            <span className="inline-block size-[0.4375rem] bg-accent" />
            <span>{String(activeIndex + 1).padStart(2, "0")} / {activeItem.label}</span>
          </div>
          <div className="flex items-baseline gap-3">
            <p className="font-mono text-[length:clamp(1.625rem,1.1rem+1.6vw,2.375rem)] leading-none tracking-[-0.04em] tabular-nums text-foreground">
              {readoutText}
            </p>
            {isCurrentPoint && (
              <p className="font-mono text-[length:var(--text-label)] uppercase leading-none tracking-[var(--label-tracking)] text-accent">
                Current
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1" role="tablist" aria-label="Metric charts">
          {items.map((item, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={`${item.label}-tab`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-label={item.label}
                onClick={() => {
                  onSelect(idx);
                  setHoveredIndex(null);
                }}
                className={cn(
                  "h-[2rem] min-w-[2.25rem] border px-2.5 font-mono text-[length:var(--text-label)] uppercase leading-none tracking-[var(--label-tracking)] transition-colors duration-200",
                  selected
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-foreground/15 bg-transparent text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                )}
              >
                {String(idx + 1).padStart(2, "0")}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative flex-1 px-[clamp(0.75rem,1.4vw,1.25rem)] py-[clamp(0.75rem,1.2vw,1rem)]">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-x-2.5 gap-y-2 sm:gap-x-3">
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
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
              </defs>

              {yTicks.map((tick) => {
                const y = layout.padT + (1 - tick) * (layout.plotH - layout.topGap);
                return (
                  <line
                    key={`y-${tick}`}
                    x1={layout.padL}
                    x2={layout.w - layout.padR}
                    y1={y}
                    y2={y}
                    stroke="var(--foreground)"
                    strokeOpacity={tick === 0 ? 0.18 : 0.08}
                    strokeDasharray={tick === 0 ? undefined : "2 4"}
                    strokeWidth={1}
                  />
                );
              })}

              {xGridTicks.map((tickIdx) => {
                const pt = candles[tickIdx];
                if (!pt) return null;
                return (
                  <line
                    key={`x-${tickIdx}`}
                    x1={pt.x}
                    x2={pt.x}
                    y1={layout.padT}
                    y2={layout.padT + layout.plotH}
                    stroke="var(--foreground)"
                    strokeOpacity={0.05}
                    strokeWidth={1}
                  />
                );
              })}

              {candles.map((pt, i) => {
                const barW = Math.max(4, layout.plotW / candles.length - layout.barGap);
                const barH = pt.volume * layout.volMaxH;
                const baselineY = layout.padT + layout.plotH;
                const barY = baselineY - barH;
                const active = hoveredIndex === i;
                return (
                  <g
                    key={`vol-${pt.id}`}
                    style={{ opacity: active ? 0.55 : pt.up ? 0.16 : 0.08 }}
                  >
                    <motion.rect
                      x={pt.x - barW / 2}
                      width={barW}
                      fill={pt.up ? "var(--accent)" : "var(--foreground)"}
                      initial={live ? { opacity: 0, y: baselineY, height: 0 } : false}
                      animate={show ? { opacity: 1, y: barY, height: barH } : undefined}
                      transition={{ duration: 0.45, ease, delay: live ? i * 0.015 : 0 }}
                    />
                  </g>
                );
              })}

              {candles.map((pt, i) => {
                const bodyTop = Math.min(pt.openY, pt.y);
                const bodyH = Math.max(2.5, Math.abs(pt.y - pt.openY));
                const active = hoveredIndex === i;
                return (
                  <g
                    key={`candle-${pt.id}`}
                    style={{ opacity: active ? 1 : 0.48 }}
                  >
                    <motion.g
                      initial={live ? { opacity: 0 } : false}
                      animate={show ? { opacity: 1 } : undefined}
                      transition={{ duration: 0.35, delay: live ? 0.1 + i * 0.015 : 0 }}
                    >
                      <line
                        x1={pt.x}
                        x2={pt.x}
                        y1={pt.highY}
                        y2={pt.lowY}
                        stroke={pt.up ? "var(--accent)" : "var(--foreground)"}
                        strokeWidth={1}
                      />
                      <rect
                        x={pt.x - layout.bodyW / 2}
                        y={bodyTop}
                        width={layout.bodyW}
                        height={bodyH}
                        fill={pt.up ? "var(--accent)" : "var(--background)"}
                        stroke={pt.up ? "var(--accent)" : "var(--foreground)"}
                        strokeWidth={1}
                      />
                    </motion.g>
                  </g>
                );
              })}

              <motion.path
                key={`area-${activeIndex}`}
                d={areaPath}
                fill={`url(#${gradId})`}
                initial={live ? { opacity: 0 } : false}
                animate={show ? { opacity: 1 } : undefined}
                transition={{ duration: 0.8, ease, delay: live ? 0.25 : 0 }}
              />

              <motion.path
                key={`line-${activeIndex}`}
                d={linePath}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={2}
                strokeLinejoin="miter"
                initial={live ? { pathLength: 0, opacity: 0.4 } : false}
                animate={show ? { pathLength: 1, opacity: 1 } : undefined}
                transition={{ duration: 1.05, ease }}
              />

              {focusPoint && (
                <g>
                  {hoveredIndex !== null && (
                    <>
                      <line
                        x1={focusPoint.x}
                        x2={focusPoint.x}
                        y1={layout.padT}
                        y2={layout.padT + layout.plotH}
                        stroke="var(--foreground)"
                        strokeOpacity={0.35}
                        strokeDasharray="3 3"
                        strokeWidth={1}
                      />
                      <line
                        x1={layout.padL}
                        x2={layout.w - layout.padR}
                        y1={focusPoint.y}
                        y2={focusPoint.y}
                        stroke="var(--foreground)"
                        strokeOpacity={0.25}
                        strokeDasharray="3 3"
                        strokeWidth={1}
                      />
                    </>
                  )}
                  <circle
                    cx={focusPoint.x}
                    cy={focusPoint.y}
                    r={isCompact ? 8 : 9}
                    fill="var(--accent)"
                    fillOpacity={0.18}
                  />
                  <circle
                    cx={focusPoint.x}
                    cy={focusPoint.y}
                    r={3.5}
                    fill="var(--accent)"
                    stroke="var(--background)"
                    strokeWidth={1.5}
                  />
                </g>
              )}
            </svg>
          </div>

          <div
            aria-hidden="true"
            className="relative min-w-[2.5rem] select-none font-mono text-[0.6875rem] leading-none tracking-[var(--label-tracking)] text-muted-foreground tabular-nums sm:min-w-[3.25rem] sm:text-[length:var(--text-label)]"
          >
            {yTicks.map((tick) => {
              const y = layout.padT + (1 - tick) * (layout.plotH - layout.topGap);
              const label = tick === 0 ? "0" : formatTick(activeItem.value * tick, activeItem);
              return (
                <span
                  key={`y-label-${tick}`}
                  style={{ top: `${(y / layout.h) * 100}%` }}
                  className="absolute left-0 -translate-y-1/2 whitespace-nowrap"
                >
                  {label}
                </span>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className="relative h-4 select-none font-mono text-[0.6875rem] uppercase leading-none tracking-[var(--label-tracking)] text-muted-foreground sm:text-[length:var(--text-label)]"
          >
            {xAxisLabels.map((item) => {
              const pt = candles[item.index];
              if (!pt) return null;
              return (
                <span
                  key={`x-label-${item.label}`}
                  style={{ left: `${(pt.x / layout.w) * 100}%` }}
                  className={cn(
                    "absolute top-0 whitespace-nowrap",
                    item.align === "start" && "translate-x-0",
                    item.align === "center" && "-translate-x-1/2",
                    item.align === "end" && "-translate-x-full",
                  )}
                >
                  {item.label}
                </span>
              );
            })}
          </div>
          <div aria-hidden="true" />
        </div>
      </div>

      <div className="overflow-hidden border-t border-foreground/10 py-2.5 [mask-image:linear-gradient(90deg,transparent,black_6%,black_94%,transparent)]">
        <motion.div
          className="flex w-max items-center"
          animate={live ? { x: ["0%", "-50%"] } : undefined}
          transition={live ? { duration: 24, repeat: Infinity, ease: "linear" } : undefined}
        >
          {tickerItems.map((item, i) => (
            <div
              key={`${item.label}-ticker-${i}`}
              className="flex shrink-0 items-center gap-3 pr-8 font-mono text-[length:var(--text-label)] uppercase leading-none tracking-[var(--label-tracking)]"
            >
              <span className="text-muted-foreground">{String((i % items.length) + 1).padStart(2, "0")}</span>
              <span className="text-muted-foreground">{item.label}</span>
              <span className="tabular-nums text-foreground">{formatValue(item.value, item)}</span>
              <span aria-hidden="true" className="ml-5 inline-block size-[0.25rem] bg-accent" />
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

const MetricCell = ({
  item,
  index,
  count,
  hold,
  live,
  active,
  onSelect,
}: {
  item: Metric;
  index: number;
  count: number;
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

  return (
    <motion.li
      style={live ? { clipPath: clip } : undefined}
      className="min-w-0"
    >
      <button
        type="button"
        onClick={onSelect}
        onMouseEnter={onSelect}
        aria-pressed={active}
        className={cn(
          "kit-card group flex size-full min-w-0 flex-col justify-between gap-[clamp(0.875rem,1.6vw,1.5rem)] border p-[clamp(0.9rem,1.4vw,1.35rem)] text-left transition-colors duration-200 [container-type:inline-size]",
          active ? "border-accent/70" : "border-transparent hover:border-foreground/20",
        )}
      >
        <div className="flex w-full items-center justify-between gap-2 font-mono text-[length:var(--text-label)] uppercase leading-none tracking-[var(--label-tracking)]">
          <span className={cn("transition-colors", active ? "text-accent" : "text-muted-foreground")}>
            {String(index + 1).padStart(2, "0")}
          </span>
          <span
            aria-hidden="true"
            className={cn(
              "inline-block size-[0.375rem] transition-colors",
              active ? "bg-accent" : "bg-foreground/20 group-hover:bg-foreground/45",
            )}
          />
        </div>
        <p className="sr-only">{settled}</p>
        <motion.p aria-hidden="true" className="whitespace-nowrap font-mono text-[length:min(var(--text-h2),22cqi)] leading-none tracking-[-0.04em] tabular-nums">
          {live ? shown : settled}
        </motion.p>
        <p className="font-mono text-[length:var(--text-label)] uppercase leading-[1.4] tracking-[var(--label-tracking)] text-muted-foreground text-balance">
          {item.label}
        </p>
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
  const reduce = !!useReducedMotion();
  const live = !reduce;
  const { ease, slow } = useKitMotion();
  const { scrollYProgress: hold } = useScroll({ target: gridRef, offset: ["start end", "center center"] });
  const words = title.trim().split(/\s+/);
  const typing = Array.from(tag).length;

  if (!items.length) return null;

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
            variants={{ hidden: { clipPath: "inset(0 100% 0 0)" }, shown: { clipPath: "inset(0 0% 0 0)", transition: { duration: typing * 0.02, ease: (t: number) => Math.min(1, Math.ceil(t * typing) / typing) } } }}
            className="whitespace-nowrap"
          >
            {tag}
          </motion.p>
        </div>
        <h2 aria-label={title} className="flex max-w-[14em] flex-wrap gap-x-[0.25em] text-[length:var(--text-h2)]">
          {words.map((word, i) => (
            <div key={`${word}-${i}`} aria-hidden="true" className="[clip-path:inset(-0.3em_0_0)] pb-[0.15em] -mb-[0.15em]">
              <motion.div
                variants={{ hidden: { y: "110%" }, shown: { y: "0%", transition: { duration: slow, ease, delay: typing * 0.012 + i * 0.04 } } }}
                className="whitespace-nowrap"
              >
                {word}
              </motion.div>
            </div>
          ))}
        </h2>
      </motion.div>

      <div ref={gridRef} className="mt-[clamp(1.5rem,3vw,3rem)] grid gap-[0.75rem] lg:grid-cols-12 lg:gap-[1rem]">
        <MarketChartPanel
          items={items}
          activeIndex={activeIndex}
          onSelect={setActiveIndex}
          live={live}
        />
        <ul
          className={cn(
            "grid gap-[0.5rem] lg:col-span-4 lg:gap-[0.75rem]",
            items.length <= 3
              ? "grid-cols-1 sm:grid-cols-3 lg:grid-cols-1"
              : items.length > 6
                ? "grid-cols-3 lg:grid-cols-2"
                : "grid-cols-2",
          )}
        >
          {items.map((item, index) => (
            <MetricCell
              key={`${item.label}-${index}`}
              item={item}
              index={index}
              count={items.length}
              hold={hold}
              live={live}
              active={activeIndex === index}
              onSelect={() => setActiveIndex(index)}
            />
          ))}
        </ul>
      </div>
      </div>
    </section>
  );
};

export default MetricsPhotoGrow;
