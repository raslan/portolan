import type { Database } from "./database.ts";

/** Reads a setting that belongs to this machine only, saving `create()` the first time. */
export function settingOrCreate(database: Database, name: string, create: () => string): string {
  database
    .prepare("INSERT INTO settings (name, value) VALUES (?, ?) ON CONFLICT DO NOTHING")
    .run(name, create());
  const row = database.prepare("SELECT value FROM settings WHERE name = ?").get(name);
  return String(row?.["value"]);
}
