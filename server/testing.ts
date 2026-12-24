import { createApp } from "./app.ts";
import { createLogin } from "./login.ts";
import { openDatabase } from "./storage/database.ts";
import { openLibrary } from "./storage/library-store.ts";

export const PASSWORD = "correct horse";

/** A whole server in memory, for tests. */
export function testMachine(secret = "test-secret") {
  const library = openLibrary(openDatabase(":memory:"), "test-machine");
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
