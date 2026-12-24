import type { z } from "zod";
import { failure } from "../../shared/library.ts";
import { ServerRefuses, ServerUnreachable } from "../errors.ts";
import type { Server } from "../servers.ts";
import { type LibraryContent, libraryContent } from "../storage/mergeable-content.ts";
import {
  type Introduction,
  introduction,
  type JoinRequest,
  SENDER,
  type WelcomeRequest,
} from "./messages.ts";

const PATIENCE = 10_000;

interface Answer {
  ok: boolean;
  status: number;
  isJson: boolean;
  body: ArrayBuffer;
}

/** Another machine, as seen from this one. `sender` is the id of this machine. */
export function otherServer({ address, key }: Pick<Server, "address" | "key">, sender: string) {
  /** Fails in one way for everything that can go wrong with a connection. */
  async function call(path: string, init: RequestInit = {}): Promise<Answer> {
    try {
      const signal = AbortSignal.timeout(PATIENCE);
      const response = await fetch(new URL(path, address), { ...init, signal });
      const type = response.headers.get("Content-Type") ?? "";
      const { ok, status } = response;
      const isJson = type.startsWith("application/json");
      return { ok, status, isJson, body: await response.arrayBuffer() };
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
    const { ok, status, isJson, body } = await call(path, {
      method: message === undefined ? "GET" : "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        [SENDER]: sender,
      },
      ...(message !== undefined && { body: JSON.stringify(message) }),
    });
    const content: unknown = isJson ? JSON.parse(new TextDecoder().decode(body)) : undefined;
    if (ok) {
      const answer = schema.safeParse(content);
      if (answer.success) return answer.data;
    } else {
      const refusal = failure.safeParse(content);
      if (refusal.success) throw new ServerRefuses(refusal.data, status);
    }
    throw new ServerUnreachable(`What answers at ${address} is not a start page.`);
  }

  return {
    introduce: (): Promise<Introduction> => ask("/sync/introduction", introduction),
    /** Sends everything this machine has and returns everything the other has then. */
    exchange: (content: LibraryContent): Promise<LibraryContent> =>
      ask("/sync/exchange", libraryContent, content),
    join: (request: JoinRequest): Promise<LibraryContent> =>
      ask("/sync/join", libraryContent, request),
    welcome: (request: WelcomeRequest): Promise<LibraryContent> =>
      ask("/sync/welcome", libraryContent, request),
    /** An uploaded icon, or undefined if the other machine does not have it either. */
    icon: async (icon: string): Promise<Uint8Array<ArrayBuffer> | undefined> => {
      const { ok, body } = await call(`/icons/${icon}`);
      return ok ? new Uint8Array(body) : undefined;
    },
  };
}
