import { z } from "zod";
import { failure, type Server } from "../../shared/library.ts";
import { ServerRefuses, ServerUnreachable } from "../errors.ts";
import type { LibraryContent } from "../storage/mergeable-content.ts";
import {
  type Introduction,
  introduction,
  type JoinRequest,
  SENDER,
  sharedContent,
  type WelcomeRequest,
} from "./messages.ts";

const PATIENCE = 10_000;

interface Answer {
  ok: boolean;
  status: number;
  body: Uint8Array<ArrayBuffer>;
}

/** Another machine, as seen from this one. `sender` is the id of this machine. */
export function otherServer({ address, key }: Pick<Server, "address" | "key">, sender: string) {
  /** Fails in one way for everything that can go wrong with a connection. */
  async function call(path: string, init: RequestInit = {}): Promise<Answer> {
    try {
      const signal = AbortSignal.timeout(PATIENCE);
      const response = await fetch(new URL(path, address), { ...init, signal });
      const { ok, status } = response;
      return { ok, status, body: new Uint8Array(await response.arrayBuffer()) };
    } catch (cause) {
      throw new ServerUnreachable(`Nothing answers at ${address}.`, { cause });
    }
  }

  /** Sends a message and checks the answer. Anything could be running at the address. */
  async function ask<Schema extends z.ZodType>(
    path: string,
    schema: Schema,
    message?: unknown,
  ): Promise<z.infer<Schema>> {
    const { ok, status, body } = await call(path, {
      method: message === undefined ? "GET" : "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        [SENDER]: sender,
      },
      ...(message !== undefined && { body: JSON.stringify(message) }),
    });
    const content = parseJson(new TextDecoder().decode(body));
    if (ok) {
      const answer = schema.safeParse(content);
      if (answer.success) return answer.data;
    } else {
      const refusal = failure.safeParse(content);
      if (refusal.success) throw new ServerRefuses(refusal.data, status);
    }
    throw new ServerUnreachable(
      `What answers at ${address} is not a start page, or not the same version.`,
    );
  }

  /** A picture, or undefined if the other machine does not have it either. */
  async function picture(path: string): Promise<Uint8Array<ArrayBuffer> | undefined> {
    const { ok, body } = await call(path);
    return ok ? body : undefined;
  }

  return {
    introduce: (): Promise<Introduction> => ask("/sync/introduction", introduction),
    /** Sends everything this machine has and returns everything the other has then. */
    exchange: (content: LibraryContent): Promise<LibraryContent> =>
      ask("/sync/exchange", sharedContent, content),
    join: (request: JoinRequest): Promise<LibraryContent> =>
      ask("/sync/join", sharedContent, request),
    welcome: (request: WelcomeRequest): Promise<LibraryContent> =>
      ask("/sync/welcome", sharedContent, request),
    /** Takes back a request to be welcomed. */
    withdraw: () => ask("/sync/withdraw", z.object({}), {}),
    /** An uploaded icon. */
    icon: (icon: string) => picture(`/icons/${icon}`),
    background: (name: string) => picture(`/backgrounds/${name}`),
  };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}
