import { type IconSearchResult, iconSearchResult, uploadedIcon } from "@shared/icons.ts";
import { request } from "@/api/request";

export async function searchIcons(text: string): Promise<IconSearchResult> {
  const response = await request("GET", `/api/icons?${new URLSearchParams({ search: text })}`);
  return iconSearchResult.parse(await response.json());
}

/** Uploads a picture and returns the icon it became. */
export async function uploadIcon(file: File): Promise<string> {
  const response = await request("POST", "/api/icons", file);
  return uploadedIcon.parse(await response.json()).icon;
}
