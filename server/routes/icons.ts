import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { IconSearchResult } from "../../shared/icons.ts";
import { NotFound, TooLarge } from "../errors.ts";
import type { IconLibrary } from "../icon-library.ts";
import type { Uploads } from "../uploads.ts";

const MEGABYTE = 1024 * 1024;
const TYPES: Record<string, string> = { svg: "image/svg+xml", webp: "image/webp" };

/** Searching the icon library and adding icons to it. */
export function iconRoutes(icons: IconLibrary, uploads: Uploads): Hono {
  const routes = new Hono();

  routes.get("/", (c) => {
    const result: IconSearchResult = icons.search(c.req.query("search") ?? "");
    return c.json(result);
  });
  routes.post(
    "/",
    bodyLimit({
      maxSize: 5 * MEGABYTE,
      onError: () => {
        throw new TooLarge("This file is too large. Icons can be up to 5 MB.");
      },
    }),
    async (c) => c.json({ icon: await uploads.addIcon(new Uint8Array(await c.req.arrayBuffer())) }),
  );
  return routes;
}

/** Serves uploaded icons to everyone. */
export function uploadedIconRoute(uploads: Uploads): Hono {
  const route = new Hono();
  route.get("/:name", (c) => {
    const image = uploads.read(c.req.param("name"));
    const type = TYPES[c.req.param("name").split(".")[1] ?? ""];
    if (!image || !type) throw new NotFound("There is no such icon on this machine.");
    return c.body(image.content, 200, {
      "Content-Type": type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      // An SVG opened on its own could run scripts as this site. This forbids everything but styles.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    });
  });
  return route;
}
