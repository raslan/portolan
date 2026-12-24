import { expect, test } from "vitest";
import { failure } from "../shared/library.ts";
import { createLibrary } from "./library.ts";
import { openDatabase } from "./storage/database.ts";
import { openLibrary } from "./storage/library-store.ts";
import { openSettings } from "./storage/settings.ts";
import { linkCalled, testLibrary, testMachine } from "./testing.ts";

/** A database, and a way to open the links in it as if the machine had just started. */
function storedLinks() {
  const database = openDatabase(":memory:");
  return {
    database,
    start: () => createLibrary(openLibrary(database, "a"), "a", openSettings(database)).links,
  };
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

test("a stale edit that changes only the name keeps an address changed on another machine", async () => {
  const { logIn, send, library } = testMachine();
  await logIn();
  const id = library.links.add(linkCalled("Jellyfin", { url: "http://main:8096" }));
  library.links.change(id, linkCalled("Jellyfin", { url: "http://moved:8096" }));
  const response = await send("PUT", `/api/links/${id}`, { name: "Films" });
  expect(response.status).toBe(204);
  expect(library.links.list()).toMatchObject([{ name: "Films", url: "http://moved:8096" }]);
});

/** A logged-in machine with two scopes, Home and Away. */
async function machineWithScopes() {
  const machine = testMachine();
  await machine.logIn();
  const home = machine.library.scopes.add("Home");
  const away = machine.library.scopes.add("Away");
  return { ...machine, home, away };
}

test("edits to the addresses of two scopes both survive", async () => {
  const { send, library, home, away } = await machineWithScopes();
  const id = library.links.add(linkCalled("Jellyfin"));
  await send("PUT", `/api/links/${id}`, { addresses: { [home]: "http://lan:8096" } });
  await send("PUT", `/api/links/${id}`, { addresses: { [away]: "http://vpn:8096" } });
  expect(library.links.list()).toMatchObject([
    { addresses: { [home]: "http://lan:8096", [away]: "http://vpn:8096" } },
  ]);
});

test("an address sent as an empty string clears only that scope", async () => {
  const { send, library, home, away } = await machineWithScopes();
  const id = library.links.add(
    linkCalled("Jellyfin", { addresses: { [home]: "http://lan:8096", [away]: "http://vpn:8096" } }),
  );
  await send("PUT", `/api/links/${id}`, { addresses: { [home]: "" } });
  expect(library.links.list()[0]?.addresses).toEqual({ [away]: "http://vpn:8096" });
});

test("an empty change is accepted and changes nothing", async () => {
  const { logIn, send, library } = testMachine();
  await logIn();
  const id = library.links.add(linkCalled("Jellyfin"));
  const response = await send("PUT", `/api/links/${id}`, {});
  expect(response.status).toBe(204);
  expect(library.links.list()).toMatchObject([{ name: "Jellyfin", url: "http://main:8096" }]);
});
