import { serveStatic } from "@hono/node-server/serve-static";
import type { Context, MiddlewareHandler } from "hono";
import { ICONS_FOLDER } from "../icon-library.ts";

const BUILT_PAGE = "dist";
const FOREVER = "public, max-age=31536000, immutable";

/** Serves files of the built page whose names change with their content. */
export const builtAssets = (): MiddlewareHandler =>
  serveStatic({ root: BUILT_PAGE, onFound: cacheAs(FOREVER) });

/** Serves the rest of the built page, which browsers must check for changes. */
export const builtPage = (): MiddlewareHandler =>
  serveStatic({ root: BUILT_PAGE, onFound: cacheAs("no-cache") });

/** Serves the icons that ship with the app. An update of the app can change them. */
export const libraryIcons = (path: string): MiddlewareHandler =>
  serveStatic({
    root: ICONS_FOLDER,
    rewriteRequestPath: (requested) => requested.replace(path, "/webp"),
    onFound: cacheAs("public, max-age=86400"),
  });

function cacheAs(caching: string) {
  return (_path: string, c: Context): void => {
    c.header("Cache-Control", caching);
  };
}
