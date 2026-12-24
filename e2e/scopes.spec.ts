import type { Page } from "@playwright/test";
import { addLink, choose, expect, type Machine, openForEditing, test } from "./machine.ts";

async function addScopes(page: Page, ...names: string[]): Promise<void> {
  await page.getByRole("button", { name: "Settings" }).click();
  for (const name of names) {
    await page.getByLabel("New scope").fill(name);
    await page.getByLabel("New scope").press("Enter");
    await expect(page.getByLabel(`Name of ${name}`)).toBeVisible();
  }
  await page.getByRole("button", { name: "Close" }).click();
}

/** A page with the scopes Home and Away, and a link that has its own address for Away. */
async function openWithTwoScopes(page: Page, machine: Machine): Promise<void> {
  await openForEditing(page, machine);
  await addScopes(page, "Home", "Away");
  await addLink(page, "Jellyfin", "http://main:8096", {
    text: { "Away address": "https://jellyfin.home.example" },
  });
  await page.getByRole("button", { name: "Done" }).click();
}

test("switching scope changes where links go, and the browser remembers it", async ({
  page,
  newMachine,
}) => {
  await openWithTwoScopes(page, await newMachine());
  const jellyfin = page.getByRole("link", { name: "Jellyfin" });
  const switcher = page.getByRole("combobox", { name: "Scope" });

  await expect(switcher).toHaveText("Home");
  await expect(jellyfin).toHaveAttribute("href", "http://main:8096");
  await choose(page, "Scope", "Away");
  await expect(switcher).toHaveText("Away");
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
  await page.getByRole("button", { name: "Start with Away" }).click();
  await expect(page.getByRole("button", { name: "Start with Away" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(machine.url);
  const jellyfin = visitor.getByRole("link", { name: "Jellyfin" });
  await expect(jellyfin).toHaveAttribute("href", "https://jellyfin.home.example");
  await choose(visitor, "Scope", "Home");
  await expect(jellyfin).toHaveAttribute("href", "http://main:8096");
});

test("deleting the scope in use falls back to the default", async ({ page, newMachine }) => {
  await openWithTwoScopes(page, await newMachine());
  await choose(page, "Scope", "Away");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Delete Away" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByLabel("Name of Away")).toBeHidden();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("link", { name: "Jellyfin" })).toHaveAttribute(
    "href",
    "http://main:8096",
  );
});
