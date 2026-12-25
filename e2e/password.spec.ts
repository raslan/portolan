import { expect, PASSWORD, test } from "./machine.ts";

const NEW = "battery staple";

test("the first visit asks for a password, and the code from the log sets it", async ({
  page,
  browser,
  newMachine,
}) => {
  const machine = await newMachine({ hasPassword: false });
  await page.goto(machine.url);
  const dialog = page.getByRole("dialog", { name: "Set a password" });
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(page.getByText("No links yet")).toBeVisible();
  await page.reload();

  await dialog.getByLabel("Code from the log").fill("AAAA-AAAA");
  await dialog.getByLabel("New password").fill(PASSWORD);
  await dialog.getByRole("button", { name: "Set password" }).click();
  await expect(dialog.getByText("That code is wrong")).toBeVisible();
  await dialog.getByLabel("Code from the log").fill(await machine.code());
  await dialog.getByRole("button", { name: "Set password" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("button", { name: "Add your first link" })).toBeVisible();

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(machine.url);
  await expect(visitor.getByText("Use the pencil to log in")).toBeVisible();
  await expect(visitor.getByRole("dialog")).toBeHidden();
});

test("the password is changed in the settings, which are a page of their own", async ({
  page,
  newMachine,
}) => {
  const machine = await newMachine();
  await page.goto(`${machine.url}/?settings=servers`);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();

  const change = async (current: string) => {
    await page.getByLabel("Current password").fill(current);
    await page.getByLabel("New password").fill(NEW);
    await page.getByRole("button", { name: "Change password" }).click();
  };
  await change("not this one");
  await expect(page.getByText("That password is wrong.")).toBeVisible();
  await change(PASSWORD);
  await expect(page.getByText("Password changed.")).toBeVisible();

  await page.getByRole("tab", { name: "Look" }).click();
  await page.goBack();
  await expect(page.getByLabel("API key of this server")).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeHidden();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: "Edit links" }).click();
  await page.getByLabel("Password").fill(NEW);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("button", { name: "Done" })).toBeVisible();
});

test("a forgotten password is reset on the machine while the server runs", async ({
  page,
  newMachine,
}) => {
  const machine = await newMachine();
  await machine.addLinks({ name: "Jellyfin", category: "" });
  machine.log = "";
  await machine.run("reset-password");
  await page.goto(machine.url);
  await page.getByLabel("Code from the log").fill(await machine.code());
  await page.getByLabel("New password").fill(NEW);
  await page.getByRole("button", { name: "Set password" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("link", { name: "Jellyfin" })).toBeVisible();
});
