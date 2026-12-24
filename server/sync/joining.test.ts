import { expect, test, vi } from "vitest";
import { failure, pageData } from "../../shared/library.ts";
import { linkCalled } from "../testing.ts";
import {
  add,
  group,
  linkNames,
  lost,
  machines,
  meanwhile,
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
  expect(failure.parse(await asked.json()).replaces).toEqual({ id: "pi", server: "pi", links: 2 });
  expect(linkNames(pi)).toEqual(["Old one", "Old two"]);
  expect(serverNames(nas)).toEqual(["nas"]);

  pi.library.links.add(linkCalled("Added meanwhile"));
  expect((await add("nas", "pi", { mayReplace: { id: "pi", links: 2 } })).status).toBe(409);
  expect((await add("nas", "pi", { mayReplace: { id: "pi", links: 3 } })).status).toBe(204);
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
  expect(failure.parse(await asked.json()).replaces).toEqual({
    id: "mini",
    server: "mini",
    links: 1,
  });
  expect((await add("mini", "pi", { mayReplace: { id: "mini", links: 1 } })).status).toBe(204);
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
  const response = await add("nas", "a", { mayReplace: { id: "a", links: 99 } });
  expect(failure.parse(await response.json()).message).toContain("already together");
  expect(linkNames(nas)).toEqual(["Jellyfin", "Immich"]);
});

test("a join that fails changes nothing", async () => {
  const nas = await start("nas", "Jellyfin");
  const pi = await start("pi", "Old one");
  const wrongAddress = await add("nas", "pi", {
    mayReplace: { id: "pi", links: 9 },
    thisAddress: "http://nowhere",
  });
  expect(failure.parse(await wrongAddress.json()).message).toContain("can't reach nas");
  const wrongKey = await add("nas", "pi", { mayReplace: { id: "pi", links: 9 }, key: "guess" });
  expect(failure.parse(await wrongKey.json()).message).toBe("This API key is wrong.");
  off.add("pi");
  expect((await add("nas", "pi", { mayReplace: { id: "pi", links: 9 } })).status).toBe(409);

  expect(linkNames(nas)).toEqual(["Jellyfin"]);
  expect(linkNames(pi)).toEqual(["Old one"]);
  expect([serverNames(nas), serverNames(pi)]).toEqual([["nas"], ["pi"]]);
  expect(nas.library.servers.self().address).toBe("");
  expect(pi.library.servers.self().address).toBe("");
});

test("links added while the group answers are not lost without a yes", async () => {
  const pi = await start("pi");
  const nas = await start("nas", "Jellyfin");
  meanwhile.set("/sync/welcome", () => {
    pi.library.links.add(linkCalled("Just now"));
  });
  const response = await add("pi", "nas");
  expect(failure.parse(await response.json()).replaces).toEqual({
    id: "pi",
    server: "pi",
    links: 1,
  });
  expect(linkNames(pi)).toEqual(["Just now"]);
  expect([serverNames(nas), serverNames(pi)]).toEqual([["nas"], ["pi"]]);

  meanwhile.clear();
  expect((await add("pi", "nas", { mayReplace: { id: "pi", links: 1 } })).status).toBe(204);
  await settle();
  expect([linkNames(nas), linkNames(pi)]).toEqual([["Jellyfin"], ["Jellyfin"]]);
  expect(serverNames(nas)).toEqual(["nas", "pi"]);
});

test("a yes for one server is not a yes for the other", async () => {
  const [nas] = [await start("nas", "Jellyfin"), await start("pi", "Old one")];
  await start("tower");
  await add("nas", "tower");
  const response = await add("pi", "nas", { mayReplace: { id: "nas", links: 9 } });
  expect(failure.parse(await response.json()).replaces).toMatchObject({ id: "pi", links: 1 });
  expect(linkNames(nas)).toEqual(["Jellyfin"]);
});

test("servers with the same, longest possible name can join", async () => {
  const [nas, pi] = [await start("nas"), await start("pi")];
  const long = "x".repeat(80);
  for (const machine of [nas, pi]) {
    machine.library.servers.rename(machine.library.servers.thisServer, long);
  }
  expect((await add("nas", "pi")).status).toBe(204);
  expect(pageData.safeParse(await (await nas.send("GET", "/api/page")).json()).success).toBe(true);
  expect(new Set(serverNames(nas)).size).toBe(2);
});

