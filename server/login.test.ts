import { expect, test } from "vitest";
import { linkCalled, PASSWORD, testMachine } from "./testing.ts";

const jellyfin = linkCalled("Jellyfin");

type Machine = ReturnType<typeof testMachine>;
/** The cookies one browser keeps for this host, by name. Copies on one host share it. */
type Jar = Map<string, string>;

function keep(jar: Jar, response: Response): void {
  for (const line of response.headers.getSetCookie()) {
    const pair = line.split(";")[0] ?? "";
    const at = pair.indexOf("=");
    const name = pair.slice(0, at);
    const value = pair.slice(at + 1);
    if (value === "") jar.delete(name);
    else jar.set(name, value);
  }
}

async function send(
  machine: Machine,
  jar: Jar,
  method: string,
  path: string,
  body?: unknown,
): Promise<Response> {
  const cookie = [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
  const response = await machine.app.request(path, {
    method,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  keep(jar, response);
  return response;
}

/** Two copies on one host, logged in with one jar that holds both cookies. */
async function twoCopiesLoggedIn() {
  const first = testMachine("first");
  const second = testMachine("second");
  const jar: Jar = new Map();
  await send(first, jar, "POST", "/api/login", { password: PASSWORD });
  await send(second, jar, "POST", "/api/login", { password: PASSWORD });
  return { first, second, jar };
}

test("logging in to one copy on a host keeps the other copy logged in", async () => {
  const { first, second, jar } = await twoCopiesLoggedIn();

  expect((await send(first, jar, "POST", "/api/links", jellyfin)).status).toBe(201);
  expect((await send(second, jar, "POST", "/api/links", jellyfin)).status).toBe(201);
});

test("logging out of one copy on a host keeps the other copy logged in", async () => {
  const { first, second, jar } = await twoCopiesLoggedIn();
  expect((await send(first, jar, "POST", "/api/links", jellyfin)).status).toBe(201);

  await send(first, jar, "POST", "/api/logout");

  expect((await send(first, jar, "POST", "/api/links", jellyfin)).status).toBe(401);
  expect((await send(second, jar, "POST", "/api/links", jellyfin)).status).toBe(201);
});
