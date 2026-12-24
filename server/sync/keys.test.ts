import { expect, test, vi } from "vitest";
import { createLibrary } from "../library.ts";
import { openLibrary } from "../storage/library-store.ts";
import { openSettings } from "../storage/settings.ts";
import { add, group, off, settle, start } from "./test-machines.ts";

type Machine = Awaited<ReturnType<typeof start>>;

const DAY = 24 * 60 * 60 * 1000;

/** Sends a valid exchange to `to`, with `key` in the header and `sender` as the caller. */
const sendTo = (to: Machine, key: string, sender: string) =>
  to.app.request("/sync/exchange", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "X-Start-Page-Server": sender },
    body: JSON.stringify(to.store.content()),
  });

/** Renews the key of `nas`. Right after, the others still have the old one, and it works. */
async function renewed(nas: Machine): Promise<string> {
  const old = nas.library.servers.self().key;
  await nas.send("POST", "/api/servers/key");
  expect((await sendTo(nas, old, "pi")).status).toBe(200);
  return old;
}

const keyOf = (machine: Machine, id: string) =>
  machine.library.servers.all().find((server) => server.id === id)?.key;

/** Two servers only: with a third one, news of the new keys could reach each by way of it. */
async function pair() {
  const nas = await start("nas");
  const pi = await start("pi");
  expect((await add("nas", "pi")).status).toBe(204);
  await settle();
  return { nas, pi };
}

test("two servers that renew while apart reach each other again once they are back", async () => {
  const { nas, pi } = await pair();
  await nas.send("POST", "/api/servers/key");
  await pi.send("POST", "/api/servers/key");
  await settle();
  expect(nas.sync.exchangeOf("pi")).toMatchObject({ problem: null });
  expect(pi.sync.exchangeOf("nas")).toMatchObject({ problem: null });
  expect(keyOf(nas, "pi")).toBe(pi.library.servers.self().key);
  expect(keyOf(pi, "nas")).toBe(nas.library.servers.self().key);
});

test("after a renewal, a key that was never valid is still refused", async () => {
  const { nas, pi } = await group();
  await nas.send("POST", "/api/servers/key");
  expect((await sendTo(nas, "guess", "pi")).status).toBe(401);
  expect((await sendTo(nas, pi.library.servers.self().key, "pi")).status).toBe(401);
});

test("the old key works until every other server has used the new one, then it is refused", async () => {
  const { nas } = await group();
  const old = await renewed(nas);
  await settle();
  expect((await sendTo(nas, old, "pi")).status).toBe(401);
  expect((await sendTo(nas, old, "tower")).status).toBe(401);
  expect((await sendTo(nas, nas.library.servers.self().key, "pi")).status).toBe(200);
});

test("a removed server does not have to use the new key before the old one is refused", async () => {
  const { nas } = await group();
  const old = await renewed(nas);
  nas.library.servers.remove("tower");
  off.add("tower");
  await settle();
  expect((await sendTo(nas, old, "pi")).status).toBe(401);
});

test("the old key stops working after 30 days, even if nobody has used the new one", async () => {
  const { nas } = await group();
  const old = await renewed(nas);
  vi.advanceTimersByTime(29 * DAY);
  expect((await sendTo(nas, old, "pi")).status).toBe(200);
  vi.advanceTimersByTime(2 * DAY);
  expect((await sendTo(nas, old, "pi")).status).toBe(401);
});

test("old keys survive a restart", async () => {
  const { nas } = await group();
  const old = await renewed(nas);
  const restarted = createLibrary(
    openLibrary(nas.database, "nas"),
    "nas",
    openSettings(nas.database),
  );
  expect(restarted.servers.hasKey(old)).toBe(true);
});
