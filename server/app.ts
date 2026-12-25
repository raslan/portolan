import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { NAMED_LISTS } from "../shared/library.ts";
import type { Appearance } from "./appearance.ts";
import type { IconLibrary } from "./icon-library.ts";
import type { Library } from "./library.ts";
import type { Login } from "./login.ts";
import { appearanceRoutes, backgroundRoute, indexRoute } from "./routes/appearance.ts";
import { respondToError } from "./routes/failures.ts";
import { builtAssets, builtFiles, libraryIcons } from "./routes/files.ts";
import { iconRoutes, uploadedIconRoute } from "./routes/icons.ts";
import { linkRoutes } from "./routes/links.ts";
import { defaultScopeRoute, namedListRoutes } from "./routes/named-lists.ts";
import { pageRoute } from "./routes/page.ts";
import { serverRoutes } from "./routes/servers.ts";
import {
  firstPasswordRoute,
  loginRoute,
  logoutRoute,
  passwordRoute,
  requireLogin,
} from "./routes/session.ts";
import { syncRoutes } from "./routes/sync.ts";
import type { Joining } from "./sync/joining.ts";
import type { Sync } from "./sync/sync.ts";
import type { Uploads } from "./uploads.ts";

export interface AppParts {
  library: Library;
  login: Login;
  icons: IconLibrary;
  uploads: Uploads;
  appearance: Appearance;
  joining: Joining;
  sync: Sync;
  /** The built index.html. */
  html: string;
}

export function createApp(parts: AppParts): Hono {
  const { library, login, icons, uploads, appearance, joining, sync, html } = parts;
  const app = new Hono();
  app.onError(respondToError);

  app.use("/api/*", csrf());
  app.route("/api/page", pageRoute(library, login));
  app.route("/api/login", loginRoute(login));
  app.route("/api/password", firstPasswordRoute(login));

  // Order matters: every /api route added below this line needs a login.
  app.use("/api/*", requireLogin(login));
  app.route("/api/logout", logoutRoute(login));
  app.route("/api/password", passwordRoute(login));
  app.route("/api/links", linkRoutes(library.links));
  app.route("/api/default-scope", defaultScopeRoute(library.defaultScope));
  app.route("/api/servers", serverRoutes(library.servers, joining, sync));
  app.route("/api/icons", iconRoutes(icons, uploads));
  app.route("/api/appearance", appearanceRoutes(appearance));
  for (const list of NAMED_LISTS) app.route(`/api/${list}`, namedListRoutes(library[list]));

  app.route("/sync", syncRoutes(library.servers, joining, sync));
  app.route("/icons/uploads", uploadedIconRoute(uploads));
  app.use("/icons/library/*", libraryIcons("/icons/library"));
  app.route("/backgrounds", backgroundRoute(appearance.background));
  app.route("/", indexRoute(html, appearance));
  app.use("/assets/*", builtAssets());
  app.use("*", builtFiles());
  return app;
}
