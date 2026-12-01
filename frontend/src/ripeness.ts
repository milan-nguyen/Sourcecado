import type { BoardPerson } from "./api";

/**
 * How ready a conversation is for the next touch, read from the last email
 * either way. Only people being worked (Open, In conversation) ripen.
 *
 * - We wrote last: too soon to nudge, then time to follow up, then cold.
 * - They wrote last: the ball is ours, so it is ripe at once and goes
 *   overripe quickly.
 */
export type RipenessStage = "unripe" | "ripe" | "overripe";

export type Ripeness = {
  stage: RipenessStage;
  /** Whole days since the last email. */
  days: number;
  /** Who wrote last. */
  lastFrom: "you" | "them";
};

/** We wrote last: days 0–3 unripe, 4–9 ripe, 10+ overripe. */
export const OUTBOUND_RIPE_AFTER_DAYS = 4;
export const OUTBOUND_OVERRIPE_AFTER_DAYS = 10;
/** They wrote last: ripe at once, overripe from day 2 without an answer. */
export const INBOUND_OVERRIPE_AFTER_DAYS = 2;

const DAY_MS = 24 * 60 * 60 * 1000;

export const RIPENESS_LABEL: Record<RipenessStage, string> = {
  unripe: "Unripe",
  ripe: "Ripe",
  overripe: "Overripe",
};

export function ripenessOf(
  person: Pick<BoardPerson, "sequence_state" | "last_contact_at" | "last_contact_direction">,
  now: Date = new Date(),
): Ripeness | null {
  if (person.sequence_state !== "open" && person.sequence_state !== "in_conversation") return null;
  if (!person.last_contact_at || !person.last_contact_direction) return null;
  const at = new Date(person.last_contact_at).getTime();
  if (Number.isNaN(at)) return null;
  const days = Math.max(0, Math.floor((now.getTime() - at) / DAY_MS));
  if (person.last_contact_direction === "inbound") {
    return { stage: days >= INBOUND_OVERRIPE_AFTER_DAYS ? "overripe" : "ripe", days, lastFrom: "them" };
  }
  const stage = days >= OUTBOUND_OVERRIPE_AFTER_DAYS ? "overripe"
    : days >= OUTBOUND_RIPE_AFTER_DAYS ? "ripe" : "unripe";
  return { stage, days, lastFrom: "you" };
}

/** One plain sentence on why, for the preview and screen readers. */
export function ripenessReason(ripeness: Ripeness): string {
  const ago = ripeness.days === 0 ? "today" : ripeness.days === 1 ? "yesterday" : `${ripeness.days} days ago`;
  if (ripeness.lastFrom === "them") {
    return ripeness.stage === "overripe"
      ? `They replied ${ago} and are still waiting on you.`
      : `They replied ${ago}. Answer while it's fresh.`;
  }
  return ripeness.stage === "unripe"
    ? `You wrote ${ago}. Give them time before a nudge.`
    : ripeness.stage === "ripe"
      ? `You wrote ${ago}. Good time to follow up.`
      : `You wrote ${ago}. The thread is going cold.`;
}

/**
 * Where the marker sits on the unripe → ripe → overripe track, 0–100.
 * Each stage owns a third; days move the marker within it.
 */
export function ripenessProgress(ripeness: Ripeness): number {
  const within = (value: number, span: number) => Math.min(1, Math.max(0, value / span));
  if (ripeness.lastFrom === "them") {
    return ripeness.stage === "ripe"
      ? 33 + 33 * within(ripeness.days + 1, INBOUND_OVERRIPE_AFTER_DAYS + 1)
      : 67 + 33 * within(ripeness.days - INBOUND_OVERRIPE_AFTER_DAYS, 5);
  }
  if (ripeness.stage === "unripe") return 33 * within(ripeness.days + 1, OUTBOUND_RIPE_AFTER_DAYS);
  if (ripeness.stage === "ripe") {
    return 33 + 33 * within(ripeness.days - OUTBOUND_RIPE_AFTER_DAYS + 1, OUTBOUND_OVERRIPE_AFTER_DAYS - OUTBOUND_RIPE_AFTER_DAYS);
  }
  return 67 + 33 * within(ripeness.days - OUTBOUND_OVERRIPE_AFTER_DAYS, 10);
}

/** Sort weight: overripe first (oldest first), then ripe, unripe, none. */
export function ripenessRank(ripeness: Ripeness | null): number {
  if (!ripeness) return 3_000_000;
  const base = ripeness.stage === "overripe" ? 0 : ripeness.stage === "ripe" ? 1_000_000 : 2_000_000;
  return base - ripeness.days;
}
