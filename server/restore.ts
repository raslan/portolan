import { createWriteStream, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { DATABASE_FILE, startupConfig } from "./config.ts";
import { CannotRestore, restoreBackup } from "./storage/backup.ts";

const DONE = {
  replaced: "Restored. This server is now the one from the backup, with its password and keys.",
  "put-back":
    "Restored. What the backup has is back. The other servers get it when this one starts.",
};

// Run by the owner on the machine itself, while the server is stopped. The README has the command.
async function restore(folder: string): Promise<void> {
  mkdirSync(folder, { recursive: true });
  const backup = join(folder, "restoring.db");
  try {
    await pipeline(process.stdin, createWriteStream(backup));
    console.log(DONE[restoreBackup(backup, join(folder, DATABASE_FILE))]);
  } catch (error) {
    if (!(error instanceof CannotRestore)) throw error;
    console.error(`${error.message} Nothing was changed.`);
    process.exitCode = 1;
  } finally {
    for (const ending of ["", "-wal", "-shm"]) rmSync(backup + ending, { force: true });
  }
}

const config = startupConfig();
if (config && process.stdin.isTTY) {
  console.error("Give it a backup: add < portolan-backup.db to the command.");
  process.exitCode = 1;
} else if (config) {
  await restore(config.DATA_FOLDER);
}
