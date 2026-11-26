import { texts } from "../src/i18n/it";
import { expect, test } from "./fixtures";
import { openApp, row, shoot } from "./mainWindowPage";

const create = new RegExp(texts.firstRun.create.title);
const open = new RegExp(texts.firstRun.open.title);

/** Whether two boxes of the page share any point. */
function touch(a: Box, b: Box): boolean {
  return (
    a.x <= b.x + b.width && b.x <= a.x + a.width && a.y <= b.y + b.height && b.y <= a.y + a.height
  );
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

test.describe("the first run", () => {
  test("appears when no document is open", async ({ page }) => {
    await openApp(page, { document: "none" });

    await expect(page.getByText(texts.firstRun.lead)).toBeVisible();
    await expect(page.getByRole("button", { name: create })).toBeVisible();
    await expect(page.getByText(texts.firstRun.open.text)).toBeVisible();
    await shoot(page, "first-run");
  });

  test("keeps the wordmark, the title and the two choices apart at 900 × 560", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 560 });
    await openApp(page, { document: "none" });
    await expect(page.getByRole("button", { name: create })).toBeVisible();

    const parts = [
      page.getByText(texts.components.logo.wordmark, { exact: true }),
      page.getByRole("heading", { name: texts.firstRun.title }),
      page.getByText(texts.firstRun.lead),
      page.getByRole("button", { name: create }),
      page.getByRole("button", { name: open }),
    ];
    const boxes = await Promise.all(parts.map((part) => part.boundingBox()));
    const size = { width: 900, height: 560 };
    for (const [index, box] of boxes.entries()) {
      expect(box, `parte ${index} senza riquadro`).not.toBeNull();
      if (!box) continue;
      expect(box.x + box.width, `parte ${index} oltre il bordo`).toBeLessThanOrEqual(size.width);
      expect(box.y + box.height, `parte ${index} oltre il fondo`).toBeLessThanOrEqual(size.height);
      for (const [other, next] of boxes.entries()) {
        if (other > index && next)
          expect(touch(box, next), `parti ${index} e ${other}`).toBe(false);
      }
    }
    await shoot(page, "first-run-900");
  });

  test("creates a new document where the native dialog says and opens it empty", async ({
    page,
  }) => {
    await openApp(page, {
      document: "none",
      dialogs: { newDocument: "/Users/utente-di-prova/infra/nuovo.json" },
    });

    await page.getByRole("button", { name: create }).click();

    await expect(page.getByRole("heading", { name: texts.firstRun.empty.title })).toBeVisible();
    await expect(page.getByText("nuovo.json")).toBeVisible();
    await expect(page.getByText(texts.firstRun.empty.text.file)).toBeVisible();
    await shoot(page, "empty-document");
  });

  test("stays on the first run when the native dialog is cancelled", async ({ page }) => {
    await openApp(page, { document: "none" });

    await page.getByRole("button", { name: create }).click();

    await expect(page.getByText(texts.firstRun.lead)).toBeVisible();
  });

  test("opens an existing document chosen with the native dialog", async ({ page }) => {
    await openApp(page, {
      document: "none",
      dialogs: { document: "/Users/utente-di-prova/infra/portolano.json" },
    });

    await page.getByRole("button", { name: new RegExp(texts.firstRun.open.title) }).click();

    await expect(row(page, "Clienti")).toBeVisible();
  });
});
