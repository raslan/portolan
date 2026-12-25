import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { PasswordExists, TooManyAttempts, WrongPassword } from "./errors.ts";
import type { Settings } from "./storage/settings.ts";

const MINUTE = 60_000;
const FAILURES_PER_MINUTE = 10;
export const SESSION_DAYS = 90;

const CODE_LENGTH = 8;
/** Without characters that are easy to mix up when read from a log. */
const CODE_CHARACTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export interface Login {
  /** Signs session cookies. It changes with the password, which ends every session. */
  signingKey(): string;
  /** Name of this copy's session cookie. Copies on one host differ by secret, so they do not overwrite each other's. */
  readonly cookieName: string;
  /** Whether nobody has set a password yet. The first time, a code to set one is announced. */
  needsPassword(): boolean;
  /** Throws unless the password is right and there were few recent failures. */
  check(password: string): void;
  /** Sets the password of a server that has none. The code works once. */
  setFirst(code: string, password: string): void;
  change(current: string, password: string): void;
}

/**
 * `secret` is random and stays on this machine. `announce` shows a code to the owner only. The
 * saved password is read every time, because reset-password.ts removes it while the server runs.
 */
export function createLogin(
  settings: Settings,
  secret: string,
  announce: (code: string) => void,
): Login {
  const attempt = limitFailures();
  let code: string | undefined;

  const saved = () => settings.get("password");
  const save = (password: string): void => {
    settings.set("password", protect(password));
    code = undefined;
  };
  const check = (password: string): void => {
    attempt(() => matches(password, saved()), "That password is wrong.");
  };

  return {
    signingKey: () =>
      createHmac("sha256", secret)
        .update(saved() ?? "")
        .digest("hex"),
    cookieName: `session-${digest(secret).toString("hex").slice(0, 12)}`,
    needsPassword() {
      if (saved() !== undefined) return false;
      if (code === undefined) {
        code = newCode();
        announce(code);
      }
      return true;
    },
    check,
    setFirst(given, password) {
      if (saved() !== undefined) {
        throw new PasswordExists("This server already has a password. Log in with it.");
      }
      const isRight = () => code !== undefined && isSame(digest(bare(given)), digest(bare(code)));
      attempt(isRight, "That code is wrong. Use the last one in the server's log.");
      save(password);
    },
    change(current, password) {
      check(current);
      save(password);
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

/** Refuses every attempt, also a right one, while there were many wrong ones in the last minute. */
function limitFailures() {
  let failures: number[] = [];
  return (isRight: () => boolean, refusal: string): void => {
    failures = failures.filter((time) => time > Date.now() - MINUTE);
    if (failures.length >= FAILURES_PER_MINUTE) {
      throw new TooManyAttempts("Too many wrong attempts. Wait a minute and try again.");
    }
    if (!isRight()) {
      failures.push(Date.now());
      throw new WrongPassword(refusal);
    }
  };
}

function newCode(): string {
  const characters = Array.from({ length: CODE_LENGTH }, () =>
    CODE_CHARACTERS.charAt(randomInt(CODE_CHARACTERS.length)),
  ).join("");
  return `${characters.slice(0, 4)}-${characters.slice(4)}`;
}

/** The code as it counts, however it was typed. */
function bare(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** The form a password is stored in, from which it cannot be read back. */
function protect(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${stretch(password, salt).toString("hex")}`;
}

function matches(password: string, saved: string | undefined): boolean {
  const [salt, right] = (saved ?? "").split(":");
  if (!salt || !right) return false;
  return isSame(stretch(password, Buffer.from(salt, "hex")), Buffer.from(right, "hex"));
}

// Not the async version: attempts made at once would all pass the limit before the first one fails.
const stretch = (password: string, salt: Buffer): Buffer => scryptSync(password, salt, 32);

const isSame = (a: Buffer, b: Buffer): boolean => a.length === b.length && timingSafeEqual(a, b);

function digest(text: string): Buffer {
  return createHash("sha256").update(text).digest();
}
