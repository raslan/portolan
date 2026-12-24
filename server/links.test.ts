import { expect, test } from "vitest";
import { failure } from "../shared/library.ts";
import { createLibrary } from "./library.ts";
import { openDatabase } from "./storage/database.ts";
import { openLibrary } from "./storage/library-store.ts";
import { linkCalled, testLibrary, testMachine } from "./testing.ts";

/** A database, and a way to open the links in it as if the machine had just started. */
function storedLinks() {
  const database = openDatabase(":memory:");
  return { database, start: () => createLibrary(openLibrary(database, "a"), "a").links };
}

test("links survive a restart, in order", () => {
  const { start } = storedLinks();
  const links = start();
  links.add(linkCalled("Jellyfin"));
  links.add(linkCalled("Immich"));
  expect(start().list()).toMatchObject([{ name: "Jellyfin" }, { name: "Immich" }]);
});

test("a deleted link stays deleted after a restart", () => {
  const { start } = storedLinks();
  const links = start();
  const id = links.add(linkCalled("Jellyfin"));
  links.add(linkCalled("Immich"));
  links.remove(id);
  expect(start().list()).toMatchObject([{ name: "Immich" }]);
});

test("a deleted link cannot be changed back into existence", () => {
  const { links } = testLibrary();
  const id = links.add(linkCalled("Jellyfin"));
  links.remove(id);
  expect(() => {
    links.change(id, linkCalled("Immich"));
  }).toThrow("no longer exists");
  expect(links.list()).toEqual([]);
});

test("a save that fails is reported, not swallowed", () => {
  const { database, start } = storedLinks();
  const links = start();
  database.exec("DROP TABLE documents");
  expect(() => links.add(linkCalled("Jellyfin"))).toThrow("no such table");
});

test.each(["{}", "[]", "null", '[[{"links":1},"",0],[{},"",0]]', "not json"])(
  "a damaged database (%s) stops the start instead of opening an empty list",
  (content) => {
    const { database, start } = storedLinks();
    start().add(linkCalled("Jellyfin"));
    database.prepare("UPDATE documents SET content = ?").run(content);
    expect(start).toThrow();
  },
);

test.each(["javascript:alert(1)", "ftp://nas/files", "two words", ""])(
  "the address %s is refused with a message for the field",
  async (url) => {
    const { logIn, send } = testMachine();
    await logIn();
    const response = await send("POST", "/api/links", linkCalled("Jellyfin", { url }));
    expect(response.status).toBe(400);
    expect(failure.parse(await response.json()).fields).toHaveProperty("url");
  },
);

test("an address without http:// gets it", async () => {
  const { logIn, send, library } = testMachine();
  await logIn();
  await send("POST", "/api/links", linkCalled("Jellyfin", { url: "192.168.1.10:8096" }));
  expect(library.links.list()).toMatchObject([{ url: "http://192.168.1.10:8096" }]);
});
