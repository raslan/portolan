import type { Page } from "@playwright/test";
import { expect, openForEditing, test } from "./machine.ts";

async function startLink(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "Add link" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Address").fill("nas:8096");
  await page.getByRole("button", { name: "Choose an icon" }).click();
}

async function saveAndFindIcon(page: Page) {
  await page.getByRole("dialog").getByRole("button", { name: "Add link" }).click();
  await page.getByRole("button", { name: "Done" }).click();
  return page.getByRole("link").locator("img");
}

/** Whether the picture really loaded, not only that it is on the page. */
const isDrawn = "document.querySelector('a img').naturalWidth > 0";

test("the picker starts with the link's name, and the picked icon is shown", async ({
  page,
  newMachine,
}) => {
  await openForEditing(page, await newMachine());
  await startLink(page, "Jellyfin");
  await page.getByRole("button", { name: "Jellyfin, colour", exact: true }).click();
  await expect(await saveAndFindIcon(page)).toHaveAttribute("src", "/icons/library/jellyfin.webp");
  await expect.poll(() => page.evaluate(isDrawn)).toBe(true);
});

test("an uploaded icon is shown, and a script inside it does not run", async ({
  page,
  newMachine,
}) => {
  const machine = await newMachine();
  await openForEditing(page, machine);
  await startLink(page, "Mine");
  await page.getByLabel("Upload an icon").setInputFiles({
    name: "mine.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><rect width="9" height="9"/>
       <script>document.documentElement.setAttribute("data-ran", "yes")</script></svg>`,
    ),
  });
  await expect(page.getByRole("button", { name: "Change icon" })).toBeVisible();
  const icon = await saveAndFindIcon(page);
  await expect(icon).toHaveAttribute("src", /^\/icons\/uploads\/.*\.svg$/);
  await expect.poll(() => page.evaluate(isDrawn)).toBe(true);

  await page.goto(`${machine.url}${(await icon.getAttribute("src")) ?? ""}`);
  expect(await page.evaluate("document.documentElement.getAttribute('data-ran')")).toBeNull();
});
