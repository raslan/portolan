import { z } from "zod";
import { iconName } from "./icons.ts";

/** A web address. Without http:// or https://, http:// is added. */
export const webAddress = z
  .string()
  .trim()
  .min(1, "Enter an address")
  .transform((text) => (text.includes("://") ? text : `http://${text}`))
  .pipe(z.url({ protocol: /^https?$/, error: "Enter a web address, such as 192.168.1.10:8096" }));

/** The most characters a name can have. */
export const MAX_NAME = 80;
const optionalName = z.string().trim().max(MAX_NAME, `Use ${MAX_NAME} characters or fewer`);
const shortName = optionalName.min(1, "Enter a name");
const id = z.string();

/** `icon` is empty for a link that shows its first letter instead. */
const linkBasics = { name: shortName, url: webAddress, icon: iconName.or(z.literal("")) };
const namedCells = { name: shortName };

/** The tables that travel between machines. Every cell is text. */
export const syncedTables = {
  /** `server` and `category` hold ids. Empty means none. */
  links: z.object({ ...linkBasics, server: id, category: id }),
  scopes: z.object(namedCells),
  categories: z.object(namedCells),
  /** The machines that run this page. A row's id is the machine's own id. The key is secret. */
  servers: z.object({ ...namedCells, address: z.string(), key: z.string() }),
  /** The address of a link in one scope, when it differs from the main one. Empty means none. */
  addresses: z.object({ link: id, scope: id, url: webAddress.or(z.literal("")) }),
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

/** What changes on a link: only the fields sent. An address sent as "" clears that scope's own address. */
export const linkChange = linkInput.partial().extend({
  addresses: z.record(id, webAddress.or(z.literal(""))).optional(),
});

export const nameInput = z.strictObject(namedCells);
export const defaultScopeInput = z.strictObject({ id });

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
  /** Nobody has set the password of this server yet. */
  needsPassword: z.boolean(),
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
  /** The links that would be lost. The request can be repeated with permission to lose them. */
  replaces: z.object({ id, server: z.string(), links: z.number() }).optional(),
});

/** A machine that runs this page. Its address is empty until the owner has set it. */
export type Server = z.infer<typeof syncedTables.servers> & { id: string };
export type LinkInput = z.infer<typeof linkInput>;
export type LinkChange = z.infer<typeof linkChange>;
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
