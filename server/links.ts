import { randomUUID } from "node:crypto";
import type { Link, LinkChange, LinkInput, LinkPlace } from "../shared/library.ts";
import { NotFound } from "./errors.ts";
import type { NamedItems, NamedLists } from "./named-lists.ts";
import { moveChanges, orderAtEnd } from "./order.ts";
import type { Servers } from "./servers.ts";
import type { Change, LibraryStore } from "./storage/library-store.ts";

/** Everything that can be done with links. */
export type Links = ReturnType<typeof createLinks>;

export function createLinks(library: LibraryStore, lists: NamedLists & { servers: Servers }) {
  function requireLink(id: string): void {
    if (library.rows("links").some((row) => row.id === id)) return;
    throw new NotFound("This link no longer exists. It may have been deleted on another machine.");
  }

  return {
    /** All links in display order. */
    list(): Link[] {
      const addresses = addressesByLink(library);
      const servers = idsOf(lists.servers);
      const categories = idsOf(lists.categories);
      return library.rows("links").map(({ id, name, url, icon, server, category }) => ({
        id,
        name,
        url,
        icon,
        addresses: addresses.get(id) ?? {},
        server: servers.has(server) ? server : null,
        category: categories.has(category) ? category : null,
      }));
    },
    /** Adds a link after all others and returns its id. */
    add(input: LinkInput): string {
      const id = randomUUID();
      const order = orderAtEnd(library.rows("links"));
      library.save([...changesFor(lists, id, input), { table: "links", id, cells: { order } }]);
      return id;
    },
    change(id: string, change: LinkChange): void {
      requireLink(id);
      library.save(changesFor(lists, id, change));
    },
    move(id: string, { server, category, ...place }: LinkPlace): void {
      requireLink(id);
      if (server) lists.servers.require(server);
      if (category) lists.categories.require(category);
      const joined = {
        ...(server !== undefined && { server: server ?? "" }),
        ...(category !== undefined && { category: category ?? "" }),
      };
      library.save([
        { table: "links", id, cells: joined },
        ...moveChanges(library, "links", id, place),
      ]);
    },
    remove(id: string): void {
      requireLink(id);
      library.save([{ table: "links", id, cells: { deleted: true } }]);
    },
  };
}

/** The changes for the fields that were sent. Fields left out keep what they have. */
function changesFor(
  lists: NamedLists & { servers: Servers },
  id: string,
  change: LinkChange,
): Change[] {
  const { addresses = {}, server } = change;
  for (const scope of Object.keys(addresses)) lists.scopes.require(scope);
  if (server) lists.servers.require(server);
  const cells = sentCells(change, lists.categories.findOrAdd);
  return [{ table: "links", id, cells }, ...addressChanges(id, addresses)];
}

/** The link's own cells for the fields that were sent. */
function sentCells(change: LinkChange, categoryId: (name: string) => string) {
  const { name, url, icon, server, category } = change;
  return {
    ...(name !== undefined && { name }),
    ...(url !== undefined && { url }),
    ...(icon !== undefined && { icon }),
    ...(server !== undefined && { server: server ?? "" }),
    ...(category !== undefined && { category: category && categoryId(category) }),
  };
}

function idsOf(items: Pick<NamedItems, "list">): Set<string> {
  return new Set(items.list().map((item) => item.id));
}

function addressesByLink(library: LibraryStore): Map<string, Record<string, string>> {
  const used = library.rows("addresses").filter((address) => address.url !== "");
  return new Map(
    [...Map.groupBy(used, (address) => address.link)].map(([link, addresses]) => [
      link,
      Object.fromEntries(addresses.map(({ scope, url }) => [scope, url])),
    ]),
  );
}

/** The changes that set the sent addresses. An empty address clears that scope's own address. */
function addressChanges(link: string, addresses: Record<string, string>): Change[] {
  return Object.entries(addresses).map(([scope, url]) => ({
    table: "addresses",
    // Built from both ids, so two machines that fill in the same scope change the same row.
    id: `${link}:${scope}`,
    cells: { link, scope, url },
  }));
}
