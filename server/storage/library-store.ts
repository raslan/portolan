import { createMergeableStore, type MergeableStore } from "tinybase/mergeable-store";
import type { z } from "zod";
import { syncedTables } from "../../shared/library.ts";
import type { Database } from "./database.ts";
import { type LibraryContent, libraryContent } from "./mergeable-content.ts";

type TableName = keyof typeof syncedTables;
type Cells<Name extends TableName> = z.infer<(typeof syncedTables)[Name]> & {
  order: string;
  deleted: boolean;
};
/** New values for some cells of a row, which is created if needed. */
export type Change = {
  [Name in TableName]: { table: Name; id: string; cells: Partial<Cells<Name>> };
}[TableName];
type Row<Name extends TableName> = Omit<Cells<Name>, "deleted"> & { id: string };

export interface LibraryStore {
  /** The rows that are not deleted, in display order. */
  rows<Name extends TableName>(table: Name): Row<Name>[];
  /** Whether the row was deleted, here or on another machine. */
  wasDeleted(table: TableName, id: string): boolean;
  /** Whether the content by itself has the row and does not mark it deleted. Nothing is merged. */
  isLiveIn(content: LibraryContent, table: TableName, id: string): boolean;
  /** Whether the row would not be deleted after merging the content. Nothing is merged. */
  isLiveAfterMerge(content: LibraryContent, table: TableName, id: string): boolean;
  /** Makes the changes together, and saves before returning. */
  save(changes: Change[]): void;
  /** Makes rows be as given, and newer than what any machine has, also where they are the same. */
  putBack(rows: Change[]): void;
  /** Everything, in the form another machine can merge. */
  content(): LibraryContent;
  /** Takes over whatever is newer in the content of another machine. */
  merge(content: LibraryContent): void;
  /** Gives up everything for this content plus some changes. */
  replace(content: LibraryContent, changes: Change[]): void;
  /** Starts a history of its own without one table, plus some changes. Old changes don't count. */
  startOver(without: TableName, changes: Change[]): void;
  /** Runs the listener after something changed here, whether by hand or by merging. */
  onChange(listener: () => void): void;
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
  const listeners: (() => void)[] = [];
  let store = createStore(machineId, readSaved(database));

  /** Stores the list and tells the listeners. Without a new one, the current list has changed. */
  function persist(changed: MergeableStore = store): void {
    database
      .prepare("INSERT OR REPLACE INTO documents VALUES ('library', ?)")
      .run(JSON.stringify(changed.getMergeableContent()));
    store = changed;
    for (const listener of listeners) listener();
  }
  function replaceWith(content: LibraryContent | undefined, changes: Change[]): void {
    persist(apply(createStore(machineId, content), changes));
  }
  function rows<Name extends TableName>(table: Name): Row<Name>[] {
    return Object.entries(store.getTable(table))
      .filter(([, cells]) => !cells["deleted"])
      .map(([id, cells]) => ({ ...cells, id }) as { id: string; order: string })
      .sort(byOrder) as Row<Name>[];
  }

  return {
    rows,
    wasDeleted: (table, id) => store.getCell(table, id, "deleted") === true,
    isLiveIn: (content, table, id) => isLive(createStore(machineId, content), table, id),
    isLiveAfterMerge(content, table, id) {
      const trial = createStore(machineId, undefined);
      trial.applyMergeableChanges(store.getMergeableContent());
      trial.applyMergeableChanges(content);
      return isLive(trial, table, id);
    },
    save(changes) {
      apply(store, changes);
      persist();
    },
    putBack(changes) {
      // A cell set to what it already holds keeps its old time, and an edit elsewhere would win.
      apply(store, changes.map(emptied));
      apply(store, changes);
      persist();
    },
    content: () => libraryContent.parse(store.getMergeableContent()),
    merge(content) {
      const before = String(store.getMergeableContentHashes());
      store.applyMergeableChanges(content);
      if (String(store.getMergeableContentHashes()) !== before) persist();
    },
    replace: replaceWith,
    startOver(without, changes) {
      const tables = Object.keys(syncedTables) as TableName[];
      const kept = tables
        .filter((table) => table !== without)
        .flatMap((table) => rows(table).map(({ id, ...cells }) => ({ table, id, cells })));
      replaceWith(undefined, [...kept, ...changes]);
    },
    onChange(listener) {
      listeners.push(listener);
    },
  };
}

/** A row that is there and not marked deleted. */
function isLive(store: MergeableStore, table: TableName, id: string): boolean {
  return store.hasRow(table, id) && store.getCell(table, id, "deleted") !== true;
}

/** TinyBase drops changes stamped more than 5 minutes ahead of its clock. Infinity keeps them. */
function createStore(machineId: string, content: LibraryContent | undefined): MergeableStore {
  const store = createMergeableStore(machineId, Date.now, Infinity).setTablesSchema(tinybaseSchema);
  return content ? store.setMergeableContent(content) : store;
}

/** The list this machine had when it stopped, if any. Throws if it is damaged. */
function readSaved(database: Database): LibraryContent | undefined {
  const saved = database.prepare("SELECT content FROM documents WHERE name = 'library'").get();
  return saved && libraryContent.parse(JSON.parse(String(saved["content"])));
}

// Rows are never dropped: a machine that was away needs the mark to delete its own copy.
function apply(store: MergeableStore, changes: Change[]): MergeableStore {
  store.transaction(() => {
    for (const { table, id, cells } of changes) store.setPartialRow(table, id, cells);
  });
  return store;
}

/** The same row, marked deleted and with every text changed. */
function emptied({ table, id, cells }: Change): Change {
  const texts = Object.entries(cells).map(([cell, value]): [string, string] => [cell, `${value}-`]);
  return { table, id, cells: { ...Object.fromEntries(texts), deleted: true } };
}

function byOrder(a: { order: string; id: string }, b: { order: string; id: string }): number {
  if (a.order === b.order) return a.id < b.id ? -1 : 1;
  return a.order < b.order ? -1 : 1;
}
