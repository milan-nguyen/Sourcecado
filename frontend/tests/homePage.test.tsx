import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Session } from "@supabase/supabase-js";

import type { BoardPerson } from "../src/api";
import { rememberSession } from "../src/auth";
import { getDashboardStats, SEMESTERS } from "../src/dashboard/mockStats";
import { HomePage } from "../src/routes/HomePage";

const api = vi.hoisted(() => ({ getBoard: vi.fn() }));
vi.mock("../src/api", async (original) => ({ ...await original<typeof import("../src/api")>(), ...api }));

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const person = (id: string, extra: Partial<BoardPerson>): BoardPerson => ({
  person_id: id, first_name: id, last_name: "Demo", title: null, company: null, sequence_state: "open", version: 1, ...extra,
});

function tile(label: string) {
  const tiles = screen.getByRole("region", { name: /totals$/ });
  return within(tiles).getByText(label).closest(".home-tile") as HTMLElement;
}

describe("mock dashboard data", () => {
  it.each(SEMESTERS.map((s) => s.id))("%s: weeks, months and totals agree", (id) => {
    const stats = getDashboardStats(id);
    const weekly = stats.weeks.reduce((sum, week) => sum + (week.emailed ?? 0), 0);
    const monthly = stats.months.reduce((sum, month) => sum + month.responded + month.noResponse, 0);
    expect(weekly).toBe(stats.emailed);
    expect(monthly).toBe(stats.emailed);
    expect(stats.responded + stats.noResponse).toBe(stats.emailed);
    expect(stats.responseRate).toBeGreaterThan(0.2);
    expect(stats.responseRate).toBeLessThan(0.5);
  });

  it("leaves weeks that have not happened empty, never zero", () => {
    const last = getDashboardStats("fall-2026").weeks.at(-1)!;
    expect(last.emailed).toBeNull();
    expect(last.total).toBeNull();
  });
});

