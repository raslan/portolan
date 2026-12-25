# Backup

Read before touching: `server/backup.ts`, `server/restore.ts`, `server/storage/backup.ts`, `server/storage/library-store.ts`

Two commands for the owner, run on the machine itself. The README has them.

**Putting an old file back is not enough on a server in a group.** The others still have the deletion, which is newer than anything in the file, and would delete the links again. So a restore writes the backup's rows as changes made now, and they win everywhere like any other edit. Rows that look the same here are written again too, because another server can have a deletion that this one has not heard of.

**The list of servers is left out of that.** The addresses and keys in the backup can be out of date, and a removed server would come back.

**On a machine that nobody has set up, the backup takes the place of the whole database**, with the id, keys and password of the server it was made on. A machine counts as set up once it has a password, anything in its list, or another server.

**The server must be stopped for a restore.** It keeps the list in memory and would overwrite the change. The restore finds out through SQLite, which only lets the last connection leave WAL mode.
