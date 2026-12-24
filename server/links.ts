import { randomUUID } from "node:crypto";
import { generateKeyBetween } from "fractional-indexing";
import type { Link, LinkInput } from "../shared/library.ts";
import { NotFound } from "./errors.ts";
import type { Change, LibraryStore } from "./storage/library-store.ts";

/** Everything that can be done with links. */
export type Links = ReturnType<typeof createLinks>;

export function createLinks(library: LibraryStore) {
  function requireLink(id: string): void {
    if (!library.rows("links").some((row) => row.id === id)) {
      throw new NotFound(
        "This link no longer exists. It may have been deleted on another machine.",
      );
    }
  }

  function addressesByLink(): Map<string, Record<string, string>> {
    const used = library.rows("addresses").filter((address) => address.url !== "");
    return new Map(
      [...Map.groupBy(used, (address) => address.link)].map(([link, addresses]) => [
        link,
        Object.fromEntries(addresses.map(({ scope, url }) => [scope, url])),
      ]),
    );
  }

  /** The address rows that make a link have exactly these addresses. */
  function addressChanges(link: string, addresses: Record<string, string>): Change[] {
    const emptied = library
      .rows("addresses")
      .filter((address) => address.link === link && !(address.scope in addresses))
      .map(({ scope }) => [scope, ""] as const);
    return [...emptied, ...Object.entries(addresses)].map(([scope, url]) => ({
      table: "addresses",
      // Built from both ids, so two machines that fill in the same scope change the same row.
      id: `${link}:${scope}`,
      cells: { link, scope, url },
    }));
  }

  return {
    /** All links in display order. */
    list(): Link[] {
      const addresses = addressesByLink();
      return library
        .rows("links")
        .map(({ id, name, url }) => ({ id, name, url, addresses: addresses.get(id) ?? {} }));
    },
    /** Adds a link after all others and returns its id. */
    add({ addresses, ...cells }: LinkInput): string {
      const id = randomUUID();
      const order = generateKeyBetween(library.rows("links").at(-1)?.order, null);
      library.save([
        { table: "links", id, cells: { ...cells, order } },
        ...addressChanges(id, addresses),
      ]);
      return id;
    },
    change(id: string, { addresses, ...cells }: LinkInput): void {
      requireLink(id);
      library.save([{ table: "links", id, cells }, ...addressChanges(id, addresses)]);
    },
    remove(id: string): void {
      requireLink(id);
      library.save([{ table: "links", id, cells: { deleted: true } }]);
    },
  };
}
