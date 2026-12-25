import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { syncedTables } from "../../shared/library.ts";
import { type Database, openDatabase } from "./database.ts";
import { openImages } from "./image-store.ts";
import { type Change, openLibrary } from "./library-store.ts";
import { openSettings } from "./settings.ts";

const SQLITE_BUSY = 5;

/** A backup cannot be restored. The message is for the owner. */
export class CannotRestore extends Error {}

/** Everything on this machine, as the bytes of a database file. Works while the server runs. */
export function makeBackup(database: Database): Uint8Array {
  const folder = mkdtempSync(join(tmpdir(), "portolan-backup-"));
  try {
    const file = join(folder, "backup.db");
    database.prepare("VACUUM INTO ?").run(file);
    return readFileSync(file);
  } finally {
    rmSync(folder, { recursive: true });
  }
}

/**
 * Restores the backup in the file `backup` to the database at `path`, and says how. The backup is
 * used up. It must be in the same folder, so that taking its place is one step.
 *
 * `replaced`: nothing was set up here, so this machine is now the one from the backup.
 * `put-back`: what the backup has is back, as changes made now, so that it also wins on the other
 * servers. What was added since stays, and so does all that belongs to this machine alone.
 */
export function restoreBackup(backup: string, path: string): "replaced" | "put-back" {
  requireBackup(backup);
  if (existsSync(path)) requireUsable(path);
  if (!existsSync(path) || isUntouched(path)) {
    // Left behind if the database was moved away. SQLite would mix them into the restored one.
    for (const ending of ["-wal", "-shm"]) rmSync(path + ending, { force: true });
    renameSync(backup, path);
    return "replaced";
  }
  const [from, to] = [openDatabase(backup), openDatabase(path)];
  try {
    putBack(from, to);
  } finally {
    from.close();
    to.close();
  }
  return "put-back";
}

function putBack(from: Database, to: Database): void {
  const [pictures, kept] = [openImages(from), openImages(to)];
  for (const name of pictures.names()) {
    const image = pictures.read(name);
    if (image && !kept.has(name)) kept.save(image);
  }
  libraryIn(to).putBack(sharedRows(from));
}

function libraryIn(database: Database) {
  return openLibrary(database, openSettings(database).get("machine-id") ?? "");
}

/** All that is not deleted, except the servers: their addresses and keys can be newer by now. */
function sharedRows(database: Database): Change[] {
  const library = libraryIn(database);
  const tables = Object.keys(syncedTables) as (keyof typeof syncedTables)[];
  return tables
    .filter((table) => table !== "servers")
    .flatMap((table) =>
      library
        .rows(table)
        .map(({ id, ...cells }) => ({ table, id, cells: { ...cells, deleted: false } })),
    );
}

/** Whether nobody has set up this machine: no password, nothing in its list, and no other servers. */
function isUntouched(path: string): boolean {
  const database = openDatabase(path);
  try {
    const isAlone = libraryIn(database).rows("servers").length <= 1;
    const hasPassword = openSettings(database).get("password") !== undefined;
    return isAlone && !hasPassword && sharedRows(database).length === 0;
  } finally {
    database.close();
  }
}

/** Throws unless the file is a whole and undamaged backup. */
function requireBackup(path: string): void {
  let database: Database | undefined;
  try {
    database = new DatabaseSync(path, { readOnly: true });
    const [check] = database.prepare("PRAGMA integrity_check").all();
    if (check?.["integrity_check"] !== "ok") throw new CannotRestore("This backup is damaged.");
    if (openSettings(database).get("machine-id") === undefined) {
      throw new CannotRestore("This file is not a backup of Portolan.");
    }
    sharedRows(database);
  } catch (cause) {
    if (cause instanceof CannotRestore) throw cause;
    throw new CannotRestore("This file is not a backup of Portolan, or it is damaged.", { cause });
  } finally {
    database?.close();
  }
}

/** Throws if the database is damaged, or while the server runs, which would overwrite the change. */
function requireUsable(path: string): void {
  const database = new DatabaseSync(path);
  try {
    // SQLite allows leaving WAL mode only to the last connection. Opening it again turns it on.
    database.exec("PRAGMA journal_mode = DELETE");
    sharedRows(database);
  } catch (cause) {
    const isBusy = cause instanceof Error && "errcode" in cause && cause.errcode === SQLITE_BUSY;
    const message = isBusy
      ? "The server is still running. Stop it first."
      : "The data on this server is damaged. Move it away first, as the README says.";
    throw new CannotRestore(message, { cause });
  } finally {
    database.close();
  }
}
