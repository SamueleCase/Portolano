import { texts } from "../src/i18n/it";
import { expect, test } from "./fixtures";
import { fitViewport, openGallery } from "./galleryPage";
import { MAP_SHOTS, mapNode, orbitMap, selectInAcme, shootMap } from "./mapPage";
import { detailCard, documentTree, openApp, row } from "./mainWindowPage";

/**
 * The orbit map (handoff, «La carta a orbite»; 2a, 3b, S7–S12): it follows
 * the selection of the index and changes it, from the pointer and from the
 * keyboard; the search fades it; a folder with subfolders is drawn by
 * systems; under 1040 px it leaves the detail alone (DEC-051.9).
 */

test.describe("the orbit map", () => {
  test("draws the folder of the selected node, its route and its credential (2a)", async ({
    page,
  }) => {
    await openApp(page);
    await selectInAcme(page, "web01");

    await expect(mapNode(page, "web01")).toHaveAttribute("aria-selected", "true");
    await expect(orbitMap(page).getByText(texts.components.route.label)).toBeVisible();
    await expect(orbitMap(page).getByText(texts.map.legend.credential)).toBeVisible();
    for (const name of ["ACME", "dc01", "kiosk", "db01", "Admin ACME", "ts01", "bastion"]) {
      await expect(mapNode(page, name)).toBeVisible();
    }
    await shootMap(page, "2a-web01");
  });

  test("selects a node with a click, as the index does", async ({ page }) => {
    await openApp(page);
    const tree = await selectInAcme(page, "web01");

    await mapNode(page, "kiosk").click();

    await expect(row(tree, "kiosk")).toHaveAttribute("aria-selected", "true");
    await expect(detailCard(page).getByRole("heading", { name: "kiosk" })).toBeVisible();
    await expect(mapNode(page, "kiosk")).toHaveAttribute("aria-selected", "true");
  });

  test("moves among the nodes with the arrows and selects with Enter", async ({ page }) => {
    await openApp(page);
    const tree = await selectInAcme(page, "web01");
    await mapNode(page, "web01").focus();

    await page.keyboard.press("ArrowRight");
    await expect(mapNode(page, "dc01")).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(row(tree, "dc01")).toHaveAttribute("aria-selected", "true");
    await expect(mapNode(page, "dc01")).toBeFocused();
    await expect(mapNode(page, "dc01")).toHaveAttribute("tabindex", "0");
  });

  test("shows a selected folder at the centre with its own credential (S7)", async ({ page }) => {
    await openApp(page);
    await row(await documentTree(page), "ACME").click();

    await expect(mapNode(page, "ACME")).toHaveAttribute("aria-selected", "true");
    await expect(orbitMap(page).getByText(texts.map.legend.folderCredential)).toBeVisible();
    await shootMap(page, "s7-folder");
  });

  test("fades what the search does not find and counts what it found (S8)", async ({ page }) => {
    await openApp(page);
    await selectInAcme(page, "web01");

    await page.getByRole("searchbox").fill("web01");

    await expect(orbitMap(page).getByText("1 risultato su 4")).toBeVisible();
    await expect(mapNode(page, "dc01")).toHaveAttribute("data-faded", "search");
    await expect(mapNode(page, "web01")).not.toHaveAttribute("data-faded");
    await shootMap(page, "s8-search");
  });

  test("draws the empty orbits of an empty document (S9)", async ({ page }) => {
    await openApp(page, {
      document: "none",
      dialogs: { newDocument: "/Users/utente-di-prova/infra/nuovo.json" },
    });

    await page.getByRole("button", { name: new RegExp(texts.firstRun.create.title) }).click();

    await expect(page.getByRole("heading", { name: texts.firstRun.empty.title })).toBeVisible();
    await expect(orbitMap(page)).toContainText("0 nodi");
    await expect(orbitMap(page).getByRole("option")).toHaveCount(0);
    await shootMap(page, "s9-empty");
  });

  test("joins a credential to who uses it (S10)", async ({ page }) => {
    await openApp(page);
    await row(await documentTree(page), "Admin ACME").click();

    await expect(mapNode(page, "Admin ACME")).toHaveAttribute("aria-selected", "true");
    await expect(orbitMap(page).getByText(texts.map.legend.usage)).toBeVisible();
    await shootMap(page, "s10-credential");
  });

  test("puts a node not supported outside the orbits (S11)", async ({ page }) => {
    await openApp(page);
    await row(await documentTree(page), "vnc-legacy").click();

    await expect(mapNode(page, "vnc-legacy")).toHaveAttribute("aria-selected", "true");
    await shootMap(page, "s11-unsupported");
  });

  test("keeps the map above the command of the detail (S12)", async ({ page }) => {
    await openApp(page);
    await selectInAcme(page, "web01");

    await detailCard(page).getByRole("button", { name: texts.details.actions.showCommand }).click();

    await expect(mapNode(page, "web01")).toBeVisible();
    await shootMap(page, "s12-command");
  });

  test("draws a folder with subfolders by systems, the one of the node open (3b)", async ({
    page,
  }) => {
    await openApp(page, { document: "large" });
    await row(await documentTree(page), "ACME").click();
    await mapNode(page, "Web").click();

    await mapNode(page, "web01").click();

    for (const name of ["Web", "Database", "Windows", "Rete", "App"]) {
      await expect(mapNode(page, name)).toBeVisible();
    }
    await expect(mapNode(page, "web07")).toBeVisible();
    await expect(orbitMap(page).getByText(texts.tree.filters.rdp)).toBeVisible();
    await shootMap(page, "3b-systems");
  });

  test("shows only the centre of a flat folder over 16 elements (DEC-051.4)", async ({ page }) => {
    await openApp(page, { document: "large" });

    await row(await documentTree(page), "Archivio").click();

    await expect(mapNode(page, "Archivio")).toHaveAttribute("aria-selected", "true");
    await expect(orbitMap(page).getByRole("option")).toHaveCount(1);
    await shootMap(page, "flat-folder");
  });

  test("leaves under 1040 px", async ({ page }) => {
    await page.setViewportSize({ width: 1020, height: 800 });
    await openApp(page);
    await selectInAcme(page, "web01");

    await expect(orbitMap(page)).toBeHidden();
    await expect(detailCard(page)).toBeVisible();
  });
});

test("shows every state of the map in the gallery", async ({ page }) => {
  await openGallery(page);
  const section = page.locator("section#map");
  await expect(section.getByRole("listbox").first()).toBeVisible();
  const box = await section.boundingBox();

  await fitViewport(page, (box?.height ?? 0) + 28);
  await section.scrollIntoViewIfNeeded();
  await section.screenshot({ path: `${MAP_SHOTS}/gallery.png`, animations: "disabled" });
});
