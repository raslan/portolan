import { Hono } from "hono";
import { appearanceInput, backgroundAddressInput } from "../../shared/appearance.ts";
import { type Appearance, LARGEST_BACKGROUND } from "../appearance.ts";
import { NotFound } from "../errors.ts";
import { FOREVER, uploadLimit } from "./files.ts";

export function appearanceRoutes(appearance: Appearance): Hono {
  const routes = new Hono();

  routes.put("/", async (c) => {
    appearance.change(appearanceInput.parse(await c.req.json()));
    return c.body(null, 204);
  });
  routes.post("/background", uploadLimit(LARGEST_BACKGROUND), async (c) => {
    const picture = new Uint8Array(await c.req.arrayBuffer());
    return c.json({ background: await appearance.setBackground(picture) });
  });
  routes.put("/background", async (c) => {
    const { url } = backgroundAddressInput.parse(await c.req.json());
    return c.json({ background: await appearance.setBackgroundFrom(url) });
  });
  routes.delete("/background", (c) => c.json({ background: appearance.removeBackground() }));
  return routes;
}

/** Serves the background to everyone. */
export function backgroundRoute(appearance: Appearance): Hono {
  const route = new Hono();
  route.get("/:name", (c) => {
    const image = appearance.readBackground(c.req.param("name"));
    if (!image) throw new NotFound("This background is gone.");
    return c.body(image.content, 200, { "Content-Type": "image/webp", "Cache-Control": FOREVER });
  });
  return route;
}

/** Serves the page with the chosen look written into it. `html` is the built index.html. */
export function indexRoute(html: string, appearance: Appearance): Hono {
  const route = new Hono();
  route.get("/", (c) => c.html(appearance.stamp(html), 200, { "Cache-Control": "no-cache" }));
  return route;
}
