import { serveStatic } from "@hono/node-server/serve-static";
import type { Context, MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { TooLarge } from "../errors.ts";
import { ICONS_FOLDER } from "../icon-library.ts";

export const BUILT_PAGE = "dist";

/** The Cache-Control header for files whose names change with their content. */
export const FOREVER = "public, max-age=31536000, immutable";

/** Serves the scripts, styles and fonts of the built page. */
export const builtAssets = (): MiddlewareHandler =>
  serveStatic({ root: BUILT_PAGE, onFound: cacheAs(FOREVER) });

/** Serves the other files of the built page, which browsers must check for changes. */
export const builtFiles = (): MiddlewareHandler =>
  serveStatic({ root: BUILT_PAGE, onFound: cacheAs("no-cache") });

/** Serves the icons that ship with the app. An update of the app can change them. */
export const libraryIcons = (path: string): MiddlewareHandler =>
  serveStatic({
    root: ICONS_FOLDER,
    rewriteRequestPath: (requested) => requested.replace(path, "/webp"),
    onFound: cacheAs("public, max-age=86400"),
  });

/** Refuses an upload of more than `bytes`. */
export const uploadLimit = (bytes: number): MiddlewareHandler =>
  bodyLimit({
    maxSize: bytes,
    onError: () => {
      throw new TooLarge(`This file is too large. It can be up to ${bytes / 1024 / 1024} MB.`);
    },
  });

function cacheAs(caching: string) {
  return (_path: string, c: Context): void => {
    c.header("Cache-Control", caching);
  };
}
