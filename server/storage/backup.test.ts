import { copyFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { linkCalled, PASSWORD, testMachine } from "../testing.ts";
import {
  group,
  linkNames,
  machines,
  off,
  serverNames,
  settle,
  start,
} from "../sync/test-machines.ts";
import { makeBackup, restoreBackup } from "./backup.ts";
import { openDatabase } from "./database.ts";

type Machine = ReturnType<typeof testMachine>;

let folder = "";
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "portolan-test-"));
});
afterEach(() => {
  rmSync(folder, { recursive: true });
});

function backupOf(machine: Machine): string {
  const file = join(folder, "backup.db");
  writeFileSync(file, makeBackup(machine.database));
  return file;
}

/** Stops a machine, restores the backup there and starts it again. */
async function restoreOn(name: string, backup: string): Promise<Machine> {
  const path = join(folder, `${name}.db`);
  const old = machines.get(name);
  if (!old) throw new Error("No such machine");
  old.database.prepare("VACUUM INTO ?").run(path);
  copyFileSync(backup, `${path}-restoring`);
  expect(restoreBackup(`${path}-restoring`, path)).toBe("put-back");
  const machine = testMachine(name, openDatabase(path));
  machines.set(name, machine);
  await machine.logIn();
  return machine;
}

const idOf = (machine: Machine, name: string) =>
  machine.library.links.list().find((link) => link.name === name)?.id ?? "";

test("a restore brings deleted and changed links back on every server, and keeps newer ones", async () => {
  const { nas, pi, tower } = await group();
  const backup = backupOf(nas);
  pi.library.links.remove(idOf(pi, "Jellyfin"));
  pi.library.links.change(idOf(pi, "Immich"), { name: "Photos" });
  pi.library.links.add(linkCalled("Added since"));
  await settle();
  expect(linkNames(tower)).toEqual(["Photos", "Added since"]);

  const restored = await restoreOn("nas", backup);
  await settle();
  for (const machine of [restored, pi, tower]) {
    expect(linkNames(machine).sort()).toEqual(["Added since", "Immich", "Jellyfin"]);
    expect(serverNames(machine).sort()).toEqual(["nas", "pi", "tower"]);
  }
});

test("a restore also wins over a deletion this server had not heard of", async () => {
  const { nas, pi } = await group();
  const backup = backupOf(nas);
  off.add("nas");
  pi.library.links.remove(idOf(pi, "Jellyfin"));
  await settle();

  const restored = await restoreOn("nas", backup);
  off.delete("nas");
  await settle();
  expect(linkNames(restored)).toEqual(["Jellyfin", "Immich"]);
  expect(linkNames(pi)).toEqual(["Jellyfin", "Immich"]);
});

test("a restore leaves servers, keys and the password as they are now", async () => {
  const { nas, pi } = await group();
  const backup = backupOf(nas);
  nas.library.servers.remove("tower");
  pi.library.servers.renewKey();
  await nas.send("PUT", "/api/password", { current: PASSWORD, password: "battery staple" });
  await settle();
  const key = pi.library.servers.self().key;

  const restored = await restoreOn("nas", backup);
  await settle();
  expect(serverNames(restored)).toEqual(["nas", "pi"]);
  expect(restored.library.servers.others()).toMatchObject([{ id: "pi", key }]);
  expect((await restored.logIn(PASSWORD)).status).toBe(401);
  expect((await restored.logIn("battery staple")).status).toBe(204);
});

test("uploaded icons and the background come back with their links", async () => {
  const nas = await start("nas");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>`;
  const upload = await nas.send("POST", "/api/icons", new Uint8Array(Buffer.from(svg)));
  const { icon } = (await upload.json()) as { icon: string };
  nas.library.links.add(linkCalled("Mine", { icon }));
  await nas.send("POST", "/api/appearance/background", new Uint8Array(Buffer.from(svg)));
  const background = nas.background.path();
  const backup = backupOf(nas);
  nas.library.links.remove(idOf(nas, "Mine"));
  nas.images.remove(icon.slice("uploads/".length));
  await nas.send("DELETE", "/api/appearance/background");

  const restored = await restoreOn("nas", backup);
  expect(await (await restored.send("GET", `/icons/${icon}`)).text()).toBe(svg);
  expect(restored.background.path()).toBe(background);
});

test("a new machine becomes the one from the backup, also after its first start", async () => {
  const nas = await start("nas", "Jellyfin");
  for (const isStarted of [false, true]) {
    const path = join(folder, `new-${String(isStarted)}.db`);
    if (isStarted) {
      const fresh = openDatabase(path);
      const machine = testMachine("fresh", fresh);
      machine.settings.remove("password");
      fresh.close();
    }
    expect(restoreBackup(backupOf(nas), path)).toBe("replaced");
    const machine = testMachine("nas", openDatabase(path));
    expect(linkNames(machine)).toEqual(["Jellyfin"]);
    expect((await machine.logIn()).status).toBe(204);
  }
});

test("a file that is no backup, or a server that still runs, changes nothing", async () => {
  const nas = await start("nas", "Jellyfin");
  const path = join(folder, "here.db");
  nas.database.prepare("VACUUM INTO ?").run(path);
  const running = openDatabase(path);
  const backup = backupOf(nas);
  expect(() => restoreBackup(backup, path)).toThrow("still running");
  running.close();

  const whole = makeBackup(nas.database);
  const other = join(folder, "other.db");
  for (const content of [whole.slice(0, whole.length / 2), Buffer.from("hello"), Buffer.from("")]) {
    writeFileSync(other, content);
    expect(() => restoreBackup(other, path)).toThrow(/not a backup|damaged/);
  }
  const machine = testMachine("nas", openDatabase(path));
  expect(linkNames(machine)).toEqual(["Jellyfin"]);
  expect(existsSync(backup)).toBe(true);
});

test("a damaged database is not taken for a running server, and can be moved away", async () => {
  const nas = await start("nas", "Jellyfin");
  const path = join(folder, "here.db");
  const whole = makeBackup(nas.database);
  writeFileSync(path, whole.slice(0, whole.length / 2));
  const backup = backupOf(nas);
  expect(() => restoreBackup(backup, path)).toThrow("damaged");

  const odd = openDatabase(join(folder, "odd.db"));
  odd.exec("INSERT INTO documents VALUES ('library', '{}')");
  odd.close();
  expect(() => restoreBackup(backup, join(folder, "odd.db"))).toThrow("damaged");

  rmSync(path);
  writeFileSync(`${path}-wal`, "left behind");
  expect(restoreBackup(backup, path)).toBe("replaced");
  expect(existsSync(`${path}-wal`)).toBe(false);
});
