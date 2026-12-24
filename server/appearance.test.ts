import { createServer } from "node:http";
import { once } from "node:events";
import sharp from "sharp";
import { expect, test } from "vitest";
import { savedBackground } from "../shared/appearance.ts";
import { testMachine } from "./testing.ts";

const picture = async (width: number) =>
  new Uint8Array(
    await sharp({ create: { width, height: width / 2, channels: 3, background: "teal" } })
      .png()
      .toBuffer(),
  );

async function loggedIn() {
  const machine = testMachine();
  await machine.logIn();
  const page = async () => (await machine.send("GET", "/")).text();
  return { ...machine, page };
}

/** Runs `use` with the address of a server that always answers the same. */
async function withAnswer(body: Uint8Array | string, use: (url: string) => Promise<void>) {
  const server = createServer((_request, response) => response.end(body)).listen(0);
  await once(server, "listening");
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("No port");
  await use(`http://localhost:${address.port}/picture`);
  server.close();
}

test("the page arrives with the saved theme and font, and is not cached", async () => {
  const { send, page } = await loggedIn();
  expect(await page()).toContain('data-theme="nightfall"');
  await send("PUT", "/api/appearance", { theme: "nord" });
  await send("PUT", "/api/appearance", { font: "inter" });
  expect(await page()).toContain('data-theme="nord"');
  expect(await page()).toContain('data-font="inter"');
  expect((await send("GET", "/")).headers.get("Cache-Control")).toBe("no-cache");
});

test("a theme id that could break out of the page is refused", async () => {
  const { send, page } = await loggedIn();
  const response = await send("PUT", "/api/appearance", { theme: '"><script>' });
  expect(response.status).toBe(400);
  expect(await page()).not.toContain("<script>");
});

test("an uploaded background is shrunk, served, and gone once replaced", async () => {
  const { send, page } = await loggedIn();
  const upload = async (width: number) => {
    const response = await send("POST", "/api/appearance/background", await picture(width));
    return savedBackground.parse(await response.json()).background ?? "";
  };
  const first = await upload(4000);
  expect(await page()).toContain(`url(${first})`);
  const served = await sharp(await (await send("GET", first)).arrayBuffer()).metadata();
  expect(served.width).toBe(2560);

  const second = await upload(300);
  expect((await send("GET", first)).status).toBe(404);
  await send("DELETE", "/api/appearance/background");
  expect((await send("GET", second)).status).toBe(404);
  expect(await page()).toContain("--page-image: none");
});

test("a background from an address is copied, so it does not need the address again", async () => {
  const { send, page } = await loggedIn();
  await withAnswer(await picture(300), async (url) => {
    expect((await send("PUT", "/api/appearance/background", { url })).status).toBe(200);
  });
  const [, path = ""] = /url\((.*?)\)/.exec(await page()) ?? [];
  expect(path).toMatch(/^\/backgrounds\//);
  expect((await send("GET", path)).status).toBe(200);
});

test("something that is not an image is refused as background, and the old one stays", async () => {
  const { send, page } = await loggedIn();
  await send("POST", "/api/appearance/background", await picture(300));
  const before = await page();

  const text = new Uint8Array(Buffer.from("not an image"));
  expect((await send("POST", "/api/appearance/background", text)).status).toBe(400);
  await withAnswer("<!doctype html>", async (url) => {
    expect((await send("PUT", "/api/appearance/background", { url })).status).toBe(400);
  });
  const nobody = { url: "http://localhost:1/" };
  expect((await send("PUT", "/api/appearance/background", nobody)).status).toBe(400);
  expect(await page()).toBe(before);
});
