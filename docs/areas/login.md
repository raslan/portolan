# Login

Read before touching: `shared/password.ts`, `server/login.ts`, `server/routes/session.ts`, `server/reset-password.ts`, `server/storage/settings.ts`, `src/components/first-password-dialog.tsx`, `src/components/change-password.tsx`

One password per server. It never syncs.

**A server without a password can be opened by anyone in the house**, so setting the first one takes a code that is only in the server's log. The code is made when the missing password is first noticed: at start, or at the next visit after a reset. It works once and is gone after a restart, which prints a new one.

**The saved password is read on every request, never kept in memory.** `reset-password.ts` is a process of its own and removes it while the server runs.

**The key that signs sessions is made from the saved password.** Changing or removing it ends every session at once, without a list of sessions.

**Wrong passwords and wrong codes count together**, ten a minute for the whole server. The password is stretched with the synchronous scrypt on purpose: with the asynchronous one, a thousand attempts sent at once would all pass the limit before the first of them fails.
