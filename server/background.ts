import { download } from "./download.ts";
import { isBackgroundName, isNamedAfter, prepareBackground } from "./image-files.ts";
import type { Image, ImageStore } from "./storage/image-store.ts";
import type { LibraryStore } from "./storage/library-store.ts";
import type { Settings } from "./storage/settings.ts";

export const LARGEST_BACKGROUND = 25 * 1024 * 1024;

const CHOICE = "background";

/** The picture behind the page, which all servers share. */
export type Background = ReturnType<typeof createBackground>;

export function createBackground(library: LibraryStore, settings: Settings, images: ImageStore) {
  /** The name of the picture in use, or empty for none. It ends up in HTML, so its form is checked. */
  function chosen(): string {
    const name = library.rows("choices").find((choice) => choice.id === CHOICE)?.value ?? "";
    return isBackgroundName(name) ? name : "";
  }
  function choose(name: string): void {
    library.save([{ table: "choices", id: CHOICE, cells: { value: name } }]);
  }
  /** Removes the pictures that are not in use any more. */
  function tidy(): void {
    const inUse = chosen();
    for (const name of images.names()) {
      if (isBackgroundName(name) && name !== inUse) images.remove(name);
    }
  }
  /** The path the picture is served from. Null when there is none, or it has not arrived yet. */
  function path(): string | null {
    const name = chosen();
    return name !== "" && images.has(name) ? `/backgrounds/${name}` : null;
  }
  async function set(picture: Uint8Array<ArrayBuffer>): Promise<string | null> {
    const image = await prepareBackground(picture);
    images.save(image);
    choose(image.name);
    return path();
  }

  // Before backgrounds were shared, each server kept the name of its own here.
  const own = settings.get("background");
  if (own && images.has(own)) choose(own);
  settings.remove("background");
  tidy();
  library.onChange(tidy);

  return {
    path,
    set,
    /** Keeps a copy of the picture at an address, so it also shows without the internet. */
    setFrom: async (url: string) => set(await download(url, LARGEST_BACKGROUND)),
    remove(): null {
      choose("");
      return null;
    },
    /** The picture in use. Uploaded icons are kept with it and need headers of their own. */
    read: (name: string): Image | undefined => (name === chosen() ? images.read(name) : undefined),
    /** The name of the picture in use, if this machine does not have it. */
    missing(): string | undefined {
      const name = chosen();
      return name !== "" && !images.has(name) ? name : undefined;
    },
    /** Keeps the picture from another machine, unless it is not what its name says. */
    addCopy(name: string, content: Uint8Array<ArrayBuffer>): void {
      const image = { name, content };
      if (name === chosen() && isNamedAfter(image)) images.save(image);
    },
  };
}
