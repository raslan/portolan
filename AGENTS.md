# Homelab start page

A self-hosted page of links that runs on several machines and keeps itself in sync. The agreed behaviour is in `docs/superpowers/specs/2026-12-24-start-page-design.md`.

After cloning, run `pnpm install` and `git config core.hooksPath .githooks`, or the commit gates do not run. The secrets gate needs Docker.

`pnpm run check` runs every check except tests and secrets. `pnpm test` runs the tests.

## Fundamentals

This project follows the rules in `fundamentals/rules/`. Read them and `fundamentals/decisions.md` before writing code. `fundamentals/record.yml` says which are on.

After each slice of work, review it against the rules before committing: use the `fundamentals:review` skill. If you do not have it, give a fresh agent or session the instructions in `fundamentals/reviewer.md` and the change.

When something dormant in `record.yml` gets its subject (a first screen, a first route, a second feature), wake it and set up its gate.

Area docs are in `docs/areas/`. List each here with one line on what it covers, and read it before changing those files.

- `docs/areas/links.md`: links, scopes, categories, order, icons and how they are stored
- `docs/areas/look.md`: theme, font and background of one machine
- `docs/areas/sync.md`: the servers, joining and leaving, and how they stay the same

Commit gates are not to be bypassed or loosened without the user's say.
