import type { Locator, Page } from "@playwright/test";

import { gallery } from "../src/i18n/gallery";
import { texts } from "../src/i18n/it";
import { expect, test } from "./fixtures";
import { fitViewport, openGallery, SHOTS } from "./galleryPage";

/** The computed value of a CSS property, as the page sees it now. */
function style(locator: Locator, property: string): Promise<string> {
  return locator.evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name),
    property,
  );
}

function motion(page: Page) {
  const section = page.locator("section#motion");
  return {
    section,
    entrance: section.getByTestId("motion-entrance-0"),
    line: section.getByTestId("motion-line"),
    // The circle does not turn: the group of the orbit around it does.
    orbit: section.getByTestId("motion-orbit").locator(".."),
    connect: section.getByRole("button", { name: texts.details.actions.connect }),
    card: section.getByTestId("motion-card"),
  };
}

/** The centre of the light the card shows, as the light of the cursor writes it. */
function spot(card: Locator): Promise<string> {
  return card.evaluate((element) => element.style.getPropertyValue("--spot-x"));
}

/** Moves the pointer inside `target`, a little away from its top-left corner. */
async function hoverInside(page: Page, target: Locator): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) throw new Error("the card has no box");
  await page.mouse.move(box.x + 40, box.y + 30, { steps: 4 });
}

/** Moves the pointer just right of `target`, within the 36 px of the magnet. */
async function hoverBeside(page: Page, target: Locator): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) throw new Error("the button has no box");
  await page.mouse.move(box.x + box.width + 20, box.y + box.height / 2, { steps: 4 });
}

test.describe("the motion of the gallery", () => {
  test("is still with «Fermo»: everything in place at once", async ({ page }) => {
    await openGallery(page);
    const { section, entrance, line, orbit, connect, card } = motion(page);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
    await section.scrollIntoViewIfNeeded();

    expect(await style(entrance, "opacity")).toBe("1");
    expect(await style(line, "stroke-dashoffset")).toBe("0px");
    const turned = await style(orbit, "transform");
    await page.waitForTimeout(600);
    expect(await style(orbit, "transform")).toBe(turned);
    await hoverBeside(page, connect);
    await page.waitForTimeout(100);
    expect(await style(connect, "translate")).toBe("none");
    // The light of the cursor goes off too (handoff, «In breve»).
    await hoverInside(page, card);
    await page.waitForTimeout(100);
    expect(await spot(card)).toBe("");
    expect(await style(card, "background-image")).toBe("none");

    const box = await section.boundingBox();
    await fitViewport(page, (box?.height ?? 0) + 28);
    await section.scrollIntoViewIfNeeded();
    await section.screenshot({ path: `${SHOTS}/17-motion.png`, animations: "disabled" });
  });

  test("moves with «Scenografico»: entrances, lines, orbits, magnet and light", async ({
    page,
  }) => {
    await openGallery(page);
    const { section, entrance, line, orbit, connect, card } = motion(page);
    await section.scrollIntoViewIfNeeded();

    // Off, "Riduci movimento" selects «Scenografico» over the system setting,
    // and the section plays its entrances and lines again.
    await page.getByRole("switch", { name: gallery.controls.reduceMotion }).click();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
    await section.scrollIntoViewIfNeeded();

    const enteringOpacity = Number(await style(entrance, "opacity"));
    const drawingOffset = Number.parseFloat(await style(line, "stroke-dashoffset"));
    const turned = await style(orbit, "transform");
    expect(enteringOpacity).toBeLessThan(1);
    expect(drawingOffset).toBeGreaterThan(0);
    // Halfway, for the eye: entrances on their way, lines being drawn.
    await page.waitForTimeout(900);
    await section.screenshot({ path: `${SHOTS}/17-motion-scenic.png`, animations: "allow" });

    await expect.poll(() => style(entrance, "opacity")).toBe("1");
    await expect.poll(() => style(line, "stroke-dashoffset")).toBe("0px");
    await expect.poll(() => style(orbit, "transform")).not.toBe(turned);

    await hoverBeside(page, connect);
    await expect.poll(() => style(connect, "translate")).not.toBe("none");

    await hoverInside(page, card);
    await expect.poll(() => spot(card)).not.toBe("");
    expect(await style(card, "background-image")).toContain("radial-gradient");
  });
});
