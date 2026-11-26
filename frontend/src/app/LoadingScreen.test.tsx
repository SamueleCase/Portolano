import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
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
import { initialFakeState, installFakeBackend } from "../test/fakeBackend";
import { App } from "./App";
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
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows nothing until the loading has lasted its delay", () => {
    render(<LoadingScreen value={33} fileName="portolano.json" />);
    act(() => {
      vi.advanceTimersByTime(LOADING_DELAY_MS - 1);
    });

    expect(loading()).not.toBeInTheDocument();
  });

  it("then shows the file and the progress, the P drawn as far", () => {
    const { container } = render(<LoadingScreen value={33} fileName="portolano.json" />);
    act(() => {
      vi.advanceTimersByTime(LOADING_DELAY_MS);
    });

    expect(loading()).toHaveTextContent("portolano.json");
    expect(screen.getByText("033%")).toBeInTheDocument();
    const [trace, traced] = container.querySelectorAll("path");
    expect(trace).toHaveAttribute("d", "M20 54V12h15a11 11 0 0 1 0 22H20");
    expect(traced?.style.strokeDashoffset).toBe("0.67");
  });

  it("hides the figures of the count from assistive technologies", () => {
    render(<LoadingScreen value={33} fileName="portolano.json" />);
    act(() => {
      vi.advanceTimersByTime(LOADING_DELAY_MS);
    });

    expect(screen.getByText("033%")).toHaveAttribute("aria-hidden", "true");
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

describe("the loading at startup (DEC-051.7)", () => {
  beforeEach(() => {
    // jsdom has no canvas: the background draws nothing.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });

  afterEach(async () => {
    cleanup();
    vi.restoreAllMocks();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  /** The app at startup with the document opened last closed: the startup opens it. */
  function renderClosed() {
    const state = initialFakeState();
    state.document = null;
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

  it("appears on a slow loading and counts its steps up to the window", async () => {
    const { status, open } = renderClosed();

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

  it("never appears on a quick loading", async () => {
    let appeared = false;
    const observer = new MutationObserver(() => {
      appeared ||= loading() !== null;
    });
    observer.observe(document.body, { childList: true, subtree: true });
    installFakeBackend();
    render(<App queryClient={createQueryClient()} />);

    expect(await screen.findByRole("tree", { name: texts.tree.label })).toBeInTheDocument();
    observer.disconnect();
    expect(appeared).toBe(false);
  });
});
