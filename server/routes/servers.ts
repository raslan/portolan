import { Hono } from "hono";
import { nameInput } from "../../shared/library.ts";
import { addServerInput, serverAddressInput, type ServerSettings } from "../../shared/servers.ts";
import type { Servers } from "../servers.ts";
import type { Joining } from "../sync/joining.ts";
import type { Sync } from "../sync/sync.ts";

/** What the owner can do with the servers. */
export function serverRoutes(servers: Servers, joining: Joining, sync: Sync): Hono {
  const routes = new Hono();

  routes.get("/", (c) => {
    const settings: ServerSettings = {
      key: servers.self().key,
      servers: servers.all().map(({ id, name, address }) => ({
        id,
        name,
        address,
        exchange: sync.exchangeOf(id),
      })),
    };
    return c.json(settings);
  });
  routes.post("/", async (c) => {
    await joining.add(addServerInput.parse(await c.req.json()));
    return c.body(null, 204);
  });
  routes.post("/key", (c) => {
    servers.renewKey();
    return c.body(null, 204);
  });
  routes.put("/:id", async (c) => {
    servers.rename(c.req.param("id"), nameInput.parse(await c.req.json()).name);
    return c.body(null, 204);
  });
  routes.put("/:id/address", async (c) => {
    const { address } = serverAddressInput.parse(await c.req.json());
    servers.setAddress(c.req.param("id"), address);
    return c.body(null, 204);
  });
  routes.delete("/:id", (c) => {
    servers.remove(c.req.param("id"));
    return c.body(null, 204);
  });
  return routes;
}
