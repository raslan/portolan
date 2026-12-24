import { z } from "zod";

/** A web address. Without http:// or https://, http:// is added. */
const webAddress = z
  .string()
  .trim()
  .min(1, "Enter an address")
  .transform((text) => (text.includes("://") ? text : `http://${text}`))
  .pipe(z.url({ protocol: /^https?$/, error: "Enter a web address, such as 192.168.1.10:8096" }));

const shortName = z.string().trim().min(1, "Enter a name").max(80, "Use 80 characters or fewer");

const linkCells = { name: shortName, url: webAddress };
const scopeCells = { name: shortName };

/** The tables that travel between machines. Every cell is text. */
export const syncedTables = {
  links: z.object(linkCells),
  scopes: z.object(scopeCells),
  /** The address of a link in one scope, when it differs from the main one. Empty means none. */
  addresses: z.object({ link: z.string(), scope: z.string(), url: z.string() }),
  /** Single choices, such as the default scope. The row's id says which. */
  choices: z.object({ value: z.string() }),
};

/** What the owner fills in for a link. `addresses` maps a scope's id to an address. */
export const linkInput = z.strictObject({
  ...linkCells,
  addresses: z.record(z.string(), webAddress),
});

export const scopeInput = z.strictObject(scopeCells);
export const defaultScopeInput = z.strictObject({ id: z.string() });
export const loginInput = z.strictObject({ password: z.string() });

const id = z.string();
const link = z.object({ ...linkInput.shape, id });
const scope = z.object({ ...scopeCells, id });

/** Everything the page needs to draw itself. Lists are in display order. */
export const pageData = z.object({
  canEdit: z.boolean(),
  links: z.array(link),
  scopes: z.array(scope),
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
export type Scope = z.infer<typeof scope>;
export type PageData = z.infer<typeof pageData>;
export type Failure = z.infer<typeof failure>;

/** Where a link leads in a scope: that scope's address, or else the main one. */
export function addressIn(scopeId: string | null, link: Link): string {
  return (scopeId !== null && link.addresses[scopeId]) || link.url;
}
