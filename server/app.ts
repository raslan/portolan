import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { NAMED_LISTS } from "../shared/library.ts";
import type { Library } from "./library.ts";
import type { Login } from "./login.ts";
import { respondToError } from "./routes/failures.ts";
import { pageFiles } from "./routes/files.ts";
import { linkRoutes } from "./routes/links.ts";
import { defaultScopeRoute, namedListRoutes } from "./routes/named-lists.ts";
import { pageRoute } from "./routes/page.ts";
import { serverRoutes } from "./routes/servers.ts";
import { loginRoute, logoutRoute, requireLogin } from "./routes/session.ts";

export interface AppParts {
  library: Library;
  login: Login;
}

export function createApp({ library, login }: AppParts): Hono {
  const app = new Hono();
  app.onError(respondToError);

  app.use("/api/*", csrf());
  app.route("/api/page", pageRoute(library, login));
  app.route("/api/login", loginRoute(login));

  // Order matters: every /api route added below this line needs a login.
  app.use("/api/*", requireLogin(login));
  app.route("/api/logout", logoutRoute());
  app.route("/api/links", linkRoutes(library.links));
  app.route("/api/default-scope", defaultScopeRoute(library.defaultScope));
  app.route("/api/servers", serverRoutes(library.servers));
  for (const list of NAMED_LISTS) app.route(`/api/${list}`, namedListRoutes(library[list]));

  app.use("/assets/*", pageFiles("public, max-age=31536000, immutable"));
  app.use("*", pageFiles("no-cache"));
  return app;
}
