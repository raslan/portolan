import { Hono } from "hono";
import { defaultScopeInput, nameInput, placeInput } from "../../shared/library.ts";
import type { DefaultScope } from "../default-scope.ts";
import type { NamedItems } from "../named-lists.ts";

/** The routes for the scopes, the servers or the categories. */
export function namedListRoutes(items: NamedItems): Hono {
  const routes = new Hono();

  routes.post("/", async (c) => {
    const id = items.add(nameInput.parse(await c.req.json()).name);
    return c.json({ id }, 201);
  });
  routes.put("/:id", async (c) => {
    items.rename(c.req.param("id"), nameInput.parse(await c.req.json()).name);
    return c.body(null, 204);
  });
  routes.put("/:id/place", async (c) => {
    items.move(c.req.param("id"), placeInput.parse(await c.req.json()));
    return c.body(null, 204);
  });
  routes.delete("/:id", (c) => {
    items.remove(c.req.param("id"));
    return c.body(null, 204);
  });
  return routes;
}

export function defaultScopeRoute(defaultScope: DefaultScope): Hono {
  const route = new Hono();
  route.put("/", async (c) => {
    defaultScope.set(defaultScopeInput.parse(await c.req.json()).id);
    return c.body(null, 204);
  });
  return route;
}
