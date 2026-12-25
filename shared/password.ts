import { z } from "zod";

const newPassword = z.string().min(8, "Use at least 8 characters");

export const loginInput = z.strictObject({ password: z.string() });

/** Sets the password of a server that has none. The code is in that server's log. */
export const firstPasswordInput = z.strictObject({
  code: z.string().trim().min(1, "Enter the code from the server's log"),
  password: newPassword,
});

export const passwordChangeInput = z.strictObject({
  current: z.string().min(1, "Enter the password you use now"),
  password: newPassword,
});

export type FirstPassword = z.infer<typeof firstPasswordInput>;
export type PasswordChange = z.infer<typeof passwordChangeInput>;
