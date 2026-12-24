import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { TooManyAttempts, WrongPassword } from "./errors.ts";

const MINUTE = 60_000;
const FAILURES_PER_MINUTE = 10;
export const SESSION_DAYS = 90;

export interface Login {
  /** Signs session cookies. It changes with the password, which ends every session. */
  readonly signingKey: string;
  /** Name of this copy's session cookie. Copies on one host differ by secret, so they do not overwrite each other's. */
  readonly cookieName: string;
  /** Throws unless the password is right and there were few recent failures. */
  check(password: string): void;
}

/** `secret` is random and stays on this machine. */
export function createLogin(password: string, secret: string): Login {
  const expected = digest(password);
  let failures: number[] = [];

  return {
    signingKey: createHmac("sha256", secret).update(password).digest("hex"),
    cookieName: `session-${digest(secret).toString("hex").slice(0, 12)}`,
    check(attempt) {
      failures = failures.filter((time) => time > Date.now() - MINUTE);
      if (failures.length >= FAILURES_PER_MINUTE) {
        throw new TooManyAttempts("Too many wrong passwords. Wait a minute and try again.");
      }
      if (!timingSafeEqual(digest(attempt), expected)) {
        failures.push(Date.now());
        throw new WrongPassword("That password is wrong.");
      }
    },
  };
}

/** What a session cookie holds: when it was made, so the server can end it by itself. */
export function newSession(): string {
  return String(Date.now());
}

export function isSessionCurrent(session: string): boolean {
  return Date.now() - Number(session) < SESSION_DAYS * 24 * 60 * MINUTE;
}

function digest(text: string): Buffer {
  return createHash("sha256").update(text).digest();
}
