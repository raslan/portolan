import type { Exchange } from "../../shared/servers.ts";
import { NotInGroup, Refusal, RemovedFromGroup, ServerRefuses } from "../errors.ts";
import type { Library } from "../library.ts";
import { REMOVED } from "../routes/failures.ts";
import type { Server } from "../servers.ts";
import type { LibraryStore } from "../storage/library-store.ts";
import type { LibraryContent } from "../storage/mergeable-content.ts";
import type { Uploads } from "../uploads.ts";
import { otherServer } from "./other-server.ts";

const EVERY = 30_000;
const AFTER_A_CHANGE = 100;

/** Keeps this machine and all others the same. */
export type Sync = ReturnType<typeof createSync>;

export function createSync(store: LibraryStore, { links, servers }: Library, uploads: Uploads) {
  const exchanges = new Map<string, Exchange>();
  const queues = new Map<string, Promise<void>>();
  const isInGroup = (id: string) => servers.others().some((server) => server.id === id);

  async function exchangeWith(server: Server): Promise<void> {
    const other = otherServer(server, servers.thisServer);
    const theirs = await other.exchange(store.content());
    // This machine may have left the group while it waited for the answer.
    if (!isInGroup(server.id)) return;
    store.merge(theirs);
    for (const { icon } of links.list()) {
      const content = uploads.isMissing(icon) && (await other.icon(icon));
      if (content) uploads.addCopy(icon, content);
    }
    exchanges.set(server.id, { workedAt: Date.now(), problem: null });
  }

  function noteProblem(server: Server, error: unknown): void {
    if (error instanceof ServerRefuses && error.status === REMOVED) {
      servers.leave();
      return;
    }
    const expected = error instanceof Refusal;
    if (!expected) console.error(error);
    const problem = expected ? error.message : "Something broke. The log has the details.";
    exchanges.set(server.id, { workedAt: exchanges.get(server.id)?.workedAt ?? null, problem });
  }

  return {
    /** Exchanges with all others at once, and with each of them one exchange after another. */
    async syncNow(): Promise<void> {
      await Promise.all(
        servers.others().map((server) => {
          const earlier = queues.get(server.id) ?? Promise.resolve();
          const next = earlier
            .then(() => exchangeWith(server))
            .catch((error: unknown) => {
              noteProblem(server, error);
            });
          queues.set(server.id, next);
          return next;
        }),
      );
    },

    /** Another machine sends what it has. It gets what this machine has then. */
    receive(sender: string, content: LibraryContent): LibraryContent {
      if (servers.wasRemoved(sender)) {
        throw new RemovedFromGroup("This server was removed from the group.");
      }
      if (!isInGroup(sender)) throw new NotInGroup("This server is not in the list there.");
      store.merge(content);
      exchanges.set(sender, { workedAt: Date.now(), problem: null });
      return store.content();
    },

    /** How the last exchange with a server went. */
    exchangeOf: (id: string): Exchange | null => exchanges.get(id) ?? null,
  };
}

/** Syncs now, after each change and every half minute. Returns how to stop. */
export function keepSyncing(store: LibraryStore, sync: Sync): () => void {
  let soon: NodeJS.Timeout | undefined;
  store.onChange(() => {
    clearTimeout(soon);
    soon = setTimeout(() => void sync.syncNow(), AFTER_A_CHANGE);
  });
  const regularly = setInterval(() => void sync.syncNow(), EVERY);
  void sync.syncNow();
  return () => {
    clearTimeout(soon);
    clearInterval(regularly);
  };
}
