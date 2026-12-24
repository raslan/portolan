import type { NamedItems } from "./named-lists.ts";
import type { LibraryStore } from "./storage/library-store.ts";

const DEFAULT_SCOPE = "default-scope";

/** The scope for browsers that have not chosen one. */
export type DefaultScope = ReturnType<typeof createDefaultScope>;

export function createDefaultScope(library: LibraryStore, scopes: NamedItems) {
  return {
    /** The id of the chosen default, or else of the first scope. Null when there are none. */
    get(): string | null {
      const all = scopes.list();
      const chosen = library.rows("choices").find((choice) => choice.id === DEFAULT_SCOPE)?.value;
      return (all.find((scope) => scope.id === chosen) ?? all[0])?.id ?? null;
    },
    set(id: string): void {
      scopes.require(id);
      library.save([{ table: "choices", id: DEFAULT_SCOPE, cells: { value: id } }]);
    },
  };
}
