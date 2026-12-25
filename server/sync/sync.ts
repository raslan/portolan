import type { Exchange } from "../../shared/servers.ts";
import { NotInGroup, Refusal, RemovedFromGroup, ServerRefuses } from "../errors.ts";
import type { Background } from "../background.ts";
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

export function createSync(
  store: LibraryStore,
  { links, servers }: Library,
  uploads: Uploads,
  background: Background,
) {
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
    await fetchPictures(other, links.list(), uploads, background);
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

/** Copies the pictures that the shared list names and this machine does not have. */
async function fetchPictures(
  other: ReturnType<typeof otherServer>,
  links: { icon: string }[],
  uploads: Uploads,
  background: Background,
): Promise<void> {
  for (const { icon } of links) {
    const content = uploads.isMissing(icon) && (await other.icon(icon));
    if (content) uploads.addCopy(icon, content);
  }
  const name = background.missing();
  const content = name && (await other.background(name));
  if (content) background.addCopy(name, content);
}

/** Refuses a sender that is not in the list, or was removed and is not added back. See sync.md. */
function checkSender(
  store: LibraryStore,
  servers: Library["servers"],
  sender: string,
  content: LibraryContent,
): void {
  if (!servers.wasRemoved(sender)) {
    if (!servers.isOther(sender)) {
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
