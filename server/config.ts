import { z } from "zod";

const environment = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8420),
  DATA_FOLDER: z.string().min(1).default("data"),
});

export type Config = z.infer<typeof environment>;

/** The file in the data folder that holds everything. It keeps its first name, so old data is found. */
export const DATABASE_FILE = "start-page.db";

/** Reads the environment this process was started with. Says what is wrong and fails if it is. */
export function startupConfig(): Config | undefined {
  const result = environment.safeParse(process.env);
  if (result.success) return result.data;
  for (const { path, message } of result.error.issues)
    console.error(`${path.join(".")} ${message}`);
  process.exitCode = 1;
  return undefined;
}
