import { expect, test, vi } from "vitest";
import { failure, type Server } from "../../shared/library.ts";
import { linkCalled } from "../testing.ts";
import {
  add,
  group,
  linkNames,
  lost,
  meanwhile,
  off,
  restart,
  serverNames,
  settle,
  start,
} from "./test-machines.ts";

const addresses = (machine: { library: { servers: { all(): Server[] } } }) =>
  Object.fromEntries(machine.library.servers.all().map(({ id, address }) => [id, address]));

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

test("an unfinished join does not merge two groups after the server joined another one", async () => {
  const nas = await start("nas", "Jellyfin");
  await start("pi");
  await start("tower", "Its own");
  lost.add("/sync/join");
  await add("nas", "pi");
  expect((await add("tower", "nas", { mayReplace: { id: "nas", links: 1 } })).status).toBe(204);

  const refused = await add("nas", "pi");
  expect(failure.parse(await refused.json()).message).toContain("already together");
  expect(serverNames(nas).sort()).toEqual(["nas", "tower"]);
});

test("a join whose answer is lost is finished after a restart, and never turned around", async () => {
  await start("nas", "Jellyfin");
  const pi = await start("pi", "Old one");
  lost.add("/sync/join");
  await add("nas", "pi", { mayReplace: { id: "pi", links: 1 } });
  const nas = await restart("nas");
  nas.library.links.add(linkCalled("Added since"));

  expect((await add("nas", "pi")).status).toBe(204);
  await settle();
  for (const machine of [nas, pi]) {
    expect(linkNames(machine)).toEqual(["Jellyfin", "Added since"]);
    expect(addresses(machine)).toEqual({ nas: "http://nas", pi: "http://pi" });
  }
});

test("a welcome whose answer is lost is finished after a restart", async () => {
  const nas = await start("nas", "Jellyfin");
  await start("pi", "Old one");
  lost.add("/sync/welcome");
  await add("pi", "nas", { mayReplace: { id: "pi", links: 1 } });
  const pi = await restart("pi");

  expect((await add("pi", "nas")).status).toBe(204);
  await settle();
  for (const machine of [nas, pi]) {
    expect(linkNames(machine)).toEqual(["Jellyfin"]);
    expect(addresses(machine)).toEqual({ nas: "http://nas", pi: "http://pi" });
  }
});

test("an old yes to losing links is asked again, for the same server", async () => {
  await start("nas", "Jellyfin");
  await start("pi", "Old one");
  lost.add("/sync/welcome");
  await add("pi", "nas", { mayReplace: { id: "pi", links: 1 } });
  vi.advanceTimersByTime(2 * 60 * 60 * 1000);
  const pi = await restart("pi");

  const asked = await add("pi", "nas");
  expect(failure.parse(await asked.json()).replaces).toMatchObject({ id: "pi", links: 1 });
  expect(linkNames(pi)).toEqual(["Old one"]);
});

test("a join that never arrived is asked again", async () => {
  await start("nas", "Jellyfin");
  const pi = await start("pi", "Old one");
  meanwhile.set("/sync/introduction", () => off.add("pi"));
  await add("nas", "pi", { mayReplace: { id: "pi", links: 1 } });
  meanwhile.clear();
  off.clear();

  const asked = await add("nas", "pi");
  expect(failure.parse(await asked.json()).replaces).toMatchObject({ id: "pi", links: 1 });
  expect(linkNames(pi)).toEqual(["Old one"]);
});

test("a server whose own address was lost gets it back when it is added again", async () => {
  const { nas, pi } = await group();
  nas.store.save([{ table: "servers", id: "nas", cells: { address: "" } }]);
  await settle();
  expect(addresses(pi)).toMatchObject({ nas: "" });
  nas.library.servers.leave(nas.library.servers.self());

  await add("nas", "pi", { mayReplace: { id: "nas", links: 2 } });
  await settle();
  expect(addresses(nas)).toMatchObject({ nas: "http://nas" });
  expect(addresses(pi)).toMatchObject({ nas: "http://nas" });
});

test("a retry that is refused does not turn the join around", async () => {
  const nas = await start("nas", "Jellyfin");
  await start("pi", "Old one");
  lost.add("/sync/join");
  await add("nas", "pi", { mayReplace: { id: "pi", links: 1 } });
  const typo = await add("nas", "pi", { thisAddress: "http://nowhere" });
  expect(failure.parse(await typo.json()).message).toContain("can't reach nas");

  expect((await add("nas", "pi")).status).toBe(204);
  expect(linkNames(nas)).toEqual(["Jellyfin"]);
  expect(serverNames(nas).sort()).toEqual(["nas", "pi"]);
});

test.each([["nas alone"], ["nas in a group"]])(
  "a join whose answer is lost can be finished from the other server, with %s",
  async (kind) => {
    const nas = await start("nas", "Jellyfin");
    const inGroup = kind === "nas in a group";
    if (inGroup) {
      await start("tower");
      await add("nas", "tower");
    }
    const pi = await start("pi", "Old one");
    lost.add("/sync/join");
    await add("nas", "pi", { mayReplace: { id: "pi", links: 1 } });
    nas.library.links.add(linkCalled("Added since"));

    expect((await add("pi", "nas")).status).toBe(204);
    await settle();
    for (const machine of [nas, pi]) {
      expect(linkNames(machine)).toEqual(["Jellyfin", "Added since"]);
      expect(serverNames(machine).sort()).toEqual(inGroup ? ["nas", "pi", "tower"] : ["nas", "pi"]);
    }
  },
);

test("an unfinished join is forgotten by a server that is removed from its group", async () => {
  const nas = await start("nas", "Jellyfin");
  const tower = await start("tower");
  await add("nas", "tower");
  await start("pi");
  lost.add("/sync/join");
  await add("nas", "pi");
  tower.library.servers.remove("nas");
  await settle();
  expect(serverNames(nas)).toEqual(["nas"]);

  const asked = await add("nas", "pi");
  expect(failure.parse(await asked.json()).replaces).toMatchObject({ id: "nas", links: 1 });
  expect(linkNames(nas)).toEqual(["Jellyfin"]);
});

test("a key renewed before the retry stays the one that works", async () => {
  const nas = await start("nas", "Jellyfin");
  const pi = await start("pi");
  lost.add("/sync/welcome");
  await add("pi", "nas");
  pi.library.servers.renewKey();
  const { key } = pi.library.servers.self();

  expect((await add("pi", "nas")).status).toBe(204);
  expect(pi.library.servers.self().key).toBe(key);
  expect(nas.library.servers.others()).toMatchObject([{ id: "pi", key }]);
});
