# Decisions

The agreed behaviour is in `docs/superpowers/specs/2026-12-24-start-page-design.md`. It is deleted once everything in it is built and covered by area docs.

## thin-edges

| Folder               | Holds                                                     | May import                                  |
| -------------------- | --------------------------------------------------------- | ------------------------------------------- |
| `src/components/`    | what is seen, given prepared data                         | hooks, `src/lib/`, `src/themes/`, `shared/` |
| `src/themes/`        | the lists of themes and fonts, and their styles           | font packages                               |
| `src/components/ui/` | shadcn components                                         | `src/lib/`                                  |
| `src/hooks/`         | fetching, state, and what components can do               | `src/api/`, `src/lib/`                      |
| `src/api/`           | the only place that calls the server                      | `shared/`                                   |
| `server/routes/`     | parse, call one function, map the result                  | the server's modules                        |
| `server/storage/`    | the only place that opens the database                    | `shared/`                                   |
| `server/` otherwise  | rules: links, sync, joining, login, images                | `server/storage/`, `shared/`                |
| `shared/`            | schemas and pure rules that both the page and server need | nothing of ours                             |

## reuse-first

Look first at Node, the browser, shadcn and the libraries below. TinyBase merges, zod validates, sharp handles images, dnd-kit drags, Hono serves. Those not in the table yet are added when a slice needs them.

### Libraries

Every installed package has one job here, and no job has two packages. A check compares this table with `package.json`.

| Job                                 | Package                                           |
| ----------------------------------- | ------------------------------------------------- |
| commit message check                | `@commitlint/cli`                                 |
| commit message format               | `@commitlint/config-conventional`                 |
| basic lint rules                    | `@eslint/js`                                      |
| types for Node                      | `@types/node`                                     |
| circular imports and layers         | `dependency-cruiser`                              |
| lint                                | `eslint`                                          |
| React hook lint rules               | `eslint-plugin-react-hooks`                       |
| commented-out code                  | `eslint-plugin-sonarjs`                           |
| duplicate code                      | `jscpd`                                           |
| unused code, exports and packages   | `knip`                                            |
| format                              | `prettier`                                        |
| order of Tailwind classes           | `prettier-plugin-tailwindcss`                     |
| types                               | `typescript`                                      |
| typed lint rules                    | `typescript-eslint`                               |
| building the page                   | `vite`                                            |
| tests                               | `vitest`                                          |
| font: Geist                         | `@fontsource-variable/geist`                      |
| font: Inter                         | `@fontsource-variable/inter`                      |
| font: Figtree                       | `@fontsource-variable/figtree`                    |
| font: Atkinson Hyperlegible         | `@fontsource-variable/atkinson-hyperlegible-next` |
| font: JetBrains Mono                | `@fontsource-variable/jetbrains-mono`             |
| running the server on Node          | `@hono/node-server`                               |
| browser tests                       | `@playwright/test`                                |
| Tailwind in the build               | `@tailwindcss/vite`                               |
| server data in the page             | `@tanstack/react-query`                           |
| types for React                     | `@types/react`                                    |
| types for React DOM                 | `@types/react-dom`                                |
| React in the build                  | `@vitejs/plugin-react`                            |
| component variants                  | `class-variance-authority`                        |
| joining class names                 | `clsx`                                            |
| order that merges without conflicts | `fractional-indexing`                             |
| web server                          | `hono`                                            |
| interface icons                     | `lucide-react`                                    |
| accessible dialogs and controls     | `radix-ui`                                        |
| interface                           | `react`                                           |
| interface in the browser            | `react-dom`                                       |
| resolving clashing Tailwind classes | `tailwind-merge`                                  |
| styling                             | `tailwindcss`                                     |
| merging changes between machines    | `tinybase`                                        |
| CSS animations                      | `tw-animate-css`                                  |
| checking outside data               | `zod`                                             |
| reading and shrinking images        | `sharp`                                           |
| dragging in React                   | `@dnd-kit/react`                                  |
| how a drag starts                   | `@dnd-kit/dom`                                    |
| reordering lists during a drag      | `@dnd-kit/helpers`                                |

TypeScript stays on 6.0 until typescript-eslint supports 7.

