import { Hono } from "hono";
import { nameInput } from "../../shared/library.ts";
import type { Servers } from "../servers.ts";

export function serverRoutes(servers: Servers): Hono {
  const routes = new Hono();
  routes.put("/:id", async (c) => {
    servers.rename(c.req.param("id"), nameInput.parse(await c.req.json()).name);
    return c.body(null, 204);
  });
  return routes;
}
