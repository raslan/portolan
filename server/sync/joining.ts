import type { Server } from "../../shared/library.ts";
import type { AddServerInput } from "../../shared/servers.ts";
import { GroupProblem, LosesLinks, ServerUnreachable } from "../errors.ts";
import type { Library } from "../library.ts";
import type { LibraryStore } from "../storage/library-store.ts";
import type { LibraryContent } from "../storage/mergeable-content.ts";
import type { Introduction, JoinRequest, WelcomeRequest } from "./messages.ts";
import { otherServer } from "./other-server.ts";

/** Bringing servers together. The newcomer always takes over the list of the group. */
export type Joining = ReturnType<typeof createJoining>;

/** A join this machine started and has not seen end: who is the newcomer, and what was agreed. */
type Pending = { newcomer: "us" | "them"; agreed: number };

interface Machine {
  store: LibraryStore;
  library: Library;
  /** Kept while this process runs, by the id of the other server. A retry finishes the same join. */
  pending: Map<string, Pending>;
}

/** One join from this machine to another server. */
interface Step {
  other: ReturnType<typeof otherServer>;
  access: { address: string; key: string };
  /** This machine, as the other server should know it. */
  from: Server;
  thisAddress: string;
  /** How many links the owner agreed to lose. */
  agreed: number;
}

export function createJoining(store: LibraryStore, library: Library) {
  const machine: Machine = { store, library, pending: new Map() };
  return {
    introduce: (): Introduction => introduce(library),

    /** Adds the server at an address: it joins this group, or this server joins its group. */
    add: (input: AddServerInput): Promise<void> => addServer(machine, input),

    /** Another machine asks this one to give up its list and join. Asking again changes nothing. */
    join: (request: JoinRequest): Promise<LibraryContent> => acceptJoin(machine, request),

    /** Another machine asks to be taken into this group. Asking again changes nothing. */
    welcome: (request: WelcomeRequest): Promise<LibraryContent> => acceptWelcome(machine, request),

    /** The sender asked to be welcomed, but cannot give up its own list after all. */
    withdraw: (sender: string): void => {
      library.servers.remove(sender);
    },
  };
}

function introduce({ links, servers }: Library): Introduction {
  return {
    id: servers.thisServer,
    name: servers.self().name,
    links: links.list().length,
    servers: servers.all().length,
    members: servers.all().map((server) => server.id),
  };
}

async function addServer(
  machine: Machine,
  { address, key, thisAddress, mayReplace }: AddServerInput,
): Promise<void> {
  const { library, pending } = machine;
  const access = { address: new URL(address).origin, key };
  const other = otherServer(access, library.servers.thisServer);
  const [us, them] = [introduce(library), await other.introduce()];
  if (us.id === them.id) throw new GroupProblem("This is the address of this server itself.");
  if (listsEachOther(us, them)) {
    machine.store.merge(await other.exchange(machine.store.content()));
    library.servers.setAddress(library.servers.thisServer, thisAddress);
    pending.delete(them.id);
    return;
  }

  const { newcomer, agreed } = decide(us, them, pending.get(them.id), mayReplace);
  // A join the other server has already done is not asked about again.
  if (newcomer === us || !them.members.includes(us.id)) requirePermission(newcomer, agreed);
  pending.set(them.id, { newcomer: newcomer === us ? "us" : "them", agreed });
  const from = { ...library.servers.self(), address: new URL(thisAddress).origin };
  const step: Step = { other, access, from, thisAddress, agreed };
  try {
    if (newcomer === us) await welcomeUs(machine, step);
    else await joinThem(machine, step, them);
  } catch (error) {
    // After a lost answer it is not known whether the other server did its part. Asking again settles it.
    if (!(error instanceof ServerUnreachable)) pending.delete(them.id);
    throw error;
  }
  pending.delete(them.id);
}

/** This machine is the newcomer: the group takes it in, then this machine takes over its list. */
async function welcomeUs(
  { store, library }: Machine,
  { other, access, from, agreed }: Step,
): Promise<void> {
  const content = await other.welcome({ newcomer: from, address: access.address });
  try {
    requireReplaceable(library, agreed);
    store.replace(content, []);
  } catch (error) {
    await other.withdraw();
    throw error;
  }
}

/** The other server is the newcomer: it takes this machine's list, and this machine merges its answer. */
async function joinThem(
  { store, library }: Machine,
  { other, access, from, thisAddress, agreed }: Step,
  them: Introduction,
): Promise<void> {
  const { name, order } = library.servers.entryFor({ ...them, ...access }).cells;
  const entry = { name, order, address: access.address };
  const request = { content: store.content(), from, entry, mayReplace: agreed };
  store.merge(await other.join(request));
  library.servers.setAddress(library.servers.thisServer, thisAddress);
}

async function acceptJoin(
  { store, library }: Machine,
  { content, from, entry, mayReplace }: JoinRequest,
): Promise<LibraryContent> {
  await requireReachable(from, library.servers.self());
  if (!isListed(library, from.id)) {
    requireReplaceable(library, mayReplace);
    const { id, key } = library.servers.self();
    store.replace(content, [{ table: "servers", id, cells: { ...entry, key, deleted: false } }]);
  }
  return store.content();
}

async function acceptWelcome(
  { store, library }: Machine,
  { newcomer, address }: WelcomeRequest,
): Promise<LibraryContent> {
  await requireReachable(newcomer, library.servers.self());
  if (library.servers.self().address === "") {
    library.servers.setAddress(library.servers.thisServer, address);
  }
  if (!isListed(library, newcomer.id)) store.save([library.servers.entryFor(newcomer)]);
  return store.content();
}

function isListed(library: Library, id: string): boolean {
  return library.servers.others().some((server) => server.id === id);
}

/** Asked right before this machine gives up its list, because it may have changed by then. */
function requireReplaceable(library: Library, mayReplace: number): void {
  const us = introduce(library);
  if (us.servers > 1) throw alreadyGrouped(us);
  requirePermission(us, mayReplace);
}

/** Which server gives up its list. A join started before keeps its newcomer and what was agreed. */
function decide(
  us: Introduction,
  them: Introduction,
  earlier: Pending | undefined,
  mayReplace: AddServerInput["mayReplace"],
): { newcomer: Introduction; agreed: number } {
  const newcomer = earlier
    ? earlier.newcomer === "us"
      ? us
      : them
    : findNewcomer(us, them, mayReplace?.id);
  const given = mayReplace?.id === newcomer.id ? mayReplace.links : 0;
  return { newcomer, agreed: Math.max(earlier?.agreed ?? 0, given) };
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
  if (us.servers > 1 && them.servers > 1) throw alreadyGrouped(them);
  if (them.servers > 1) return us;
  if (us.servers > 1) return them;
  if (agreed === us.id) return us;
  if (agreed === them.id) return them;
  return us.links === 0 && them.links > 0 ? us : them;
}

/** Both machines list each other, so the join is done on both sides and only the lists are left to merge. */
function listsEachOther(us: Introduction, them: Introduction): boolean {
  return us.members.includes(them.id) && them.members.includes(us.id);
}

function requirePermission({ id, name, links }: Introduction, mayReplace: number): void {
  if (links > mayReplace) throw new LosesLinks({ id, server: name, links });
}

function alreadyGrouped({ name }: Introduction): GroupProblem {
  return new GroupProblem(`${name} is already together with other servers. Remove it there first.`);
}
