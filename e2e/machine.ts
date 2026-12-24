import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test as base, expect, type Page } from "@playwright/test";
import { type LinkInput, pageData } from "../shared/library.ts";

const PASSWORD = "correct horse";

/** A real server process with its own port and database. */
export class Machine {
  readonly url: string;
  readonly #port: number;
  readonly #folder: string;
  #process: ChildProcess | undefined;

  constructor(port: number, folder: string) {
    this.#port = port;
    this.#folder = folder;
    this.url = `http://localhost:${port}`;
  }

  async start(): Promise<void> {
    this.#process = spawn("node", ["server/main.ts"], {
      env: {
        ...process.env,
        ADMIN_PASSWORD: PASSWORD,
        PORT: String(this.#port),
        DATA_FOLDER: this.#folder,
      },
      stdio: ["ignore", "ignore", "ignore"],
    });
    await expect.poll(() => isUp(this.url)).toBe(true);
  }

  /** Adds links without going through the page, for tests about something else. */
  async addLinks(...links: { name: string; category: string; onThisServer?: boolean }[]) {
    const login = await this.#send("POST", "/api/login", { password: PASSWORD });
    const cookie = login.headers.get("Set-Cookie")?.split(";")[0] ?? "";
    const { thisServer } = pageData.parse(await (await this.#send("GET", "/api/page")).json());
    for (const { name, category, onThisServer } of links) {
      const url = `http://${name.toLowerCase()}:80`;
      const server = onThisServer ? thisServer : null;
      const link: LinkInput = { name, url, icon: "", addresses: {}, server, category };
      expect((await this.#send("POST", "/api/links", link, cookie)).status).toBe(201);
    }
  }

  #send(method: string, path: string, body?: unknown, cookie = ""): Promise<Response> {
    return fetch(this.url + path, {
      method,
      headers: { "Content-Type": "application/json", Cookie: cookie },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  }

  async stop(): Promise<void> {
    if (!this.#process || this.#process.exitCode !== null) return;
    this.#process.kill("SIGTERM");
    await once(this.#process, "exit");
  }
}

async function isUp(url: string): Promise<boolean> {
  try {
    return (await fetch(`${url}/api/page`)).ok;
  } catch (error) {
    if (error instanceof TypeError) return false;
    throw error;
  }
}

async function freePort(): Promise<number> {
  const server = createServer().listen(0);
  await once(server, "listening");
  const address = server.address();
  server.close();
  if (address === null || typeof address === "string") throw new Error("No free port");
  return address.port;
}

/** `newMachine()` starts another machine. All of them stop and lose their data after the test. */
export const test = base.extend<{ newMachine: () => Promise<Machine> }>({
  newMachine: async ({}, use) => {
    const cleanups: (() => Promise<void>)[] = [];
    await use(async () => {
      const folder = await mkdtemp(join(tmpdir(), "start-page-"));
      const machine = new Machine(await freePort(), folder);
      cleanups.push(async () => {
        await machine.stop();
        await rm(folder, { recursive: true });
      });
      await machine.start();
      return machine;
    });
    await Promise.all(cleanups.map((cleanup) => cleanup()));
  },
});

/** Opens the machine's page, logs in and leaves it in edit mode. */
export async function openForEditing(page: Page, machine: Machine): Promise<void> {
  await page.goto(machine.url);
  await page.getByRole("button", { name: "Edit links" }).click();
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("button", { name: "Done" })).toBeVisible();
}

/** Picks an option of a dropdown. */
export async function choose(page: Page, dropdown: string, option: string): Promise<void> {
  await page.getByRole("combobox", { name: dropdown }).click();
  await page.getByRole("option", { name: option }).click();
}

interface LinkDetails {
  /** The name of a server to pick. */
  server?: string;
  /** Maps the labels of other text fields to what goes in them. */
  text?: Record<string, string>;
}

/** Adds a link through the page. */
export async function addLink(
  page: Page,
  name: string,
  address: string,
  { server, text = {} }: LinkDetails = {},
): Promise<void> {
  await page.getByRole("button", { name: "Add link" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill(name);
  await dialog.getByLabel(/^(Main address|Address)$/).fill(address);
  for (const [label, value] of Object.entries(text)) {
    await dialog.getByRole("textbox", { name: label }).fill(value);
  }
  if (server) await choose(page, "Server", server);
  await dialog.getByRole("button", { name: "Add link" }).click();
  await expect(dialog).toBeHidden();
}

export { expect } from "@playwright/test";
