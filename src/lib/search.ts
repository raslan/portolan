import type { Link } from "@shared/library.ts";

/** The links whose name contains every word of the search. */
export function searchLinks(links: Link[], search: string): Link[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return links.filter((link) => {
    const text = link.name.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
