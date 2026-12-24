import sharp from "sharp";
import { expect, test } from "vitest";
import { uploadedIcon } from "../shared/icons.ts";
import { createIconLibrary, type IconIndex } from "./icon-library.ts";
import { testMachine } from "./testing.ts";

const svg = (body: string) =>
  new Uint8Array(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8">${body}</svg>`),
  );

async function loggedIn() {
  const machine = testMachine();
  await machine.logIn();
  return machine;
}

test("a large picture is shrunk to an icon", async () => {
  const { send } = await loggedIn();
  const photo = sharp({ create: { width: 900, height: 300, channels: 3, background: "red" } });
  const response = await send("POST", "/api/icons", new Uint8Array(await photo.png().toBuffer()));
  const { icon } = uploadedIcon.parse(await response.json());

  const served = await send("GET", `/icons/${icon}`);
  expect(served.headers.get("Content-Type")).toBe("image/webp");
  const { width, height } = await sharp(await served.arrayBuffer()).metadata();
  expect({ width, height }).toEqual({ width: 256, height: 85 });
});

test("an uploaded SVG is served so that nothing inside it can run", async () => {
  const { send } = await loggedIn();
  const response = await send("POST", "/api/icons", svg("<script>alert(1)</script>"));
  const { icon } = uploadedIcon.parse(await response.json());

  const served = await send("GET", `/icons/${icon}`);
  expect(served.headers.get("Content-Type")).toBe("image/svg+xml");
  expect(served.headers.get("X-Content-Type-Options")).toBe("nosniff");
  const policy = served.headers.get("Content-Security-Policy");
  expect(policy).toContain("default-src 'none'");
  expect(policy).toContain("sandbox");
  expect(policy).not.toContain("allow-scripts");
});

test.each([
  ["text", "hello"],
  ["a web page", "<!doctype html><script>alert(1)</script>"],
  ["nothing", ""],
])("%s is refused as an icon", async (_what, content) => {
  const { send } = await loggedIn();
  const response = await send("POST", "/api/icons", new Uint8Array(Buffer.from(content)));
  expect(response.status).toBe(400);
});

test("a huge upload is refused", async () => {
  const { send } = await loggedIn();
  const response = await send("POST", "/api/icons", new Uint8Array(6 * 1024 * 1024));
  expect(response.status).toBe(413);
});

test("searching puts the closest name first and offers the versions that exist", () => {
  const icon = (Name: string, more: Partial<IconIndex[number]> = {}): IconIndex[number] => ({
    Name,
    Reference: Name.toLowerCase().replaceAll(" ", "-"),
    Light: "No",
    Dark: "No",
    Tags: "",
    ...more,
  });
  const library = createIconLibrary([
    icon("Better Plex"),
    icon("Plex Meta Manager"),
    icon("Plex", { Light: "Yes" }),
    icon("Jellyfin", { Tags: "Streaming" }),
  ]);

  const { icons, total } = library.search(" plex ");
  expect(total).toBe(3);
  expect(icons.map((found) => found.name)).toEqual(["Plex", "Plex Meta Manager", "Better Plex"]);
  expect(icons[0]?.versions).toEqual([
    { version: "color", icon: "library/plex.webp" },
    { version: "light", icon: "library/plex-light.webp" },
  ]);
  expect(library.search("streaming").icons).toMatchObject([{ name: "Jellyfin" }]);
});
