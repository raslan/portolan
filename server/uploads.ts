import { isNamedAfter, prepareIcon } from "./image-files.ts";
import type { Image, ImageStore } from "./storage/image-store.ts";
import type { Library } from "./library.ts";

const PREFIX = "uploads/";

/**
 * Removes uploaded icons once no link uses them. Backgrounds belong to appearance and are never
 * touched. `sweep` runs once at start, before any upload is in flight. `changed` runs after each
 * change to the links, whether made here or merged from another machine. An icon uploaded but not
 * yet used has never been in use here, so it is kept until a link has used it and then stopped.
 */
export function tidyUploads(images: ImageStore, { links }: Pick<Library, "links">) {
  let inUse = new Set<string>();

  function usedNow(): Set<string> {
    const names = links
      .list()
      .filter(({ icon }) => icon.startsWith(PREFIX))
      .map(({ icon }) => icon.slice(PREFIX.length));
    return new Set(names.filter(isUpload));
  }

  return {
    sweep: (): void => {
      inUse = usedNow();
      for (const name of images.names()) {
        if (isUpload(name) && !inUse.has(name)) images.remove(name);
      }
    },
    changed: (): void => {
      const now = usedNow();
      for (const name of inUse) if (!now.has(name)) images.remove(name);
      inUse = now;
    },
  };
}

const isUpload = (name: string): boolean => !name.startsWith("background-");

/** The images the owner added. */
export type Uploads = ReturnType<typeof createUploads>;

export function createUploads(images: ImageStore) {
  return {
    /** Keeps an uploaded icon and returns what a link refers to it by. */
    async addIcon(upload: Uint8Array<ArrayBuffer>): Promise<string> {
      const icon = await prepareIcon(upload);
      images.save(icon);
      return PREFIX + icon.name;
    },
    read: (name: string): Image | undefined => images.read(name),
    /** Whether a link refers to an uploaded icon that this machine does not have. */
    isMissing: (icon: string): boolean =>
      icon.startsWith(PREFIX) && !images.read(icon.slice(PREFIX.length)),
    /** Keeps an icon from another machine, unless it is not what its name says. */
    addCopy(icon: string, content: Uint8Array<ArrayBuffer>): void {
      const image = { name: icon.slice(PREFIX.length), content };
      if (isNamedAfter(image)) images.save(image);
    },
  };
}
