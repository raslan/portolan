import { createHash } from "node:crypto";
import sharp from "sharp";
import { NotAnImage } from "./errors.ts";
import type { Image } from "./storage/image-store.ts";

const ICON_SIZE = 256;

/** Turns an upload into an icon named after its content. SVG is kept; the rest is shrunk. */
export async function prepareIcon(upload: Uint8Array<ArrayBuffer>): Promise<Image> {
  return decode(async () => {
    const image = sharp(upload, { autoOrient: true });
    const { format } = await image.metadata();
    if (format === "svg") return named(upload, "svg");
    const size = { width: ICON_SIZE, height: ICON_SIZE };
    const small = image.resize({ ...size, fit: "inside", withoutEnlargement: true });
    return named(new Uint8Array(await small.webp().toBuffer()), "webp");
  });
}

/** sharp throws plain errors, so any failure to read the bytes counts as "not an image". */
async function decode(read: () => Promise<Image>): Promise<Image> {
  try {
    return await read();
  } catch (cause) {
    throw new NotAnImage("This file is not an image the page can show.", { cause });
  }
}

function named(content: Uint8Array<ArrayBuffer>, type: string): Image {
  return { name: `${createHash("sha256").update(content).digest("hex")}.${type}`, content };
}
