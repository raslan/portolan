import { z } from "zod";
import { libraryContent } from "../storage/mergeable-content.ts";

/** The header with the id of the machine that sends a request. Its key goes in Authorization. */
export const SENDER = "X-Start-Page-Server";

const filled = z.string().min(1);
const server = z.strictObject({ id: filled, name: filled, address: filled, key: filled });

/** What a machine tells about itself to someone who has its key. */
export const introduction = z.object({
  id: filled,
  name: filled,
  links: z.number(),
  /** How many servers its group has, itself included. */
  servers: z.number(),
});

/** Everything the sender has. The answer is everything the asked machine has then. */
export const exchangeRequest = libraryContent;

/** Asks a machine to give up its own list for this one. */
export const joinRequest = z.strictObject({
  content: libraryContent,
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
