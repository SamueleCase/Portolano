import { readFileSync } from "node:fs";

import type { Locator, Page } from "@playwright/test";

import type { MenuCommand } from "../src/bindings";
import { interpolate } from "../src/i18n/format";
import { texts } from "../src/i18n/it";
import { expect, test } from "./fixtures";
import {
  addButton,
  addFromBar,
  detailCard,
  documentTree,
  emitEvent,
  openApp,
  row,
  shoot,
  sidebarTool,
} from "./mainWindowPage";

/**
 * The native traffic lights as AppKit draws them, measured on macOS for
 * DEC-050: each button is a circle of 14 pt, 23 pt from the next one; tao
 * makes the title bar `14 + y` tall and AppKit keeps the buttons 9 pt above
 * its bottom edge, so a button's top edge is at `y - 9`.
 */
const TRAFFIC_LIGHT = { size: 14, pitch: 23, aboveTitleBarBottom: 9 };

/** The `trafficLightPosition` of the window in `tauri.conf.json`. */
function trafficLightPosition(): { x: number; y: number } {
  const conf = JSON.parse(
    readFileSync(new URL("../../crates/portolano-app/tauri.conf.json", import.meta.url), "utf8"),
  ) as { app: { windows: { trafficLightPosition: { x: number; y: number } }[] } };
  const position = conf.app.windows[0]?.trafficLightPosition;
  if (!position) throw new Error("trafficLightPosition mancante in tauri.conf.json");
  return position;
}

/** The bar of the window. */
function windowBar(page: Page) {
  return page.getByRole("banner", { name: texts.app.toolbar.label });
}

/** The editor of a new node of `kind`, open. */
function newNodeEditor(kind: "folder" | "credential") {
  return (page: Page) =>
    expect(page.getByRole("dialog", { name: texts.editor.subtitles.add[kind] })).toBeVisible();
}

/** The import wizard, open. */
function importWizard(page: Page) {
  return expect(page.getByRole("dialog", { name: texts.importWizard.title })).toBeVisible();
}

/** What each entry of "+" opens. */
const ADD_ENTRIES: [string, (page: Page) => Promise<void>][] = [
  [texts.tree.add.newFolder, newNodeEditor("folder")],
  [texts.tree.add.newCredential, newNodeEditor("credential")],
  [texts.tree.add.import, importWizard],
];

/** What each command of the native menu whose button left the bar opens (DEC-050.4). */
const MENU_COMMANDS: [MenuCommand["kind"], (page: Page) => Promise<void>][] = [
  [
    "newConnection",
    (page) =>
      expect(page.getByRole("menu", { name: texts.app.toolbar.newConnectionMenu })).toBeVisible(),
  ],
  ["newFolder", newNodeEditor("folder")],
  ["newCredential", newNodeEditor("credential")],
  ["import", importWizard],
  [
    "validate",
    (page) =>
      expect(page.getByRole("tab", { name: /Validazione/ })).toHaveAttribute(
        "aria-selected",
        "true",
      ),
  ],
  [
    "preferences",
    // A page of the window, no more a dialog (DEC-051.12).
    (page) => expect(page.getByRole("region", { name: texts.preferences.title })).toBeVisible(),
  ],
];

