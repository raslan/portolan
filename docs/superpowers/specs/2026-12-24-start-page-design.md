# Homelab start page: design

Status: approved, with later changes by the owner worked in. "Call" marks something the builder side decided, not the owner.

## Intent

A pretty page of links to everything in a homelab, opened all day, from whichever machine is up. It shows links and nothing else.

**Goals**

- Links are added and edited in the page, never in a file.
- One click on a scope (LAN, reverse proxy, Tailscale) changes where every link goes.
- Any machine can be off, or the internet down, and the page still works from another one.
- It looks good, and the same design reflows from phone to desktop.

**Non-goals:** widgets, calendar, news, RSS, integrations, status checks, YAML config, light themes, several user accounts, hiding single links from visitors, live updates in an open tab.

**It fails if** a sync loses links, a visitor can change something, or it needs the internet to look right.

## Approaches

1. **TinyBase merges, SQLite stores (chosen).** Each field carries a timestamp and the latest edit wins. Least sync code of our own. The links sit in SQLite as one JSON document, so a database tool is no use for browsing them.
2. **Plain SQLite tables with our own merge code.** Easy to inspect, but timestamps, deletions and catch-up would be ours to write and test.

The owner left the choice to the builder. cr-sqlite was ruled out: its last release was in January 2024.

**Stack:** TypeScript throughout; React, Vite, Tailwind v4 and shadcn from `design-kit/`; Hono on Node; dnd-kit for dragging; sharp for images; one Docker container per machine.

## Links

A link has a name, an icon, a main URL, one optional URL per scope, an optional server and an optional category.

- Opening a link uses its URL for the current scope, or its main URL if it has none.
- Links open in the same tab (call).
- The server is one of the servers in settings: the machines that run this page, this one included. There is no separate list of server names. The owner picks it by hand for each link. Removing a server from settings leaves its links without one.
- Categories are free. They are created while typing in the link form (call), and can be renamed, reordered and deleted in settings. Deleting one leaves its links ungrouped.

## Scopes

- The owner creates, renames, reorders and deletes scopes in settings, and picks the default. None exist until then; LAN, reverse proxy and Tailscale are only examples.
- A dropdown in the top nav shows the current scope. Anyone can switch it without logging in. Each browser remembers its choice in localStorage, and nothing else is kept there.
- localStorage belongs to one address, so each machine's page remembers its own choice.
- If the remembered scope was deleted, the default applies. With no scopes, the switcher is hidden (call).

## The page

The look is Shelf: icons with names underneath, straight on the background, no tiles.

```
[ Search links                       ] [All|Server|Category] [grid|list] [scope v] [edit] [settings]
---------------------------------------------------------------------------------------------------
Media      (icon)      (icon)      (icon)      (icon)
           Jellyfin    Immich      Sonarr      Radarr
---------------------------------------------------------------------------------------------------
Home       (icon)      (icon)
           Home Asst   Vaultwarden
```

- **Views:** all together, by server, by category. Links without a group come last.
- **Grid or list:** a toggle. Grid is the default on wide screens and list on phones. A list row also shows the link's address, because there is room (call).
- **Remembering view and layout:** both go in the page's URL, so a reload or bookmark keeps them and localStorage stays clean (call).
- **Responsive:** one set of components. On narrow screens the nav wraps, group names move above their icons, and icons shrink a little.
- **Search** matches name, server and category. `/` focuses it and Enter opens the first result (call).
- **Themes:** all 16 from the kit, switched the kit's way: saved on the server and written into the page before it is sent, so there is no flash.
- **Fonts:** Geist, Inter, Figtree, Atkinson Hyperlegible, JetBrains Mono. All ship with the app and switch the same way as themes.
- **Background:** optional, from an upload or a URL. The server downloads a URL once and keeps its own copy, so it works offline. The image is shrunk to fit a large screen and covered with a layer of the theme's background colour, so names stay readable (call).

Theme, font and background belong to each machine and never sync. The owner said so for theme and font; background following them is a call.

## Editing

- Anyone can view. Changing anything needs a login.
- Each machine has one password, set as an environment variable in its Docker Compose file. Without it the container refuses to start and says why. Passwords do not sync, so each machine is logged into separately.
- Repeated wrong passwords are slowed down, since the page may be public.
- After login, an Edit button turns on add, change, delete and drag. Otherwise a click always opens the link.
- There is one order, shared by every view. In a grouped view, dragging a link into another group moves it there (call). Dragging works by mouse, touch and keyboard, and is off while searching.

## Icons

- All of selfh.st's icons (3,170, about 56 MB as WebP with variants) are built into the Docker image. The picker searches them offline.
- The picker shows each icon's colour, light and dark versions, with colour chosen first. Light is a plain white silhouette, so it is never picked automatically; it suits logos that are black.
- The owner can upload an icon. PNG, JPEG and WebP are shrunk; SVG is kept, and served so that no script inside it can run.
- A link with no icon, or one this machine lacks, shows its first letter.
- The icons are CC BY 4.0, so settings and the README credit selfh.st.

## Sync

**What syncs:** links with their URLs, server, category, order and icon; uploaded icons; servers; categories; scopes and the default scope.

**How:** every machine talks to every other. A change is sent at once, and each pair also compares notes every 30 seconds (call), which is how a machine catches up after being off. Missing uploaded icons are fetched the same way.

**Conflicts:** the latest edit to each field wins. A deleted link stays deleted, even if another machine edited it while disconnected. If two disconnected machines create the same category, both remain and the owner deletes one.

**Adding a server**

1. Each machine makes its own API key and shows it in settings, with a button to replace it. Settings also hold the machine's own address, filled in from the browser, which the others use to reach it.
2. On one machine, the owner enters the other's address and key.
3. The newcomer takes the cluster's list. If the newcomer has links, the page says how many will be replaced, and on which machine, and asks first.
4. Every other machine learns about the newcomer by itself.

Which machine is the newcomer (call): the one not yet in a cluster. If neither is, it is the one being added, unless that one has links and this one has none. If both are in different clusters, it is refused with an explanation.

The newcomer downloads the whole list before replacing its own, so a failed join changes nothing.

**Removing a server** makes the others refuse it as soon as they hear of it. It keeps its copy of the links and stops syncing.

**Settings show** each server's last successful sync, or why it cannot be reached.

## Constraints and known limits

- A public visitor sees every link, including LAN and Tailscale addresses.
- Keys travel with each sync request, so use HTTPS or Tailscale between machines where the network is not trusted.
- "Latest" depends on each machine's clock. One running far ahead wins conflicts until it is corrected.

## What gets tested

1. Without a login, no request can change anything, and API keys are never sent to a browser.
2. Sync without a valid key is refused, and so is a removed server.
3. Machines that were disconnected end up with the same list, and no link is lost.
4. The latest edit to a field wins, and edits to different fields of one link both survive.
5. A deleted link does not come back.
6. A join replaces links only after a yes, and a failed join leaves the old list intact.
7. Theme, font and background do not sync.
8. A link without a URL for the scope opens its main URL.
9. Dragging keeps every link and gives the same order on every machine.
10. A script inside an uploaded SVG does not run, and a background that is not an image is refused.
11. The page loads fully with the internet blocked.

Beyond automated tests, every slice is run for real: three containers, stopping and starting them, at phone, tablet and desktop widths.

## Left to the builder

File layout, API shapes, exact spacing and motion, image size limits, and how strongly a background is covered.
