import { expect, test, vi } from "vitest";
import { serverSettings } from "../../shared/servers.ts";
import { linkCalled } from "../testing.ts";
import { group, idOf, linkNames, off, serverNames, settle, start } from "./test-machines.ts";

test("servers added on one machine all know each other and share the list", async () => {
  const { nas, pi, tower } = await group();
  for (const machine of [nas, pi, tower]) {
    expect(linkNames(machine)).toEqual(["Jellyfin", "Immich"]);
    expect(serverNames(machine)).toEqual(["nas", "pi", "tower"]);
  }
  off.add("nas");
  pi.library.links.add(linkCalled("Sonarr"));
  await settle();
  expect(linkNames(tower)).toEqual(["Jellyfin", "Immich", "Sonarr"]);
});

test("machines that were apart end up the same, and no link is lost", async () => {
  const { nas, pi, tower } = await group();
  nas.library.links.add(linkCalled("From nas"));
  pi.library.links.add(linkCalled("From pi"));
  tower.library.links.move(idOf(tower, "Immich"), { after: null, before: idOf(tower, "Jellyfin") });
  await settle();
  expect(linkNames(nas)).toHaveLength(4);
  expect(linkNames(nas)).toEqual(expect.arrayContaining(["From nas", "From pi"]));
  expect(linkNames(nas).slice(0, 2)).toEqual(["Immich", "Jellyfin"]);
  expect(linkNames(pi)).toEqual(linkNames(nas));
  expect(linkNames(tower)).toEqual(linkNames(nas));
});

test("the latest edit of a field wins, and edits of different fields both survive", async () => {
  const { nas, pi } = await group();
  const id = idOf(nas, "Jellyfin");
  const home = nas.library.scopes.add("Home");
  await settle();

  nas.library.links.change(id, linkCalled("Older name", { addresses: { [home]: "http://lan" } }));
  vi.advanceTimersByTime(1000);
  pi.library.links.change(id, linkCalled("Newer name", { url: "http://new" }));
  await settle();
  for (const machine of [nas, pi]) {
    expect(machine.library.links.list()[0]).toMatchObject({
      name: "Newer name",
      url: "http://new",
      addresses: { [home]: "http://lan" },
    });
  }
});

test("a deleted link stays deleted, even if a machine that was away edits it later", async () => {
  const { nas, pi, tower } = await group();
  const id = idOf(nas, "Jellyfin");
  nas.library.links.remove(id);
  vi.advanceTimersByTime(1000);
  pi.library.links.change(id, linkCalled("Edited too late"));
  await settle();
  for (const machine of [nas, pi, tower]) expect(linkNames(machine)).toEqual(["Immich"]);
});

test("sync needs the key, and a sender that is in the list", async () => {
  const { nas, pi } = await group();
  await start("stranger", "Not yours");
  const exchange = (key: string, sender: string) =>
    nas.app.request("/sync/exchange", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "X-Start-Page-Server": sender },
      body: JSON.stringify([
        [{}, "", 0],
        [{}, "", 0],
      ]),
    });
  const { key } = nas.library.servers.self();
  expect((await exchange(key, "pi")).status).toBe(200);
  expect((await exchange("guess", "pi")).status).toBe(401);
  expect((await exchange("", "pi")).status).toBe(401);
  expect((await exchange(pi.library.servers.self().key, "pi")).status).toBe(401);
  expect((await exchange(key, "stranger")).status).toBe(401);
  for (const path of ["/sync/introduction", "/sync/join", "/sync/welcome"]) {
    const method = path.endsWith("introduction") ? "GET" : "POST";
    expect((await nas.app.request(path, { method })).status, path).toBe(401);
  }
});

test("a new key reaches the others, and the old one stops working", async () => {
  const { nas, pi } = await group();
  const old = nas.library.servers.self().key;
  await nas.send("POST", "/api/servers/key");
  await settle();
  expect(nas.library.servers.hasKey(old)).toBe(false);
  pi.library.links.add(linkCalled("Still in sync"));
  await pi.sync.syncNow();
  expect(linkNames(nas)).toContain("Still in sync");
});

test("an uploaded icon follows its link to the other machines", async () => {
  const { nas, tower } = await group();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>`;
  const upload = await nas.send("POST", "/api/icons", new Uint8Array(Buffer.from(svg)));
  const { icon } = (await upload.json()) as { icon: string };
  nas.library.links.add(linkCalled("Mine", { icon }));
  await settle();
  const served = await tower.send("GET", `/icons/${icon}`);
  expect(await served.text()).toBe(svg);
});

test("theme and font stay on their own machine", async () => {
  const { nas, pi } = await group();
  await nas.send("PUT", "/api/appearance", { theme: "nord", font: "inter" });
  await settle();
  expect(await (await nas.send("GET", "/")).text()).toContain('data-theme="nord"');
  expect(await (await pi.send("GET", "/")).text()).toContain('data-theme="nightfall"');
});

test("keys stay out of the browser, except this server's own in the owner's settings", async () => {
  const { nas, pi, tower } = await group();
  const keys = [nas, pi, tower].map((machine) => machine.library.servers.self().key);
  const page = await (await nas.send("GET", "/api/page")).text();
  for (const key of keys) expect(page).not.toContain(key);

  const settings = await (await nas.send("GET", "/api/servers")).text();
  expect(serverSettings.parse(JSON.parse(settings)).key).toBe(keys[0]);
  for (const key of keys.slice(1)) expect(settings).not.toContain(key);
  expect((await nas.app.request("/api/servers")).status).toBe(401);
});

test("a server that is off is reported, and catches up once it is back", async () => {
  const { nas, tower } = await group();
  off.add("tower");
  nas.library.links.add(linkCalled("While you were out"));
  await settle();
  expect(nas.sync.exchangeOf("tower")?.problem).toBe("Nothing answers at http://tower.");
  off.delete("tower");
  await tower.sync.syncNow();
  expect(linkNames(tower)).toContain("While you were out");
  await settle();
  expect(nas.sync.exchangeOf("tower")?.problem).toBeNull();
});
