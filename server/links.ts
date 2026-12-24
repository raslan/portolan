import { randomUUID } from "node:crypto";
import { generateKeyBetween } from "fractional-indexing";
import { type Link, link, type LinkInput } from "../shared/library.ts";
import { NotFound } from "./errors.ts";
import type { LibraryStore } from "./storage/library-store.ts";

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

  return {
    /** All links in display order. */
    list(): Link[] {
      return library.rows("links").map((row) => link.parse(row));
    },
    /** Adds a link after all others and returns its id. */
    add(input: LinkInput): string {
      const id = randomUUID();
      const last = library.rows("links").at(-1);
      library.write("links", id, { ...input, order: generateKeyBetween(last?.order, null) });
      return id;
    },
    change(id: string, input: LinkInput): void {
      requireLink(id);
      library.write("links", id, input);
    },
    remove(id: string): void {
      requireLink(id);
      library.remove("links", id);
    },
  };
}
