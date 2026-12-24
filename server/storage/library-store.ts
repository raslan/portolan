import { createMergeableStore } from "tinybase/mergeable-store";
import type { Cell } from "tinybase/store";
import type { z } from "zod";
import { syncedTables } from "../../shared/library.ts";
import type { Database } from "./database.ts";
import { parseMergeableContent } from "./mergeable-content.ts";

type TableName = keyof typeof syncedTables;
type Cells<Name extends TableName> = z.infer<(typeof syncedTables)[Name]> & { order: string };
type Row<Name extends TableName> = Cells<Name> & { id: string };

export interface LibraryStore {
  /** The rows that are not deleted, in display order. */
  rows<Name extends TableName>(table: Name): Row<Name>[];
  /** Adds a row or changes some of its cells, and saves before returning. */
  write<Name extends TableName>(table: Name, id: string, cells: Partial<Cells<Name>>): void;
  /** Marks a row as deleted for good and saves before returning. */
  remove(table: TableName, id: string): void;
}

/** What TinyBase needs to know: every cell is text, except the mark for deleted rows. */
const tinybaseSchema = Object.fromEntries(
  Object.entries(syncedTables).map(([table, { shape }]) => {
    const text = { type: "string", default: "" } as const;
    const cells = Object.fromEntries([...Object.keys(shape), "order"].map((cell) => [cell, text]));
    return [table, { ...cells, deleted: { type: "boolean", default: false } as const }];
  }),
);

/** Opens the list of links kept in `database`. `machineId` must differ between machines. */
export function openLibrary(database: Database, machineId: string): LibraryStore {
  const store = createMergeableStore(machineId).setTablesSchema(tinybaseSchema);

  const saved = database.prepare("SELECT content FROM documents WHERE name = 'library'").get();
  if (saved) store.setMergeableContent(parseMergeableContent(String(saved["content"])));

  function save(): void {
    database
      .prepare(
        "INSERT INTO documents VALUES ('library', ?) ON CONFLICT DO UPDATE SET content = excluded.content",
      )
      .run(JSON.stringify(store.getMergeableContent()));
  }

  return {
    rows<Name extends TableName>(table: Name) {
      return Object.entries(store.getTable(table))
        .filter(([, cells]) => !cells["deleted"])
        .map(([id, cells]) => ({ ...cells, id }) as Row<Name>)
        .sort(byOrder);
    },
    write(table, id, cells) {
      store.setPartialRow(table, id, cells as Record<string, Cell>);
      save();
    },
    // Rows are never dropped: a machine that was away needs the mark to delete its own copy.
    remove(table, id) {
      store.setCell(table, id, "deleted", true);
      save();
    },
  };
}

function byOrder(a: { order: string; id: string }, b: { order: string; id: string }): number {
  if (a.order === b.order) return a.id < b.id ? -1 : 1;
  return a.order < b.order ? -1 : 1;
}
