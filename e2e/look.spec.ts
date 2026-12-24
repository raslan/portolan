import type { Page } from "@playwright/test";
import sharp from "sharp";
import { expect, openForEditing, test } from "./machine.ts";

async function openLookSettings(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("tab", { name: "Look" }).click();
}

const colourOf = "getComputedStyle(document.body).backgroundColor";
const fontOf = "getComputedStyle(document.body).fontFamily";

test("theme and font change at once, and everyone who opens this machine gets them", async ({
  page,
  browser,
  newMachine,
}) => {
  const machine = await newMachine();
  await openForEditing(page, machine);
  const before = await page.evaluate(colourOf);
  await openLookSettings(page);
  await page.getByRole("button", { name: "Nord" }).click();
  await page.getByRole("button", { name: "Inter" }).click();
  await expect(page.getByRole("button", { name: "Inter" })).toHaveAttribute("aria-pressed", "true");
  const after = await page.evaluate(colourOf);
  expect(after).not.toBe(before);

  const visitor = await (await browser.newContext()).newPage();
  await expect.poll(async () => (await visitor.request.get(machine.url)).text()).toContain("inter");
  await visitor.goto(machine.url);
  expect(await visitor.evaluate(colourOf)).toBe(after);
  expect(await visitor.evaluate(fontOf)).toContain("Inter Variable");
});

test("every theme and font in the list has its styles", async ({ page, newMachine }) => {
  await openForEditing(page, await newMachine());
  await openLookSettings(page);
  /** How many different values the buttons for one kind of choice have for a style. */
  const different = (buttons: string, style: string) =>
    page.evaluate(
      `new Set([...document.querySelectorAll("${buttons}")].map((e) => getComputedStyle(e).${style})).size`,
    );
  await expect(page.locator("button[data-theme]")).toHaveCount(16);
  expect(await different("button[data-theme]", "backgroundColor")).toBe(16);
  await expect(page.locator("button[data-font]")).toHaveCount(5);
  expect(await different("button[data-font]", "fontFamily")).toBe(5);
});

test("an uploaded background is shown, stays after a reload, and can be removed", async ({
  page,
  newMachine,
}) => {
  await openForEditing(page, await newMachine());
  await openLookSettings(page);
  const picture = sharp({ create: { width: 400, height: 200, channels: 3, background: "teal" } });
  await page.getByLabel("Upload a background").setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: await picture.png().toBuffer(),
  });
  const image = "document.documentElement.style.getPropertyValue('--page-image')";
  await expect(page.getByRole("button", { name: "Remove background" })).toBeVisible();
  expect(await page.evaluate(image)).toContain("/backgrounds/");
  await page.reload();
  expect(await page.evaluate(image)).toContain("/backgrounds/");

  await openLookSettings(page);
  await page.getByRole("button", { name: "Remove background" }).click();
  await expect(page.getByRole("button", { name: "Remove background" })).toBeHidden();
  expect(await page.evaluate(image)).toBe("none");
});
