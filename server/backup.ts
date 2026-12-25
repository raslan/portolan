import { join } from "node:path";
import { DATABASE_FILE, startupConfig } from "./config.ts";
import { makeBackup } from "./storage/backup.ts";
import { openDatabase } from "./storage/database.ts";

// Run by the owner on the machine itself, also while the server runs. The README has the command.
const config = startupConfig();
if (config && process.stdout.isTTY) {
  console.error("Send the backup to a file: add > portolan-backup.db to the command.");
  process.exitCode = 1;
} else if (config) {
  const database = openDatabase(join(config.DATA_FOLDER, DATABASE_FILE));
  process.stdout.write(makeBackup(database));
  database.close();
}
