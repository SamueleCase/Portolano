import type { Locator, Page } from "@playwright/test";

import { texts } from "../src/i18n/it";
import { documentTree, row } from "./mainWindowPage";

/** Where the screenshots of the map go: outside `src/`, ignored by git. */
export const MAP_SHOTS = "e2e-screenshots/map";

/** The region of the orbit map, in the centre of the window. */
export function orbitMap(page: Page): Locator {
  return page.getByRole("region", { name: texts.tree.label });
}

/** The node `name` of the map: its accessible name starts with the name, as a row of the index. */
export function mapNode(page: Page, name: string): Locator {
  const escaped = name.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return orbitMap(page).getByRole("option", { name: new RegExp(`^${escaped}(,|$)`) });
}

/** A screenshot of the whole window, for the comparison with the tables. */
export async function shootMap(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `${MAP_SHOTS}/${name}.png`, animations: "disabled" });
}

/** Selects node `name` of `Clienti/ACME` in the index, opening ACME first; returns the tree. */
export async function selectInAcme(page: Page, name: string): Promise<Locator> {
  const tree = await documentTree(page);
  await row(tree, "ACME").click();
  await row(tree, name).click();
  return tree;
}
