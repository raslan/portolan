import { readFileSync } from "node:fs";
import type { LinkInput } from "../shared/library.ts";
import { createApp } from "./app.ts";
import { createAppearance } from "./appearance.ts";
import { createBackground } from "./background.ts";
import { createIconLibrary } from "./icon-library.ts";
import { createLibrary } from "./library.ts";
import { createLogin } from "./login.ts";
import { openDatabase } from "./storage/database.ts";
import { openImages } from "./storage/image-store.ts";
import { openLibrary } from "./storage/library-store.ts";
import { openSettings } from "./storage/settings.ts";
import { createJoining } from "./sync/joining.ts";
import { createSync } from "./sync/sync.ts";
import { createUploads } from "./uploads.ts";

export const PASSWORD = "correct horse";

/** What the owner fills in for a link with this name. */
export function linkCalled(name: string, more: Partial<LinkInput> = {}): LinkInput {
  const url = "http://main:8096";
  return { name, url, icon: "", addresses: {}, server: null, category: "", ...more };
}

/** An empty library that is kept in memory. */
export function testLibrary() {
  const database = openDatabase(":memory:");
  return createLibrary(
    openLibrary(database, "test-machine"),
    "test-machine",
    openSettings(database),
  );
}

/**
 * A whole server in memory. `id` tells machines apart in tests with several. Given the database of
 * an earlier one, it is that machine after a restart.
 */
export function testMachine(id = "test-machine", database = openDatabase(":memory:")) {
  const images = openImages(database);
  const store = openLibrary(database, id);
  const settings = openSettings(database);
  settings.getOrCreate("machine-id", () => id);
  const library = createLibrary(store, id, settings);
  const uploads = createUploads(images);
  const background = createBackground(store, settings, images);
  const sync = createSync(store, library, uploads, background);
  /** The codes for setting a password that its log would show. */
  const codes: string[] = [];
  const login = createLogin(settings, `secret of ${id}`, (code) => codes.push(code));
  if (login.needsPassword()) login.setFirst(codes.pop() ?? "", PASSWORD);
  const app = createApp({
    library,
    login,
    icons: createIconLibrary([]),
    uploads,
    appearance: createAppearance(settings, background),
    joining: createJoining(store, library, settings),
    sync,
    html: readFileSync("index.html", "utf8"),
  });

  let cookie = "";
  async function send(method: string, path: string, body?: unknown): Promise<Response> {
    const isFile = body instanceof Uint8Array;
    return app.request(path, {
      method,
      headers: { "Content-Type": isFile ? "image/png" : "application/json", Cookie: cookie },
      ...(body !== undefined && { body: isFile ? new Blob([body]) : JSON.stringify(body) }),
    });
  }

  async function logIn(password = PASSWORD): Promise<Response> {
    const response = await send("POST", "/api/login", { password });
    cookie = response.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    return response;
  }

  return { app, background, codes, database, images, library, logIn, send, settings, store, sync };
}
