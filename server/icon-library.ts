import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { FoundIcon, IconSearchResult } from "../shared/icons.ts";

const MOST_RESULTS = 40;

const available = z.enum(["Yes", "No"]);
/** The part of selfh.st's index.json that is used. */
const index = z.array(
  z.object({
    Name: z.string(),
    Reference: z.string(),
    Light: available,
    Dark: available,
    Tags: z.string(),
  }),
);
export type IconIndex = z.infer<typeof index>;

/** The icons that ship with the app. */
export interface IconLibrary {
  search(text: string): IconSearchResult;
}

/** Where `scripts/fetch-icons.sh` puts selfh.st's icons and their index. */
export const ICONS_FOLDER = "icons";

export function openIconLibrary(): IconLibrary {
  const file = readFileSync(join(ICONS_FOLDER, "index.json"), "utf8");
  return createIconLibrary(index.parse(JSON.parse(file)));
}

export function createIconLibrary(icons: IconIndex): IconLibrary {
  const entries = icons.map((icon) => ({
    icon,
    name: icon.Name.toLowerCase(),
    text: `${icon.Name} ${icon.Reference} ${icon.Tags}`.toLowerCase(),
  }));

  return {
    search(text) {
      const search = text.trim().toLowerCase();
      const words = search.split(/\s+/);
      const matches = entries
        .filter((entry) => words.every((word) => entry.text.includes(word)))
        .sort((a, b) => rank(a.name, search) - rank(b.name, search) || compare(a.name, b.name));
      return {
        total: matches.length,
        icons: matches.slice(0, MOST_RESULTS).map(({ icon }) => describe(icon)),
      };
    },
  };
}

/** Exact names come first, then names that start with the search. */
function rank(name: string, search: string): number {
  if (name === search) return 0;
  return name.startsWith(search) ? 1 : 2;
}

function compare(a: string, b: string): number {
  return a < b ? -1 : 1;
}

function describe({ Name, Reference, Light, Dark }: IconIndex[number]): FoundIcon {
  const versions: FoundIcon["versions"] = [{ version: "color", icon: `library/${Reference}.webp` }];
  if (Light === "Yes") versions.push({ version: "light", icon: `library/${Reference}-light.webp` });
  if (Dark === "Yes") versions.push({ version: "dark", icon: `library/${Reference}-dark.webp` });
  return { name: Name, versions };
}
