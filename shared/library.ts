import { z } from "zod";

/** A web address. Without http:// or https://, http:// is added. */
const webAddress = z
  .string()
  .trim()
  .min(1, "Enter an address")
  .transform((text) => (text.includes("://") ? text : `http://${text}`))
  .pipe(z.url({ protocol: /^https?$/, error: "Enter a web address, such as 192.168.1.10:8096" }));

/** What the owner fills in for a link. */
export const linkInput = z.strictObject({
  name: z.string().trim().min(1, "Give the link a name").max(80, "Use 80 characters or fewer"),
  url: webAddress,
});

/** The tables that travel between machines. Every cell is text. */
export const syncedTables = { links: linkInput };

export const link = z.object({ ...linkInput.shape, id: z.string() });

/** Everything the page needs to draw itself. Links are in display order. */
export const pageData = z.object({
  canEdit: z.boolean(),
  links: z.array(link),
});

export const loginInput = z.strictObject({ password: z.string() });

/** The body of every failed request. `fields` maps a form field to its message. */
export const failure = z.object({
  message: z.string(),
  fields: z.record(z.string(), z.string()).optional(),
});

export type LinkInput = z.infer<typeof linkInput>;
export type Link = z.infer<typeof link>;
export type PageData = z.infer<typeof pageData>;
export type Failure = z.infer<typeof failure>;
