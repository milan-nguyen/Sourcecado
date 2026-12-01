import { flushSync } from "react-dom";

/** Which switch is animating. styles/motion.css names elements per kind. */
export type MotionKind = "page" | "preview" | "dialog" | "view" | "tab";

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

let latest = 0;

/**
 * Runs a state change as a View Transition, so whatever it swaps out fades
 * away and what it brings in eases in. Without browser support, or with
 * reduced motion on, the update simply runs now.
 *
 * The kind and direction are set on <html> only for the transition's life,
 * so each kind names just its own elements and kinds never interfere.
 * `after` runs once React has committed the update, e.g. to move focus.
 */
export function transition(
  update: () => void,
  { kind, direction, after }: {
    kind: MotionKind;
    direction?: "previous" | "next";
    after?: () => void;
  },
): void {
  const doc = document as ViewTransitionDocument;
  if (!doc.startViewTransition || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    update();
    after?.();
    return;
  }
  const root = document.documentElement;
  const id = ++latest;
  root.dataset.motion = kind;
  if (direction) root.dataset.motionDir = direction;
  else delete root.dataset.motionDir;
  const running = doc.startViewTransition(() => {
    flushSync(update);
    after?.();
  });
  running.finished
    .catch(() => {})
    .finally(() => {
      // A newer transition now owns the attributes; leave them to it.
      if (id !== latest) return;
      delete root.dataset.motion;
      delete root.dataset.motionDir;
    });
}
