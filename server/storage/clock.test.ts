import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createLibrary } from "../library.ts";
import { linkCalled } from "../testing.ts";
import { openDatabase } from "./database.ts";
import { openLibrary } from "./library-store.ts";

const HOUR = 60 * 60 * 1000;
const names = (library: ReturnType<typeof createLibrary>) =>
  library.links.list().map((link) => link.name);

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
  const ahead = createLibrary(openLibrary(database, "home"), "home");
  for (const name of ["A", "B", "C"]) ahead.links.add(linkCalled(name));

  vi.setSystemTime(real);
  const corrected = createLibrary(openLibrary(database, "home"), "home");
  expect(names(corrected)).toEqual(["A", "B", "C"]);
  corrected.links.add(linkCalled("D"));

  const restarted = createLibrary(openLibrary(database, "home"), "home");
  expect(names(restarted)).toEqual(["A", "B", "C", "D"]);
});

test("links from a machine whose clock was ahead reach one on a true clock, and back", () => {
  const real = Date.now();

  vi.setSystemTime(real + HOUR);
  const aheadStore = openLibrary(openDatabase(":memory:"), "ahead");
  for (const name of ["A", "B"]) createLibrary(aheadStore, "ahead").links.add(linkCalled(name));

  vi.setSystemTime(real);
  const trueStore = openLibrary(openDatabase(":memory:"), "true");
  trueStore.merge(aheadStore.content());
  expect(trueStore.rows("links").map((link) => link.name)).toEqual(["A", "B"]);

  createLibrary(trueStore, "true").links.add(linkCalled("C"));
  aheadStore.merge(trueStore.content());
  expect(aheadStore.rows("links").map((link) => link.name)).toEqual(["A", "B", "C"]);
});
