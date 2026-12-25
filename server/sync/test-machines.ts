import { afterEach, beforeEach, expect, vi } from "vitest";
import { linkCalled, testMachine } from "../testing.ts";

type Machine = ReturnType<typeof testMachine>;

/** Machines by host name. Requests between them stay in memory; one that is off does not answer. */
export const machines = new Map<string, Machine>();
export const off = new Set<string>();
/** What happens while the answer to a request is on its way, by the path of the request. */
export const meanwhile = new Map<string, () => void>();
/** Paths whose next answer is lost on the way back: the other machine does its part, the caller fails. */
export const lost = new Set<string>();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubGlobal("fetch", async (url: URL, init?: RequestInit) => {
    const machine = machines.get(url.hostname);
    if (!machine || off.has(url.hostname)) throw new TypeError("fetch failed");
    const response = await machine.app.request(url.href, init);
    meanwhile.get(url.pathname)?.();
    if (lost.delete(url.pathname)) throw new TypeError("fetch failed");
    return response;
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  machines.clear();
  off.clear();
  meanwhile.clear();
  lost.clear();
});

export async function start(name: string, ...links: string[]): Promise<Machine> {
  const machine = testMachine(name);
  machine.library.servers.rename(name, name);
  machines.set(name, machine);
  for (const link of links) machine.library.links.add(linkCalled(link));
  await machine.logIn();
  return machine;
}

/** Stops a machine and starts it again with what it had saved. */
export async function restart(name: string): Promise<Machine> {
  const machine = testMachine(name, machines.get(name)?.database);
  machines.set(name, machine);
  await machine.logIn();
  return machine;
}

export async function add(to: string, name: string, more: object = {}): Promise<Response> {
  const [there, other] = [machines.get(to), machines.get(name)];
  if (!there || !other) throw new Error("No such machine");
  return there.send("POST", "/api/servers", {
    address: `http://${name}`,
    key: other.library.servers.self().key,
    thisAddress: `http://${to}`,
    ...more,
  });
}

/** Lets every machine that is on exchange with all others, until news has gone all the way round. */
export async function settle(): Promise<void> {
  for (let round = 0; round < 3; round++) {
    for (const [name, machine] of machines) if (!off.has(name)) await machine.sync.syncNow();
    vi.advanceTimersByTime(1000);
  }
}

export const linkNames = (machine: Machine) =>
  machine.library.links.list().map((link) => link.name);
export const serverNames = (machine: Machine) => machine.library.servers.list().map((s) => s.name);
export const idOf = (machine: Machine, name: string) =>
  machine.library.links.list().find((link) => link.name === name)?.id ?? "";

export async function group() {
  const nas = await start("nas", "Jellyfin", "Immich");
  const pi = await start("pi");
  const tower = await start("tower");
  expect((await add("nas", "pi")).status).toBe(204);
  expect((await add("nas", "tower")).status).toBe(204);
  await settle();
  return { nas, pi, tower };
}
