import { expect, test } from "vitest";
import { addressIn, type Link } from "../shared/library.ts";
import { createLinks } from "./links.ts";
import { createScopes } from "./scopes.ts";
import { testMachine } from "./testing.ts";

function setUp() {
  const { library } = testMachine();
  const links = createLinks(library);
  const only = (): Link => {
    const [link] = links.list();
    if (!link) throw new Error("There is no link");
    return link;
  };
  return { links, only, scopes: createScopes(library) };
}

const jellyfin = { name: "Jellyfin", url: "http://main:8096" };

test("a link opens the address of the scope, and its main address where it has none", () => {
  const { links, only, scopes } = setUp();
  const lan = scopes.add("LAN");
  const tailscale = scopes.add("Tailscale");
  links.add({ ...jellyfin, addresses: { [lan]: "http://192.168.1.10:8096" } });

  expect(addressIn(lan, only())).toBe("http://192.168.1.10:8096");
  expect(addressIn(tailscale, only())).toBe("http://main:8096");
  expect(addressIn(null, only())).toBe("http://main:8096");
});

test("emptying a scope's address brings the main one back", () => {
  const { links, only, scopes } = setUp();
  const lan = scopes.add("LAN");
  const id = links.add({ ...jellyfin, addresses: { [lan]: "http://192.168.1.10:8096" } });
  links.change(id, { ...jellyfin, addresses: {} });
  expect(addressIn(lan, only())).toBe("http://main:8096");
});

test("the first scope is the default until another is chosen, and again once that is deleted", () => {
  const { scopes } = setUp();
  const lan = scopes.add("LAN");
  const proxy = scopes.add("Proxy");
  expect(scopes.default()).toBe(lan);
  scopes.makeDefault(proxy);
  expect(scopes.default()).toBe(proxy);
  scopes.remove(proxy);
  expect(scopes.default()).toBe(lan);
});

test("two scopes cannot share a name", () => {
  const { scopes } = setUp();
  const lan = scopes.add("LAN");
  scopes.add("Proxy");
  expect(() => scopes.add("lan")).toThrow("already a scope called lan");
  expect(() => {
    scopes.rename(lan, "Proxy");
  }).toThrow("already a scope");
  scopes.rename(lan, "Lan");
  expect(scopes.list()[0]?.name).toBe("Lan");
});
