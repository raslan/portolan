# Sync

Read before touching: `shared/servers.ts`, `server/servers.ts`, `server/sync/`, `server/routes/sync.ts`, `server/routes/servers.ts`, `server/storage/library-store.ts`, `server/storage/mergeable-content.ts`, `src/api/servers.ts`, `src/hooks/use-servers.ts`, `src/components/server-settings.tsx`, `src/components/add-server.tsx`

Every machine syncs with every other. There is no central one.

**An exchange sends everything both ways.** The sender's whole list goes in the request and the other's whole list comes back. Lists are small, and this way a machine that was off needs no special treatment. It happens 100 ms after a change and every 30 seconds. A machine that learned something new passes it on, so news also travels around a broken connection.

**The latest edit of a field wins, by the clock of the machine that made it.** TinyBase also counts changes, so a clock that runs behind does no harm. A clock that runs far ahead wins until it is corrected, and the store accepts stamps however far ahead (TinyBase's default of 5 minutes would drop them and, on restart, the whole saved list).

**The list of servers, with their keys, is in the same document as the links.** That is how every machine learns about a new one. `/api/page` picks out ids and names only. A key may reach the browser in one case: this machine's own, in the settings of someone who is logged in.

**A request carries the key of the machine that is called, and the id of the machine that calls.** The key alone would let a removed machine keep syncing, because it still knows all keys. This stops a machine that behaves. Someone who controls a removed machine can pretend to be another one until the keys are renewed on the machines that stay.

**A renewed key keeps the old one accepted** until every other machine has used the new one, or 30 days have passed. The old keys are kept in this machine's settings, never in the synced list, so two machines that renew while apart still reach each other.

**A removed machine starts a new history when it hears about it** (status 410). It must not mark the others as deleted in the old one. A machine that has not heard of the removal would merge that and throw out the whole group. For the same reason, it answers its former group with "not in the list" (401) and never with 410.

A removed server is taken back only by a request whose content lists this machine and keeps the sender alive after the merge. A join can reach a machine that still has the removal before the removal is undone everywhere, so this check comes before the merge.

**Two machines are joined by replacing, never by merging.** The newcomer takes the group's list in a single write, after the whole list has arrived, so a join that fails changes nothing.

**A yes to losing links names one server and a number of links.** Which server is the newcomer depends on who has links and who is in a group, and that can change between the question and the answer. The newcomer counts again right before it replaces its list. If it cannot go through with it, it withdraws from the group that has already added it.

**A join whose answer is lost is finished by asking again**, also after a restart. The machine that started the join keeps in its settings who is the newcomer and what the owner agreed to lose. Without it, the group looks like two servers that already took this one's list, and the original server would be asked to give up its links. This counts only if the other machine lists this one, which means it did its part. From the other side it looks turned around too: the newcomer already lists the original server, which does not list it. So a server also tells which servers it still awaits, and when one of those asks it to join, it merges instead of replacing. A yes counts for an hour, because later the links can be other ones. A join or welcome that is asked again changes nothing but the address and key of the sender, which can be new by then. An unfinished join is forgotten when this machine takes over another list or leaves its group, or a retry would mix two groups.

**The newcomer writes the sender's address into the list it takes over.** The sender stores its own address last, so without this a lost answer would leave a server that nobody can reach.

**Servers of two versions talk to each other** while the owner updates them one at a time. A new field in an answer needs a default, or an updated server refuses one that is not. A new field in a join or welcome request is refused by servers that do not know it, because those are strict. Fields and paths that a release has used keep their name and meaning.

**Before a join, the other machine calls back.** An address such as `localhost` works in the browser of the owner but not from another machine, and syncing would fail in one direction only.

**Rows from another machine are checked before they are merged.** One invalid value would spread to every machine and break the page on all of them, with no way to repair it from the page.

**Uploaded icons and the background are fetched from the other machine after an exchange**, and kept only if their content matches their name.
