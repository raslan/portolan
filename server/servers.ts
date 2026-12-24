import { randomBytes, timingSafeEqual } from "node:crypto";
import { MAX_NAME, type Server } from "../shared/library.ts";
import { GroupProblem } from "./errors.ts";
import { createNames } from "./named-lists.ts";
import { orderAtEnd } from "./order.ts";
import type { Change, LibraryStore } from "./storage/library-store.ts";

/** The machines that run this page. Links can belong to one of them. */
export type Servers = ReturnType<typeof createServers>;

const newKey = () => randomBytes(24).toString("hex");

/** `thisServer` is the id of this machine, which is always in the list and has a key. */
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
    others: () => all().filter((server) => server.id !== thisServer),
    hasKey: (key: string): boolean => {
      const [given, right] = [Buffer.from(key), Buffer.from(self().key)];
      return right.length > 0 && given.length === right.length && timingSafeEqual(given, right);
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
    leave: (me: Server): void => {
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

function entry(library: LibraryStore, { id, ...cells }: Server) {
  const order = orderAtEnd(library.rows("servers"));
  return { table: "servers", id, cells: { ...cells, order, deleted: false } } satisfies Change;
}
