import { createNames } from "./named-lists.ts";
import type { LibraryStore } from "./storage/library-store.ts";

/** The machines that run this page. Links can belong to one of them. */
export type Servers = ReturnType<typeof createServers>;

/** `thisServer` is the id of this machine, which is always in the list. */
export function createServers(library: LibraryStore, thisServer: string) {
  const { list, require, rename, add } = createNames(library, "servers");
  if (!list().some((server) => server.id === thisServer)) add(thisServer, "My server");
  return { thisServer, list, require, rename };
}
