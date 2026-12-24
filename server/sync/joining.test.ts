import { expect, test, vi } from "vitest";
import { failure } from "../../shared/library.ts";
import { linkCalled } from "../testing.ts";
import {
  add,
  group,
  linkNames,
  machines,
  off,
  serverNames,
  settle,
  start,
} from "./test-machines.ts";

test("a server with links is only replaced after a yes", async () => {
  const nas = await start("nas", "Jellyfin");
  const pi = await start("pi", "Old one", "Old two");

  const asked = await add("nas", "pi");
  expect(asked.status).toBe(409);
  expect(failure.parse(await asked.json()).replaces).toEqual({ server: "pi", links: 2 });
  expect(linkNames(pi)).toEqual(["Old one", "Old two"]);
  expect(serverNames(nas)).toEqual(["nas"]);

  pi.library.links.add(linkCalled("Added meanwhile"));
  expect((await add("nas", "pi", { mayReplace: 2 })).status).toBe(409);
  expect((await add("nas", "pi", { mayReplace: 3 })).status).toBe(204);
  expect(linkNames(pi)).toEqual(["Jellyfin"]);
  await settle();
  expect(linkNames(nas)).toEqual(["Jellyfin"]);
});

test("an empty server that adds a full one takes its list, not the other way round", async () => {
  const pi = await start("pi");
  const nas = await start("nas", "Jellyfin");
  expect((await add("pi", "nas")).status).toBe(204);
  expect(linkNames(pi)).toEqual(["Jellyfin"]);
  expect(linkNames(nas)).toEqual(["Jellyfin"]);
});

test("a server outside a group joins it, wherever it is added", async () => {
  await group();
  const mini = await start("mini", "Its own");
  const asked = await add("mini", "pi");
  expect(failure.parse(await asked.json()).replaces).toEqual({ server: "mini", links: 1 });
  expect((await add("mini", "pi", { mayReplace: 1 })).status).toBe(204);
  await settle();
  expect(linkNames(mini)).toEqual(["Jellyfin", "Immich"]);
  for (const machine of machines.values()) {
    expect(serverNames(machine)).toEqual(["nas", "pi", "tower", "mini"]);
  }
});

test("two groups are not merged", async () => {
  const { nas } = await group();
  await start("a", "One");
  await start("b");
  await add("a", "b");
  const response = await add("nas", "a", { mayReplace: 99 });
  expect(failure.parse(await response.json()).message).toContain("already together");
  expect(linkNames(nas)).toEqual(["Jellyfin", "Immich"]);
});

test("a join that fails changes nothing", async () => {
  const nas = await start("nas", "Jellyfin");
  const pi = await start("pi", "Old one");
  const wrongAddress = await add("nas", "pi", { mayReplace: 9, thisAddress: "http://nowhere" });
  expect(failure.parse(await wrongAddress.json()).message).toContain("can't reach nas");
  const wrongKey = await add("nas", "pi", { mayReplace: 9, key: "guess" });
  expect(failure.parse(await wrongKey.json()).message).toBe("This API key is wrong.");
  off.add("pi");
  expect((await add("nas", "pi", { mayReplace: 9 })).status).toBe(409);

  expect(linkNames(nas)).toEqual(["Jellyfin"]);
  expect(linkNames(pi)).toEqual(["Old one"]);
  expect([serverNames(nas), serverNames(pi)]).toEqual([["nas"], ["pi"]]);
});

test("a join that cannot be saved keeps the old list", async () => {
  const pi = await start("pi", "Old one");
  await start("nas", "Jellyfin");
  pi.database.exec(
    "CREATE TRIGGER full BEFORE INSERT ON documents BEGIN SELECT RAISE(FAIL, 'disk full'); END",
  );
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  expect((await add("nas", "pi", { mayReplace: 1 })).status).toBe(409);
  expect(linkNames(pi)).toEqual(["Old one"]);
});

test("a removed server is refused, keeps its links and cannot remove the others", async () => {
  const { nas, pi, tower } = await group();
  nas.library.links.add(linkCalled("Jellyfin 2", { server: "pi" }));
  await settle();
  off.add("tower");
  nas.library.servers.remove("pi");
  await settle();
  expect(serverNames(pi)).toEqual(["pi"]);
  expect(linkNames(pi)).toEqual(["Jellyfin", "Immich", "Jellyfin 2"]);
  expect(nas.library.links.list().at(-1)).toMatchObject({ name: "Jellyfin 2", server: null });

  off.delete("tower");
  pi.library.links.add(linkCalled("Only on pi"));
  await settle();
  expect(serverNames(nas)).toEqual(["nas", "tower"]);
  expect(serverNames(tower)).toEqual(["nas", "tower"]);
  expect(linkNames(tower)).toEqual(["Jellyfin", "Immich", "Jellyfin 2"]);

  expect((await add("nas", "pi", { mayReplace: 4 })).status).toBe(204);
  await settle();
  expect(serverNames(tower)).toEqual(["nas", "tower", "pi"]);
  expect(linkNames(pi)).toEqual(linkNames(nas));
});

test("a removed server does not push out one that has not heard of the removal yet", async () => {
  const { nas, pi, tower } = await group();
  off.add("tower");
  nas.library.servers.remove("pi");
  await settle();
  off.add("nas");
  off.delete("tower");
  await settle();
  expect(serverNames(pi)).toEqual(["pi"]);
  expect(serverNames(tower)).toEqual(["nas", "pi", "tower"]);
  off.delete("nas");
  await settle();
  expect(serverNames(tower)).toEqual(["nas", "tower"]);
  expect(serverNames(nas)).toEqual(["nas", "tower"]);
});
