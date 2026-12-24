import { randomBytes, timingSafeEqual } from "node:crypto";
import { GroupProblem } from "./errors.ts";
import { createNames } from "./named-lists.ts";
import { orderAtEnd } from "./order.ts";
import type { Change, LibraryStore } from "./storage/library-store.ts";

/** A machine that runs this page. */
export interface Server {
  id: string;
  name: string;
  /** Empty until the owner has set it. */
  address: string;
  /** Lets other machines sync with this one. */
  key: string;
}

/** The machines that run this page. Links can belong to one of them. */
export type Servers = ReturnType<typeof createServers>;

const newKey = () => randomBytes(24).toString("hex");

/** `thisServer` is the id of this machine, which is always in the list. */
export function createServers(library: LibraryStore, thisServer: string) {
  const names = createNames(library, "servers");
  const all = (): Server[] =>
    library.rows("servers").map(({ id, name, address, key }) => ({ id, name, address, key }));
  const self = (): Server => {
    const found = all().find((server) => server.id === thisServer);
    if (!found) throw new Error("This server is missing from its own list");
    return found;
  };
  const change = (id: string, cells: Partial<Omit<Server, "id">>): void => {
    names.require(id);
    library.save([{ table: "servers", id, cells }]);
  };

  if (!all().some((server) => server.id === thisServer)) {
    const cells = { name: "My server", key: newKey(), order: orderAtEnd(library.rows("servers")) };
    library.save([{ table: "servers", id: thisServer, cells }]);
  }

  return {
    ...names,
    thisServer,
    all,
    self,
    /** All servers but this one. */
    others: () => all().filter((server) => server.id !== thisServer),
    hasKey: (key: string): boolean => {
      const [given, right] = [Buffer.from(key), Buffer.from(self().key)];
      return given.length === right.length && timingSafeEqual(given, right);
    },
    setAddress: (id: string, address: string): void => {
      change(id, { address: new URL(address).origin });
    },
    /** Makes a new key for this server. The others learn it with the next exchange. */
    renewKey: (): void => {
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
    leave: (): void => {
      library.startOver((table, id) => table !== "servers" || id === thisServer);
    },
    /** The change that puts a server in the list, under another name if its own is taken. */
    entryFor: ({ id, name, address, key }: Server): Change & { table: "servers" } => {
      const isFree = (candidate: string) => (names.find(candidate)?.id ?? id) === id;
      let free = name;
      for (let number = 2; !isFree(free); number++) free = `${name} ${number}`;
      const order = orderAtEnd(library.rows("servers"));
      return { table: "servers", id, cells: { name: free, address, key, order, deleted: false } };
    },
  };
}
