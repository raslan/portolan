# Look

Read before touching: `shared/appearance.ts`, `server/appearance.ts`, `server/image-files.ts`, `server/download.ts`, `server/routes/appearance.ts`, `src/lib/look.ts`, `src/hooks/use-look.ts`, `src/components/look-settings.tsx`, `src/themes/`, `index.html`

Theme, font and background of one machine. None of it syncs, because each machine has its own look.

**The look lives in attributes of `<html>`.** The server writes the saved values there before it sends the page, so the first paint is right. The page reads its state from the same attributes and keeps no other copy. `index.html` holds the defaults.

**Ids are checked against a pattern, not against the list.** They end up inside HTML, so the pattern is what keeps the page safe. The server does not know which themes exist.

**The page itself is never cached**, or a changed theme would show only after a hard reload.

**A theme is one CSS file and one line in `registry.ts`; a font is one package, one block in `fonts.css` and one line in `fonts.ts`.** Theme and font blocks also work on a single element. The settings use that to preview each one.

**The background is a fixed element, not `background-attachment: fixed`**, which iOS does not support. A layer of the theme's own background colour covers the picture so that names stay readable with any picture.

**A background from an address is copied once.** The address is not kept: the page has to work without the internet.
