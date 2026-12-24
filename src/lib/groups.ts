import type { Link, LinkPlace, PageData } from "@shared/library.ts";
import { placeAt } from "@/lib/place";

export const VIEWS = ["all", "server", "category"] as const;
export type View = (typeof VIEWS)[number];

export interface LinkGroup {
  /** The id of the server or category. Null for the links without one. */
  id: string | null;
  /** Null when the links are not grouped. */
  name: string | null;
  links: Link[];
}

/** The links as the view shows them. Groups keep their own order; links without one come last. */
export function groupLinks(links: Link[], view: View, page: PageData): LinkGroup[] {
  if (view === "all") return [{ id: null, name: null, links }];
  const [names, rest] =
    view === "server" ? [page.servers, "No server"] : [page.categories, "No category"];
  return [...names, { id: null, name: rest }]
    .map(({ id, name }) => ({ id, name, links: links.filter((link) => link[view] === id) }))
    .filter((group) => group.links.length > 0);
}

/** Where a link goes when it is dropped at `index` of a group. */
export function linkPlaceAt(group: LinkGroup, view: View, id: string, index: number): LinkPlace {
  const place = placeAt(group.links, id, index);
  return view === "all" ? place : { ...place, [view]: group.id };
}
