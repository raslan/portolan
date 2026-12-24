import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";
import type { Failure } from "../../shared/library.ts";
import {
  GroupProblem,
  LosesLinks,
  NameTaken,
  NoPictureThere,
  NotAnImage,
  NotFound,
  NotInGroup,
  NotLoggedIn,
  type Refusal,
  RemovedFromGroup,
  ServerRefuses,
  ServerUnreachable,
  TooLarge,
  TooManyAttempts,
  WrongPassword,
} from "../errors.ts";

/** Tells another machine that it was removed. Used for nothing else. */
export const REMOVED = 410;

type Status = 400 | 401 | 404 | 409 | typeof REMOVED | 413 | 429;

const STATUS = new Map<new (message: string) => Refusal, Status>([
  [NotFound, 404],
  [NameTaken, 409],
  [NotAnImage, 400],
  [NoPictureThere, 400],
  [TooLarge, 413],
  [NotLoggedIn, 401],
  [WrongPassword, 401],
  [TooManyAttempts, 429],
  [GroupProblem, 409],
  [ServerUnreachable, 409],
  [NotInGroup, 401],
  [RemovedFromGroup, REMOVED],
]);

/** Turns any error into a response. Expected ones keep their message; the rest are logged. */
export function respondToError(error: Error, c: Context): Response {
  if (error instanceof HTTPException)
    return c.json(fail("This request is not allowed."), error.status);
  if (error instanceof ZodError) return c.json(invalidInput(error), 400);
  if (error instanceof SyntaxError) return c.json(fail("The request was not valid JSON."), 400);
  if (error instanceof LosesLinks) {
    return c.json({ ...fail(error.message), replaces: error.replaces }, 409);
  }
  if (error instanceof ServerRefuses) return c.json(error.failure, 409);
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
