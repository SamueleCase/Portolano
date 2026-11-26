import { describe, expect, it, vi } from "vitest";

import { bindMotionLevel, createMotionLevel, type SystemMotionQuery } from "./motionLevel";

/** A `prefers-reduced-motion` query the test can switch. */
class FakeQuery implements SystemMotionQuery {
  matches = false;
  private listeners = new Set<() => void>();
  addEventListener(_type: "change", listener: () => void) {
    this.listeners.add(listener);
  }
  removeEventListener(_type: "change", listener: () => void) {
    this.listeners.delete(listener);
  }
  listening(): number {
    return this.listeners.size;
  }
  change(matches: boolean) {
    this.matches = matches;
    this.listeners.forEach((listener) => {
      listener();
    });
  }
}

describe("the level of motion", () => {
  it("is «Scenografico» by default", () => {
    expect(createMotionLevel(new FakeQuery()).current()).toBe("full");
  });

  it("is «Fermo» with the reduce motion preference", () => {
    const level = createMotionLevel(new FakeQuery());

    level.setPreference(true);

    expect(level.current()).toBe("reduced");
  });

  it("is «Fermo» when the system asks for reduced motion", () => {
    const system = new FakeQuery();
    system.matches = true;

    expect(createMotionLevel(system).current()).toBe("reduced");
  });

  it("works without a system query, as in jsdom", () => {
    expect(createMotionLevel(undefined).current()).toBe("full");
  });

  it("tells its listeners at once when the system setting changes", () => {
    const system = new FakeQuery();
    const level = createMotionLevel(system);
    const listener = vi.fn();
    level.subscribe(listener);

    system.change(true);

    expect(listener).toHaveBeenCalledOnce();
    expect(level.current()).toBe("reduced");
  });

  it("tells its listeners when the preference changes, and only then", () => {
    const level = createMotionLevel(new FakeQuery());
    const listener = vi.fn();
    level.subscribe(listener);

    level.setPreference(true);
    level.setPreference(true);

    expect(listener).toHaveBeenCalledOnce();
  });

  it("stops listening to the system without listeners", () => {
    const system = new FakeQuery();
    const level = createMotionLevel(system);

    level.subscribe(() => undefined)();

    expect(system.listening()).toBe(0);
  });

  it("lets the gallery force «Scenografico» over the system setting", () => {
    const system = new FakeQuery();
    system.matches = true;
    const level = createMotionLevel(system);

    level.force("full");

    expect(level.current()).toBe("full");
  });

  it("gives the level back to preference and system when the force ends", () => {
    const level = createMotionLevel(new FakeQuery());
    level.setPreference(true);
    level.force("full");

    level.force(undefined);

    expect(level.current()).toBe("reduced");
  });
});

describe("bindMotionLevel", () => {
  it("writes the level on the root at once", () => {
    const root = document.createElement("div");

    bindMotionLevel(root, createMotionLevel(new FakeQuery()));

    expect(root.dataset["motion"]).toBe("full");
  });

  it("writes the new level when the system setting changes, without React", () => {
    const system = new FakeQuery();
    const root = document.createElement("div");
    bindMotionLevel(root, createMotionLevel(system));

    system.change(true);

    expect(root.dataset["motion"]).toBe("reduced");
  });

  it("stops writing when unbound", () => {
    const system = new FakeQuery();
    const root = document.createElement("div");
    const unbind = bindMotionLevel(root, createMotionLevel(system));

    unbind();
    system.change(true);

    expect(root.dataset["motion"]).toBe("full");
  });
});
