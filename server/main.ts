import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Server } from "node:http";
import { join } from "node:path";
import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { createAppearance } from "./appearance.ts";
import { createBackground } from "./background.ts";
import { type Config, DATABASE_FILE, startupConfig } from "./config.ts";
import { openIconLibrary } from "./icon-library.ts";
import { createLibrary } from "./library.ts";
import { createLogin } from "./login.ts";
import { BUILT_PAGE } from "./routes/files.ts";
import { stopServer } from "./shutdown.ts";
import { openDatabase } from "./storage/database.ts";
import { openImages } from "./storage/image-store.ts";
import { openLibrary } from "./storage/library-store.ts";
import { openSettings } from "./storage/settings.ts";
import { createJoining } from "./sync/joining.ts";
import { createSync, keepSyncing } from "./sync/sync.ts";
import { createUploads, tidyUploads } from "./uploads.ts";

function start({ DATA_FOLDER, PORT }: Config): void {
  const database = openDatabase(join(DATA_FOLDER, DATABASE_FILE));
  const settings = openSettings(database);
  const images = openImages(database);
  const machineId = settings.getOrCreate("machine-id", randomUUID);
  const secret = settings.getOrCreate("session-secret", () => randomBytes(32).toString("hex"));

  const store = openLibrary(database, machineId);
  const library = createLibrary(store, machineId, settings);
  const uploads = createUploads(images);
  const tidy = tidyUploads(images, library);
  tidy.sweep();
  store.onChange(tidy.changed);
  const background = createBackground(store, settings, images);
  const sync = createSync(store, library, uploads, background);
  const login = createLogin(settings, secret, (code) => {
    console.log(`No password is set yet. Open the page and set one with this code: ${code}`);
  });
  const app = createApp({
    library,
    login,
    icons: openIconLibrary(),
    uploads,
    appearance: createAppearance(settings, background),
    joining: createJoining(store, library, settings),
    sync,
    html: readFileSync(join(BUILT_PAGE, "index.html"), "utf8"),
  });
  // serve() uses node:http unless told otherwise, so the cast only narrows its union type.
  const server = serve({ fetch: app.fetch, port: PORT }, () => {
    console.log(`Start page is running on port ${PORT}`);
    login.needsPassword();
  }) as Server;
  const stopSync = keepSyncing(store, sync);

  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    stopSync();
    stopServer(
      server,
      () => {
        database.close();
      },
      (code) => {
        process.exit(code);
      },
    );
  };
  for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, stop);
}

const config = startupConfig();
if (config) start(config);
