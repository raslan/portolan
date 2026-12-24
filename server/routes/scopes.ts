import { Hono } from "hono";
import { defaultScopeInput, scopeInput } from "../../shared/library.ts";
import type { Scopes } from "../scopes.ts";

export function scopeRoutes(scopes: Scopes): Hono {
  const routes = new Hono();

  routes.post("/", async (c) => {
    const id = scopes.add(scopeInput.parse(await c.req.json()).name);
    return c.json({ id }, 201);
  });
  routes.put("/:id", async (c) => {
    scopes.rename(c.req.param("id"), scopeInput.parse(await c.req.json()).name);
    return c.body(null, 204);
  });
  routes.delete("/:id", (c) => {
    scopes.remove(c.req.param("id"));
    return c.body(null, 204);
  });
  return routes;
}

export function defaultScopeRoute(scopes: Scopes): Hono {
  const route = new Hono();
  route.put("/", async (c) => {
    scopes.makeDefault(defaultScopeInput.parse(await c.req.json()).id);
    return c.body(null, 204);
  });
  return route;
}
