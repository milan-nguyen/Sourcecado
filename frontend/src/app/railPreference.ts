export const RAIL_COLLAPSED_KEY = "sourcecado.shell.rail-collapsed.v1";

// Whether the operator chose the 48px icon column. Only a stored "1" counts;
// a missing, unreadable or unexpected value means the full rail.
export function readRailCollapsed(): boolean {
  try {
    return window.localStorage.getItem(RAIL_COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

export const RAIL_WIDTH_KEY = "sourcecado.shell.rail-width.v1";
export const RAIL_WIDTH = { min: 200, max: 360, default: 232 } as const;

export function clampRailWidth(width: number): number {
  return Math.round(Math.min(RAIL_WIDTH.max, Math.max(RAIL_WIDTH.min, width)));
}

// The width the operator dragged the full rail to. Anything missing or
// unreadable means the default.
export function readRailWidth(): number {
  try {
    const saved = Number(window.localStorage.getItem(RAIL_WIDTH_KEY));
    return Number.isFinite(saved) && saved > 0 ? clampRailWidth(saved) : RAIL_WIDTH.default;
  } catch {
    return RAIL_WIDTH.default;
  }
}

export function writeRailWidth(width: number) {
  try {
    window.localStorage.setItem(RAIL_WIDTH_KEY, String(clampRailWidth(width)));
  } catch {
    // The rail still resizes for this visit.
  }
}

export function writeRailCollapsed(collapsed: boolean) {
  try {
    window.localStorage.setItem(RAIL_COLLAPSED_KEY, collapsed ? "1" : "0");
  } catch {
    // A full or unavailable store must never block the toggle itself.
  }
}
