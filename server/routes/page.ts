import { Hono } from "hono";
import type { PageData } from "../../shared/library.ts";
import type { Links } from "../links.ts";
import type { Login } from "../login.ts";
import { isLoggedIn } from "./session.ts";

export function pageRoute(links: Links, login: Login): Hono {
  const route = new Hono();
  route.get("/", async (c) => {
    const data: PageData = { canEdit: await isLoggedIn(c, login), links: links.list() };
    return c.json(data);
  });
  return route;
}
