import { serveStatic } from "@hono/node-server/serve-static";
import type { MiddlewareHandler } from "hono";

const BUILT_PAGE = "dist";

/** Serves the built page. `caching` is the Cache-Control header it is sent with. */
export function pageFiles(caching: string): MiddlewareHandler {
  return serveStatic({
    root: BUILT_PAGE,
    onFound: (_path, c) => {
      c.header("Cache-Control", caching);
    },
  });
}
