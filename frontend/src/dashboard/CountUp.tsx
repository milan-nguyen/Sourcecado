import { useEffect, useState } from "react";

function animates(): boolean {
  return typeof window.matchMedia === "function"
    && typeof window.requestAnimationFrame === "function"
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * A number that counts up from zero after `delay`, easing out so the last
 * digits settle. Shows the final value at once with reduced motion.
 * Screen readers always get the final value.
 */
export function CountUp({ value, format, delay = 0, duration = 1200 }: {
  value: number;
  format: (value: number) => string;
  delay?: number;
  duration?: number;
}) {
  const [shown, setShown] = useState(() => (animates() ? 0 : value));
  useEffect(() => {
    if (!animates()) {
      setShown(value);
      return;
    }
    let frame = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now + delay;
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      setShown(value * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, delay, duration]);
  return (
    <>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}
