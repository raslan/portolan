import type { Database } from "./database.ts";

type Setting =
  | "machine-id"
  | "session-secret"
  /** Salted and stretched, see login.ts. Missing until the owner sets one. */
  | "password"
  | "theme"
  | "font"
  /** Only on a server that has not started since backgrounds are shared, see background.ts. */
  | "background"
  /** Keys this machine renewed, still accepted for a while. Secret. JSON, see servers.ts. */
  | "retired-keys"
  /** Joins this machine started and has not seen end. JSON, see sync/pending-joins.ts. */
  | "pending-joins";

/** What belongs to this machine only and never syncs. */
export interface Settings {
  get(name: Setting): string | undefined;
  set(name: Setting, value: string): void;
  remove(name: Setting): void;
  /** Reads a setting, saving `create()` the first time. */
  getOrCreate(name: Setting, create: () => string): string;
}

export function openSettings(database: Database): Settings {
  function get(name: Setting): string | undefined {
    const row = database.prepare("SELECT value FROM settings WHERE name = ?").get(name);
    return row && String(row["value"]);
  }
  function set(name: Setting, value: string): void {
    database.prepare("INSERT OR REPLACE INTO settings VALUES (?, ?)").run(name, value);
  }
  return {
    get,
    set,
    remove(name) {
      database.prepare("DELETE FROM settings WHERE name = ?").run(name);
    },
    getOrCreate(name, create) {
      const saved = get(name);
      if (saved !== undefined) return saved;
      const created = create();
      set(name, created);
      return created;
    },
  };
}
