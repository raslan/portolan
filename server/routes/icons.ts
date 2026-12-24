import { Hono } from "hono";
import { type IconSearchResult, UPLOAD_TYPES } from "../../shared/icons.ts";
import { NotFound } from "../errors.ts";
import type { IconLibrary } from "../icon-library.ts";
import type { Uploads } from "../uploads.ts";
import { FOREVER, uploadLimit } from "./files.ts";

const LARGEST_ICON = 5 * 1024 * 1024;

/** Searching the icon library and adding icons to it. */
export function iconRoutes(icons: IconLibrary, uploads: Uploads): Hono {
  const routes = new Hono();

  routes.get("/", (c) => {
    const result: IconSearchResult = icons.search(c.req.query("search") ?? "");
    return c.json(result);
  });
  routes.post("/", uploadLimit(LARGEST_ICON), async (c) =>
    c.json({ icon: await uploads.addIcon(new Uint8Array(await c.req.arrayBuffer())) }),
  );
  return routes;
}

/** Serves uploaded icons to everyone. */
export function uploadedIconRoute(uploads: Uploads): Hono {
  const route = new Hono();
  route.get("/:name", (c) => {
    const image = uploads.read(c.req.param("name"));
    if (!image) throw new NotFound("There is no such icon on this machine.");
    return c.body(image.content, 200, {
      "Content-Type": UPLOAD_TYPES[image.name.endsWith(".svg") ? "svg" : "webp"],
      "Cache-Control": FOREVER,
      "X-Content-Type-Options": "nosniff",
      // An SVG opened on its own could run scripts as this site. This forbids everything but styles.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    });
  });
  return route;
}
