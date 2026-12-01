/**
 * When this browser last opened each person (preview or person file), for the
 * Contacts "Recently opened" sort. A per-viewer convenience: it never leaves
 * the browser, and the app works the same when storage is unavailable.
 */
const KEY = "sourcecado:recently-opened:v1";
const LIMIT = 200;

export function readRecentlyOpened(): Record<string, number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(
      Object.entries(saved as Record<string, unknown>).filter(
        (entry): entry is [string, number] => typeof entry[1] === "number",
      ),
    );
  } catch {
    return {};
  }
}

export function noteOpened(personId: string, at: number = Date.now()): void {
  try {
    const next = { ...readRecentlyOpened(), [personId]: at };
    const kept = Object.entries(next).sort((a, b) => b[1] - a[1]).slice(0, LIMIT);
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // Sorting by recently opened just has less to go on.
  }
}
