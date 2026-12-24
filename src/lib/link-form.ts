import type { LinkInput, Named } from "@shared/library.ts";

/** The form field for a link's address in a scope. The server uses the same name for errors. */
export const addressField = (scope: Named) => `addresses.${scope.id}`;

/** Stands for "no server" in the form, because a choice in a list cannot be empty. */
export const NO_SERVER = "none";

export function readLinkForm(text: (name: string) => string, scopes: Named[]): LinkInput {
  const addresses = scopes
    .map((scope) => [scope.id, text(addressField(scope)).trim()] as const)
    .filter(([, address]) => address !== "");
  const server = text("server");
  return {
    name: text("name"),
    url: text("url"),
    icon: text("icon"),
    addresses: Object.fromEntries(addresses),
    server: server === NO_SERVER ? null : server,
    category: text("category"),
  };
}
