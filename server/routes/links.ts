import { Hono } from "hono";
import { linkChange, linkInput, linkPlaceInput } from "../../shared/library.ts";
import type { Links } from "../links.ts";

export function linkRoutes(links: Links): Hono {
  const routes = new Hono();

  routes.post("/", async (c) => {
    const id = links.add(linkInput.parse(await c.req.json()));
    return c.json({ id }, 201);
  });
  routes.put("/:id", async (c) => {
    links.change(c.req.param("id"), linkChange.parse(await c.req.json()));
    return c.body(null, 204);
  });
  routes.put("/:id/place", async (c) => {
    links.move(c.req.param("id"), linkPlaceInput.parse(await c.req.json()));
    return c.body(null, 204);
  });
  routes.delete("/:id", (c) => {
    links.remove(c.req.param("id"));
    return c.body(null, 204);
  });
  return routes;
}
