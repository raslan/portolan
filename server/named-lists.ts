import { randomUUID } from "node:crypto";
import type { Named, NamedList, Place } from "../shared/library.ts";
import { NameTaken, NotFound } from "./errors.ts";
import { moveChanges, orderAtEnd } from "./order.ts";
import type { LibraryStore } from "./storage/library-store.ts";

const ONE = { scopes: "scope", categories: "category", servers: "server" };

/** Everything that can be done with the scopes or the categories. */
export type NamedItems = ReturnType<typeof createNamedItems>;
export type NamedLists = Record<NamedList, NamedItems>;

export function createNamedLists(library: LibraryStore): NamedLists {
  return {
    scopes: createNamedItems(library, "scopes"),
    categories: createNamedItems(library, "categories"),
  };
}

/** What works the same for everything with a name and a place in a list. */
export function createNames(library: LibraryStore, table: keyof typeof ONE) {
  const rows = () => library.rows(table);

  function requireItem(id: string): void {
    if (rows().some((row) => row.id === id)) return;
    throw new NotFound(
      `This ${ONE[table]} no longer exists. It may have been deleted on another machine.`,
    );
  }

  function find(name: string): Named | undefined {
    return rows().find((row) => row.name.toLowerCase() === name.toLowerCase());
  }

  function requireFreeName(name: string, exceptId?: string): void {
    const taken = find(name);
    if (taken && taken.id !== exceptId) {
      throw new NameTaken(`There is already a ${ONE[table]} called ${taken.name}.`);
    }
  }

  return {
    /** All items in display order. */
    list: (): Named[] => rows().map(({ id, name }) => ({ id, name })),
    find,
    /** Throws if there is no item with this id. */
    require: requireItem,
    /** Adds an item after all others. */
    add: (id: string, name: string): void => {
      requireFreeName(name);
      library.save([{ table, id, cells: { name, order: orderAtEnd(rows()) } }]);
    },
    rename: (id: string, name: string): void => {
      requireItem(id);
      requireFreeName(name, id);
      library.save([{ table, id, cells: { name } }]);
    },
    move(id: string, place: Place): void {
      requireItem(id);
      library.save(moveChanges(library, table, id, place));
    },
  };
}

function createNamedItems(library: LibraryStore, table: NamedList) {
  const names = createNames(library, table);

  function add(name: string): string {
    const id = randomUUID();
    names.add(id, name);
    return id;
  }

  return {
    ...names,
    /** Adds an item after all others and returns its id. */
    add,
    /** The id of the item with this name, which is added if there is none. */
    findOrAdd: (name: string): string => names.find(name)?.id ?? add(name),
    remove(id: string): void {
      names.require(id);
      library.save([{ table, id, cells: { deleted: true } }]);
    },
  };
}
