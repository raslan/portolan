import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";
import type { Failure } from "../../shared/library.ts";
import {
  NameTaken,
  NotFound,
  NotLoggedIn,
  type Refusal,
  TooManyAttempts,
  WrongPassword,
} from "../errors.ts";

const STATUS = new Map<new (message: string) => Refusal, 401 | 404 | 409 | 429>([
  [NotFound, 404],
  [NameTaken, 409],
  [NotLoggedIn, 401],
  [WrongPassword, 401],
  [TooManyAttempts, 429],
]);

/** Turns any error into a response. Expected ones keep their message; the rest are logged. */
export function respondToError(error: Error, c: Context): Response {
  if (error instanceof HTTPException)
    return c.json(fail("This request is not allowed."), error.status);
  if (error instanceof ZodError) return c.json(invalidInput(error), 400);
  if (error instanceof SyntaxError) return c.json(fail("The request was not valid JSON."), 400);
  for (const [kind, status] of STATUS) {
    if (error instanceof kind) return c.json(fail(error.message), status);
  }
  console.error(error);
  return c.json(fail("Something broke on the server. Its log has the details."), 500);
}

function fail(message: string): Failure {
  return { message };
}

function invalidInput(error: ZodError): Failure {
  const fields = Object.fromEntries(
    error.issues.toReversed().map((issue) => [issue.path.join("."), issue.message]),
  );
  return { message: "Some fields need fixing.", fields };
}