test.each([
  ["it is added on another server", "nas", "pi", 409],
  ["it adds the other server itself", "pi", "nas", 500],
])("a join that cannot be saved keeps the old list when %s", async (_when, to, name, status) => {
  const pi = await start("pi", "Old one");
  const nas = await start("nas", "Jellyfin");
  pi.database.exec(
    "CREATE TRIGGER full BEFORE INSERT ON documents BEGIN SELECT RAISE(FAIL, 'disk full'); END",
  );
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const response = await add(to, name, { mayReplace: { id: "pi", links: 1 } });
  expect(response.status).toBe(status);
  expect(linkNames(pi)).toEqual(["Old one"]);
  expect(serverNames(nas)).toEqual(["nas"]);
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

  expect((await add("nas", "pi", { mayReplace: { id: "pi", links: 4 } })).status).toBe(204);
  await settle();
  expect(serverNames(tower)).toEqual(["nas", "tower", "pi"]);
  expect(linkNames(pi)).toEqual(linkNames(nas));
});

test("a server added again stays, even when it reaches a server that has not heard of the join", async () => {
  const { nas, pi, tower } = await group();
  nas.library.servers.remove("pi");
  await settle();
  expect((await add("nas", "pi", { mayReplace: { id: "pi", links: 2 } })).status).toBe(204);

  off.add("nas");
  await pi.sync.syncNow();
  off.delete("nas");
  expect(serverNames(pi).sort()).toEqual(["nas", "pi", "tower"]);

  await settle();
  for (const machine of [nas, pi, tower]) {
    expect(serverNames(machine).sort()).toEqual(["nas", "pi", "tower"]);
  }
});

test("a server that left is not taken back by one that still has its removal", async () => {
  const { nas, pi, tower } = await group();
  nas.library.servers.remove("pi");
  await settle();
  expect(serverNames(pi)).toEqual(["pi"]);

  const left = JSON.stringify(pi.store.content());
  const refused = await tower.app.request("/sync/exchange", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tower.library.servers.self().key}`,
      "X-Start-Page-Server": "pi",
    },
    body: left,
  });
  expect(refused.status).toBe(410);
  await settle();
  for (const machine of [nas, tower]) expect(serverNames(machine)).toEqual(["nas", "tower"]);
  expect(serverNames(pi)).toEqual(["pi"]);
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

test("a join whose answer is lost is finished by asking again, without a second yes", async () => {
  const nas = await start("nas", "Jellyfin");
  const pi = await start("pi", "Old one");
  lost.add("/sync/join");
  expect((await add("nas", "pi", { mayReplace: { id: "pi", links: 1 } })).status).not.toBe(204);
  // pi has done its part, nas has not heard of it
  expect(serverNames(pi).sort()).toEqual(["nas", "pi"]);
  expect(serverNames(nas)).toEqual(["nas"]);

  expect((await add("nas", "pi")).status).toBe(204);
  await settle();
  for (const machine of [nas, pi]) {
    expect(serverNames(machine).sort()).toEqual(["nas", "pi"]);
    expect(linkNames(machine)).toEqual(["Jellyfin"]);
  }
});

test("a welcome whose answer is lost is finished by asking again, without a second yes", async () => {
  const nas = await start("nas", "Jellyfin");
  const tower = await start("tower");
  expect((await add("nas", "tower")).status).toBe(204);
  const pi = await start("pi", "Old one", "Old two");
  lost.add("/sync/welcome");
  expect((await add("pi", "nas", { mayReplace: { id: "pi", links: 2 } })).status).not.toBe(204);
  // the group has taken pi in, pi still has its own list
  expect(serverNames(nas).sort()).toEqual(["nas", "pi", "tower"]);
  expect(serverNames(pi)).toEqual(["pi"]);

  expect((await add("pi", "nas")).status).toBe(204);
  await settle();
  for (const machine of [nas, tower, pi]) {
    expect(serverNames(machine).sort()).toEqual(["nas", "pi", "tower"]);
    expect(linkNames(machine)).toEqual(["Jellyfin"]);
  }
});

test("adding a server that is already in the group changes nothing", async () => {
  const { nas, pi, tower } = await group();
  expect((await add("nas", "pi")).status).toBe(204);
  await settle();
  for (const machine of [nas, pi, tower]) {
    expect(serverNames(machine).sort()).toEqual(["nas", "pi", "tower"]);
    expect(linkNames(machine)).toEqual(["Jellyfin", "Immich"]);
  }
});
