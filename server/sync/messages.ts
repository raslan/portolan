import { z } from "zod";
import { syncedTables } from "../../shared/library.ts";
import { type LibraryContent, libraryContent } from "../storage/mergeable-content.ts";

/** The header with the id of the machine that sends a request. Its key goes in Authorization. */
export const SENDER = "X-Start-Page-Server";

/** The status that tells another machine that it was removed. Used for nothing else. */
export const REMOVED = 410;

const filled = z.string().min(1);
const server = syncedTables.servers.extend({ id: filled, address: filled, key: filled }).strict();

/**
 * Everything a machine has. One bad value would spread to all machines and break the page on each,
 * so every row that is not deleted has to be complete and valid.
 */
export const sharedContent = libraryContent.refine(hasValidRows, "Some of the content is damaged.");

function hasValidRows([[tables]]: LibraryContent): boolean {
  return Object.entries(syncedTables).every(([name, schema]) =>
    Object.values(tables[name]?.[0] ?? {}).every(([cells]) => {
      if (cells["deleted"]?.[0] === true) return true;
      const values = Object.entries(cells).map(([cell, [value]]) => [cell, value]);
      return schema.safeParse(Object.fromEntries(values)).success;
    }),
  );
}

/** What a machine tells about itself to someone who has its key. */
export const introduction = z.object({
  id: filled,
  name: filled,
  links: z.number(),
  /** How many servers its group has, itself included. */
  servers: z.number(),
});

/** Asks a machine to give up its own list for this one. */
export const joinRequest = z.strictObject({
  content: sharedContent,
  /** The machine that asks. */
  from: server,
  /** How the asked machine is entered in the list. */
  entry: z.strictObject({ name: filled, address: filled, order: filled }),
  /** How many links the owner agreed to lose. */
  mayReplace: z.number(),
});

/** Asks a machine to take the sender into its group. */
export const welcomeRequest = z.strictObject({
  newcomer: server,
  /** Where the asked machine is reached, as the owner entered it. */
  address: filled,
});

export type Introduction = z.infer<typeof introduction>;
export type JoinRequest = z.infer<typeof joinRequest>;
export type WelcomeRequest = z.infer<typeof welcomeRequest>;
