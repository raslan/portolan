import { expect, test } from "vitest";
import { failure, pageData } from "../shared/library.ts";
import { linkCalled, PASSWORD, testMachine } from "./testing.ts";

type Machine = ReturnType<typeof testMachine>;
const NEW = "battery staple";

/** A machine whose password was removed, the way reset-password.ts does while the server runs. */
async function withoutPassword(): Promise<Machine> {
  const machine = testMachine();
  await machine.logIn();
  machine.settings.remove("password");
  return machine;
}

const needsPassword = async ({ send }: Machine) =>
  pageData.parse(await (await send("GET", "/api/page")).json()).needsPassword;

const canEdit = async ({ send }: Machine) =>
  (await send("POST", "/api/links", linkCalled("Jellyfin"))).status === 201;

test("without a password nobody can log in or change anything, not even with an old session", async () => {
  const machine = await withoutPassword();
  expect(await needsPassword(machine)).toBe(true);
  expect(await canEdit(machine)).toBe(false);
  for (const guess of [PASSWORD, "", ":"]) expect((await machine.logIn(guess)).status).toBe(401);
});

test("the code from the log sets the password, once", async () => {
  const machine = await withoutPassword();
  await needsPassword(machine);
  await needsPassword(machine);
  expect(machine.codes).toHaveLength(1);
  const code = machine.codes[0] ?? "";

  const typed = code.toLowerCase().replace("-", " ");
  const response = await machine.send("POST", "/api/password", { code: typed, password: NEW });
  expect(response.status).toBe(204);
  expect(response.headers.get("Set-Cookie")).toContain("HttpOnly");
  expect(await needsPassword(machine)).toBe(false);
  expect((await machine.logIn(NEW)).status).toBe(204);
  expect(await canEdit(machine)).toBe(true);

  const again = await machine.send("POST", "/api/password", { code, password: "someone else" });
  expect(again.status).toBe(409);
  machine.settings.remove("password");
  await needsPassword(machine);
  const old = await machine.send("POST", "/api/password", { code, password: "someone else" });
  expect(old.status).toBe(401);
});

test("a wrong code sets nothing, and guessing is stopped", async () => {
  const machine = await withoutPassword();
  await needsPassword(machine);
  const guess = (code: string) => machine.send("POST", "/api/password", { code, password: NEW });
  for (let attempt = 0; attempt < 10; attempt++) {
    expect((await guess("AAAA-AAAA")).status).toBe(401);
  }
  expect((await guess(machine.codes[0] ?? "")).status).toBe(429);
  expect(await needsPassword(machine)).toBe(true);
});

test("a password that is too short is refused, and the code still works", async () => {
  const machine = await withoutPassword();
  await needsPassword(machine);
  const code = machine.codes[0] ?? "";
  const short = await machine.send("POST", "/api/password", { code, password: "short" });
  expect(failure.parse(await short.json()).fields).toHaveProperty("password");
  expect((await machine.send("POST", "/api/password", { code, password: NEW })).status).toBe(204);
});

test("changing the password needs the current one and logs every other browser out", async () => {
  const machine = testMachine();
  await machine.logIn();
  const wrong = { current: "not this one", password: NEW };
  expect((await machine.send("PUT", "/api/password", wrong)).status).toBe(401);
  expect(await canEdit(machine)).toBe(true);

  const change = { current: PASSWORD, password: NEW };
  const response = await machine.send("PUT", "/api/password", change);
  expect(response.status).toBe(204);
  expect(await canEdit(machine)).toBe(false);
  const cookie = response.headers.get("Set-Cookie")?.split(";")[0] ?? "";
  const here = await machine.app.request("/api/page", { headers: { Cookie: cookie } });
  expect(pageData.parse(await here.json()).canEdit).toBe(true);
  expect((await machine.logIn(PASSWORD)).status).toBe(401);
  expect((await machine.logIn(NEW)).status).toBe(204);
});

test("the password is not stored in a readable form", () => {
  const { database } = testMachine();
  const rows = database.prepare("SELECT value FROM settings").all();
  expect(JSON.stringify(rows)).not.toContain(PASSWORD);
});
