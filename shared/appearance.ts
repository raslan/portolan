import { z } from "zod";
import { webAddress } from "./library.ts";

/** The id of a theme or font. It is written into the page, so nothing else may pass. */
const id = z.string().regex(/^[a-z0-9-]{1,32}$/);

/** How this machine's page looks. Only what is given changes. */
export const appearanceInput = z.strictObject({ theme: id.optional(), font: id.optional() });

/** The address of a picture to use as background. */
export const backgroundAddressInput = z.strictObject({ url: webAddress });

/** The background after a change: the path of the picture, or null for none. */
export const savedBackground = z.object({ background: z.string().nullable() });

export type AppearanceInput = z.infer<typeof appearanceInput>;
