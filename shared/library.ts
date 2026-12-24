import { z } from "zod";

/** A web address. Without http:// or https://, http:// is added. */
const webAddress = z
  .string()
  .trim()
  .min(1, "Enter an address")
  .transform((text) => (text.includes("://") ? text : `http://${text}`))
  .pipe(z.url({ protocol: /^https?$/, error: "Enter a web address, such as 192.168.1.10:8096" }));

const optionalName = z.string().trim().max(80, "Use 80 characters or fewer");
const shortName = optionalName.min(1, "Enter a name");
const id = z.string();

const linkBasics = { name: shortName, url: webAddress };
const namedCells = { name: shortName };

/** The tables that travel between machines. Every cell is text. */
export const syncedTables = {
  /** `server` and `category` hold ids. Empty means none. */
  links: z.object({ ...linkBasics, server: id, category: id }),
  scopes: z.object(namedCells),
  categories: z.object(namedCells),
  /** The machines that run this page. A row's id is the machine's own id. */
  servers: z.object(namedCells),
  /** The address of a link in one scope, when it differs from the main one. Empty means none. */
  addresses: z.object({ link: id, scope: id, url: z.string() }),
  /** Single choices, such as the default scope. The row's id says which. */
  choices: z.object({ value: z.string() }),
};

/** What the owner fills in for a link. `addresses` maps a scope's id to an address. */
export const linkInput = z.strictObject({
  ...linkBasics,
  addresses: z.record(id, webAddress),
  /** The id of one of the servers in settings. */
  server: id.nullable(),
  /** A name. A category that does not exist yet is created. Empty means none. */
  category: optionalName,
});

export const nameInput = z.strictObject(namedCells);
export const defaultScopeInput = z.strictObject({ id });
export const loginInput = z.strictObject({ password: z.string() });

/** Where something goes in its list: between these two. Null means the start or the end. */
export const placeInput = z.strictObject({ after: id.nullable(), before: id.nullable() });

/** Where a link goes, and the server or category it joins on the way, if that changes. */
export const linkPlaceInput = placeInput.extend({
  server: id.nullable().optional(),
  category: id.nullable().optional(),
});

const named = z.object({ ...namedCells, id });
const link = z.object({
  ...linkBasics,
  id,
  addresses: z.record(id, z.string()),
  server: id.nullable(),
  category: id.nullable(),
});

/** Everything the page needs to draw itself. Lists are in display order. */
export const pageData = z.object({
  canEdit: z.boolean(),
  links: z.array(link),
  scopes: z.array(named),
  categories: z.array(named),
  /** The machines that run this page, and the id of the one that answered. */
  servers: z.array(named),
  thisServer: id,
  /** The scope for a browser that has not chosen one. Null when there are no scopes. */
  defaultScope: id.nullable(),
});

/** The body of every failed request. `fields` maps a form field to its message. */
export const failure = z.object({
  message: z.string(),
  fields: z.record(z.string(), z.string()).optional(),
});

export type LinkInput = z.infer<typeof linkInput>;
export type Link = z.infer<typeof link>;
export type Place = z.infer<typeof placeInput>;
export type LinkPlace = z.infer<typeof linkPlaceInput>;
/** A scope, server or category. */
export type Named = z.infer<typeof named>;
export type PageData = z.infer<typeof pageData>;
export type Failure = z.infer<typeof failure>;

/** The lists the owner fills freely. Servers are not one: each stands for a real machine. */
export const NAMED_LISTS = ["scopes", "categories"] as const;
export type NamedList = (typeof NAMED_LISTS)[number];

/** Where a link leads in a scope: that scope's address, or else the main one. */
export function addressIn(scopeId: string | null, link: Link): string {
  return (scopeId !== null && link.addresses[scopeId]) || link.url;
}

/** The list with one item moved to its new place. It stays put if both neighbours are gone. */
export function moveTo<Item extends { id: string }>(items: Item[], id: string, place: Place) {
  const from = items.findIndex((item) => item.id === id);
  const others = items.filter((item) => item.id !== id);
  const after = others.findIndex((item) => item.id === place.after);
  const before = others.findIndex((item) => item.id === place.before);
  const to = after >= 0 ? after + 1 : before >= 0 ? before : from;
  return others.toSpliced(to, 0, ...items.slice(from, from + 1));
}
