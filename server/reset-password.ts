import { join } from "node:path";
import { DATABASE_FILE, startupConfig } from "./config.ts";
import { openDatabase } from "./storage/database.ts";
import { openSettings } from "./storage/settings.ts";

// Run by the owner on the machine itself, also while the server runs. The README has the command.
const config = startupConfig();
if (config) {
  const database = openDatabase(join(config.DATA_FOLDER, DATABASE_FILE));
  openSettings(database).remove("password");
  database.close();
  console.log("The password is gone and everyone is logged out. The links are untouched.");
  console.log("Open the page to set a new one. The code it asks for is then in the server's log.");
}
