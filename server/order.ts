import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";
import { moveTo, type NamedList, type Place } from "../shared/library.ts";
import type { Change, LibraryStore } from "./storage/library-store.ts";

interface Ordered {
  id: string;
  order: string;
}

/** The order key that puts something after all of these rows. */
export function orderAtEnd(rows: Ordered[]): string {
  return generateKeyBetween(rows.at(-1)?.order, null);
}

/** The changes that move one row of a table to its new place. */
export function moveChanges(
  library: LibraryStore,
  table: "links" | "servers" | NamedList,
  id: string,
  place: Place,
): Change[] {
  const moved = moveTo<Ordered>(library.rows(table), id, place);
  return newOrders(moved, id).map((row) => ({ table, id: row.id, cells: { order: row.order } }));
}

/** The rows that need a new order key so that all of them sort in the given sequence. */
export function newOrders(rows: Ordered[], movedId: string): Ordered[] {
  const at = rows.findIndex((row) => row.id === movedId);
  const previous = rows[at - 1]?.order ?? null;
  const next = rows[at + 1]?.order ?? null;
  if (previous === null || next === null || previous < next) {
    return [{ id: movedId, order: generateKeyBetween(previous, next) }];
  }
  // Machines that were apart can hand out the same key. Nothing fits between, so renumber.
  const keys = generateNKeysBetween(null, null, rows.length);
  return rows.map((row, index) => ({ id: row.id, order: keys[index] ?? row.order }));
}
