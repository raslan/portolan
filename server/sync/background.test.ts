import sharp from "sharp";
import { expect, test } from "vitest";
import { savedBackground } from "../../shared/appearance.ts";
import { createBackground } from "../background.ts";
import type { testMachine } from "../testing.ts";
import { add, group, off, restart, settle, start } from "./test-machines.ts";

type Machine = ReturnType<typeof testMachine>;

const picture = async (colour: string) =>
  new Uint8Array(
    await sharp({ create: { width: 9, height: 9, channels: 3, background: colour } })
      .png()
      .toBuffer(),
  );

async function upload(machine: Machine, colour: string): Promise<string> {
  const response = await machine.send("POST", "/api/appearance/background", await picture(colour));
  return savedBackground.parse(await response.json()).background ?? "";
}

/** What the page shows, and whether the picture is really there. */
async function shown(machine: Machine): Promise<string | null> {
  const html = await (await machine.send("GET", "/")).text();
  const path = /--page-image: url\((.*?)\)/.exec(html)?.[1];
  if (path === undefined) return null;
  expect((await machine.send("GET", path)).status).toBe(200);
  return path;
}

const kept = ({ images }: Machine) => images.names();

test("a background reaches every server, also one that was off, and the old one is gone", async () => {
  const { nas, pi, tower } = await group();
  await upload(nas, "teal");
  await settle();
  off.add("tower");
  const red = await upload(pi, "red");
  await settle();
  off.delete("tower");
  await settle();
  for (const machine of [nas, pi, tower]) {
    expect(await shown(machine)).toBe(red);
    expect(kept(machine)).toHaveLength(1);
  }

  await tower.send("DELETE", "/api/appearance/background");
  await settle();
  for (const machine of [nas, pi, tower]) {
    expect(await shown(machine)).toBeNull();
    expect(kept(machine)).toEqual([]);
  }
});

test("a server that has not received the picture yet shows none, and gets it from another one", async () => {
  const { nas, pi, tower } = await group();
  const teal = await upload(nas, "teal");
  tower.store.merge(nas.store.content());
  expect(await shown(tower)).toBeNull();
  await pi.sync.syncNow();
  off.add("nas");
  await tower.sync.syncNow();
  expect(await shown(tower)).toBe(teal);
});

test("a server that joins takes over the group's background, and keeps it when removed", async () => {
  const nas = await start("nas", "Jellyfin");
  const teal = await upload(nas, "teal");
  const pi = await start("pi");
  await upload(pi, "red");
  expect((await add("nas", "pi")).status).toBe(204);
  await settle();
  expect([await shown(nas), await shown(pi)]).toEqual([teal, teal]);

  nas.library.servers.remove("pi");
  await settle();
  await upload(nas, "blue");
  await settle();
  expect(await shown(pi)).toBe(teal);
});

test("after an update, the server that is updated last decides on the background", async () => {
  const { nas, pi } = await group();
  /** Puts a machine back to how it kept its background before they were shared. */
  const asBefore = async (machine: Machine, colour: string) => {
    const name = (await upload(machine, colour)).slice("/backgrounds/".length);
    const image = machine.images.read(name);
    await machine.send("DELETE", "/api/appearance/background");
    if (image) machine.images.save(image);
    machine.settings.set("background", name);
    return `/backgrounds/${name}`;
  };
  const teal = await asBefore(nas, "teal");
  const newNas = await restart("nas");
  await settle();
  expect(await shown(newNas)).toBe(teal);
  const red = await asBefore(pi, "red");
  const newPi = await restart("pi");
  await settle();
  expect([await shown(newNas), await shown(newPi)]).toEqual([red, red]);
  expect(newPi.settings.get("background")).toBeUndefined();

  const third = await upload(newNas, "blue");
  await settle();
  createBackground(newPi.store, newPi.settings, newPi.images);
  await settle();
  expect(await shown(newPi)).toBe(third);
});

test("a name that is not a background's does not reach the page", async () => {
  const { nas, pi } = await group();
  const value = `background-${"a".repeat(64)}.webp"><script>alert(1)</script>`;
  nas.store.save([{ table: "choices", id: "background", cells: { value } }]);
  nas.images.save({ name: value, content: new Uint8Array([1]) });
  await settle();
  for (const machine of [nas, pi]) {
    expect(await (await machine.send("GET", "/")).text()).not.toContain("<script>alert");
  }
});

test("a picture that is not what its name says is not kept", async () => {
  const { nas, pi } = await group();
  const name = (await upload(nas, "teal")).slice("/backgrounds/".length);
  nas.images.save({ name, content: new Uint8Array([1, 2, 3]) });
  await settle();
  expect(pi.images.has(name)).toBe(false);
});
