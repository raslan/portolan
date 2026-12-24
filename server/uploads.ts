import { isNamedAfter, prepareIcon } from "./image-files.ts";
import type { Image, ImageStore } from "./storage/image-store.ts";

const PREFIX = "uploads/";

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
