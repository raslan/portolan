import type { Link, LinkChange, LinkInput, Named, PageData } from "@shared/library.ts";

/** The form field for a link's address in a scope. The server uses the same name for errors. */
export const addressField = (scope: Named) => `addresses.${scope.id}`;

/** Stands for "no server" in the form, because a choice in a list cannot be empty. */
export const NO_SERVER = "none";

/** A link's fields as the form holds them. Every scope has an entry: "" when it has no address of its own there. */
export interface LinkValues {
  name: string;
  url: string;
  icon: string;
  server: string | null;
  category: string;
  addresses: Record<string, string>;
}

/** The values a link's form starts with, from the page as it was when the form opened. */
export function valuesOf(link: Link, page: Pick<PageData, "categories" | "scopes">): LinkValues {
  return {
    name: link.name,
    url: link.url,
    icon: link.icon,
    server: link.server,
    category: page.categories.find(({ id }) => id === link.category)?.name ?? "",
    addresses: Object.fromEntries(
      page.scopes.map((scope) => [scope.id, link.addresses[scope.id] ?? ""]),
    ),
  };
}

/** The values the form holds now. */
export function readLinkForm(text: (name: string) => string, scopes: Named[]): LinkValues {
  const server = text("server");
  return {
    name: text("name"),
    url: text("url"),
    icon: text("icon"),
    server: server === NO_SERVER ? null : server,
    category: text("category"),
    addresses: Object.fromEntries(
      scopes.map((scope) => [scope.id, text(addressField(scope)).trim()]),
    ),
  };
}

/** A new link: the addresses that are filled in. */
export function newLink(values: LinkValues): LinkInput {
  const addresses = Object.entries(values.addresses).filter(([, address]) => address !== "");
  return { ...values, addresses: Object.fromEntries(addresses) };
}

/** What differs from the values the form opened with. An address that was cleared is "". */
export function changesSince(opened: LinkValues, values: LinkValues): LinkChange {
  const addresses = Object.entries(values.addresses).filter(
    ([scope, address]) => address !== (opened.addresses[scope] ?? ""),
  );
  return {
    ...(values.name !== opened.name && { name: values.name }),
    ...(values.url !== opened.url && { url: values.url }),
    ...(values.icon !== opened.icon && { icon: values.icon }),
    ...(values.server !== opened.server && { server: values.server }),
    ...(values.category !== opened.category && { category: values.category }),
    ...(addresses.length > 0 && { addresses: Object.fromEntries(addresses) }),
  };
}
