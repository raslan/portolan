import { z } from "zod";

/** The file types an uploaded icon can have, with their content types. */
export const UPLOAD_TYPES = { svg: "image/svg+xml", webp: "image/webp" } as const;
export type UploadType = keyof typeof UPLOAD_TYPES;

const REFERENCE = "[a-z0-9-]+";
/** What selfh.st calls an icon. */
export const iconReference = z.string().regex(new RegExp(`^${REFERENCE}$`));

/**
 * Says which icon a link has: one that ships with the app, or an uploaded one named after its
 * content. It is also the path the icon is served from, below /icons/.
 */
export const iconName = z
  .string()
  .regex(
    new RegExp(
      `^(library/${REFERENCE}\\.webp|uploads/[0-9a-f]{64}\\.(${Object.keys(UPLOAD_TYPES).join("|")}))$`,
    ),
    "Pick an icon again",
  );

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
