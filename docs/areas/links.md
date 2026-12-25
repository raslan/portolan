# Links

Read before touching: `shared/library.ts`, `shared/icons.ts`, `server/library.ts`, `server/links.ts`, `server/named-lists.ts`, `server/default-scope.ts`, `server/order.ts`, `server/icon-library.ts`, `server/uploads.ts`, `server/image-files.ts`, `server/routes/icons.ts`, `server/storage/library-store.ts`, `src/components/shelf.tsx`, `src/components/sortable.tsx`, `src/lib/groups.ts`

Links, with their scopes, categories, order and icons.

**Rows are marked as deleted, never removed.** A machine that was away learns about a deletion only from the mark. Dropping the row would bring the link back from its copy.

**Everything that travels between machines is text in `syncedTables`.** A new field for links goes there and syncs by itself. A cell that is missing reads as empty text, so the schema of a new field must accept empty text. Otherwise older data is refused when servers sync.

**A link's address for a scope is its own row**, with an id made from both ids. Two machines that fill in different scopes for one link then change different rows, and both survive.

**An edit sends only the fields the owner changed**, measured against the link as the form opened. Fields left out keep what another machine gave them, and an address sent as "" clears only its scope. The page's open tab never sends the whole link back.

**Links open in a new tab**, from the shelf and from Enter in the search box.

**Order is a text key between its neighbours' keys**, so moving a link changes one row. Machines that are apart can hand out the same key. Rows with equal keys sort by id, and a move between them renumbers the whole list.

**Saving can fail after the change is already in memory.** The person gets an error, and the change is stored with the next save that works. The store is saved with a plain statement for this reason: TinyBase's own persister hides errors in a callback.

**A database that does not match its schema stops the start.** Opening it as an empty list would overwrite it with the next change.

**React owns the order during a drag.** dnd-kit can move elements by itself, but moving one into another group that way makes React fail when it draws the page again.

**An icon's name is also its path below `/icons/`.** Uploads are named after their content, so the same picture is stored once and can be cached forever.

**An uploaded icon is removed once a link that used it stops using it**, on this machine or by a merge; one that no link uses at start is swept at start. Icons never used yet are kept. Backgrounds are in the same table and have a rule of their own in `server/background.ts`.

**Uploaded SVG files keep their scripts and are made harmless by headers**, set in `server/routes/icons.ts`. They must not be served any other way.
