import type { Link, PageData } from "@shared/library.ts";

/** The links that have every word of the search in their name, server or category. */
export function searchLinks(page: PageData, search: string): Link[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const names = new Map([...page.servers, ...page.categories].map(({ id, name }) => [id, name]));
  return page.links.filter((link) => {
    const text = [link.name, names.get(link.server ?? ""), names.get(link.category ?? "")]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
