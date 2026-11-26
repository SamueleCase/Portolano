import type { Page } from "@playwright/test";

import { texts } from "../src/i18n/it";
import { expect, test } from "./fixtures";
import { documentTree, openApp, shoot } from "./mainWindowPage";

declare global {
  interface Window {
    /** Lets through the next held call of `command` (`holdCommand`). */
    __releaseCommand?: (command: string) => boolean;
    /** Whether the loading screen was ever in the page (`watchLoading`). */
    __loadingSeen?: boolean;
  }
}

/**
 * Makes every call of `command` wait until the test lets it through: the
 * startup then lasts as long as the test wants. The fake backend installs
 * its IPC by assigning `__TAURI_INTERNALS__.invoke`; this property takes
 * the assignment and puts the wait in front of it.
 */
async function holdCommand(page: Page, command: string): Promise<void> {
  await page.addInitScript((held) => {
    const waiting: (() => void)[] = [];
    let invoke: ((name: string, ...rest: unknown[]) => Promise<unknown>) | undefined;
    const internals = {};
    Object.defineProperty(internals, "invoke", {
      get:
        () =>
        async (name: string, ...rest: unknown[]) => {
          if (name === held) await new Promise<void>((resolve) => waiting.push(resolve));
          if (!invoke) throw new Error("IPC non installata");
          return invoke(name, ...rest);
        },
      set: (value: typeof invoke) => {
        invoke = value;
      },
    });
    Object.assign(window, { __TAURI_INTERNALS__: internals });
    window.__releaseCommand = () => {
      const next = waiting.shift();
      next?.();
      return next !== undefined;
    };
  }, command);
}

/** Lets through the next call of the held command, once it has been made. */
async function release(page: Page, command: string): Promise<void> {
  await expect
    .poll(() => page.evaluate((name) => window.__releaseCommand?.(name) ?? false, command))
    .toBe(true);
}

/** Notes in the page whether the loading screen ever appears. */
async function watchLoading(page: Page): Promise<void> {
  await page.addInitScript((name) => {
    window.__loadingSeen = false;
    new MutationObserver(() => {
      window.__loadingSeen ||=
        document.querySelector(`[role="status"][aria-label="${name}"]`) !== null;
    }).observe(document, { childList: true, subtree: true });
  }, texts.app.loading);
}

test.describe("the loading («2a Caricamento», DEC-051.7)", () => {
  test("appears when the startup is slow and follows its steps to the window", async ({ page }) => {
    await holdCommand(page, "app_status");
    await openApp(page);
    const loading = page.getByRole("status", { name: texts.app.loading });

    await expect(loading).toBeVisible();
    await expect(loading.getByText(texts.components.logo.wordmark)).toBeVisible();
    await expect(page.getByText("000%")).toBeVisible();
    await shoot(page, "loading-start");
    // The status of the app names the open document: the opening is done.
    await release(page, "app_status");
    await expect(page.getByText("067%")).toBeVisible();
    await expect(loading).toContainText("portolano.json");
    await shoot(page, "loading");
    await release(page, "app_status");

    await documentTree(page);
    await expect(loading).toHaveCount(0);
  });

  test("keeps the mark apart from the counter in the smallest window", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 560 });
    await holdCommand(page, "app_status");
    await openApp(page);
    await release(page, "app_status");
    const loading = page.getByRole("status", { name: texts.app.loading });
    await expect(page.getByText("067%")).toBeVisible();

    const mark = await loading.locator("svg").boundingBox();
    const counter = await page.getByText("067%").boundingBox();
    if (!mark || !counter) throw new Error("caricamento non disegnato");
    const apart = counter.x + counter.width <= mark.x || counter.y >= mark.y + mark.height;
    expect(apart).toBe(true);
    expect(mark.y + mark.height).toBeLessThanOrEqual(560);
    await shoot(page, "loading-900");
  });

  test("never appears when the startup is quick", async ({ page }) => {
    await watchLoading(page);
    await openApp(page);

    await documentTree(page);
    expect(await page.evaluate(() => window.__loadingSeen)).toBe(false);
  });

  const openExisting = new RegExp(texts.firstRun.open.title);

  /** The first run, its native dialog answering `path`, the opening held. */
  async function firstRunChoosing(page: Page, path: string): Promise<void> {
    await holdCommand(page, "open_document");
    await openApp(page, { document: "none", dialogs: { document: path } });
    await page.getByRole("button", { name: openExisting }).press("Enter");
  }

  test("covers the first run while a slow opening goes on, then shows the document", async ({
    page,
  }) => {
    // The sample stays on disk without being open: the native dialog chooses it.
    await firstRunChoosing(page, "/Users/utente-di-prova/infra/portolano.json");
    const loading = page.getByRole("status", { name: texts.app.loading });

    await expect(loading).toBeVisible();
    await expect(page.getByText("000%")).toBeVisible();
    await expect(loading).toContainText("portolano.json");
    await expect(page.getByRole("button", { name: openExisting })).toBeHidden();
    await shoot(page, "loading-first-run");
    await release(page, "open_document");
    await documentTree(page);
    await expect(loading).toHaveCount(0);
  });

  test("gives the first run back, the focus where it was, when the opening fails", async ({
    page,
  }) => {
    await firstRunChoosing(page, "/Users/utente-di-prova/infra/sparito.json");
    const loading = page.getByRole("status", { name: texts.app.loading });
    await expect(loading).toBeVisible();

    await release(page, "open_document");

    await expect(loading).toHaveCount(0);
    await expect(page.getByRole("button", { name: openExisting })).toBeFocused();
  });
});
