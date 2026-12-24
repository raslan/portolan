import { z } from "zod";
import { webAddress } from "./library.ts";

/** Another server to bring into the group, with what its own settings show. */
export const addServerInput = z.strictObject({
  address: webAddress,
  key: z.string().trim().min(1, "Paste the API key from that server's settings"),
  /** Where the others reach the server that is asked. */
  thisAddress: webAddress,
  /** What the owner agreed to lose: up to this many links on this server, and none elsewhere. */
  mayReplace: z.strictObject({ id: z.string(), links: z.int().min(0) }).optional(),
});

export const serverAddressInput = z.strictObject({ address: webAddress });

/** How the last exchange with a server went. */
const exchange = z.object({
  /** When it last worked, in milliseconds. Null if it has not since this server started. */
  workedAt: z.number().nullable(),
  /** Why it does not work now. Null if it does. */
  problem: z.string().nullable(),
});

/** What the settings show about the servers. Only for the owner. */
export const serverSettings = z.object({
  /** The API key of this server. The keys of the others never leave the servers. */
  key: z.string(),
  servers: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      address: z.string(),
      /** Null for this server, and until the first exchange. */
      exchange: exchange.nullable(),
    }),
  ),
});

export type AddServerInput = z.infer<typeof addServerInput>;
export type Exchange = z.infer<typeof exchange>;
export type ServerSettings = z.infer<typeof serverSettings>;
export type ServerDetails = ServerSettings["servers"][number];