describe("Home", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = "#/home";
    api.getBoard.mockResolvedValue({ backlog: [], in_conversation: [], done: [], open: [] });
  });

  it("labels the numbers as demo data and shows the current semester's totals", () => {
    render(<HomePage />);
    const stats = getDashboardStats("fall-2026");
    // No sign-in in tests (as in the local build), so the greeting falls back.
    expect(screen.getByRole("heading", { level: 1, name: "Hello there" })).toBeInTheDocument();
    expect(screen.getByText("Demo data")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fall 2026" })).toHaveAttribute("aria-pressed", "true");
    expect(tile("People emailed so far")).toHaveTextContent(String(stats.emailed));
    expect(tile("Response rate")).toHaveTextContent(`${Math.round(stats.responseRate * 100)}%`);
    expect(tile("Response rate")).toHaveTextContent("vs Spring 2026");
    expect(screen.getByRole("region", { name: "People emailed" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Replies" })).toBeInTheDocument();
  });

  it("greets the signed-in person by first name from their Google profile", () => {
    rememberSession({ access_token: "t", user: { user_metadata: { full_name: "Ada Lovelace" } } } as unknown as Session);
    try {
      render(<HomePage />);
      const heading = screen.getByRole("heading", { level: 1, name: "Hello Ada" });
      expect(within(heading).getByText("Ada").tagName).toBe("EM");
    } finally {
      rememberSession(null);
    }
  });

  it("switches semesters", () => {
    render(<HomePage />);
    fireEvent.click(screen.getByRole("button", { name: "Fall 2025" }));
    const stats = getDashboardStats("fall-2025");
    expect(tile("People emailed")).toHaveTextContent(String(stats.emailed));
    // The first semester has nothing to compare against.
    expect(tile("Response rate")).not.toHaveTextContent("vs");
  });

  it("shows each chart as a table with the same numbers", () => {
    render(<HomePage />);
    const stats = getDashboardStats("fall-2026");
    const replies = screen.getByRole("region", { name: "Replies" });
    fireEvent.click(within(replies).getByRole("button", { name: "Show as table" }));
    const rows = within(within(replies).getByRole("table")).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(stats.months.length);
    expect(rows[0]).toHaveTextContent(`${stats.months[0].label}${stats.months[0].responded}${stats.months[0].noResponse}`);

    const emailed = screen.getByRole("region", { name: "People emailed" });
    fireEvent.click(within(emailed).getByRole("button", { name: "Show as table" }));
    const weekRows = within(within(emailed).getByRole("table")).getAllByRole("row").slice(1);
    expect(weekRows).toHaveLength(stats.weeks.length);
    expect(weekRows.at(-1)).toHaveTextContent("—");
  });

  it("reads chart points with the keyboard", () => {
    render(<HomePage />);
    const stats = getDashboardStats("fall-2026");
    const chart = within(screen.getByRole("region", { name: "People emailed" })).getByRole("group", { name: /arrow keys/ });
    fireEvent.focus(chart);
    const lastKnown = stats.weeks.filter((week) => week.emailed !== null).at(-1)!;
    expect(within(chart).getByRole("status")).toHaveTextContent(`Week ${lastKnown.week}`);
    fireEvent.keyDown(chart, { key: "Home" });
    expect(within(chart).getByRole("status")).toHaveTextContent("Week 1 ");
  });

  it("links what needs the operator today into Contacts", async () => {
    api.getBoard.mockResolvedValue({ backlog: [], in_conversation: [], done: [], open: [
      person("cold", { last_contact_at: daysAgo(14), last_contact_direction: "outbound" }),
      person("waiting", { follow_up: { needed: true, reason: "reply_unanswered" } }),
    ] });
    render(<HomePage />);
    const today = await screen.findByRole("region", { name: "Needs you today" });
    expect(today).toHaveTextContent("1 thread going cold");
    expect(today).toHaveTextContent("1 reply waiting on you");
    expect(today).not.toHaveTextContent("overdue");

    fireEvent.click(within(today).getByRole("button", { name: /going cold/ }));
    expect(window.location.hash).toBe("#/board");
    expect(JSON.parse(window.localStorage.getItem("sourcecado:contacts-view:v2")!)).toMatchObject({ view: "contacts", sort: "ripeness", needsAttention: false });
  });

  it("keeps the tiles to emailed, responded and response rate", () => {
    render(<HomePage />);
    const tiles = screen.getByRole("region", { name: /totals$/ });
    expect(within(tiles).getAllByText(/./, { selector: ".home-tile-label" }).map((label) => label.textContent))
      .toEqual(["People emailed so far", "Responded", "Response rate"]);
  });

  it("shows the four newest people in the pipeline, newest first, each opening their file", async () => {
    const added = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().replace("T", " ").slice(0, 19);
    api.getBoard.mockResolvedValue({ backlog: [person("old", { created_at: added(30), sequence_state: null })], in_conversation: [], done: [], open: [
      person("two", { created_at: added(2), title: "CTO", company: "Fernwood", last_contact_at: daysAgo(1), last_contact_direction: "inbound" }),
      person("zero", { created_at: added(0) }),
      person("five", { created_at: added(5), last_contact_at: daysAgo(6), last_contact_direction: "outbound" }),
      person("one", { created_at: added(1) }),
    ] });
    render(<HomePage />);
    const newest = await screen.findByRole("region", { name: "Newest in the pipeline" });
    const cards = within(newest).getAllByRole("link");
    expect(cards.map((card) => card.getAttribute("href"))).toEqual(["#/people/zero", "#/people/one", "#/people/two", "#/people/five"]);
    expect(cards[0]).toHaveTextContent("Added today");
    expect(cards[0]).toHaveTextContent("No email yet");
    expect(cards[2]).toHaveTextContent("CTO · Fernwood");
    expect(cards[2]).toHaveTextContent("They replied yesterday");
    expect(cards[3]).toHaveTextContent("You emailed 6 days ago");
    expect(within(cards[3]).getByText("Ripe")).toBeInTheDocument();

    fireEvent.click(within(newest).getByRole("button", { name: "See all in Contacts" }));
    expect(window.location.hash).toBe("#/board");
  });

  it("says when the pipeline is empty", async () => {
    render(<HomePage />);
    const newest = await screen.findByRole("region", { name: "Newest in the pipeline" });
    expect(newest).toHaveTextContent("No one in the pipeline yet");
  });

  it("still shows the semester view when Contacts can't load", async () => {
    api.getBoard.mockRejectedValue(new Error("offline"));
    render(<HomePage />);
    await Promise.resolve();
    expect(screen.queryByRole("region", { name: "Needs you today" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Newest in the pipeline" })).toBeNull();
    expect(screen.getByRole("region", { name: "Replies" })).toBeInTheDocument();
  });
});
