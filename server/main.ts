import { randomBytes, randomUUID } from "node:crypto";
import { join } from "node:path";
import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { type Config, readConfig } from "./config.ts";
import { openIconLibrary } from "./icon-library.ts";
import { createLibrary } from "./library.ts";
import { createLogin } from "./login.ts";
import { openDatabase } from "./storage/database.ts";
import { openImages } from "./storage/image-store.ts";
import { openLibrary } from "./storage/library-store.ts";
import { settingOrCreate } from "./storage/settings.ts";
import { createUploads } from "./uploads.ts";

function start({ ADMIN_PASSWORD, DATA_FOLDER, PORT }: Config): void {
  const database = openDatabase(join(DATA_FOLDER, "start-page.db"));
  const machineId = settingOrCreate(database, "machine-id", randomUUID);
  const secret = settingOrCreate(database, "session-secret", () => randomBytes(32).toString("hex"));

  const app = createApp({
    library: createLibrary(openLibrary(database, machineId), machineId),
    login: createLogin(ADMIN_PASSWORD, secret),
    icons: openIconLibrary(),
    uploads: createUploads(openImages(database)),
  });
  const server = serve({ fetch: app.fetch, port: PORT }, () => {
    console.log(`Start page is running on port ${PORT}`);
  });

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      server.close(() => {
        database.close();
      });
    });
  }
}

const { config, problems } = readConfig(process.env);
if (config) {
  start(config);
} else {
  for (const problem of problems) console.error(problem);
  process.exitCode = 1;
}
