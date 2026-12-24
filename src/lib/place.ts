import type { Place } from "@shared/library.ts";

/** The place between its neighbours for something dropped at `index` of a list. */
export function placeAt(items: { id: string }[], id: string, index: number): Place {
  const others = items.filter((item) => item.id !== id);
  return { after: others[index - 1]?.id ?? null, before: others[index]?.id ?? null };
}
