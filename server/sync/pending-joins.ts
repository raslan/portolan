import { z } from "zod";
import type { Settings } from "../storage/settings.ts";

/** How long a yes to losing links counts. The links can be other ones by then. */
const AGREED_FOR = 60 * 60 * 1000;

const pendingJoins = z.record(
  z.string(),
  z.object({ newcomer: z.enum(["us", "them"]), agreed: z.number(), startedAt: z.number() }),
);

/** Which server gives up its list, and how many links the owner agreed to lose. */
export interface PendingJoin {
  newcomer: "us" | "them";
  agreed: number;
}

export type PendingJoins = ReturnType<typeof createPendingJoins>;

/**
 * The joins this machine started and has not seen end, by the id of the other server. Kept in the
 * settings, so that a retry finishes the same join also after a restart.
 */
export function createPendingJoins(settings: Settings) {
  const read = () => pendingJoins.parse(JSON.parse(settings.get("pending-joins") ?? "{}"));
  const save = (joins: z.infer<typeof pendingJoins>): void => {
    settings.set("pending-joins", JSON.stringify(joins));
  };
  return {
    find(id: string): PendingJoin | undefined {
      const join = read()[id];
      if (!join) return undefined;
      const isRecent = Date.now() - join.startedAt < AGREED_FOR;
      return { newcomer: join.newcomer, agreed: isRecent ? join.agreed : 0 };
    },
    /** The ids of the servers that may have taken over the list of this one already. */
    awaited: (): string[] =>
      Object.entries(read())
        .filter(([, { newcomer }]) => newcomer === "them")
        .map(([id]) => id),
    remember(id: string, join: PendingJoin): void {
      save({ ...read(), [id]: { ...join, startedAt: Date.now() } });
    },
    forget(id: string): void {
      const { [id]: ended, ...others } = read();
      if (ended) save(others);
    },
    /** This machine took over another list, so nobody has a copy of its own any more. */
    forgetAll: (): void => {
      save({});
    },
  };
}
