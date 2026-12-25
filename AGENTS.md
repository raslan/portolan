# Portolan

A self-hosted page of links that runs on several machines and keeps itself in sync.

After cloning, do the setup under Development in the README. Without `git config core.hooksPath .githooks` the commit checks do not run. The secrets check needs Docker.

`pnpm run check` runs every check except tests and secrets. `pnpm test` runs the tests. The browser tests (`pnpm run build && pnpm run e2e`) run in CI, and by hand after a piece of work.

## How we work here

- Ask before building or changing something the user will see or use, unless they already said what they want.
- Do the smallest thing that meets the request.
- Keep the rules of the app apart from the screen, the network and storage, so they can be tested alone.
- Test what would hurt if it broke. Break the code on purpose and see the test fail before trusting it.
- Have risky work (logins, sync, deleting or changing stored data) looked at by a fresh reviewer.
- The checks run on commit. They are not bypassed or loosened without the user's say.

## Area docs

What the code cannot say about each part. Read the one that covers a file before changing it, and correct it when it stops being true.

- `docs/areas/backup.md`: the backup and what a restore does to the group
- `docs/areas/links.md`: links, scopes, categories, order, icons and how they are stored
- `docs/areas/login.md`: the password, its first setting and its reset
- `docs/areas/look.md`: theme, font and the shared background
- `docs/areas/sync.md`: the servers, joining and leaving, and how they stay the same

## Decisions

What the page is:

- It shows links and nothing else. Ruled out: widgets, calendar, news, RSS, integrations, status checks, YAML, light themes, several user accounts, a history of changes.
- Also left out on purpose: hiding single links from visitors, a dim slider for backgrounds, live updates in open tabs and merging categories of the same name.
- It works with the internet down, so icons, fonts and backgrounds are stored on the server. A check refuses addresses outside the app in page code and styles.
- The browser stores nothing but the chosen scope, through `src/lib/scope-choice.ts`. View, layout and the open section of the settings live in the page's address.

Where things live:

- `src/api/` is the only place that calls the server, and only `src/hooks/` uses it. Components get prepared data.
- `server/routes/` parses, calls one function and maps the result. `server/storage/` is the only place that opens the database. The check on imports enforces both.
- Shapes of synced data are zod schemas in `shared/`, and types are derived from them, so the page and the servers cannot disagree.
- Outside data is checked once, where it enters, and trusted after that. Expected failures are named in `server/errors.ts`. Anything else is a bug and fails loudly.
- A link's server is one of the servers in the settings. There is no other list of servers.
- Names within a list of scopes, categories or servers are unique whatever their capitals, because the link form finds a category by its typed name.

How it looks:

- `design-kit/` is the design system: React, Tailwind, shadcn new-york, dark themes. Its values live in `src/index.css` and `src/themes/`. shadcn components are added with `npx shadcn@latest add <name>`, never with `init`.
- The approved look is the shelf: icons with names straight on the background, groups divided by a line, group names in a left column that moves above on narrow screens.
- Settings are a page of their own with the section names in the shelf's left column, not a dialog.
- The wind rose is the icon, in the colour of the theme. The name next to it is in spaced capitals, and is left out where the top bar has no room. `public/favicon.svg` is the same drawing.
- Loading, empty and error states are each built once in `src/components/`.

Servers:

- The background is shared like the links. A server that joins takes over the group's, and the question about its links says so. It is not asked about a background alone.

Backup:

- A command makes the backup while the server runs. A restore brings back everything in it on all servers, and keeps what was added since. On a new machine it puts everything in place, password included.

Password:

- It is set in the page with a one-time code from the server's log, not in Docker.
- It is changed in the settings with the current one. A forgotten one is reset by a command on the machine.

Releases:

- Work goes to `develop`, which publishes the image as `nightly`. On `main`, release-please keeps a pull request open with the next version, and merging it publishes that version and `latest`. Pull `develop` before starting, because a release is merged back into it.
- The commit type decides the version: `fix` is a patch, `feat` a minor one, and a `!` after the type a major one. The subjects of `feat` and `fix` are the public changelog, so write them for someone who uses the page. `package.json`'s version and `CHANGELOG.md` are never edited by hand.
- Other people run released versions. Data saved by a release has to open in every later one, and servers of two versions have to sync, because they are updated one at a time. `docs/areas/sync.md` says what that means for the messages.
- The repository is public. No real addresses, names or keys in code, tests, screenshots or commit messages.
- The image is for amd64 and arm64. Nothing in the `Dockerfile` runs on the target processor, so building needs no emulation. Keep it that way.
- `compose.yml` sets the project name, so the data volume does not depend on the folder. The README shows the whole file, so change both.

What is tested, because it would hurt:

- Without a login nothing can be changed, and no API key reaches a browser, except a server's own key in the settings of someone who is logged in.
- Sync without a valid key is refused, and so is a removed server.
- Machines that were apart end up with the same list and lose no link. The latest edit of a field wins, edits to different fields both survive, and a deleted link stays deleted.
- A join replaces links only after a yes, and a failed join leaves the old list intact.
- Theme and font do not sync.
- A restore brings deleted links back on every server and loses none that were added since. A failed one changes nothing.
- A link without an address for the scope opens its main address.
- Dragging keeps every link and gives the same order on every machine.
- A script inside an uploaded SVG does not run, and a background that is not an image is refused.
- The page loads fully with the internet blocked.

Tools:

- One library per job. Look at Node, the browser, shadcn and what is installed before adding one.
- TypeScript stays on 6.0 until typescript-eslint supports 7.
- The limits on file and function size only warn. Every other check fails the commit.
- `.githooks` first runs the machine's global hook of the same name, because this repository's `core.hooksPath` hides it. A new kind of global hook needs a file of the same name there.
