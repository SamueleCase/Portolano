import { act, cleanup, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  type AppStatus_Serialize,
  commands,
  type DocumentInfo,
  type DocumentSource,
} from "../bindings";
import { motionLevel } from "../design/motion/motionLevel";
import { LOADING_DELAY_MS } from "../design/tokens";
import { texts } from "../i18n/it";
import type { IpcResult } from "../ipc/result";
import { createQueryClient } from "../ipc/queryClient";
import { type FakeBackendState, initialFakeState, installFakeBackend } from "../test/fakeBackend";
import { App } from "./App";
import { useLoadingShown } from "./loadingDelay";
import { LoadingScreen } from "./LoadingScreen";

// xterm.js needs a real canvas: the window is tested here, not the terminal.
vi.mock("../components/terminal/Terminal", () => ({
  Terminal: ({ label }: { label: string }) => <div role="group" aria-label={label} />,
}));

function loading() {
  return screen.queryByRole("status", { name: texts.app.loading });
}

// The counter glides with the full level: «Fermo» shows each value at once.
beforeEach(() => {
  motionLevel.force("reduced");
});

afterEach(() => {
  motionLevel.force(undefined);
});

describe("the loading screen", () => {
  it("shows the file and the progress, the P drawn as far", () => {
    const { container } = render(<LoadingScreen value={33} fileName="portolano.json" />);

    expect(loading()).toHaveTextContent("portolano.json");
    expect(screen.getByText("033%")).toBeInTheDocument();
    const [trace, traced] = container.querySelectorAll("path");
    expect(trace).toHaveAttribute("d", "M20 54V12h15a11 11 0 0 1 0 22H20");
    expect(traced?.style.strokeDashoffset).toBe("0.67");
  });

  it("hides the figures of the count from assistive technologies", () => {
    render(<LoadingScreen value={33} fileName="portolano.json" />);

    expect(screen.getByText("033%")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("the delay of the loading screen", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function advance(milliseconds: number): void {
    act(() => {
      vi.advanceTimersByTime(milliseconds);
    });
  }

  it("keeps the screen away until the loading has lasted its delay", () => {
    const { result } = renderHook(() => useLoadingShown(true));
    advance(LOADING_DELAY_MS - 1);

    expect(result.current).toBe(false);
  });

  it("shows it from then on, until the loading ends", () => {
    const { result, rerender } = renderHook(({ active }) => useLoadingShown(active), {
      initialProps: { active: true },
    });
    advance(LOADING_DELAY_MS);
    expect(result.current).toBe(true);

    rerender({ active: false });

    expect(result.current).toBe(false);
  });

  it("waits again for a new loading", () => {
    const { result, rerender } = renderHook(({ active }) => useLoadingShown(active), {
      initialProps: { active: true },
    });
    advance(LOADING_DELAY_MS);
    rerender({ active: false });
    rerender({ active: true });
    advance(LOADING_DELAY_MS - 1);

    expect(result.current).toBe(false);
  });
});

/** Calls of a command that wait until the test lets them through, in order. */
function held<A extends unknown[], T>(
  spy: (implementation: (...args: A) => Promise<T>) => unknown,
  original: (...args: A) => Promise<T>,
) {
  const waiting: (() => void)[] = [];
  spy(async (...args) => {
    await new Promise<void>((resolve) => waiting.push(resolve));
    return original(...args);
  });
  return {
    /** Lets the next call through, once it has been made. */
    async release() {
      await waitFor(() => {
        expect(waiting.length).toBeGreaterThan(0);
      });
      act(() => waiting.shift()?.());
    },
  };
}

/** The app over `state`, its status and its openings held until the test lets them through. */
function renderHeld(state: FakeBackendState) {
  installFakeBackend(state);
  const appStatus = commands.appStatus.bind(commands);
  const openDocument = commands.openDocument.bind(commands);
  const status = held<[], IpcResult<AppStatus_Serialize>>(
    (implementation) => vi.spyOn(commands, "appStatus").mockImplementation(implementation),
    appStatus,
  );
  const open = held<[DocumentSource], IpcResult<DocumentInfo>>(
    (implementation) => vi.spyOn(commands, "openDocument").mockImplementation(implementation),
    openDocument,
  );
  render(<App queryClient={createQueryClient()} />);
  return { status, open };
}

/** Whether the loading screen appears while `run` goes on. */
async function loadingAppearsDuring(run: () => Promise<void>): Promise<boolean> {
  let appeared = false;
  const observer = new MutationObserver(() => {
    appeared ||= loading() !== null;
  });
  observer.observe(document.body, { childList: true, subtree: true });
  await run();
  observer.disconnect();
  return appeared;
}

const OPEN_EXISTING = new RegExp(texts.firstRun.open.title);

describe("the loading (DEC-051.7)", () => {
  beforeEach(() => {
    // jsdom has no canvas: the background draws nothing.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });

  afterEach(async () => {
    cleanup();
    vi.restoreAllMocks();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  it("appears on a slow startup and counts its steps up to the window", async () => {
    // The document opened last is closed: the startup opens it.
    const state = initialFakeState();
    state.document = null;
    const { status, open } = renderHeld(state);

    expect(await screen.findByRole("status", { name: texts.app.loading })).toBeInTheDocument();
    expect(screen.getByText("000%")).toBeInTheDocument();
    await status.release();
    expect(await screen.findByText("033%")).toBeInTheDocument();
    expect(loading()).toHaveTextContent("portolano.json");
    await open.release();
    expect(await screen.findByText("067%")).toBeInTheDocument();
    await status.release();

    expect(await screen.findByRole("tree", { name: texts.tree.label })).toBeInTheDocument();
    expect(loading()).not.toBeInTheDocument();
  });

  it("never appears on a quick startup", async () => {
    installFakeBackend();

    const appeared = await loadingAppearsDuring(async () => {
      render(<App queryClient={createQueryClient()} />);
      await screen.findByRole("tree", { name: texts.tree.label });
    });

    expect(appeared).toBe(false);
  });

  /** The first run, with "Apri un documento esistente" choosing `path`. */
  async function firstRun(path: string) {
    const state = initialFakeState();
    const sample = state.document;
    state.document = null;
    state.recent = [];
    if (sample) state.files["/Users/utente-di-prova/infra/scelto.json"] = sample;
    state.dialogs.document = path;
    const held = renderHeld(state);
    await held.status.release();
    await held.status.release();
    await screen.findByRole("button", { name: OPEN_EXISTING });
    return held;
  }

  it("covers the first run while a slow opening goes on, up to the window", async () => {
    const { status, open } = await firstRun("/Users/utente-di-prova/infra/scelto.json");

    await userEvent.click(screen.getByRole("button", { name: OPEN_EXISTING }));

    expect(await screen.findByRole("status", { name: texts.app.loading })).toBeInTheDocument();
    expect(screen.getByText("000%")).toBeInTheDocument();
    expect(loading()).toHaveTextContent("scelto.json");
    expect(screen.queryByRole("button", { name: OPEN_EXISTING })).not.toBeInTheDocument();
    await open.release();
    expect(await screen.findByText("050%")).toBeInTheDocument();
    await status.release();
    expect(await screen.findByRole("tree", { name: texts.tree.label })).toBeInTheDocument();
    expect(loading()).not.toBeInTheDocument();
  });

  it("gives the first run back when the opening fails, the focus where it was", async () => {
    const { open } = await firstRun("/Users/utente-di-prova/infra/sparito.json");
    const button = screen.getByRole("button", { name: OPEN_EXISTING });

    await userEvent.click(button);
    await screen.findByRole("status", { name: texts.app.loading });
    // WebKit takes the focus off the hidden first run; jsdom leaves it there.
    act(() => {
      button.blur();
    });
    await open.release();

    expect(await screen.findByRole("button", { name: OPEN_EXISTING })).toHaveFocus();
    expect(loading()).not.toBeInTheDocument();
  });

  it("never appears on a quick opening from the first run", async () => {
    const state = initialFakeState();
    const sample = state.document;
    state.document = null;
    state.recent = [];
    if (sample) state.files["/Users/utente-di-prova/infra/scelto.json"] = sample;
    state.dialogs.document = "/Users/utente-di-prova/infra/scelto.json";
    installFakeBackend(state);
    render(<App queryClient={createQueryClient()} />);
    const button = await screen.findByRole("button", { name: OPEN_EXISTING });

    const appeared = await loadingAppearsDuring(async () => {
      await userEvent.click(button);
      await screen.findByRole("tree", { name: texts.tree.label });
    });

    expect(appeared).toBe(false);
  });
});