test.describe("the main window", () => {
  test("shows the bar, the index and the vault of the document", async ({ page }) => {
    await openApp(page);
    await documentTree(page);

    await expect(page.getByText("portolano.json")).toBeVisible();
    await expect(windowBar(page).getByRole("searchbox", { name: texts.tree.search })).toBeVisible();
    await expect(windowBar(page).getByRole("button")).toHaveCount(1);
    await expect(windowBar(page).getByRole("button")).toHaveAccessibleName(texts.tree.add.label);
    await expect(row(page, "Clienti")).toBeVisible();
    await expect(page.getByText(texts.components.vault.fileLocked)).toBeVisible();
    await shoot(page, "main-window");
  });

  test("puts «Connetti» on top of the detail card (DEC-051.10)", async ({ page }) => {
    await openApp(page);
    await row(await documentTree(page), "bastion").click();

    const first = detailCard(page).getByRole("button").first();

    await expect(first).toHaveAccessibleName(texts.app.toolbar.connect);
    await expect(first).not.toHaveAttribute("aria-disabled", "true");
    await shoot(page, "detail-card");
  });

  test("writes the path of the selection in the bar, the node last", async ({ page }) => {
    await openApp(page);
    await row(await documentTree(page), "ACME").click();

    const path = windowBar(page).getByRole("navigation", { name: texts.editor.general.position });

    // The separator (" / ") is part of the step after it.
    const steps = ["Clienti", "ACME"].map((name) => `${texts.paths.separator}${name}`.trim());
    await expect(path.getByRole("listitem")).toHaveText(["portolano.json", ...steps]);
    await expect(path.getByRole("listitem").last()).toHaveAttribute("aria-current", "location");
  });

  test("shows the row of the tabs only with a session or the validation", async ({ page }) => {
    await openApp(page);
    await documentTree(page);
    await expect(page.getByRole("tablist")).toHaveCount(0);

    await sidebarTool(page, "validate").click();

    await expect(page.getByRole("tab")).toHaveText([/dettaglio/, /Validazione/]);
    await page.getByRole("tab", { name: /Validazione/ }).press("Delete");
    await expect(page.getByRole("tablist")).toHaveCount(0);
  });

  test("centers the native traffic lights on the bar, in the room on its left", async ({
    page,
  }) => {
    const { x, y } = trafficLightPosition();
    await openApp(page);
    const bar = await windowBar(page).boundingBox();
    const logo = await windowBar(page).locator("svg").first().boundingBox();
    if (!bar || !logo) throw new Error("barra non disegnata");

    const top = y - TRAFFIC_LIGHT.aboveTitleBarBottom;
    const right = x + 2 * TRAFFIC_LIGHT.pitch + TRAFFIC_LIGHT.size;
    const above = top - bar.y;
    const below = bar.y + bar.height - (top + TRAFFIC_LIGHT.size);
    const left = x - bar.x;
    const beforeLogo = logo.x - right;

    expect(above).toBeGreaterThan(0);
    expect(below).toBeCloseTo(above, 0);
    expect(left).toBeGreaterThan(0);
    expect(beforeLogo).toBeCloseTo(left, 0);
  });

  test("shows a skeleton while the tree loads", async ({ page }) => {
    await openApp(page, { unanswered: ["tree"] });

    await expect(page.getByRole("status", { name: texts.tree.loading })).toBeVisible();
    await shoot(page, "tree-skeleton");
  });

  test("uses the fonts shipped with the app", async ({ page }) => {
    await openApp(page);
    await documentTree(page);

    const loaded = await page.evaluate(async () => {
      // The window with a document draws Caprasimo and Figtree; the monospace
      // is for the terminal and the command, not shown yet: load it as they would.
      await document.fonts.load("400 14px 'IBM Plex Mono'");
      await document.fonts.ready;
      return [...document.fonts]
        .filter((face) => face.status === "loaded")
        .map((face) => face.family.replaceAll(/["']/g, ""));
    });

    expect(loaded).toEqual(expect.arrayContaining(["Figtree", "Caprasimo", "IBM Plex Mono"]));
  });

  test("connects to an SSH connection in a tab with its terminal", async ({ page }) => {
    // Open vault: bastion's credential has a passphrase in the vault, so with
    // the vault locked the backend refuses and the window asks to unlock (DEC-042).
    await openApp(page, { vaultLocked: false });

    await row(await documentTree(page), "bastion").dblclick();

    const tab = page.getByRole("tab", { name: /bastion.*SSH/ });
    await expect(tab).toHaveAttribute("aria-selected", "true");
    const panel = page.getByRole("tabpanel");
    await expect(panel.getByRole("status").first()).toHaveText(texts.sessions.status.connected);
    await expect(panel).toContainText("Last login");
    await shoot(page, "ssh-session");
  });

  test("brings the open session in front instead of opening another", async ({ page }) => {
    // Open vault: bastion's credential has a passphrase in the vault, so with
    // the vault locked the backend refuses and the window asks to unlock (DEC-042).
    await openApp(page, { vaultLocked: false });
    const tree = await documentTree(page);
    await row(tree, "bastion").dblclick();
    const session = page.getByRole("tab", { name: /bastion.*SSH/ });
    await expect(session).toBeVisible();
    await page.getByRole("tab", { name: /dettaglio/ }).click();

    await row(tree, "bastion").dblclick();

    await expect(session).toHaveCount(1);
    await expect(session).toHaveAttribute("aria-selected", "true");
  });

  test("closes the session tab with ⌘W and goes back to the detail", async ({ page }) => {
    // Open vault: bastion's credential has a passphrase in the vault, so with
    // the vault locked the backend refuses and the window asks to unlock (DEC-042).
    await openApp(page, { vaultLocked: false });
    await row(await documentTree(page), "bastion").dblclick();
    const session = page.getByRole("tab", { name: /bastion.*SSH/ });
    await expect(session).toHaveAttribute("aria-selected", "true");

    await session.focus();
    await page.keyboard.press("Meta+KeyW");

    await expect(page.getByRole("tab", { name: /SSH/ })).toHaveCount(0);
  });

  test("offers to reload a document changed by another program", async ({ page }) => {
    await openApp(page);
    await documentTree(page);

    await emitEvent(page, "document-modified-externally", { fileName: "portolano.json" });

    const banner = page.getByRole("alert").filter({ hasText: "portolano.json" });
    await expect(banner).toContainText(
      interpolate(texts.app.banner.modified, { file: "portolano.json" }),
    );
    await shoot(page, "modified-banner");
    await banner.getByRole("button", { name: texts.app.banner.reload }).click();
    await expect(banner).toHaveCount(0);
  });

  test("writes the document back where it was with «Ricrea»", async ({ page }) => {
    await openApp(page);
    await documentTree(page);

    await emitEvent(page, "document-missing", { fileName: "portolano.json" });

    const banner = page.getByRole("alert").filter({ hasText: "portolano.json" });
    await expect(banner.getByRole("button", { name: texts.app.banner.openOther })).toBeVisible();
    await shoot(page, "missing-banner");
    await banner.getByRole("button", { name: texts.app.banner.recreate }).click();
    await expect(banner).toHaveCount(0);
    await expect(row(page, "Clienti")).toBeVisible();
  });

  test("performs the items of the native menu", async ({ page }) => {
    await openApp(page);
    await documentTree(page);

    await emitEvent(page, "menu-action", { command: { kind: "densityCompact" } });

    await expect(page.locator("html")).toHaveAttribute("data-density", "compact");
  });
});

test.describe("the «+» of the bar", () => {
  test("offers the new nodes and the import", async ({ page }) => {
    await openApp(page);
    await documentTree(page);

    await addButton(page).click();

    await expect(
      page.getByRole("menu", { name: texts.tree.add.label }).getByRole("menuitem"),
    ).toHaveText([
      new RegExp(`^${texts.tree.add.newConnection}`),
      new RegExp(`^${texts.tree.add.newFolder}`),
      new RegExp(`^${texts.tree.add.newCredential}`),
      new RegExp(`^${texts.tree.add.import}`),
    ]);
    await shoot(page, "add-menu");
  });

  test("asks the protocol of a new connection and opens its editor", async ({ page }) => {
    await openApp(page);
    await documentTree(page);

    await addFromBar(page, texts.tree.add.newConnection);
    const protocols = page.getByRole("menu", { name: texts.app.toolbar.newConnectionMenu });
    await expect(protocols).toBeVisible();
    await shoot(page, "add-menu-protocol");
    await protocols.getByRole("menuitem", { name: texts.app.toolbar.protocols.ssh }).click();

    await expect(page.getByRole("dialog", { name: texts.editor.subtitles.add.ssh })).toBeVisible();
  });

  for (const [entry, opened] of ADD_ENTRIES) {
    test(`opens its function from «${entry}»`, async ({ page }) => {
      await openApp(page);
      await documentTree(page);

      await addFromBar(page, entry);

      await opened(page);
    });
  }
});

test.describe("the tools of the footer of the index", () => {
  test("opens the validation tab with Valida", async ({ page }) => {
    await openApp(page);
    await documentTree(page);

    await sidebarTool(page, "validate").click();

    await expect(page.getByRole("tab", { name: /Validazione/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("opens the preferences with Preferenze", async ({ page }) => {
    await openApp(page);
    await documentTree(page);

    await sidebarTool(page, "preferences").click();

    await expect(page.getByRole("region", { name: texts.preferences.title })).toBeVisible();
  });

  test("names each tool in its tooltip, with the shortcut", async ({ page }) => {
    await openApp(page);
    await documentTree(page);

    await sidebarTool(page, "preferences").hover();

    await expect(page.getByRole("tooltip")).toHaveText(
      `${texts.tree.tools.preferences}${texts.app.shortcuts.preferences}`,
    );
    await shoot(page, "footer-tools");
  });
});

test.describe("the native menu", () => {
  for (const [kind, opened] of MENU_COMMANDS) {
    test(`still performs «${kind}», whose button left the bar`, async ({ page }) => {
      await openApp(page);
      await documentTree(page);

      await emitEvent(page, "menu-action", { command: { kind } });

      await opened(page);
    });
  }
});

/** The widths of DEC-051.9: the window as it opens, the two thresholds, the minimum. */
const WIDTHS = [1280, 1180, 1040, 900] as const;

type Box = NonNullable<Awaited<ReturnType<Locator["boundingBox"]>>>;

/** The box of `locator`, which must be drawn. */
async function box(locator: Locator): Promise<Box> {
  const found = await locator.boundingBox();
  if (!found) throw new Error("elemento non disegnato");
  return found;
}

test.describe("the window at its widths", () => {
  for (const width of WIDTHS) {
    test(`lays the bar, the index and the detail out without overlaps at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openApp(page);
      await row(await documentTree(page), "bastion").click();
      const map = page.getByRole("region", { name: texts.tree.label });

      const bar = await box(windowBar(page));
      const parts = [
        await box(windowBar(page).locator("svg").first()),
        await box(windowBar(page).getByRole("navigation")),
        await box(windowBar(page).getByRole("searchbox")),
        await box(addButton(page)),
      ];
      const index = await box(page.getByRole("complementary", { name: texts.tree.sidebar }));
      const card = await box(detailCard(page));

      parts.forEach((part, position) => {
        expect(part.x + part.width).toBeLessThanOrEqual(
          (parts[position + 1]?.x ?? bar.x + bar.width) + 0.5,
        );
      });
      expect(index.y).toBeGreaterThanOrEqual(bar.y + bar.height);
      expect(card.x).toBeGreaterThanOrEqual(index.x + index.width);
      expect(card.x + card.width).toBeLessThanOrEqual(width);
      if (width < 1040) {
        await expect(map).toBeHidden();
      } else {
        const center = await box(map);
        expect(center.x).toBeGreaterThanOrEqual(index.x + index.width);
        expect(center.x + center.width).toBeLessThanOrEqual(card.x);
        expect(card.width).toBe(width < 1180 ? 320 : 356);
      }
      await shoot(page, `width-${width}`);
    });
  }
});

/**
 * The texts of the rows of the index that must be shown whole (the states,
 * the counts, the numbers: all but the names, which may end in an ellipsis),
 * with whether each one stays inside its row.
 */
async function indexStates(page: Page): Promise<{ text: string; inside: boolean }[]> {
  return page.getByRole("treeitem").evaluateAll((rows) =>
    rows.flatMap((row) => {
      const box = row.getBoundingClientRect();
      return [...row.querySelectorAll("span")]
        .filter(
          (span) =>
            span.childElementCount === 0 &&
            (span.textContent ?? "") !== "" &&
            getComputedStyle(span).textOverflow !== "ellipsis",
        )
        .map((span) => {
          const part = span.getBoundingClientRect();
          return {
            text: span.textContent ?? "",
            inside: part.left >= box.left && part.right <= box.right + 0.5,
          };
        });
    }),
  );
}

test.describe("the states of the index", () => {
  for (const width of [1280, 1040] as const) {
    for (const vaultLocked of [true, false]) {
      test(`shows every state whole at ${width} px, vault ${vaultLocked ? "locked" : "open"}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await openApp(page, { vaultLocked });
        await documentTree(page);

        const states = await indexStates(page);

        const meta = texts.components.tree.meta;
        expect(states.map((state) => state.text)).toEqual(
          expect.arrayContaining([
            "4",
            meta.unsupported,
            vaultLocked ? meta.locked : meta.present.file,
          ]),
        );
        expect(states.filter((state) => !state.inside)).toEqual([]);
        await shoot(page, `index-states-${width}-${vaultLocked ? "locked" : "open"}`);
      });
    }
  }
});
