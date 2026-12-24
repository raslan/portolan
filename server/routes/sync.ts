import { Hono } from "hono";
import { NotInGroup } from "../errors.ts";
import type { Servers } from "../servers.ts";
import type { Joining } from "../sync/joining.ts";
import { joinRequest, SENDER, sharedContent, welcomeRequest } from "../sync/messages.ts";
import type { Sync } from "../sync/sync.ts";
import { uploadLimit } from "./files.ts";

const LARGEST_LIBRARY = 50 * 1024 * 1024;

/** What other machines call. All of it needs the key of this machine. */
export function syncRoutes(servers: Servers, joining: Joining, sync: Sync): Hono {
  const routes = new Hono();

  routes.use("*", async (c, next) => {
    const [, key = ""] = /^Bearer (.+)$/.exec(c.req.header("Authorization") ?? "") ?? [];
    if (!servers.hasKey(key)) throw new NotInGroup("This API key is wrong.");
    servers.noteKey(key, c.req.header(SENDER) ?? "");
    await next();
  });
  routes.use("*", uploadLimit(LARGEST_LIBRARY));

  routes.get("/introduction", (c) => c.json(joining.introduce()));
  routes.post("/exchange", async (c) => {
    const content = sharedContent.parse(await c.req.json());
    return c.json(sync.receive(c.req.header(SENDER) ?? "", content));
  });
  routes.post("/join", async (c) =>
    c.json(await joining.join(joinRequest.parse(await c.req.json()))),
  );
  routes.post("/welcome", async (c) =>
    c.json(await joining.welcome(welcomeRequest.parse(await c.req.json()))),
  );
  routes.post("/withdraw", (c) => {
    joining.withdraw(c.req.header(SENDER) ?? "");
    return c.json({});
  });
  return routes;
}
