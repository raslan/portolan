import type { Page } from "@playwright/test";
import sharp from "sharp";
import { expect, type Machine, openForEditing, test } from "./machine.ts";

async function openServerSettings(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("tab", { name: "Servers" }).click();
}

/** Opens a machine in its own window, names it and returns its API key. */
async function prepare(page: Page, machine: Machine, name: string): Promise<string> {
  await openForEditing(page, machine);
  await openServerSettings(page);
  await page.getByLabel("Name of My server").fill(name);
  await page.getByLabel("Name of My server").press("Enter");
  await expect(page.getByLabel(`Name of ${name}`)).toBeVisible();
  return page.getByLabel("API key of this server").inputValue();
}

async function addServer(page: Page, machine: Machine, key: string): Promise<void> {
  await page.getByLabel("Its address").fill(machine.url);
  await page.getByLabel("Its API key").fill(key);
  await page.getByRole("button", { name: "Add server" }).click();
}

const names = (page: Page) => page.getByRole("listitem").getByLabel(/^Name of/);
const links = (page: Page) => page.getByRole("link");

test("three servers sync, catch up after being off, and let one go", async ({
  browser,
  newMachine,
}) => {
  test.setTimeout(45_000);
  const [nas, pi, tower] = await Promise.all([newMachine(), newMachine(), newMachine()]);
  await nas.addLinks({ name: "Jellyfin", category: "Media" });
  const [onNas, onPi, onTower] = await Promise.all(
    [nas, pi, tower].map(async () => (await browser.newContext()).newPage()),
  );
  if (!onNas || !onPi || !onTower) throw new Error("No page");
  const [, piKey, towerKey] = [
    await prepare(onNas, nas, "NAS"),
    await prepare(onPi, pi, "Pi"),
    await prepare(onTower, tower, "Tower"),
  ];

  await addServer(onNas, pi, piKey);
  await expect(names(onNas)).toHaveCount(2);
  await addServer(onNas, tower, towerKey);
  await expect(names(onNas)).toHaveCount(3);
  await expect(names(onPi)).toHaveCount(3, { timeout: 10_000 });
  await expect(onNas.getByText("Last synced just now.")).toHaveCount(2, { timeout: 10_000 });

  await tower.stop();
  await pi.addLinks({ name: "Immich", category: "Media", onThisServer: true });
  await onNas.goto(`${nas.url}/?view=server`);
  await expect
    .poll(async () => {
      await onNas.reload();
      return links(onNas).allTextContents();
    })
    .toEqual([expect.stringContaining("Immich"), expect.stringContaining("Jellyfin")]);
  await expect(onNas.getByRole("heading", { name: "Pi" })).toBeVisible();

  await tower.start();
  await expect
    .poll(async () => {
      await onTower.goto(tower.url);
      return links(onTower).count();
    })
    .toBe(2);

  await openServerSettings(onNas);
  await onNas.getByRole("button", { name: "Remove Pi" }).click();
  await onNas.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
  await expect(names(onNas)).toHaveCount(2);
  await tower.addLinks({ name: "Sonarr", category: "Media" });
  await expect
    .poll(async () => {
      await onNas.goto(nas.url);
      return links(onNas).count();
    })
    .toBe(3);
  await onPi.goto(pi.url);
  await expect(links(onPi)).toHaveCount(2);
});

test("a server with links is only replaced after the owner agrees", async ({
  browser,
  newMachine,
}) => {
  const [nas, pi] = await Promise.all([newMachine(), newMachine()]);
  await nas.addLinks({ name: "Jellyfin", category: "Media" });
  await pi.addLinks({ name: "Old", category: "" }, { name: "Older", category: "" });
  const onNas = await (await browser.newContext()).newPage();
  const onPi = await (await browser.newContext()).newPage();
  const key = await prepare(onPi, pi, "Pi");
  await openForEditing(onNas, nas);
  await openServerSettings(onNas);

  await addServer(onNas, pi, key);
  const question = onNas.getByRole("alertdialog");
  await expect(question).toContainText("The 2 links on Pi will be gone");
  await question.getByRole("button", { name: "Keep them" }).click();
  await onPi.goto(pi.url);
  await expect(links(onPi)).toHaveCount(2);

  await onNas.getByRole("button", { name: "Add server" }).click();
  await question.getByRole("button", { name: "Replace" }).click();
  await expect(names(onNas)).toHaveCount(2);
  await onPi.goto(pi.url);
  await expect(links(onPi)).toHaveText([/Jellyfin/]);

  await onNas.getByRole("tab", { name: "Look" }).click();
  const picture = sharp({ create: { width: 40, height: 20, channels: 3, background: "teal" } });
  await onNas.getByLabel("Upload a background").setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: await picture.png().toBuffer(),
  });
  await expect(onNas.getByRole("button", { name: "Remove background" })).toBeVisible();
  const image = "document.documentElement.style.getPropertyValue('--page-image')";
  await expect
    .poll(async () => {
      await onPi.reload();
      return onPi.evaluate(image);
    })
    .toContain("/backgrounds/");
});
