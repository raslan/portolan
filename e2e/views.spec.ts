import type { Locator, Page } from "@playwright/test";
import { addLink, choose, expect, type Machine, openForEditing, test } from "./machine.ts";

/** Four links in two categories. The first two belong to this server. */
async function openWithGroups(page: Page, machine: Machine): Promise<void> {
  await machine.addLinks(
    { name: "Jellyfin", category: "Media", onThisServer: true },
    { name: "Immich", category: "Media", onThisServer: true },
    { name: "Sonarr", category: "Media" },
    { name: "Grafana", category: "System" },
  );
  await openForEditing(page, machine);
}

const show = (page: Page, view: string) => page.getByRole("radio", { name: view }).click();
const tile = (page: Page, name: string) => page.getByRole("button", { name: `Edit ${name}` });

async function drag(page: Page, from: Locator, to: Locator): Promise<void> {
  const [start, end] = [await from.boundingBox(), await to.boundingBox()];
  if (!start || !end) throw new Error("Nothing to drag");
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 12 });
  await page.waitForTimeout(300);
  await page.mouse.up();
}

/** The links under each heading, as shown to someone who is not editing. */
async function expectGroups(
  page: Page,
  groups: Record<string, (string | RegExp)[]>,
): Promise<void> {
  for (const [name, links] of Object.entries(groups)) {
    const group = page.locator("section", { has: page.getByRole("heading", { name }) });
    await expect(group.locator("li a > span:last-child")).toHaveText(links);
  }
}

test("links are shown together, by server and by category", async ({ page, newMachine }) => {
  await openWithGroups(page, await newMachine());
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("link")).toHaveText([/Jellyfin/, /Immich/, /Sonarr/, /Grafana/]);
  await show(page, "Server");
  await expectGroups(page, {
    "My server": ["Jellyfin", "Immich"],
    "No server": ["Sonarr", "Grafana"],
  });
  await show(page, "Category");
  await expectGroups(page, { Media: ["Jellyfin", "Immich", "Sonarr"], System: ["Grafana"] });

  await page.getByLabel("Search links").fill("media jelly");
  await expect(page.getByRole("link")).toHaveText([/Jellyfin/]);
});

test("a link gets its server and category in the form", async ({ page, newMachine }) => {
  await openForEditing(page, await newMachine());
  await addLink(page, "Jellyfin", "nas:1", { server: "My server", text: { Category: "Media" } });
  await tile(page, "Jellyfin").click();
  await expect(page.getByRole("combobox", { name: "Server" })).toHaveText("My server");
  await choose(page, "Server", "No server");
  await page.getByRole("button", { name: "Media" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await show(page, "Server");
  await expect(page.getByRole("heading", { name: "No server" })).toBeVisible();
  await show(page, "Category");
  await expect(page.getByRole("heading", { name: "No category" })).toBeVisible();
});

test("view and layout stay after a reload, without using browser storage", async ({
  page,
  newMachine,
}) => {
  await openWithGroups(page, await newMachine());
  await page.getByRole("button", { name: "Done" }).click();
  await show(page, "Category");
  await show(page, "List");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Media" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Jellyfin" })).toContainText("jellyfin");
  expect(await page.evaluate("localStorage.length + sessionStorage.length")).toBe(0);
});

test("the layout starts as a list on a phone and a grid on a wide screen", async ({
  page,
  newMachine,
}) => {
  const machine = await newMachine();
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(machine.url);
  await expect(page.getByRole("radio", { name: "List" })).toBeChecked();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByRole("radio", { name: "Grid" })).toBeChecked();
});

test("dragging reorders links, and the order survives a reload", async ({ page, newMachine }) => {
  await openWithGroups(page, await newMachine());
  await drag(page, tile(page, "Jellyfin"), tile(page, "Sonarr"));
  const order = [/Immich/, /Sonarr/, /Jellyfin/, /Grafana/];
  await expect(page.getByRole("listitem")).toHaveText(order);
  await page.reload();
  await expect(page.getByRole("link")).toHaveText(order);
});

test("dragging a link into another category moves it there", async ({ page, newMachine }) => {
  await openWithGroups(page, await newMachine());
  await show(page, "Category");
  await drag(page, tile(page, "Immich"), tile(page, "Grafana"));
  await page.getByRole("button", { name: "Done" }).click();
  await expectGroups(page, {
    Media: ["Jellyfin", "Sonarr"],
    System: [/Immich|Grafana/, /Immich|Grafana/],
  });
  await page.reload();
  await expect(page.getByRole("link")).toHaveCount(4);
  await expectGroups(page, {
    Media: ["Jellyfin", "Sonarr"],
    System: [/Immich|Grafana/, /Immich|Grafana/],
  });
  await show(page, "Server");
  await expectGroups(page, { "My server": ["Jellyfin", "Immich"] });
});

test("a link can be moved with the keyboard", async ({ page, newMachine }) => {
  await openWithGroups(page, await newMachine());
  await tile(page, "Jellyfin").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(300);
  await page.keyboard.press("Space");
  await expect(page.getByRole("listitem")).toHaveText([/Immich/, /Jellyfin/, /Sonarr/, /Grafana/]);
});
