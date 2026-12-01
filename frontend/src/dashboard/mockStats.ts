/**
 * DEMO DATA for the Home dashboard. Every number here is made up so the
 * charts can be tested and shown before the real outreach counts exist.
 *
 * Replace `getDashboardStats` with a backend call that counts outbound and
 * inbound mail events per week (the same events that feed last_contact_at);
 * the returned shape is what the page renders.
 */

export type SemesterId = "fall-2025" | "spring-2026" | "fall-2026";

export type WeekPoint = {
  /** 1-based week of the semester. */
  week: number;
  /** Monday the week starts, YYYY-MM-DD. */
  start: string;
  /** Sunday the week ends, YYYY-MM-DD. */
  end: string;
  /** People emailed that week; null for weeks that have not happened yet. */
  emailed: number | null;
  /** Running total through this week; null once emailed is null. */
  total: number | null;
};

export type MonthBar = {
  /** YYYY-MM */
  key: string;
  label: string;
  responded: number;
  noResponse: number;
};

export type DashboardStats = {
  semester: SemesterId;
  label: string;
  weeks: WeekPoint[];
  months: MonthBar[];
  emailed: number;
  responded: number;
  noResponse: number;
  /** 0–1 */
  responseRate: number;
  medianReplyDays: number;
  /** The semester before, for "vs last semester"; null for the first one. */
  previous: { label: string; emailed: number; responseRate: number; medianReplyDays: number } | null;
};

type SemesterSeed = {
  id: SemesterId;
  label: string;
  /** Monday of week 1. */
  start: string;
  weekly: (number | null)[];
  /** Share of people emailed in a month who replied, by YYYY-MM. */
  replyRate: Record<string, number>;
  medianReplyDays: number;
};

const SEEDS: SemesterSeed[] = [
  {
    id: "fall-2025",
    label: "Fall 2025",
    start: "2025-08-25",
    weekly: [4, 9, 15, 18, 22, 17, 14, 9, 12, 16, 13, 10, 8, 11, 6, 3],
    replyRate: { "2025-08": 0.33, "2025-09": 0.32, "2025-10": 0.31, "2025-11": 0.29, "2025-12": 0.2 },
    medianReplyDays: 4.2,
  },
  {
    id: "spring-2026",
    label: "Spring 2026",
    start: "2026-01-19",
    weekly: [6, 12, 19, 24, 26, 21, 18, 11, 8, 15, 20, 17, 13, 10, 7, 4],
    replyRate: { "2026-01": 0.38, "2026-02": 0.36, "2026-03": 0.35, "2026-04": 0.33, "2026-05": 0.25 },
    medianReplyDays: 3.6,
  },
  {
    id: "fall-2026",
    label: "Fall 2026",
    start: "2026-08-24",
    // Week 15 is in progress on Dec 1 2026; week 16 has not happened.
    weekly: [8, 15, 22, 28, 31, 26, 22, 14, 18, 24, 21, 17, 15, 12, 5, null],
    replyRate: { "2026-08": 0.42, "2026-09": 0.41, "2026-10": 0.4, "2026-11": 0.36, "2026-12": 0.2 },
    medianReplyDays: 3.1,
  },
];

export const SEMESTERS: { id: SemesterId; label: string }[] = SEEDS.map(({ id, label }) => ({ id, label }));
export const CURRENT_SEMESTER: SemesterId = "fall-2026";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function build(seed: SemesterSeed): Omit<DashboardStats, "previous"> {
  let running = 0;
  const weeks: WeekPoint[] = seed.weekly.map((emailed, index) => {
    if (emailed !== null) running += emailed;
    const start = addDays(seed.start, index * 7);
    return { week: index + 1, start, end: addDays(start, 6), emailed, total: emailed === null ? null : running };
  });

  // A week counts toward the month it starts in.
  const byMonth = new Map<string, number>();
  for (const point of weeks) {
    if (point.emailed === null) continue;
    const key = point.start.slice(0, 7);
    byMonth.set(key, (byMonth.get(key) ?? 0) + point.emailed);
  }
  const months: MonthBar[] = [...byMonth].map(([key, emailed]) => {
    const responded = Math.round(emailed * (seed.replyRate[key] ?? 0.3));
    return { key, label: MONTHS[Number(key.slice(5)) - 1], responded, noResponse: emailed - responded };
  });

  const emailed = running;
  const responded = months.reduce((sum, month) => sum + month.responded, 0);
  return {
    semester: seed.id,
    label: seed.label,
    weeks,
    months,
    emailed,
    responded,
    noResponse: emailed - responded,
    responseRate: emailed ? responded / emailed : 0,
    medianReplyDays: seed.medianReplyDays,
  };
}

export function getDashboardStats(semester: SemesterId): DashboardStats {
  const index = SEEDS.findIndex((seed) => seed.id === semester);
  const current = build(SEEDS[index]);
  const before = index > 0 ? build(SEEDS[index - 1]) : null;
  return {
    ...current,
    previous: before && {
      label: before.label,
      emailed: before.emailed,
      responseRate: before.responseRate,
      medianReplyDays: before.medianReplyDays,
    },
  };
}
