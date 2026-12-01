import { useRef, useState, type ReactNode } from "react";

import { CHART_HEIGHT, MARGIN, niceScale, stepIndex, useChartWidth } from "./chartParts";

export type LinePoint = {
  key: string;
  /** Short x-axis label, e.g. "Sep 1". */
  label: string;
  /** null leaves a gap: the point has not happened yet. */
  value: number | null;
  /** What the hover and keyboard tooltip says. */
  tooltip: ReactNode;
  /** One plain sentence for screen readers. */
  description: string;
};

/**
 * One series over time: a 2px line from a zero baseline, recessive grid,
 * crosshair + tooltip on hover, and arrow keys to move point by point.
 */
export function LineChart({ points, label }: { points: LinePoint[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const width = useChartWidth(box);
  const [active, setActive] = useState<number | null>(null);

  const innerWidth = Math.max(1, width - MARGIN.left - MARGIN.right);
  const innerHeight = CHART_HEIGHT - MARGIN.top - MARGIN.bottom;
  const values = points.map((point) => point.value);
  const { top, ticks } = niceScale(Math.max(0, ...values.filter((v): v is number => v !== null)));
  const x = (index: number) => MARGIN.left + (points.length > 1 ? (index * innerWidth) / (points.length - 1) : innerWidth / 2);
  const y = (value: number) => MARGIN.top + innerHeight - (value / top) * innerHeight;

  // Consecutive known points join; an unknown point ends the line.
  const segments: string[] = [];
  let current = "";
  points.forEach((point, index) => {
    if (point.value === null) {
      if (current) segments.push(current);
      current = "";
      return;
    }
    current += `${current ? "L" : "M"}${x(index).toFixed(1)},${y(point.value).toFixed(1)}`;
  });
  if (current) segments.push(current);

  const known = points.flatMap((point, index) => (point.value === null ? [] : [index]));
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(innerWidth / 64))));
  const shown = active !== null ? points[active] : null;

  function pointAt(clientX: number): number | null {
    const rect = box.current?.getBoundingClientRect();
    if (!rect || known.length === 0) return null;
    const px = clientX - rect.left;
    return known.reduce((best, index) => (Math.abs(x(index) - px) < Math.abs(x(best) - px) ? index : best), known[0]);
  }

  return (
    <div
      ref={box}
      className="chart"
      tabIndex={0}
      role="group"
      aria-label={`${label}. Use the arrow keys to read each point.`}
      onFocus={() => setActive((value) => value ?? known[known.length - 1] ?? null)}
      onBlur={() => setActive(null)}
      onKeyDown={(event) => {
        const position = active === null ? null : known.indexOf(active);
        const next = stepIndex(event.key, position, known.length);
        if (next === null) return;
        event.preventDefault();
        setActive(known[next]);
      }}
    >
      <svg width={width} height={CHART_HEIGHT} aria-hidden="true"
        onMouseMove={(event) => setActive(pointAt(event.clientX))}
        onMouseLeave={() => setActive(null)}>
        {ticks.map((tick) => (
          <g key={tick} className="chart-grid">
            <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} />
            <text x={MARGIN.left - 8} y={y(tick)} dy="0.32em" textAnchor="end">{tick}</text>
          </g>
        ))}
        {points.map((point, index) => (index % labelEvery === 0 ? (
          <text key={point.key} className="chart-axis-label" x={x(index)} y={CHART_HEIGHT - 8} textAnchor="middle">{point.label}</text>
        ) : null))}
        {segments.map((d, index) => (
          <path key={index} className="chart-line" d={d} pathLength={1} />
        ))}
        {shown && active !== null && shown.value !== null ? (
          <g className="chart-focus">
            <line x1={x(active)} x2={x(active)} y1={MARGIN.top} y2={MARGIN.top + innerHeight} />
            <circle cx={x(active)} cy={y(shown.value)} r={5} />
          </g>
        ) : null}
      </svg>
      {shown && active !== null && shown.value !== null ? (
        <div className="chart-tooltip" role="status"
          style={{ left: Math.min(Math.max(x(active), 80), width - 80), top: y(shown.value) }}>
          {shown.tooltip}
          <span className="sr-only">{shown.description}</span>
        </div>
      ) : null}
    </div>
  );
}
