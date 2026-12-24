import type { Page } from "@playwright/test";
import { addLink, expect, type Machine, openForEditing, test } from "./machine.ts";

async function addScopes(page: Page, ...names: string[]): Promise<void> {
  await page.getByRole("button", { name: "Settings" }).click();
  for (const name of names) {
    await page.getByLabel("New scope").fill(name);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByLabel(`Name of ${name}`)).toBeVisible();
  }
  await page.getByRole("button", { name: "Close" }).click();
}

/** A page with the scopes LAN and Proxy, and a link that has its own address for Proxy. */
async function openWithTwoScopes(page: Page, machine: Machine): Promise<void> {
  await openForEditing(page, machine);
  await addScopes(page, "LAN", "Proxy");
  await addLink(page, "Jellyfin", "http://main:8096", {
    "Proxy address": "https://jellyfin.home.example",
  });
  await page.getByRole("button", { name: "Done" }).click();
}

const switchTo = (page: Page, scope: string) =>
  page.getByRole("radiogroup", { name: "Scope" }).getByRole("radio", { name: scope }).click();

test("switching scope changes where links go, and the browser remembers it", async ({
  page,
  newMachine,
}) => {
  await openWithTwoScopes(page, await newMachine());
  const jellyfin = page.getByRole("link", { name: "Jellyfin" });

  await expect(jellyfin).toHaveAttribute("href", "http://main:8096");
  await switchTo(page, "Proxy");
  await expect(jellyfin).toHaveAttribute("href", "https://jellyfin.home.example");
  await page.reload();
  await expect(jellyfin).toHaveAttribute("href", "https://jellyfin.home.example");
  expect(await page.evaluate("Object.keys(localStorage)")).toEqual(["scope"]);
  expect(await page.evaluate("sessionStorage.length")).toBe(0);
});

test("a visitor starts with the default scope and can switch without logging in", async ({
  page,
  browser,
  newMachine,
}) => {
  const machine = await newMachine();
  await openWithTwoScopes(page, machine);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Start with Proxy" }).click();
  await expect(page.getByRole("button", { name: "Start with Proxy" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(machine.url);
  const jellyfin = visitor.getByRole("link", { name: "Jellyfin" });
  await expect(jellyfin).toHaveAttribute("href", "https://jellyfin.home.example");
  await switchTo(visitor, "LAN");
  await expect(jellyfin).toHaveAttribute("href", "http://main:8096");
});

test("deleting the scope in use falls back to the default", async ({ page, newMachine }) => {
  await openWithTwoScopes(page, await newMachine());
  await switchTo(page, "Proxy");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Delete Proxy" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByLabel("Name of Proxy")).toBeHidden();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("link", { name: "Jellyfin" })).toHaveAttribute(
    "href",
    "http://main:8096",
  );
});
