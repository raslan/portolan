import { expect, test } from "vitest";
import { createServers } from "./servers.ts";
import { openDatabase } from "./storage/database.ts";
import { openLibrary } from "./storage/library-store.ts";
import { openSettings } from "./storage/settings.ts";

test("a server that has no key yet gets one, and an empty key never fits", () => {
  const database = openDatabase(":memory:");
  const store = openLibrary(database, "nas");
  store.save([{ table: "servers", id: "nas", cells: { name: "NAS", order: "a0" } }]);
  const servers = createServers(store, "nas", openSettings(database));
  expect(servers.self().name).toBe("NAS");
  expect(servers.self().key).toHaveLength(48);
  expect(servers.hasKey(servers.self().key)).toBe(true);

  store.save([{ table: "servers", id: "nas", cells: { key: "" } }]);
  expect(servers.hasKey("")).toBe(false);
});
