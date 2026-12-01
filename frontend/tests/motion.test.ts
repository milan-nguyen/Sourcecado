import { afterEach, describe, expect, it, vi } from "vitest";

import { transition } from "../src/motion";

type TestDocument = Document & { startViewTransition?: unknown };

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduce && query.includes("reduce") }));
}

describe("transition", () => {
  afterEach(() => {
    delete (document as TestDocument).startViewTransition;
    delete document.documentElement.dataset.motion;
    delete document.documentElement.dataset.motionDir;
    vi.unstubAllGlobals();
  });

  it("runs the update and then `after` at once when View Transitions are unsupported", () => {
    const order: string[] = [];
    transition(() => order.push("update"), { kind: "page", after: () => order.push("after") });
    expect(order).toEqual(["update", "after"]);
    expect(document.documentElement.dataset.motion).toBeUndefined();
  });

  it("skips the View Transition when reduced motion is on", () => {
    stubReducedMotion(true);
    const start = vi.fn();
    (document as TestDocument).startViewTransition = start;
    const update = vi.fn();
    transition(update, { kind: "preview" });
    expect(start).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledOnce();
  });

  it("runs the update inside one View Transition and marks the kind until it finishes", async () => {
    stubReducedMotion(false);
    let finish!: () => void;
    const finished = new Promise<void>((resolve) => { finish = resolve; });
    const start = vi.fn((callback: () => void) => {
      callback();
      return { finished };
    });
    (document as TestDocument).startViewTransition = start;
    const order: string[] = [];

    transition(() => order.push("update"), { kind: "preview", direction: "next", after: () => order.push("after") });

    expect(start).toHaveBeenCalledOnce();
    expect(order).toEqual(["update", "after"]);
    expect(document.documentElement.dataset.motion).toBe("preview");
    expect(document.documentElement.dataset.motionDir).toBe("next");
    finish();
    await finished;
    await Promise.resolve();
    expect(document.documentElement.dataset.motion).toBeUndefined();
    expect(document.documentElement.dataset.motionDir).toBeUndefined();
  });

  it("leaves the attributes to a newer transition that started before the older one finished", async () => {
    stubReducedMotion(false);
    const resolvers: Array<() => void> = [];
    (document as TestDocument).startViewTransition = (callback: () => void) => {
      callback();
      return { finished: new Promise<void>((resolve) => resolvers.push(resolve)) };
    };
    transition(() => {}, { kind: "preview" });
    transition(() => {}, { kind: "page" });
    resolvers[0]();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.documentElement.dataset.motion).toBe("page");
  });
});
