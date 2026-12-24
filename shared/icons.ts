import { z } from "zod";

/**
 * Says which icon a link has: one that ships with the app, or an uploaded one named after its
 * content. It is also the path the icon is served from, below /icons/.
 */
export const iconName = z
  .string()
  .regex(/^(library\/[a-z0-9-]+\.webp|uploads\/[0-9a-f]{64}\.(webp|svg))$/, "Pick an icon again");

/** Light is a white silhouette and dark a black one. */
const iconVersion = z.enum(["color", "light", "dark"]);

const foundIcon = z.object({
  name: z.string(),
  versions: z.array(z.object({ version: iconVersion, icon: iconName })),
});

/** The best matches for a search, and how many there are in all. */
export const iconSearchResult = z.object({ total: z.number(), icons: z.array(foundIcon) });
export const uploadedIcon = z.object({ icon: iconName });

export type FoundIcon = z.infer<typeof foundIcon>;
export type IconSearchResult = z.infer<typeof iconSearchResult>;
