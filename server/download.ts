import { NoPictureThere, TooLarge } from "./errors.ts";

const PATIENCE = 15_000;

/** Downloads a file of at most `limit` bytes from an address the owner gave. */
export async function download(url: string, limit: number): Promise<Uint8Array<ArrayBuffer>> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(PATIENCE) });
    if (!response.ok) {
      throw new NoPictureThere(`This address answers with error ${response.status}.`);
    }
    return await readUpTo(limit, response.body);
  } catch (cause) {
    if (cause instanceof NoPictureThere || cause instanceof TooLarge) throw cause;
    // Whatever else goes wrong here is the connection: no answer, or one that stops halfway.
    throw new NoPictureThere("This address does not answer.", { cause });
  }
}

async function readUpTo(
  limit: number,
  body: ReadableStream<Uint8Array> | null,
): Promise<Uint8Array<ArrayBuffer>> {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of body ?? []) {
    size += part.length;
    if (size > limit) throw new TooLarge("The picture at this address is too large.");
    parts.push(part);
  }
  return new Uint8Array(Buffer.concat(parts));
}
