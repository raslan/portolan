import { Hono } from "hono";
import type { PageData } from "../../shared/library.ts";
import type { Library } from "../library.ts";
import type { Login } from "../login.ts";
import { isLoggedIn } from "./session.ts";

export function pageRoute(library: Library, login: Login): Hono {
  const route = new Hono();
  route.get("/", async (c) => {
    const data: PageData = {
      canEdit: await isLoggedIn(c, login),
      needsPassword: login.needsPassword(),
      links: library.links.list(),
      scopes: library.scopes.list(),
      categories: library.categories.list(),
      servers: library.servers.list(),
      thisServer: library.servers.thisServer,
      defaultScope: library.defaultScope.get(),
    };
    return c.json(data);
  });
  return route;
}
