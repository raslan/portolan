import type { Server } from "../../shared/library.ts";
import type { AddServerInput } from "../../shared/servers.ts";
import { GroupProblem, LosesLinks } from "../errors.ts";
import type { Library } from "../library.ts";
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

  /** Asked right before this machine gives up its list, because it may have changed by then. */
  function requireReplaceable(mayReplace: number): void {
    const us = introduce();
    if (us.servers > 1) throw alreadyGrouped(us);
    requirePermission(us, mayReplace);
  }

  return {
    introduce,

    /** Adds the server at an address: it joins this group, or this server joins its group. */
    async add({ address, key, thisAddress, mayReplace }: AddServerInput): Promise<void> {
      const access = { address: new URL(address).origin, key };
      const other = otherServer(access, servers.thisServer);
      const [us, them] = [introduce(), await other.introduce()];
      const newcomer = findNewcomer(us, them, mayReplace?.id);
      const agreed = mayReplace?.id === newcomer.id ? mayReplace.links : 0;
      requirePermission(newcomer, agreed);
      const from = { ...servers.self(), address: new URL(thisAddress).origin };

      if (newcomer === us) {
        const content = await other.welcome({ newcomer: from, address: access.address });
        try {
          requireReplaceable(agreed);
          store.replace(content, []);
        } catch (error) {
          await other.withdraw();
          throw error;
        }
      } else {
        const { name, order } = servers.entryFor({ ...them, ...access }).cells;
        const entry = { name, order, address: access.address };
        const request = { content: store.content(), from, entry, mayReplace: agreed };
        store.merge(await other.join(request));
        servers.setAddress(servers.thisServer, thisAddress);
      }
    },

    /** Another machine asks this one to give up its list and join. */
    async join({ content, from, entry, mayReplace }: JoinRequest): Promise<LibraryContent> {
      await requireReachable(from, servers.self());
      requireReplaceable(mayReplace);
      const { id, key } = servers.self();
      store.replace(content, [{ table: "servers", id, cells: { ...entry, key, deleted: false } }]);
      return store.content();
    },

    /** Another machine asks to be taken into this group. */
    async welcome({ newcomer, address }: WelcomeRequest): Promise<LibraryContent> {
      await requireReachable(newcomer, servers.self());
      if (servers.self().address === "") servers.setAddress(servers.thisServer, address);
      store.save([servers.entryFor(newcomer)]);
      return store.content();
    },

    /** The sender asked to be welcomed, but cannot give up its own list after all. */
    withdraw(sender: string): void {
      servers.remove(sender);
    },
  };
}

/** Makes sure `us` can reach a server, and that it is the one it says it is. */
async function requireReachable(server: Server, us: Server): Promise<void> {
  const answer = await otherServer(server, us.id)
    .introduce()
    .catch((cause: unknown) => {
      const message = `${us.name} can't reach ${server.name} at ${server.address}. Check that address.`;
      throw new GroupProblem(message, { cause });
    });
  if (answer.id !== server.id) {
    throw new GroupProblem(`${server.address} leads to another server.`);
  }
}

/**
 * Decides which of two servers gives up its list for that of the other. If the owner already
 * agreed to replace one of them, that one stays the choice even if links were added since.
 */
function findNewcomer(us: Introduction, them: Introduction, agreed?: string): Introduction {
  if (us.id === them.id) throw new GroupProblem("This is the address of this server itself.");
  if (us.servers > 1 && them.servers > 1) throw alreadyGrouped(them);
  if (them.servers > 1) return us;
  if (us.servers > 1) return them;
  if (agreed === us.id) return us;
  if (agreed === them.id) return them;
  return us.links === 0 && them.links > 0 ? us : them;
}

function requirePermission({ id, name, links }: Introduction, mayReplace: number): void {
  if (links > mayReplace) throw new LosesLinks({ id, server: name, links });
}

function alreadyGrouped({ name }: Introduction): GroupProblem {
  return new GroupProblem(`${name} is already together with other servers. Remove it there first.`);
}
