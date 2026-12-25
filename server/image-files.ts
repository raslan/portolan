import { createHash } from "node:crypto";
import sharp, { type Sharp } from "sharp";
import type { UploadType } from "../shared/icons.ts";
import { NotAnImage } from "./errors.ts";
import type { Image } from "./storage/image-store.ts";

type Bytes = Uint8Array<ArrayBuffer>;

const ICON_SIZE = 256;
const BACKGROUND_SIZE = 2560;
/** What the name of a background starts with. */
const BACKGROUND = /^background-/;

/** Turns an upload into an icon named after its content. SVG is kept; the rest is shrunk. */
export async function prepareIcon(upload: Bytes): Promise<Image> {
  return decode(upload, async (image) => {
    const { format } = await image.metadata();
    if (format === "svg") return icon(upload, "svg");
    return icon(await shrink(image, ICON_SIZE), "webp");
  });
}

function icon(content: Bytes, type: UploadType): Image {
  return { name: `${hash(content)}.${type}`, content };
}

/** Whether an image has the content its name promises. */
export function isNamedAfter({ name, content }: Image): boolean {
  return name.replace(BACKGROUND, "").startsWith(`${hash(content)}.`);
}

/** Turns a picture into a background that fits a large screen. */
export async function prepareBackground(picture: Bytes): Promise<Image> {
  return decode(picture, async (image) => {
    const content = await shrink(image, BACKGROUND_SIZE);
    return { name: `background-${hash(content)}.webp`, content };
  });
}

/** Whether this is a name that `prepareBackground` gives. */
export function isBackgroundName(name: string): boolean {
  return /^background-[0-9a-f]{64}\.webp$/.test(name);
}

async function shrink(image: Sharp, size: number): Promise<Bytes> {
  const small = image.resize({
    width: size,
    height: size,
    fit: "inside",
    withoutEnlargement: true,
  });
  return new Uint8Array(await small.webp().toBuffer());
}

/** sharp throws plain errors, so any failure to read the bytes counts as "not an image". */
async function decode(bytes: Bytes, read: (image: Sharp) => Promise<Image>): Promise<Image> {
  try {
    return await read(sharp(bytes, { autoOrient: true }));
  } catch (cause) {
    throw new NotAnImage("This is not an image the page can show.", { cause });
  }
}

function hash(content: Bytes): string {
  return createHash("sha256").update(content).digest("hex");
}
