import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";

import { getBoard, type BoardPerson } from "../api";
import { currentFirstName } from "../auth";
import { openContactsWith } from "../Board";
import { LineChart, type LinePoint } from "../dashboard/LineChart";
import { StackedBarChart, type BarSeries, type StackedBar } from "../dashboard/StackedBarChart";
import {
  CURRENT_SEMESTER,
  SEMESTERS,
  getDashboardStats,
  type DashboardStats,
  type SemesterId,
} from "../dashboard/mockStats";
import { ripenessOf } from "../ripeness";
import { CountUp } from "../dashboard/CountUp";

const percent = (rate: number) => `${Math.round(rate * 100)}%`;

function shortDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
}

const REPLY_SERIES: BarSeries[] = [
  { key: "responded", label: "Responded", className: "is-responded" },
  { key: "noResponse", label: "No response", className: "is-no-response" },
];

/**
 * Home: how much outreach the committee is doing and whether it lands, for
 * leadership at a glance, plus what needs the operator today.
 * The semester charts run on DEMO DATA (dashboard/mockStats.ts) for now.
 */
export function HomePage() {
  const [semester, setSemester] = useState<SemesterId>(CURRENT_SEMESTER);
  // The slow reveal plays when you land; later semester switches replay quickly.
  const [quick, setQuick] = useState(false);
  const stats = useMemo(() => getDashboardStats(semester), [semester]);
  const inProgress = semester === CURRENT_SEMESTER;
  const pickSemester = (next: SemesterId) => {
    setQuick(true);
    setSemester(next);
  };

  return (
    <main className={`route-page home-page${quick ? " is-quick" : ""}`}>
      <header className="home-titlebar">
        <div className="home-heading">
          <h1>Hello <em className="home-name">{currentFirstName() || "there"}</em></h1>
          <span className="home-demo-pill" title="These semester numbers are sample data for testing and demos.">
            Demo data
          </span>
        </div>
        <div className="contacts-view-switch" role="group" aria-label="Semester">
          {SEMESTERS.map((item) => (
            <button key={item.id} type="button" aria-pressed={item.id === semester} onClick={() => pickSemester(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <NeedsYouToday />

      <StatTiles stats={stats} inProgress={inProgress} quick={quick} />

      {/* Keyed by semester so the charts draw in again for the new numbers. */}
      <div className="home-charts" key={semester}>
        <EmailedChart stats={stats} />
        <RepliesChart stats={stats} />
      </div>
    </main>
  );
}

function StatTiles({ stats, inProgress, quick }: { stats: DashboardStats; inProgress: boolean; quick: boolean }) {
  const before = stats.previous;
  const change = (now: number, then: number) => {
    const delta = Math.round(((now - then) / then) * 100);
    return `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}% vs ${before?.label}`;
  };
  const points = (now: number, then: number) => {
    const delta = Math.round((now - then) * 100);
    return `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)} pts vs ${before?.label}`;
  };
  const days = (now: number, then: number) => {
    const delta = Math.round((then - now) * 10) / 10;
    return delta >= 0 ? `${delta} days faster than ${before?.label}` : `${-delta} days slower than ${before?.label}`;
  };
  return (
    <section className="home-tiles" aria-label={`${stats.label} totals`}>
      <Tile index={0} quick={quick} label={inProgress ? "People emailed so far" : "People emailed"} value={stats.emailed}
        format={count} note={before ? change(stats.emailed, before.emailed) : null} />
      <Tile index={1} quick={quick} label="Responded" value={stats.responded} format={count}
        note={`${percent(stats.responseRate)} of emailed`} />
      <Tile index={2} quick={quick} label="Response rate" value={stats.responseRate} format={percent}
        note={before ? points(stats.responseRate, before.responseRate) : null} />
      <Tile index={3} quick={quick} label="No response" value={1 - stats.responseRate} format={percent}
        note={`${stats.noResponse.toLocaleString()} people`} />
      <Tile index={4} quick={quick} label="Median days to reply" value={stats.medianReplyDays} format={(n) => n.toFixed(1)}
        note={before ? days(stats.medianReplyDays, before.medianReplyDays) : null} />
    </section>
  );
}

const count = (value: number) => Math.round(value).toLocaleString();

function Tile({ index, quick, label, value, format, note }: {
  index: number;
  quick: boolean;
  label: string;
  value: number;
  format: (value: number) => string;
  note: string | null;
}) {
  return (
    <div className="home-tile">
      <span className="home-tile-label">{label}</span>
      <strong className="home-tile-value">
        {/* Counts once the tile has risen into place (see motion.css). */}
        <CountUp value={value} format={format} delay={quick ? 0 : 450 + index * 100} duration={quick ? 600 : 1400} />
      </strong>
      {note ? <span className="home-tile-note">{note}</span> : null}
    </div>
  );
}

function ChartCard({ title, subtitle, controls, legend, table, children }: {
  title: string;
  subtitle: string;
  controls?: ReactNode;
  legend?: ReactNode;
  table: ReactNode;
  children: ReactNode;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className="home-card" aria-label={title}>
      <header className="home-card-header">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <div className="home-card-controls">
          {controls}
          <button type="button" className="contacts-chip" aria-pressed={asTable} onClick={() => setAsTable((value) => !value)}>
            {asTable ? "Show chart" : "Show as table"}
          </button>
        </div>
      </header>
      {legend}
      {asTable ? <div className="home-table-scroll">{table}</div> : children}
    </section>
  );
}

function EmailedChart({ stats }: { stats: DashboardStats }) {
  const [mode, setMode] = useState<"total" | "week">("total");
  const points: LinePoint[] = stats.weeks.map((week) => {
    const range = `${shortDate(week.start)} – ${shortDate(week.end)}`;
    return {
      key: week.start,
      label: shortDate(week.start),
      value: mode === "total" ? week.total : week.emailed,
      tooltip: (
        <>
          <strong>Week {week.week} · {range}</strong>
          <span>{week.emailed ?? 0} emailed that week</span>
          <span>{week.total ?? 0} total so far</span>
        </>
      ),
      description: `Week ${week.week}, ${range}: ${week.emailed ?? 0} emailed, ${week.total ?? 0} total.`,
    };
  });
  return (
    <ChartCard
      title="People emailed"
      subtitle={mode === "total" ? `Running total across ${stats.label}` : `New people emailed each week of ${stats.label}`}
      controls={
        <div className="contacts-view-switch" role="group" aria-label="Show emailed as">
          <button type="button" aria-pressed={mode === "total"} onClick={() => setMode("total")}>Total</button>
          <button type="button" aria-pressed={mode === "week"} onClick={() => setMode("week")}>Per week</button>
        </div>
      }
      table={
        <table className="home-table">
          <caption className="sr-only">People emailed by week, {stats.label}</caption>
          <thead><tr><th scope="col">Week</th><th scope="col">Dates</th><th scope="col">Emailed</th><th scope="col">Total</th></tr></thead>
          <tbody>
            {stats.weeks.map((week, index) => (
              <tr key={week.start} style={{ "--row-index": index } as CSSProperties}>
                <td>{week.week}</td>
                <td>{shortDate(week.start)} – {shortDate(week.end)}</td>
                <td>{week.emailed ?? "—"}</td>
                <td>{week.total ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <LineChart key={mode} points={points} label={`People emailed, ${mode === "total" ? "running total" : "per week"}, ${stats.label}`} />
    </ChartCard>
  );
}

function RepliesChart({ stats }: { stats: DashboardStats }) {
  const bars: StackedBar[] = stats.months.map((month) => {
    const emailed = month.responded + month.noResponse;
    const rate = emailed ? month.responded / emailed : 0;
    return {
      key: month.key,
      label: month.label,
      values: { responded: month.responded, noResponse: month.noResponse },
      note: percent(rate),
      tooltip: (
        <>
          <strong>{month.label} · {percent(rate)} responded</strong>
          <span>{month.responded} responded</span>
          <span>{month.noResponse} no response</span>
        </>
      ),
      description: `${month.label}: ${month.responded} responded, ${month.noResponse} no response, ${percent(rate)} response rate.`,
    };
  });
  return (
    <ChartCard
      title="Replies"
      subtitle={`People emailed each month of ${stats.label}, by whether they replied`}
      legend={
        <ul className="home-legend" aria-label="Legend">
          {REPLY_SERIES.map((series) => (
            <li key={series.key}><span className={`home-swatch ${series.className}`} aria-hidden="true" />{series.label}</li>
          ))}
        </ul>
      }
      table={
        <table className="home-table">
          <caption className="sr-only">Replies by month, {stats.label}</caption>
          <thead><tr><th scope="col">Month</th><th scope="col">Responded</th><th scope="col">No response</th><th scope="col">Response rate</th></tr></thead>
          <tbody>
            {stats.months.map((month, index) => (
              <tr key={month.key} style={{ "--row-index": index } as CSSProperties}>
                <td>{month.label}</td>
                <td>{month.responded}</td>
                <td>{month.noResponse}</td>
                <td>{percent(month.responded / Math.max(1, month.responded + month.noResponse))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <StackedBarChart bars={bars} series={REPLY_SERIES} label={`Replies by month, ${stats.label}`} />
    </ChartCard>
  );
}

/** Real counts from Contacts: what the operator should act on now. */
function NeedsYouToday() {
  const [people, setPeople] = useState<BoardPerson[] | null>(null);
  useEffect(() => {
    let active = true;
    getBoard().then(
      (board) => {
        if (active) setPeople([...(board.backlog ?? []), ...board.open, ...board.in_conversation, ...board.done]);
      },
      () => {}, // Home still shows the semester view without Contacts.
    );
    return () => {
      active = false;
    };
  }, []);
  if (people === null) return null;

  const overdue = people.filter((p) => p.next_action?.due_status === "overdue"
    || Boolean(p.attention_reasons?.some((reason) => reason.code === "overdue"))).length;
  const overripe = people.filter((p) => ripenessOf(p)?.stage === "overripe").length;
  const replies = people.filter((p) => p.follow_up?.needed && p.follow_up.reason === "reply_unanswered").length;
  const items = [
    { count: overripe, label: overripe === 1 ? "thread going cold" : "threads going cold",
      open: () => openContactsWith({ view: "contacts", sort: "ripeness" }) },
    { count: replies, label: replies === 1 ? "reply waiting on you" : "replies waiting on you",
      open: () => openContactsWith({ view: "contacts", needsAttention: true }) },
    { count: overdue, label: overdue === 1 ? "person with an overdue task" : "people with overdue tasks",
      open: () => openContactsWith({ view: "tasks" }) },
  ];

  return (
    <section className="home-today" aria-label="Needs you today">
      <h2>Needs you today</h2>
      {items.every((item) => item.count === 0) ? (
        <p className="home-today-clear">Nothing is waiting on you. Nice.</p>
      ) : (
        <ul>
          {items.filter((item) => item.count > 0).map((item) => (
            <li key={item.label}>
              <button type="button" onClick={item.open}>
                <strong>{item.count}</strong> {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
