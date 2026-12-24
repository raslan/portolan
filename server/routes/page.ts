import { Hono } from "hono";
import type { PageData } from "../../shared/library.ts";
import type { Links } from "../links.ts";
import type { Login } from "../login.ts";
import type { Scopes } from "../scopes.ts";
import { isLoggedIn } from "./session.ts";

export function pageRoute(links: Links, scopes: Scopes, login: Login): Hono {
  const route = new Hono();
  route.get("/", async (c) => {
    const data: PageData = {
      canEdit: await isLoggedIn(c, login),
      links: links.list(),
      scopes: scopes.list(),
      defaultScope: scopes.default(),
    };
    return c.json(data);
  });
  return route;
}
