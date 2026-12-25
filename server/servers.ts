import { randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { MAX_NAME, type Server } from "../shared/library.ts";
import { GroupProblem } from "./errors.ts";
import { createNames } from "./named-lists.ts";
import { orderAtEnd } from "./order.ts";
import type { Change, LibraryStore } from "./storage/library-store.ts";
import type { Settings } from "./storage/settings.ts";

/** The machines that run this page. Links can belong to one of them. */
export type Servers = ReturnType<typeof createServers>;

const newKey = () => randomBytes(24).toString("hex");
const RETIRED_FOR = 30 * 24 * 60 * 60 * 1000;
/** Keys this machine stopped using, each with the time it stopped. Kept here, never synced. */
const retiredKeys = z.array(z.object({ key: z.string(), retiredAt: z.number() }));
type Retired = z.infer<typeof retiredKeys>[number];

function sameKey(given: string, right: string): boolean {
  const [a, b] = [Buffer.from(given), Buffer.from(right)];
  return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

/**
 * The keys this machine stopped using, kept in settings so a restart keeps them. Also which of the
 * other servers have used the current key since it was made (in memory: a restart starts again).
 */
function createOldKeys(settings: Settings, others: () => Server[]) {
  let seen = new Set<string>();
  const read = (): Retired[] => {
    const saved = settings.get("retired-keys");
    return saved === undefined ? [] : retiredKeys.parse(JSON.parse(saved));
  };
  const save = (retired: Retired[]): void => {
    settings.set("retired-keys", JSON.stringify(retired));
  };
  const inTime = (): Retired[] =>
    read().filter(({ retiredAt }) => Date.now() - retiredAt < RETIRED_FOR);
  const allSeen = (): boolean => others().every(({ id }) => seen.has(id));
  const clear = (): void => {
    if (read().length > 0) save([]);
  };
  return {
    /** The old keys still accepted: none once every other server has used the current key. */
    accepted: (): string[] => (allSeen() ? [] : inTime().map(({ key }) => key)),
    /** The current key was replaced by a new one. The old one stays accepted for a while. */
    renewed: (oldKey: string): void => {
      save([...inTime(), { key: oldKey, retiredAt: Date.now() }]);
      seen = new Set();
      if (allSeen()) clear();
    },
    /** Another server used the current key. Once all have, the old keys are forgotten. */
    confirmed: (sender: string): void => {
      if (!others().some(({ id }) => id === sender)) return;
      seen.add(sender);
      if (allSeen()) clear();
    },
  };
}

/** `thisServer` is the id of this machine, which is always in the list and has a key. */
export function createServers(library: LibraryStore, thisServer: string, settings: Settings) {
  const names = createNames(library, "servers");
  const all = (): Server[] =>
    library.rows("servers").map(({ id, name, address, key }) => ({ id, name, address, key }));
  const others = () => all().filter((server) => server.id !== thisServer);
  const self = (): Server => {
    const found = all().find((server) => server.id === thisServer);
    if (!found) throw new Error("This server is missing from its own list");
    return found;
  };
  const change = (id: string, cells: Partial<Omit<Server, "id">>): void => {
    changeServer(library, names, id, cells);
  };
  const oldKeys = createOldKeys(settings, others);
  const known = all().find((server) => server.id === thisServer);
  if (!known?.key) {
    const { name = "My server", address = "" } = known ?? {};
    library.save([entry(library, { id: thisServer, name, address, key: newKey() })]);
  }

  return {
    ...names,
    thisServer,
    all,
    self,
    /** All servers but this one. */
    others,
    isOther: (id: string) => id !== thisServer && all().some((server) => server.id === id),
    /** Whether a key is accepted now: the current one, or an old one that is still in time. */
    hasKey: (key: string): boolean =>
      [self().key, ...oldKeys.accepted()].some((right) => sameKey(key, right)),
    /** Records that `sender` used `key`. Only the current key counts as confirming it. */
    noteKey: (key: string, sender: string): void => {
      if (sameKey(key, self().key)) oldKeys.confirmed(sender);
    },
    setAddress: (id: string, address: string): void => {
      change(id, { address: new URL(address).origin });
    },
    /**
     * Makes a new key for this server. The others learn it with the next exchange. The old key
     * stays accepted until every other server has used the new one, or 30 days have passed.
     */
    renewKey: (): void => {
      oldKeys.renewed(self().key);
      change(thisServer, { key: newKey() });
    },
    /** Takes another server out of the group. */
    remove: (id: string): void => {
      names.require(id);
      if (id === thisServer) {
        throw new GroupProblem("Remove this server from the settings of another one.");
      }
      library.save([{ table: "servers", id, cells: { deleted: true } }]);
    },
    wasRemoved: (id: string): boolean => library.wasDeleted("servers", id),
    /**
     * Leaves the group and keeps a copy of the links. The history starts over, because marking the
     * others as deleted could reach a machine that is still in the group and remove them there.
     */
    leave: (me: Server): void => {
      // An unfinished join was one to the group that this server is not in any more.
      settings.remove("pending-joins");
      library.startOver("servers", [entry(library, me)]);
    },
    /** The change that puts a server in the list, under another name if its own is taken. */
    entryFor: (server: Server) => {
      const isFree = (name: string) => (names.find(name)?.id ?? server.id) === server.id;
      let { name } = server;
      for (let number = 2; !isFree(name); number++) {
        const ending = ` ${number}`;
        name = server.name.slice(0, MAX_NAME - ending.length) + ending;
      }
      return entry(library, { ...server, name });
    },
  };
}

function changeServer(
  library: LibraryStore,
  names: ReturnType<typeof createNames>,
  id: string,
  cells: Partial<Omit<Server, "id">>,
): void {
  names.require(id);
  library.save([{ table: "servers", id, cells }]);
}

function entry(library: LibraryStore, { id, ...cells }: Server) {
  const order = orderAtEnd(library.rows("servers"));
  return { table: "servers", id, cells: { ...cells, order, deleted: false } } satisfies Change;
}
