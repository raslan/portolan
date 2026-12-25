import { z } from "zod";
import { syncedTables } from "../../shared/library.ts";
import { isOrderKey } from "../order.ts";
import { type LibraryContent, libraryContent } from "../storage/mergeable-content.ts";

/**
 * The header with the id of the machine that sends a request. Its key goes in Authorization. It
 * keeps its first name, so that servers of different versions still sync while they are updated.
 */
export const SENDER = "X-Start-Page-Server";

/** The status that tells another machine that it was removed. Used for nothing else. */
export const REMOVED = 410;

const filled = z.string().min(1);
const server = syncedTables.servers.extend({ id: filled, address: filled, key: filled }).strict();

/**
 * Everything a machine has. One bad value would spread to all machines and break the page on each,
 * so every row that is not deleted has to be valid.
 */
export const sharedContent = libraryContent.refine(hasValidRows, "Some of the content is damaged.");

function hasValidRows([[tables]]: LibraryContent): boolean {
  return Object.entries(syncedTables).every(([table, schema]) => {
    // What has a name is shown in a list that the owner can reorder.
    const isOrdered = "name" in schema.shape;
    return Object.values(tables[table]?.[0] ?? {}).every(([cells]) => {
      if (cells["deleted"]?.[0] === true) return true;
      if (isOrdered && !isOrderKey(cells["order"]?.[0])) return false;
      return fits(schema, (cell) => cells[cell]?.[0] ?? "");
    });
  });
}

/** Whether the values are what the schema makes of them. A missing cell counts as empty text. */
function fits({ shape }: z.ZodObject, valueOf: (cell: string) => unknown): boolean {
  return Object.entries(shape).every(([cell, type]) => {
    const result = z.safeParse(type, valueOf(cell));
    return result.success && result.data === valueOf(cell);
  });
}

const { name } = syncedTables.servers.shape;

/** What a machine tells about itself to someone who has its key. */
export const introduction = z.object({
  id: filled,
  name,
  links: z.number(),
  /** How many servers its group has, itself included. */
  servers: z.number(),
  /** The ids of those servers, itself included. */
  members: z.array(filled),
  /** The ids of servers that may have taken over its list, without it having heard so. */
  awaits: z.array(filled).default([]),
});

/** Asks a machine to give up its own list for this one. */
export const joinRequest = z.strictObject({
  content: sharedContent,
  /** The machine that asks. */
  from: server,
  /** How the asked machine is entered in the list. */
  entry: z.strictObject({ name, address: filled, order: z.string().refine(isOrderKey) }),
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