## one-home

- Shapes of links, scopes, servers and categories, and which of them sync: zod schemas in `shared/`. Types are derived from them.
- Which URL a link opens for a scope: one function in `shared/`.
- Servers: the machines in settings, this one included. A link refers to one of them. There is no other list of servers.
- Names within a list of scopes, categories or servers are unique on a machine, whatever their capitals: the link form finds a category by the name that was typed.
- Themes: `src/themes/registry.ts`. Fonts: `src/themes/fonts.ts`. The defaults: `index.html`.
- How the page looks right now: the attributes of `<html>`. The kit's `ThemeProvider` and `useTheme` became the hook `use-look.ts`, because only the settings use it. Switching works as the kit describes.
- The list of links: the server. The page never keeps a second copy to maintain by hand.
- The chosen scope: localStorage, through `src/lib/scope-choice.ts` only.
- View and layout: the page's URL.

## only-whats-needed

Left out on purpose: everything under "Non-goals" in the design, a dim slider for backgrounds, live updates in open tabs, merging categories of the same name, and a published Docker image.

## check-at-edges

Environment variables are read by `server/config.ts` only. Outside data enters at six places, each checked there: requests from the page, sync messages from other machines, uploaded or downloaded images, environment variables, the stored database on start, and selfh.st's icon index on start.

Expected failures: wrong password, wrong or removed API key, another machine unreachable, an image that is not one or is too large, a background URL that does not answer, invalid form input. Anything else is a bug and fails loudly.

## test-what-hurts

The agreed list is "What gets tested" in the design. Unit and server tests use Vitest. Tests that need a browser or several machines use Playwright, added with the first slice that needs it.

## design-system

`design-kit/` is the design system: React, Tailwind v4, shadcn new-york, dark themes. Its values live in `src/index.css` and `src/themes/`, its components in `src/components/ui/`. shadcn components are added with `npx shadcn@latest add <name>`, never with `init`.

The example page is the approved Shelf look: icons with names straight on the background, groups divided by a line, group names in a left column that moves above on narrow screens. Loading, empty and error states are each built once in `src/components/`.

## comments

Knowledge that does not fit in the code goes in `docs/areas/`, and decisions go here. The README covers running it.

## current-docs

Three features: links (with scopes, categories and icons), look, and sync. Each area doc lists its files.

## commit-gates

Every gate from the list is on. All run on commit and in CI.

| Gate                                                                                                      | Tool                              |
| --------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Tests for changed files (all tests in CI)                                                                 | Vitest                            |
| Unused code, exports and packages                                                                         | knip                              |
| Circular imports, layers from thin-edges                                                                  | dependency-cruiser                |
| Lint without warnings, function and file size, `any`, swallowed errors, long comments, commented-out code | ESLint                            |
| Format                                                                                                    | Prettier                          |
| Types                                                                                                     | tsc                               |
| Secrets                                                                                                   | gitleaks, in Docker               |
| Commit message                                                                                            | commitlint, Conventional Commits  |
| Suppressions only fall                                                                                    | `scripts/check-suppressions.ts`   |
| One job per library                                                                                       | `scripts/check-libraries.ts`      |
| Duplicate code                                                                                            | jscpd                             |
| Raw colours, sizes and controls                                                                           | ESLint, `scripts/check-styles.ts` |
| Works offline: no address outside the app in page code or styles                                          | ESLint, `scripts/check-styles.ts` |
| Only the scope in browser storage                                                                         | ESLint                            |
| Area docs name files that exist                                                                           | `fundamentals/hooks/area_docs.py` |

`madge` was replaced by dependency-cruiser, which also checks layers and supports this TypeScript version.

**Hooks.** The machine this started on has a global `core.hooksPath`. This repository sets its own to `.githooks`, for itself only, as its owner allowed. Each hook in `.githooks` first runs the global hook of the same name, so commit messages are still cut to their subject line. A new kind of global hook needs a file of the same name in `.githooks`.

**Only in CI, and by hand after each slice:** the build and the browser tests. They need a built page and several seconds, and a slow commit hook gets bypassed.

## Not built yet

Nothing. Everything in the design is built.
