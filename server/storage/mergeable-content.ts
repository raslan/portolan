import type { MergeableContent } from "tinybase/mergeable-store";
import { z } from "zod";

/** TinyBase wraps each level as [content, time of the last change, hash]. */
function stamped<Content extends z.ZodType>(content: Content) {
  return z.tuple([content, z.string(), z.number()]);
}

const cell = stamped(z.union([z.string(), z.number(), z.boolean()]));
const row = stamped(z.record(z.string(), cell));
const table = stamped(z.record(z.string(), row));
const content = z.tuple([
  stamped(z.record(z.string(), table)),
  stamped(z.record(z.string(), cell)),
]);

/** Checks a list of links that was stored or sent as JSON. Throws if it is damaged. */
export function parseMergeableContent(json: string): MergeableContent {
  return content.parse(JSON.parse(json));
}
