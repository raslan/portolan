import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { createLinks } from "./links.ts";
import type { Login } from "./login.ts";
import { respondToError } from "./routes/failures.ts";
import { pageFiles } from "./routes/files.ts";
import { linkRoutes } from "./routes/links.ts";
import { pageRoute } from "./routes/page.ts";
import { loginRoute, logoutRoute, requireLogin } from "./routes/session.ts";
import type { LibraryStore } from "./storage/library-store.ts";

export interface AppParts {
  library: LibraryStore;
  login: Login;
}

export function createApp({ library, login }: AppParts): Hono {
  const links = createLinks(library);
  const app = new Hono();
  app.onError(respondToError);

  app.use("/api/*", csrf());
  app.route("/api/page", pageRoute(links, login));
  app.route("/api/login", loginRoute(login));

  // Order matters: every /api route added below this line needs a login.
  app.use("/api/*", requireLogin(login));
  app.route("/api/logout", logoutRoute());
  app.route("/api/links", linkRoutes(links));

  app.use("/assets/*", pageFiles("public, max-age=31536000, immutable"));
  app.use("*", pageFiles("no-cache"));
  return app;
}
