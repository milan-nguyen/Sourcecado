import { useRef, useState, type CSSProperties, type ReactNode } from "react";

import { CHART_HEIGHT, MARGIN, niceScale, roundedTopRect, stepIndex, useChartWidth } from "./chartParts";

export type BarSeries = { key: string; label: string; className: string };

export type StackedBar = {
  key: string;
  label: string;
  /** Values by series key, stacked bottom-up in series order. */
  values: Record<string, number>;
  /** Short direct label above the bar, e.g. "34%". */
  note: string;
  tooltip: ReactNode;
  description: string;
};

/**
 * Stacked bars from a zero baseline: segments split by a 2px surface gap,
 * a rounded data end on top, a direct label above each bar, and a
 * per-bar tooltip on hover or with the arrow keys.
 */
export function StackedBarChart({ bars, series, label }: { bars: StackedBar[]; series: BarSeries[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const width = useChartWidth(box);
  const [active, setActive] = useState<number | null>(null);

  const innerWidth = Math.max(1, width - MARGIN.left - MARGIN.right);
  const innerHeight = CHART_HEIGHT - MARGIN.top - MARGIN.bottom;
  const totals = bars.map((bar) => series.reduce((sum, s) => sum + (bar.values[s.key] ?? 0), 0));
  const { top, ticks } = niceScale(Math.max(0, ...totals));
  const y = (value: number) => MARGIN.top + innerHeight - (value / top) * innerHeight;
  const band = innerWidth / Math.max(1, bars.length);
  const barWidth = Math.min(56, band * 0.6);
  const GAP = 2;
  const shown = active !== null ? bars[active] : null;

  return (
    <div
      ref={box}
      className="chart"
      tabIndex={0}
      role="group"
      aria-label={`${label}. Use the arrow keys to read each bar.`}
      onFocus={() => setActive((value) => value ?? (bars.length ? bars.length - 1 : null))}
      onBlur={() => setActive(null)}
      onKeyDown={(event) => {
        const next = stepIndex(event.key, active, bars.length);
        if (next === null) return;
        event.preventDefault();
        setActive(next);
      }}
    >
      <svg width={width} height={CHART_HEIGHT} aria-hidden="true" onMouseLeave={() => setActive(null)}>
        {ticks.map((tick) => (
          <g key={tick} className="chart-grid">
            <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} />
            <text x={MARGIN.left - 8} y={y(tick)} dy="0.32em" textAnchor="end">{tick}</text>
          </g>
        ))}
        {bars.map((bar, index) => {
          const left = MARGIN.left + index * band + (band - barWidth) / 2;
          const visible = series.filter((s) => (bar.values[s.key] ?? 0) > 0);
          let base = 0;
          return (
            <g key={bar.key} className={`chart-bar${active !== null && active !== index ? " is-muted" : ""}`}
              style={{ "--bar-index": index } as CSSProperties}
              onMouseEnter={() => setActive(index)}>
              {/* Hit target: the whole band, taller than the bar itself. */}
              <rect className="chart-hit" x={MARGIN.left + index * band} y={MARGIN.top} width={band} height={innerHeight} />
              {visible.map((s, position) => {
                const isTop = position === visible.length - 1;
                const y0 = y(base);
                base += bar.values[s.key];
                const y1 = y(base);
                // A lower segment gives up 2px at its top: the surface gap.
                const yTop = isTop ? y1 : y1 + GAP;
                const height = Math.max(0, y0 - yTop);
                return isTop ? (
                  <path key={s.key} className={`chart-segment ${s.className}`} d={roundedTopRect(left, yTop, barWidth, height)} />
                ) : (
                  <rect key={s.key} className={`chart-segment ${s.className}`} x={left} y={yTop} width={barWidth} height={height} />
                );
              })}
              <text className="chart-note" x={left + barWidth / 2} y={y(totals[index]) - 6} textAnchor="middle">{bar.note}</text>
              <text className="chart-axis-label" x={left + barWidth / 2} y={CHART_HEIGHT - 8} textAnchor="middle">{bar.label}</text>
            </g>
          );
        })}
      </svg>
      {shown && active !== null ? (
        <div className="chart-tooltip" role="status"
          style={{ left: Math.min(Math.max(MARGIN.left + active * band + band / 2, 80), width - 80), top: y(totals[active]) }}>
          {shown.tooltip}
          <span className="sr-only">{shown.description}</span>
        </div>
      ) : null}
    </div>
  );
}
