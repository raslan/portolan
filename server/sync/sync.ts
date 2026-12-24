import type { Exchange } from "../../shared/servers.ts";
import { NotInGroup, Refusal, RemovedFromGroup, ServerRefuses } from "../errors.ts";
import type { Library } from "../library.ts";
import type { LibraryStore } from "../storage/library-store.ts";
import type { LibraryContent } from "../storage/mergeable-content.ts";
import type { Uploads } from "../uploads.ts";
import { REMOVED } from "./messages.ts";
import { otherServer } from "./other-server.ts";

const EVERY = 30_000;
const AFTER_A_CHANGE = 100;

/** Keeps this machine and all others the same. */
export type Sync = ReturnType<typeof createSync>;

export function createSync(store: LibraryStore, { links, servers }: Library, uploads: Uploads) {
  const exchanges = new Map<string, Exchange>();
  const queues = new Map<string, Promise<void>>();
  const findOther = (id: string) => servers.others().find((server) => server.id === id);

  function merge(content: LibraryContent): void {
    const me = servers.self();
    store.merge(content);
    if (servers.wasRemoved(me.id)) servers.leave(me);
  }

  /** Looks the server up each time: it can be removed or changed while an exchange waits. */
  async function exchangeWith(id: string): Promise<void> {
    const server = findOther(id);
    if (!server) return;
    const other = otherServer(server, servers.thisServer);
    const theirs = await other.exchange(store.content());
    if (!findOther(id)) return;
    merge(theirs);
    for (const { icon } of links.list()) {
      const content = uploads.isMissing(icon) && (await other.icon(icon));
      if (content) uploads.addCopy(icon, content);
    }
    exchanges.set(id, { workedAt: Date.now(), problem: null });
  }

  function noteProblem(id: string, error: unknown): void {
    if (error instanceof ServerRefuses && error.status === REMOVED) {
      servers.leave(servers.self());
      return;
    }
    const expected = error instanceof Refusal;
    if (!expected) console.error(error);
    const problem = expected ? error.message : "Something broke. The log has the details.";
    exchanges.set(id, { workedAt: exchanges.get(id)?.workedAt ?? null, problem });
  }

  return {
    /** Exchanges with all others at once, and with each of them one exchange after another. */
    async syncNow(): Promise<void> {
      await Promise.all(
        servers.others().map(({ id }) => {
          const earlier = queues.get(id) ?? Promise.resolve();
          const next = earlier
            .then(() => exchangeWith(id))
            .catch((error: unknown) => {
              noteProblem(id, error);
            });
          queues.set(id, next);
          return next;
        }),
      );
    },

    /** Another machine sends what it has. It gets what this machine has then. */
    receive(sender: string, content: LibraryContent): LibraryContent {
      checkSender(store, servers, sender, content);
      merge(content);
      exchanges.set(sender, { workedAt: Date.now(), problem: null });
      return store.content();
    },

    /** How the last exchange with a server went. */
    exchangeOf: (id: string): Exchange | null => exchanges.get(id) ?? null,
  };
}

/**
 * Refuses a sender that is not in the list, or that was removed and is not added back. A removed
 * server is added back when the content comes from a group that lists this one and the merge leaves
 * the server there. A server that left starts a history of its own, which lists no one else, so it
 * stays out. A join can reach a server that still has the removal before the removal is undone
 * everywhere, so this is checked before the merge.
 */
function checkSender(
  store: LibraryStore,
  servers: Library["servers"],
  sender: string,
  content: LibraryContent,
): void {
  if (!servers.wasRemoved(sender)) {
    if (!servers.others().some((server) => server.id === sender)) {
      throw new NotInGroup("This server is not in the list there.");
    }
    return;
  }
  const addedBack =
    store.isLiveIn(content, "servers", servers.thisServer) &&
    store.isLiveAfterMerge(content, "servers", sender);
  if (!addedBack) throw new RemovedFromGroup("This server was removed from the group.");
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
