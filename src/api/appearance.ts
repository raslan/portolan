import { type AppearanceInput, savedBackground } from "@shared/appearance.ts";
import { request } from "@/api/request";

export async function saveAppearance(change: AppearanceInput): Promise<void> {
  await request("PUT", "/api/appearance", change);
}

/** Sets the background to a file or to the picture at an address. Null removes it. */
export async function saveBackground(picture: File | string | null): Promise<string | null> {
  const path = "/api/appearance/background";
  const response = await (picture === null
    ? request("DELETE", path)
    : typeof picture === "string"
      ? request("PUT", path, { url: picture })
      : request("POST", path, picture));
  return savedBackground.parse(await response.json()).background;
}
