import { expect, test } from "vitest";
import { createUploads, tidyUploads } from "./uploads.ts";
import { openImages } from "./storage/image-store.ts";
import { linkCalled, testMachine } from "./testing.ts";

const svg = (body: string) =>
  new Uint8Array(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8">${body}</svg>`),
  );

/** A machine that tidies its uploads the way the server does: once at start, then on each change. */
function tidyingMachine(id = "test-machine") {
  const machine = testMachine(id);
  const images = openImages(machine.database);
  const uploads = createUploads(images);
  const tidy = tidyUploads(images, machine.library);
  tidy.sweep();
  machine.store.onChange(tidy.changed);
  return { ...machine, images, uploads };
}

/** Whether the image behind an icon cell is still kept. */
const kept = (images: ReturnType<typeof openImages>, icon: string) =>
  images.read(icon.slice("uploads/".length)) !== undefined;

test("an icon a link stops using is removed", async () => {
  const { library, images, uploads } = tidyingMachine();
  const first = await uploads.addIcon(svg("<circle r='1'/>"));
  const second = await uploads.addIcon(svg("<rect width='1'/>"));
  const id = library.links.add(linkCalled("Jellyfin", { icon: first }));
  library.links.change(id, linkCalled("Jellyfin", { icon: second }));

  expect(kept(images, first)).toBe(false);
  expect(kept(images, second)).toBe(true);
});

test("the icon of a removed link is removed", async () => {
  const { library, images, uploads } = tidyingMachine();
  const icon = await uploads.addIcon(svg("<circle r='1'/>"));
  const id = library.links.add(linkCalled("Jellyfin", { icon }));
  library.links.remove(id);

  expect(kept(images, icon)).toBe(false);
});

test("an icon no link uses yet is kept through an unrelated change", async () => {
  const { library, images, uploads } = tidyingMachine();
  const icon = await uploads.addIcon(svg("<circle r='1'/>"));
  library.links.add(linkCalled("Immich"));

  expect(kept(images, icon)).toBe(true);
});

test("an icon in use is kept while another link changes", async () => {
  const { library, images, uploads } = tidyingMachine();
  const icon = await uploads.addIcon(svg("<circle r='1'/>"));
  library.links.add(linkCalled("Jellyfin", { icon }));
  library.links.add(linkCalled("Immich"));

  expect(kept(images, icon)).toBe(true);
});

test("at start, icons that no link uses are removed and used ones are kept", async () => {
  const machine = testMachine();
  const images = openImages(machine.database);
  const uploads = createUploads(images);
  const used = await uploads.addIcon(svg("<circle r='1'/>"));
  const unused = await uploads.addIcon(svg("<rect width='1'/>"));
  machine.library.links.add(linkCalled("Jellyfin", { icon: used }));

  tidyUploads(images, machine.library).sweep();

  expect(kept(images, used)).toBe(true);
  expect(kept(images, unused)).toBe(false);
});

test("backgrounds are never removed by the rule", async () => {
  const { library, images, uploads } = tidyingMachine();
  const background = { name: "background-abc.webp", content: new Uint8Array([1, 2, 3]) };
  images.save(background);
  const id = library.links.add(linkCalled("Jellyfin", { icon: "uploads/background-abc.webp" }));
  library.links.remove(id);
  library.links.add(linkCalled("Immich"));
  await uploads.addIcon(svg("<circle r='1'/>"));

  expect(images.read("background-abc.webp")).toBeDefined();
});

test("an icon whose link another machine removed is removed here", async () => {
  const here = tidyingMachine("here");
  const there = tidyingMachine("there");
  const icon = await here.uploads.addIcon(svg("<circle r='1'/>"));
  const id = here.library.links.add(linkCalled("Jellyfin", { icon }));
  there.store.merge(here.store.content());
  there.library.links.remove(id);

  here.store.merge(there.store.content());

  expect(kept(here.images, icon)).toBe(false);
});
