import type { AddServerInput } from "../../shared/servers.ts";
import { GroupProblem, LosesLinks } from "../errors.ts";
import type { Library } from "../library.ts";
import type { Server } from "../servers.ts";
import type { LibraryStore } from "../storage/library-store.ts";
import type { LibraryContent } from "../storage/mergeable-content.ts";
import type { Introduction, JoinRequest, WelcomeRequest } from "./messages.ts";
import { otherServer } from "./other-server.ts";

/** Bringing servers together. The newcomer always takes over the list of the group. */
export type Joining = ReturnType<typeof createJoining>;

export function createJoining(store: LibraryStore, { links, servers }: Library) {
  const introduce = (): Introduction => ({
    id: servers.thisServer,
    name: servers.self().name,
    links: links.list().length,
    servers: servers.all().length,
  });

  /** Makes sure a server can be reached from here, and is the one it says it is. */
  async function requireReachable(server: Server): Promise<void> {
    const answer = await otherServer(server, servers.thisServer)
      .introduce()
      .catch((cause: unknown) => {
        const { name } = servers.self();
        const message = `${name} can't reach ${server.name} at ${server.address}. Check that address.`;
        throw new GroupProblem(message, { cause });
      });
    if (answer.id !== server.id) {
      throw new GroupProblem(`${server.address} leads to another server.`);
    }
  }

  return {
    introduce,

    /** Adds the server at an address: it joins this group, or this server joins its group. */
    async add({ address, key, thisAddress, mayReplace }: AddServerInput): Promise<void> {
      const access = { address: new URL(address).origin, key };
      const other = otherServer(access, servers.thisServer);
      const [us, them] = [introduce(), await other.introduce()];
      const newcomer = findNewcomer(us, them);
      requirePermission(newcomer, mayReplace);
      servers.setAddress(servers.thisServer, thisAddress);

      if (newcomer === us) {
        const content = await other.welcome({ newcomer: servers.self(), address: access.address });
        store.replace(content, []);
      } else {
        const { name = them.name, order = "" } = servers.entryFor({ ...them, ...access }).cells;
        const entry = { name, order, address: access.address };
        const from = servers.self();
        store.merge(await other.join({ content: store.content(), from, entry, mayReplace }));
      }
    },

    /** Another machine asks this one to give up its list and join. */
    async join({ content, from, entry, mayReplace }: JoinRequest): Promise<LibraryContent> {
      await requireReachable(from);
      const us = introduce();
      if (us.servers > 1) throw alreadyGrouped(us);
      requirePermission(us, mayReplace);
      const { id, key } = servers.self();
      store.replace(content, [{ table: "servers", id, cells: { ...entry, key, deleted: false } }]);
      return store.content();
    },

    /** Another machine asks to be taken into this group. */
    async welcome({ newcomer, address }: WelcomeRequest): Promise<LibraryContent> {
      await requireReachable(newcomer);
      if (servers.self().address === "") servers.setAddress(servers.thisServer, address);
      store.save([servers.entryFor(newcomer)]);
      return store.content();
    },
  };
}

/** Decides which of two servers gives up its list for that of the other. */
function findNewcomer(us: Introduction, them: Introduction): Introduction {
  if (us.id === them.id) throw new GroupProblem("This is the address of this server itself.");
  if (us.servers > 1 && them.servers > 1) throw alreadyGrouped(them);
  if (them.servers > 1) return us;
  if (us.servers > 1) return them;
  return us.links === 0 && them.links > 0 ? us : them;
}

function requirePermission({ name, links }: Introduction, mayReplace: number): void {
  if (links > mayReplace) throw new LosesLinks({ server: name, links });
}

function alreadyGrouped({ name }: Introduction): GroupProblem {
  return new GroupProblem(`${name} is already together with other servers. Remove it there first.`);
}
