import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { pageData } from "../shared/library.ts";
import { SESSION_DAYS } from "./login.ts";
import { PASSWORD, testMachine } from "./testing.ts";

const jellyfin = { name: "Jellyfin", url: "http://192.168.1.10:8096", addresses: {} };

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

test("a visitor can see the page", async () => {
  const { send } = testMachine();
  const page = pageData.parse(await (await send("GET", "/api/page")).json());
  expect(page).toEqual({ canEdit: false, links: [], scopes: [], defaultScope: null });
});

test("no route changes anything without a login", async () => {
  const { app, send, library } = testMachine();
  library.save([{ table: "links", id: "one", cells: { name: "Jellyfin", order: "a0" } }]);

  const changing = app.routes.filter(
    ({ method, path }) => !["GET", "HEAD", "ALL"].includes(method) && path !== "/api/login",
  );
  expect(changing.length).toBeGreaterThan(3);
  for (const { method, path } of changing) {
    const response = await send(method, path.replace(":id", "one"), jellyfin);
    expect(response.status, `${method} ${path}`).toBe(401);
  }
  expect(library.rows("links")).toHaveLength(1);
});

test("the right password allows changes", async () => {
  const { logIn, send, library } = testMachine();
  expect((await logIn()).status).toBe(204);
  expect((await send("POST", "/api/links", jellyfin)).status).toBe(201);
  expect(library.rows("links")).toMatchObject([{ name: "Jellyfin" }]);
});

test("a wrong password does not", async () => {
  const { logIn, send } = testMachine();
  expect((await logIn("wrong")).status).toBe(401);
  expect((await send("POST", "/api/links", jellyfin)).status).toBe(401);
});

test("a cookie signed by another machine is refused", async () => {
  const other = testMachine("another-secret");
  const cookie = (await other.logIn()).headers.get("Set-Cookie") ?? "";
  const response = await testMachine().app.request("/api/links", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie.split(";")[0] ?? "" },
    body: JSON.stringify(jellyfin),
  });
  expect(response.status).toBe(401);
});

test("a session ends by itself", async () => {
  const { logIn, send } = testMachine();
  await logIn();
  vi.advanceTimersByTime(SESSION_DAYS * 24 * 60 * 60 * 1000);
  expect((await send("POST", "/api/links", jellyfin)).status).toBe(401);
});

test("many wrong passwords block even the right one for a minute", async () => {
  const { logIn } = testMachine();
  for (let attempt = 0; attempt < 10; attempt++) await logIn("wrong");
  expect((await logIn(PASSWORD)).status).toBe(429);
  vi.advanceTimersByTime(60_000);
  expect((await logIn(PASSWORD)).status).toBe(204);
});

test("another website cannot submit a form as the owner", async () => {
  const { app } = testMachine();
  const response = await app.request("/api/logout", {
    method: "POST",
    headers: { "Content-Type": "text/plain", Origin: "https://evil.example" },
  });
  expect(response.status).toBe(403);
});
