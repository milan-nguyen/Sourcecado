import { describe, expect, it } from "vitest";

import { ripenessOf, ripenessProgress, ripenessRank, ripenessReason } from "../src/ripeness";

const NOW = new Date("2026-12-01T12:00:00Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();
const person = (days: number, direction: "outbound" | "inbound", sequence_state: string | null = "open") => ({
  sequence_state, last_contact_at: daysAgo(days), last_contact_direction: direction,
});

describe("ripenessOf", () => {
  it.each([
    [0, "unripe"], [3, "unripe"], [4, "ripe"], [9, "ripe"], [10, "overripe"], [30, "overripe"],
  ])("we wrote %i days ago → %s", (days, stage) => {
    expect(ripenessOf(person(days, "outbound"), NOW)).toEqual({ stage, days, lastFrom: "you" });
  });

  it.each([[0, "ripe"], [1, "ripe"], [2, "overripe"], [8, "overripe"]])(
    "they wrote %i days ago → %s", (days, stage) => {
      expect(ripenessOf(person(days, "inbound", "in_conversation"), NOW)?.stage).toBe(stage);
    },
  );

  it("only ripens people being worked, with an email on record", () => {
    expect(ripenessOf(person(5, "outbound", "done"), NOW)).toBeNull();
    expect(ripenessOf(person(5, "outbound", null), NOW)).toBeNull();
    expect(ripenessOf({ sequence_state: "open", last_contact_at: null, last_contact_direction: null }, NOW)).toBeNull();
    expect(ripenessOf({ sequence_state: "open", last_contact_at: "not a date", last_contact_direction: "outbound" }, NOW)).toBeNull();
  });
});

describe("ripeness helpers", () => {
  it("explains the stage in a sentence", () => {
    expect(ripenessReason(ripenessOf(person(6, "outbound"), NOW)!)).toBe("You wrote 6 days ago. Good time to follow up.");
    expect(ripenessReason(ripenessOf(person(1, "inbound"), NOW)!)).toBe("They replied yesterday. Answer while it's fresh.");
  });

  it("keeps the marker inside its stage's third of the track", () => {
    for (const days of [0, 3]) expect(ripenessProgress(ripenessOf(person(days, "outbound"), NOW)!)).toBeLessThanOrEqual(33);
    for (const days of [4, 9]) {
      const value = ripenessProgress(ripenessOf(person(days, "outbound"), NOW)!);
      expect(value).toBeGreaterThan(33);
      expect(value).toBeLessThanOrEqual(67);
    }
    expect(ripenessProgress(ripenessOf(person(40, "outbound"), NOW)!)).toBe(100);
  });

  it("ranks the coldest first and people without a meter last", () => {
    const ranks = [person(15, "outbound"), person(11, "outbound"), person(6, "outbound"), person(1, "outbound")]
      .map((p) => ripenessRank(ripenessOf(p, NOW)));
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
    expect(ripenessRank(null)).toBeGreaterThan(ranks[3]);
  });
});
