import { randomUUID } from "node:crypto";
import { generateKeyBetween } from "fractional-indexing";
import type { Scope } from "../shared/library.ts";
import { NameTaken, NotFound } from "./errors.ts";
import type { LibraryStore } from "./storage/library-store.ts";

const DEFAULT_SCOPE = "default-scope";

/** Everything that can be done with scopes. */
export type Scopes = ReturnType<typeof createScopes>;

export function createScopes(library: LibraryStore) {
  function requireScope(id: string): void {
    if (!library.rows("scopes").some((scope) => scope.id === id)) {
      throw new NotFound(
        "This scope no longer exists. It may have been deleted on another machine.",
      );
    }
  }

  function requireFreeName(name: string, exceptId?: string): void {
    const taken = library
      .rows("scopes")
      .some((scope) => scope.id !== exceptId && scope.name.toLowerCase() === name.toLowerCase());
    if (taken) throw new NameTaken(`There is already a scope called ${name}.`);
  }

  return {
    /** All scopes in display order. */
    list(): Scope[] {
      return library.rows("scopes").map(({ id, name }) => ({ id, name }));
    },
    /** The id of the chosen default, or else of the first scope. Null when there are none. */
    default(): string | null {
      const scopes = library.rows("scopes");
      const chosen = library.rows("choices").find((choice) => choice.id === DEFAULT_SCOPE)?.value;
      return (scopes.find((scope) => scope.id === chosen) ?? scopes[0])?.id ?? null;
    },
    /** Adds a scope after all others and returns its id. */
    add(name: string): string {
      requireFreeName(name);
      const id = randomUUID();
      const order = generateKeyBetween(library.rows("scopes").at(-1)?.order, null);
      library.save([{ table: "scopes", id, cells: { name, order } }]);
      return id;
    },
    rename(id: string, name: string): void {
      requireScope(id);
      requireFreeName(name, id);
      library.save([{ table: "scopes", id, cells: { name } }]);
    },
    remove(id: string): void {
      requireScope(id);
      library.save([{ table: "scopes", id, cells: { deleted: true } }]);
    },
    makeDefault(id: string): void {
      requireScope(id);
      library.save([{ table: "choices", id: DEFAULT_SCOPE, cells: { value: id } }]);
    },
  };
}
