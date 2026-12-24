import type { MergeableContent } from "tinybase/mergeable-store";
import { z } from "zod";

/** TinyBase wraps each level as [content, time of the last change, hash]. */
function stamped<Content extends z.ZodType>(content: Content) {
  return z.tuple([content, z.string(), z.number()]);
}

const cell = stamped(z.union([z.string(), z.number(), z.boolean()]));
const row = stamped(z.record(z.string(), cell));
const table = stamped(z.record(z.string(), row));

/** Everything the machines share, with the time of each change, as it is stored and sent. */
export const libraryContent = z.tuple([
  stamped(z.record(z.string(), table)),
  stamped(z.record(z.string(), cell)),
]) satisfies z.ZodType<MergeableContent>;

export type LibraryContent = z.infer<typeof libraryContent>;
