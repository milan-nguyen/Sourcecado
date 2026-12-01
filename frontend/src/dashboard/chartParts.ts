import { useLayoutEffect, useState, type RefObject } from "react";

export const CHART_HEIGHT = 240;
export const MARGIN = { top: 20, right: 16, bottom: 28, left: 40 };

/** The chart's rendered width, so text stays at its real size at any width. */
export function useChartWidth(ref: RefObject<HTMLElement | null>, fallback = 640): number {
  const [width, setWidth] = useState(fallback);
  // Measure before the first paint, so a phone never sees the fallback width.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measured = Math.round(element.getBoundingClientRect().width);
    if (measured > 0) setWidth(measured);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

/** A round axis top and evenly spaced ticks from zero (one axis, always from 0). */
export function niceScale(max: number, count = 4): { top: number; ticks: number[] } {
  if (max <= 0) return { top: count, ticks: Array.from({ length: count + 1 }, (_, i) => i) };
  const raw = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw;
  const top = step * Math.ceil(max / step);
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}

/** A bar with 4px-rounded data end (top) and a square baseline end. */
export function roundedTopRect(x: number, y: number, width: number, height: number, radius = 4): string {
  const r = Math.max(0, Math.min(radius, width / 2, height));
  return `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`;
}

/** Arrow keys, Home and End move through points; returns the next index or null. */
export function stepIndex(key: string, current: number | null, count: number): number | null {
  const at = current ?? -1;
  if (key === "ArrowRight") return Math.min(count - 1, at + 1);
  if (key === "ArrowLeft") return Math.max(0, at < 0 ? count - 1 : at - 1);
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}
