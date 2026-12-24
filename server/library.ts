import { createDefaultScope } from "./default-scope.ts";
import { createLinks } from "./links.ts";
import { createNamedLists } from "./named-lists.ts";
import { createServers } from "./servers.ts";
import type { LibraryStore } from "./storage/library-store.ts";

/** What the machines share: the links, the lists they refer to, and the default scope. */
export type Library = ReturnType<typeof createLibrary>;

export function createLibrary(store: LibraryStore, thisServer: string) {
  const lists = { ...createNamedLists(store), servers: createServers(store, thisServer) };
  return {
    ...lists,
    links: createLinks(store, lists),
    defaultScope: createDefaultScope(store, lists.scopes),
  };
}
