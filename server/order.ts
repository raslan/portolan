import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";
import type { NamedList, Place } from "../shared/library.ts";
import type { Change, LibraryStore } from "./storage/library-store.ts";

interface Ordered {
  id: string;
  order: string;
}

/** Whether something can be sorted by this value, and moved next to what has it. */
export function isOrderKey(value: unknown): boolean {
  if (typeof value !== "string") return false;
  try {
    generateKeyBetween(value, null);
    return true;
  } catch (error) {
    // The library has no other way to say that a key is not one of its own.
    if (error instanceof Error) return false;
    throw error;
  }
}

/** The order key that puts something after all of these rows. */
export function orderAtEnd(rows: Ordered[]): string {
  return generateKeyBetween(rows.at(-1)?.order, null);
}

/** The changes that move one row of a table to its new place. */
export function moveChanges(
  library: LibraryStore,
  table: "links" | NamedList,
  id: string,
  place: Place,
): Change[] {
  const moved = moveTo(library.rows(table), id, place);
  return newOrders(moved, id).map((row) => ({ table, id: row.id, cells: { order: row.order } }));
}

/** The rows with one moved to its new place. It stays put if both neighbours are gone. */
function moveTo(rows: Ordered[], id: string, place: Place): Ordered[] {
  const from = rows.findIndex((row) => row.id === id);
  const others = rows.filter((row) => row.id !== id);
  const after = others.findIndex((row) => row.id === place.after);
  const before = others.findIndex((row) => row.id === place.before);
  const to = after >= 0 ? after + 1 : before >= 0 ? before : from;
  return others.toSpliced(to, 0, ...rows.slice(from, from + 1));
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
