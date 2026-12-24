import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createLibrary } from "../library.ts";
import { linkCalled } from "../testing.ts";
import { openDatabase } from "./database.ts";
import { openLibrary } from "./library-store.ts";
import { openSettings } from "./settings.ts";

const HOUR = 60 * 60 * 1000;
const names = (library: ReturnType<typeof createLibrary>) =>
  library.links.list().map((link) => link.name);
const libraryOn = (database: ReturnType<typeof openDatabase>, id: string) =>
  createLibrary(openLibrary(database, id), id, openSettings(database));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
});

test("links added while the clock was ahead survive a restart after the clock is corrected", () => {
  const database = openDatabase(":memory:");
  const real = Date.now();

  vi.setSystemTime(real + HOUR);
  const ahead = libraryOn(database, "home");
  for (const name of ["A", "B", "C"]) ahead.links.add(linkCalled(name));

  vi.setSystemTime(real);
  const corrected = libraryOn(database, "home");
  expect(names(corrected)).toEqual(["A", "B", "C"]);
  corrected.links.add(linkCalled("D"));

  const restarted = libraryOn(database, "home");
  expect(names(restarted)).toEqual(["A", "B", "C", "D"]);
});

test("links from a machine whose clock was ahead reach one on a true clock, and back", () => {
  const real = Date.now();

  vi.setSystemTime(real + HOUR);
  const aheadDatabase = openDatabase(":memory:");
  const aheadStore = openLibrary(aheadDatabase, "ahead");
  const aheadLibrary = createLibrary(aheadStore, "ahead", openSettings(aheadDatabase));
  for (const name of ["A", "B"]) aheadLibrary.links.add(linkCalled(name));

  vi.setSystemTime(real);
  const trueDatabase = openDatabase(":memory:");
  const trueStore = openLibrary(trueDatabase, "true");
  trueStore.merge(aheadStore.content());
  expect(trueStore.rows("links").map((link) => link.name)).toEqual(["A", "B"]);

  createLibrary(trueStore, "true", openSettings(trueDatabase)).links.add(linkCalled("C"));
  aheadStore.merge(trueStore.content());
  expect(aheadStore.rows("links").map((link) => link.name)).toEqual(["A", "B", "C"]);
});
