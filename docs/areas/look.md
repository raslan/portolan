# Look

Read before touching: `shared/appearance.ts`, `server/appearance.ts`, `server/background.ts`, `server/image-files.ts`, `server/download.ts`, `server/routes/appearance.ts`, `src/api/appearance.ts`, `src/lib/look.ts`, `src/hooks/use-look.ts`, `src/components/look-settings.tsx`, `src/themes/`, `src/index.css`, `index.html`

Theme, font and background. The theme and font belong to one machine and do not sync. The background is shared by all.

**The look lives in attributes of `<html>`.** The server writes the saved values there before it sends the page, so the first paint is right. The page reads its state from the same attributes and keeps no other copy. `index.html` holds the defaults.

**Ids are checked against a pattern, not against the list.** They end up inside HTML, so the pattern is what keeps the page safe. The server does not know which themes exist.

**The page itself is never cached**, or a changed theme would show only after a hard reload.

**The styles of a theme or font also work on a single element**, not only on the whole page. The settings use that to preview each one.

**The shared list holds the background's name, and each machine copies the picture** from another one after an exchange. Until it has arrived, the page shows none. The name is made from the content, so a copy can be checked. The name comes from other machines and ends up inside HTML, so one of another form counts as no background.

**A server that has not started since backgrounds are shared puts its own in the list once**, in `server/background.ts`. So the server that is updated last decides, as agreed with the owner.

**Only the background in use is served from `/backgrounds/`.** Uploaded icons are kept in the same table, and an SVG must not be reachable without the headers in `server/routes/icons.ts`.

**The background is a fixed element, not `background-attachment: fixed`**, which iOS does not support. A layer of the theme's own background colour covers the picture so that names stay readable with any picture.

**A background from an address is copied once.** The address is not kept: the page has to work without the internet.
