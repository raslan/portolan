import type { LinkInput } from "../shared/library.ts";
import { createApp } from "./app.ts";
import { createLibrary } from "./library.ts";
import { createLogin } from "./login.ts";
import { openDatabase } from "./storage/database.ts";
import { openLibrary } from "./storage/library-store.ts";

export const PASSWORD = "correct horse";

/** What the owner fills in for a link with this name. */
export function linkCalled(name: string, more: Partial<LinkInput> = {}): LinkInput {
  return { name, url: "http://main:8096", addresses: {}, server: null, category: "", ...more };
}

/** An empty library that is kept in memory. */
export function testLibrary() {
  return createLibrary(openLibrary(openDatabase(":memory:"), "test-machine"), "test-machine");
}

/** A whole server in memory. */
export function testMachine(secret = "test-secret") {
  const library = testLibrary();
  const app = createApp({ library, login: createLogin(PASSWORD, secret) });

  let cookie = "";
  async function send(method: string, path: string, body?: unknown): Promise<Response> {
    return app.request(path, {
      method,
      headers: { "Content-Type": "application/json", Cookie: cookie },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  }

  async function logIn(password = PASSWORD): Promise<Response> {
    const response = await send("POST", "/api/login", { password });
    cookie = response.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    return response;
  }

  return { app, library, logIn, send };
}
