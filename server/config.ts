import { z } from "zod";

const environment = z.object({
  ADMIN_PASSWORD: z
    .string({ error: "is missing. Set the password that unlocks editing." })
    .min(8, "is too short. Use at least 8 characters."),
  PORT: z.coerce.number().int().min(1).max(65535).default(8420),
  DATA_FOLDER: z.string().min(1).default("data"),
});

export type Config = z.infer<typeof environment>;

/** Reads the settings this machine was started with. Returns the problems if some are wrong. */
export function readConfig(
  source: NodeJS.ProcessEnv,
): { config: Config; problems?: never } | { config?: never; problems: string[] } {
  const result = environment.safeParse(source);
  if (result.success) return { config: result.data };
  return { problems: result.error.issues.map((i) => `${i.path.join(".")} ${i.message}`) };
}
