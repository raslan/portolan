import { addLink, expect, openForEditing, test } from "./machine.ts";

test("the owner adds, changes and deletes a link", async ({ page, newMachine }) => {
  const machine = await newMachine();
  await openForEditing(page, machine);
  await addLink(page, "Jellyfin", "192.168.1.10:8096");
  await addLink(page, "Immich", "192.168.1.10:2283");

  await page.getByRole("button", { name: "Edit Jellyfin" }).click();
  await page.getByLabel("Name").fill("Films");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("button", { name: "Edit Immich" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: "Done" }).click();

  await expect(page.getByRole("link")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Films" })).toHaveAttribute(
    "href",
    "http://192.168.1.10:8096",
  );
  await expect(page.getByRole("link", { name: "Films" })).toHaveAttribute("target", "_blank");
});

test("a mistake in the form is explained next to the field", async ({ page, newMachine }) => {
  const machine = await newMachine();
  await openForEditing(page, machine);
  await page.getByRole("button", { name: "Add link" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Add link" }).click();
  await expect(page.getByLabel("Name")).toHaveAccessibleDescription("Enter a name");
  await expect(page.getByLabel("Address")).toHaveAccessibleDescription("Enter an address");
});

test("slash, a search and Enter open the first match", async ({ page, newMachine }) => {
  const machine = await newMachine();
  await openForEditing(page, machine);
  await addLink(page, "Jellyfin", "192.168.1.10:8096");
  await addLink(page, "This page", `${machine.url}/?opened`);
  await page.getByRole("button", { name: "Done" }).click();

  await page.keyboard.press("/");
  await page.keyboard.type("page");
  await expect(page.getByRole("link")).toHaveCount(1);
  const tab = page.waitForEvent("popup");
  await page.keyboard.press("Enter");
  await expect(await tab).toHaveURL(`${machine.url}/?opened`);
});

test("the page asks nothing of the internet", async ({ page, newMachine }) => {
  const machine = await newMachine();
  const elsewhere: string[] = [];
  await page.route(
    (url) => url.origin !== machine.url,
    async (route) => {
      elsewhere.push(route.request().url());
      await route.abort();
    },
  );
  await openForEditing(page, machine);
  await addLink(page, "YouTube", "https://youtube.com");
  await page.reload();
  await expect(page.getByRole("link", { name: "YouTube" })).toBeVisible();
  expect(await page.evaluate(`document.fonts.check("16px 'Geist Variable'")`)).toBe(true);
  expect(elsewhere).toEqual([]);
});
