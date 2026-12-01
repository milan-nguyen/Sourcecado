import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Session } from "@supabase/supabase-js";

import { GlobalRail } from "../src/app/GlobalRail";
import { rememberSession } from "../src/auth";
import type { AppRoute } from "../src/app/route";

const route: AppRoute = { kind: "skills" };

const noOperator = null;

function renderRail(open: boolean, memoryReviewCount = 0) {
  return render(
    <GlobalRail
      open={open}
      collapsed={false}
      operator={noOperator}
      route={route}
      sessions={[]}
      scheduledApprovalCount={0}
      memoryReviewCount={memoryReviewCount}
      heldEffectCount={0}
      onToggleCollapsed={vi.fn()}
      onNewChat={vi.fn()}
      onOpenSession={vi.fn()}
      onPin={vi.fn()}
      onRename={vi.fn().mockResolvedValue(undefined)}
      onSearch={vi.fn()}
      onClose={vi.fn()}
    />,
  );
}

function stubMatchMedia(narrow: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("max-width") && narrow,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

describe("GlobalRail off-screen focus containment", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("marks the closed edge sheet inert at narrow widths, matching CSS's 1179px breakpoint", () => {
    stubMatchMedia(true);
    renderRail(false);

    expect(document.getElementById("app-rail")).toHaveAttribute("inert");
  });

  it("clears inert once the sheet opens at narrow widths", () => {
    stubMatchMedia(true);
    const { rerender } = renderRail(false);
    expect(document.getElementById("app-rail")).toHaveAttribute("inert");

    rerender(
      <GlobalRail
        open
        collapsed={false}
        operator={noOperator}
        route={route}
        sessions={[]}
        scheduledApprovalCount={0}
        memoryReviewCount={0}
        heldEffectCount={0}
        onToggleCollapsed={vi.fn()}
        onNewChat={vi.fn()}
        onOpenSession={vi.fn()}
        onPin={vi.fn()}
        onRename={vi.fn().mockResolvedValue(undefined)}
        onSearch={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(document.getElementById("app-rail")).not.toHaveAttribute("inert");
  });

  it("never inerts the always-visible static sidebar at wide widths, even while `open` is false", () => {
    stubMatchMedia(false);
    renderRail(false);

    expect(document.getElementById("app-rail")).not.toHaveAttribute("inert");
  });

  it("defaults to focusable when matchMedia is unavailable in the environment", () => {
    // No stub: mirrors jsdom's default (no window.matchMedia at all). The
    // rail must not silently disable itself when it cannot tell the
    // viewport width.
    renderRail(false);

    expect(document.getElementById("app-rail")).not.toHaveAttribute("inert");
  });
});

describe("GlobalRail saved-memory backlog", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows how many saved memories are waiting for review", () => {
    renderRail(false, 12);

    const badge = screen.getByLabelText("Saved memory: 12 waiting for review");
    expect(badge).toHaveTextContent("12");
    expect(screen.getByRole("link", { name: "Memory" })).toHaveAttribute("href", "#/memory");
  });

  it("shows no badge once the backlog is drained", () => {
    renderRail(false, 0);

    expect(screen.queryByLabelText(/waiting for review/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Memory" })).toBeInTheDocument();
  });
});

function renderCollapsible(props: { collapsed: boolean; open?: boolean }) {
  const onToggleCollapsed = vi.fn();
  render(
    <GlobalRail
      open={props.open ?? false}
      collapsed={props.collapsed}
      operator={{ email: "dana@codeology.club", persona: "Research Analyst" }}
      route={route}
      sessions={[
        { session_id: "alpha", title: "Alpha", n_msgs: 1, pinned: false, opened_at: "1", updated_at: "1" },
      ]}
      scheduledApprovalCount={0}
      memoryReviewCount={0}
      heldEffectCount={0}
      onToggleCollapsed={onToggleCollapsed}
      onNewChat={vi.fn()}
      onOpenSession={vi.fn()}
      onPin={vi.fn()}
      onRename={vi.fn().mockResolvedValue(undefined)}
      onSearch={vi.fn()}
      onClose={vi.fn()}
    />,
  );
  return { onToggleCollapsed };
}

describe("GlobalRail collapse", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("collapses to an icon column that names every control with a tooltip", () => {
    stubMatchMedia(false);
    renderCollapsible({ collapsed: true });

    const rail = document.getElementById("app-rail")!;
    expect(rail).toHaveClass("is-collapsed");
    const nav = within(rail).getByRole("navigation", { name: "Sourcecado" });
    for (const name of ["Contacts", "Scheduled", "Connections", "Skills", "Memory", "Inbox"]) {
      expect(within(nav).getByRole("link", { name })).toHaveAttribute("data-tooltip", name);
    }
    expect(within(nav).getByRole("button", { name: "New chat" })).toHaveAttribute("data-tooltip", "New chat");
    // Settings lives in the account menu; the person's row names itself.
    expect(within(nav).getByRole("button", { name: /dana@codeology\.club/ }))
      .toHaveAttribute("data-tooltip", "dana@codeology.club · Research Analyst");
    expect(within(nav).getByRole("button", { name: "Expand sidebar" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("keeps the expanded rail free of tooltips and offers the collapse control", () => {
    stubMatchMedia(false);
    const { onToggleCollapsed } = renderCollapsible({ collapsed: false });

    const rail = document.getElementById("app-rail")!;
    expect(rail).not.toHaveClass("is-collapsed");
    expect(rail.querySelector("[data-tooltip]")).toBeNull();
    const toggle = within(rail).getByRole("button", { name: "Collapse sidebar" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(toggle);
    expect(onToggleCollapsed).toHaveBeenCalledTimes(1);
  });

  it("ignores the collapsed choice in the narrow edge sheet and hides the toggle", () => {
    stubMatchMedia(true);
    renderCollapsible({ collapsed: true, open: true });

    const rail = document.getElementById("app-rail")!;
    expect(rail).not.toHaveClass("is-collapsed");
    expect(within(rail).queryByRole("button", { name: /sidebar/ })).not.toBeInTheDocument();
    expect(within(rail).getByRole("link", { name: "Contacts" })).not.toHaveAttribute("data-tooltip");
  });

  it("keeps Tab inside the open edge sheet", () => {
    stubMatchMedia(true);
    renderCollapsible({ collapsed: false, open: true });

    const rail = document.getElementById("app-rail")!;
    const close = within(rail).getByRole("button", { name: "Close navigation" });
    // The account button is the rail's last control.
    const account = within(rail).getByRole("button", { name: /dana@codeology\.club/ });
    account.focus();
    fireEvent.keyDown(account, { key: "Tab" });
    expect(close).toHaveFocus();
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(account).toHaveFocus();
  });
});

describe("GlobalRail footer", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("names the operator by their connected account and shows the persona", () => {
    stubMatchMedia(false);
    renderCollapsible({ collapsed: false });

    const footer = screen.getByRole("group", { name: "Signed-in operator" });
    expect(footer).toHaveTextContent("dana@codeology.club");
    expect(footer).toHaveTextContent("Research Analyst");
    expect(footer).not.toHaveTextContent("Sourcing Director");
  });

  it("names the signed-in person from their Google profile instead of the email", () => {
    stubMatchMedia(false);
    rememberSession({ access_token: "t", user: { user_metadata: { full_name: "Ada Lovelace" } } } as unknown as Session);
    try {
      renderCollapsible({ collapsed: false });
      const footer = screen.getByRole("group", { name: "Signed-in operator" });
      expect(footer).toHaveTextContent("Ada Lovelace");
      expect(footer).toHaveTextContent("AL");
      expect(footer).not.toHaveTextContent("dana@codeology.club");
      expect(footer).toHaveTextContent("Research Analyst");
    } finally {
      rememberSession(null);
    }
  });

  it("shows no persona line until settings load", () => {
    stubMatchMedia(false);
    renderRail(false);

    const footer = screen.getByRole("group", { name: "Signed-in operator" });
    expect(footer).toHaveTextContent("Operator");
    expect(footer).not.toHaveTextContent("Sourcing Director");
    expect(footer.querySelector(".operator-persona")).toBeNull();
  });
});

describe("GlobalRail count tooltips", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("puts the exact count in the icon column tooltip and the description, never a dot-only signal", () => {
    stubMatchMedia(false);
    render(
      <GlobalRail
        open={false}
        collapsed
        operator={null}
        route={route}
        sessions={[]}
        scheduledApprovalCount={0}
        memoryReviewCount={1003}
        heldEffectCount={0}
        onToggleCollapsed={vi.fn()}
        onNewChat={vi.fn()}
        onOpenSession={vi.fn()}
        onPin={vi.fn()}
        onRename={vi.fn().mockResolvedValue(undefined)}
        onSearch={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const memory = screen.getByRole("link", { name: "Memory" });
    expect(memory).toHaveAttribute("data-tooltip", "Memory (1003)");
    expect(memory).toHaveAccessibleDescription("Saved memory: 1003 waiting for review");
    expect(screen.getByRole("link", { name: "Skills" })).toHaveAttribute("data-tooltip", "Skills");
  });
});

describe("GlobalRail resizing", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.removeItem("sourcecado.shell.rail-width.v1");
  });

  function rail() {
    return document.getElementById("app-rail")!;
  }

  it("resizes the full rail with the keyboard, within limits, and remembers it", () => {
    stubMatchMedia(false);
    renderCollapsible({ collapsed: false });
    const handle = screen.getByRole("separator", { name: "Resize sidebar" });
    expect(handle).toHaveAttribute("aria-valuenow", "232");
    expect(rail().style.getPropertyValue("--rail-width")).toBe("232px");

    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle).toHaveAttribute("aria-valuenow", "248");
    expect(rail().style.getPropertyValue("--rail-width")).toBe("248px");
    expect(window.localStorage.getItem("sourcecado.shell.rail-width.v1")).toBe("248");

    fireEvent.keyDown(handle, { key: "End" });
    expect(handle).toHaveAttribute("aria-valuenow", "360");
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle).toHaveAttribute("aria-valuenow", "360");

    fireEvent.doubleClick(handle);
    expect(handle).toHaveAttribute("aria-valuenow", "232");
  });

  it("starts at the remembered width, and ignores a stored value out of range", () => {
    stubMatchMedia(false);
    window.localStorage.setItem("sourcecado.shell.rail-width.v1", "9000");
    renderCollapsible({ collapsed: false });
    expect(screen.getByRole("separator", { name: "Resize sidebar" })).toHaveAttribute("aria-valuenow", "360");
  });

  it("follows the pointer while dragging and saves where it lands", () => {
    stubMatchMedia(false);
    renderCollapsible({ collapsed: false });
    const handle = screen.getByRole("separator", { name: "Resize sidebar" });
    // jsdom's pointer events carry no coordinates, so send mouse-shaped ones.
    const pointer = (type: string, clientX: number) => new MouseEvent(type, { bubbles: true, button: 0, clientX });
    fireEvent(handle, pointer("pointerdown", 232));
    expect(rail()).toHaveClass("is-resizing");
    fireEvent(handle, pointer("pointermove", 300));
    expect(handle).toHaveAttribute("aria-valuenow", "300");
    fireEvent(handle, pointer("pointerup", 300));
    expect(rail()).not.toHaveClass("is-resizing");
    expect(window.localStorage.getItem("sourcecado.shell.rail-width.v1")).toBe("300");
  });

  it("offers no handle in the icon column or the narrow edge sheet", () => {
    stubMatchMedia(false);
    renderCollapsible({ collapsed: true });
    expect(screen.queryByRole("separator", { name: "Resize sidebar" })).toBeNull();
    expect(rail().style.getPropertyValue("--rail-width")).toBe("");
  });
});

describe("GlobalRail Customize agent group", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function renderAt(kind: "skills" | "home", memoryReviewCount = 0) {
    return render(
      <GlobalRail
        open={false}
        collapsed={false}
        operator={null}
        route={kind === "skills" ? { kind: "skills" } : { kind: "home" }}
        sessions={[]}
        scheduledApprovalCount={0}
        memoryReviewCount={memoryReviewCount}
        heldEffectCount={0}
        onToggleCollapsed={vi.fn()}
        onNewChat={vi.fn()}
        onOpenSession={vi.fn()}
        onPin={vi.fn()}
        onRename={vi.fn().mockResolvedValue(undefined)}
        onSearch={vi.fn()}
        onClose={vi.fn()}
      />,
    );
  }

  it("keeps Skills and Memory behind one Customize agent row until it is opened", () => {
    stubMatchMedia(false);
    renderAt("home");
    const toggle = screen.getByRole("button", { name: "Customize agent" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Skills" })).toBeNull();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Skills" })).toHaveAttribute("href", "#/skills");
    expect(screen.getByRole("link", { name: "Memory" })).toHaveAttribute("href", "#/memory");

    fireEvent.click(toggle);
    expect(screen.queryByRole("link", { name: "Memory" })).toBeNull();
  });

  it("opens itself on Skills or Memory, so the current page is never hidden", () => {
    stubMatchMedia(false);
    renderAt("skills");
    expect(screen.getByRole("button", { name: "Customize agent" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Skills" })).toHaveAttribute("aria-current", "page");
  });

  it("shows Memory's review count on the closed group", () => {
    stubMatchMedia(false);
    renderAt("home", 3);
    const toggle = screen.getByRole("button", { name: /Customize agent/ });
    expect(within(toggle).getByLabelText("Saved memory: 3 waiting for review")).toHaveTextContent("3");
    fireEvent.click(toggle);
    // Open: the count moves back onto Memory itself.
    expect(within(toggle).queryByLabelText(/waiting for review/)).toBeNull();
    expect(screen.getByRole("link", { name: "Memory" })).toHaveAccessibleDescription("Saved memory: 3 waiting for review");
  });
});

describe("GlobalRail account menu", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("hides Settings until the person is clicked, then closes on Escape and returns focus", () => {
    stubMatchMedia(false);
    renderCollapsible({ collapsed: false });
    const footer = screen.getByRole("group", { name: "Signed-in operator" });
    const account = within(footer).getByRole("button", { name: /dana@codeology\.club/ });
    expect(account).toHaveAttribute("aria-haspopup", "menu");
    expect(account).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menuitem", { name: "Settings" })).toBeNull();

    fireEvent.click(account);
    expect(account).toHaveAttribute("aria-expanded", "true");
    const settings = screen.getByRole("menuitem", { name: "Settings" });
    expect(settings).toHaveAttribute("href", "#/settings");
    expect(settings).toHaveFocus();
    // Local build: nothing to sign out of.
    expect(screen.queryByRole("menuitem", { name: "Log out" })).toBeNull();

    fireEvent.keyDown(settings, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(account).toHaveFocus();
  });

  it("closes when you click anywhere else", () => {
    stubMatchMedia(false);
    renderCollapsible({ collapsed: false });
    fireEvent.click(screen.getByRole("button", { name: /dana@codeology\.club/ }));
    expect(screen.getByRole("menu", { name: "Account" })).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
