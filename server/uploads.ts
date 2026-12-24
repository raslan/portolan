import { prepareIcon } from "./image-files.ts";
import type { Image, ImageStore } from "./storage/image-store.ts";

/** The images the owner added. */
export type Uploads = ReturnType<typeof createUploads>;

export function createUploads(images: ImageStore) {
  return {
    /** Keeps an uploaded icon and returns what a link refers to it by. */
    async addIcon(upload: Uint8Array<ArrayBuffer>): Promise<string> {
      const icon = await prepareIcon(upload);
      images.save(icon);
      return `uploads/${icon.name}`;
    },
    read: (name: string): Image | undefined => images.read(name),
  };
}
