import { NoPictureThere, TooLarge } from "./errors.ts";

const PATIENCE = 15_000;

/** Downloads a file of at most `limit` bytes from an address the owner gave. */
export async function download(url: string, limit: number): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(url, { signal: AbortSignal.timeout(PATIENCE) }).catch(
    (cause: unknown) => {
      throw new NoPictureThere("This address does not answer.", { cause });
    },
  );
  if (!response.ok || !response.body) {
    throw new NoPictureThere(`This address answers with error ${response.status}.`);
  }

  const body: ReadableStream<Uint8Array> = response.body;
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of body) {
    size += part.length;
    if (size > limit) throw new TooLarge("The picture at this address is too large.");
    parts.push(part);
  }
  return new Uint8Array(Buffer.concat(parts));
}
