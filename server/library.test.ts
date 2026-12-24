import { expect, test } from "vitest";
import { addressIn, type Link } from "../shared/library.ts";
import type { Library } from "./library.ts";
import { linkCalled, testLibrary } from "./testing.ts";

const names = (library: Library) => library.links.list().map((link) => link.name);

function onlyLink(library: Library): Link {
  const [link] = library.links.list();
  if (!link) throw new Error("There is no link");
  return link;
}

test("a link opens the address of the scope, and its main address where it has none", () => {
  const library = testLibrary();
  const lan = library.scopes.add("LAN");
  const tailscale = library.scopes.add("Tailscale");
  library.links.add(linkCalled("Jellyfin", { addresses: { [lan]: "http://192.168.1.10:8096" } }));

  expect(addressIn(lan, onlyLink(library))).toBe("http://192.168.1.10:8096");
  expect(addressIn(tailscale, onlyLink(library))).toBe("http://main:8096");
  expect(addressIn(null, onlyLink(library))).toBe("http://main:8096");
});

test("emptying a scope's address brings the main one back", () => {
  const library = testLibrary();
  const lan = library.scopes.add("LAN");
  const id = library.links.add(linkCalled("Jellyfin", { addresses: { [lan]: "http://lan" } }));
  library.links.change(id, linkCalled("Jellyfin"));
  expect(addressIn(lan, onlyLink(library))).toBe("http://main:8096");
});

test("an address for a deleted scope is refused instead of getting lost", () => {
  const library = testLibrary();
  const lan = library.scopes.add("LAN");
  library.scopes.remove(lan);
  expect(() =>
    library.links.add(linkCalled("Jellyfin", { addresses: { [lan]: "http://lan" } })),
  ).toThrow("scope no longer exists");
});

test("the first scope is the default until another is chosen, and again once that is deleted", () => {
  const { scopes, defaultScope } = testLibrary();
  const lan = scopes.add("LAN");
  const proxy = scopes.add("Proxy");
  expect(defaultScope.get()).toBe(lan);
  defaultScope.set(proxy);
  expect(defaultScope.get()).toBe(proxy);
  scopes.remove(proxy);
  expect(defaultScope.get()).toBe(lan);
});

test("two items in a list cannot share a name", () => {
  const { categories } = testLibrary();
  const media = categories.add("Media");
  categories.add("Home");
  expect(() => categories.add("media")).toThrow("already a category called Media");
  expect(() => {
    categories.rename(media, "Home");
  }).toThrow("already a category");
  categories.rename(media, "MEDIA");
  expect(categories.list()[0]?.name).toBe("MEDIA");
});

test("naming a new category in a link creates it, and an existing one is reused", () => {
  const library = testLibrary();
  library.links.add(linkCalled("Jellyfin", { category: "Media" }));
  library.links.add(linkCalled("Immich", { category: "media" }));
  const [media, ...others] = library.categories.list();
  expect(others).toEqual([]);
  expect(library.links.list().map((link) => link.category)).toEqual([media?.id, media?.id]);
});

test("deleting a category keeps its links, without a category", () => {
  const library = testLibrary();
  library.links.add(linkCalled("Jellyfin", { category: "Media" }));
  library.categories.remove(onlyLink(library).category ?? "");
  expect(onlyLink(library)).toMatchObject({ name: "Jellyfin", category: null });
});

test("a link can belong to this server, but not to one that is not in settings", () => {
  const library = testLibrary();
  const { thisServer } = library.servers;
  library.links.add(linkCalled("Jellyfin", { server: thisServer }));
  expect(onlyLink(library).server).toBe(thisServer);
  expect(() => library.links.add(linkCalled("Immich", { server: "made up" }))).toThrow(
    "server no longer exists",
  );
});

test("moving a link keeps every link, at any place in the list", () => {
  const library = testLibrary();
  const ids = ["A", "B", "C", "D"].map((name) => library.links.add(linkCalled(name)));
  const [a = "", , c = "", d = ""] = ids;

  library.links.move(a, { after: c, before: d });
  expect(names(library)).toEqual(["B", "C", "A", "D"]);
  library.links.move(d, { after: null, before: ids[1] ?? "" });
  expect(names(library)).toEqual(["D", "B", "C", "A"]);
  library.links.move(d, { after: a, before: null });
  expect(names(library)).toEqual(["B", "C", "A", "D"]);
});

test("moving a link next to one that was just deleted leaves it where it was", () => {
  const library = testLibrary();
  const [a = "", b = "", c = ""] = ["A", "B", "C"].map((name) =>
    library.links.add(linkCalled(name)),
  );
  library.links.remove(b);
  library.links.move(c, { after: b, before: null });
  expect(names(library)).toEqual(["A", "C"]);
  library.links.move(a, { after: c, before: null });
  expect(names(library)).toEqual(["C", "A"]);
});

test("moving a link into another group changes only that group", () => {
  const library = testLibrary();
  const server = library.servers.thisServer;
  const id = library.links.add(linkCalled("Jellyfin", { server, category: "Media" }));
  const home = library.categories.add("Home");
  library.links.move(id, { after: null, before: null, category: home });
  expect(onlyLink(library)).toMatchObject({ server, category: home });
  library.links.move(id, { after: null, before: null, category: null });
  expect(onlyLink(library)).toMatchObject({ server, category: null });
});
