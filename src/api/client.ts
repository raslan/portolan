import {
  type LinkChange,
  type LinkInput,
  type LinkPlace,
  type NamedList,
  type PageData,
  pageData,
  type Place,
} from "@shared/library.ts";
import type { FirstPassword, PasswordChange } from "@shared/password.ts";
import { request } from "@/api/request";

export async function fetchPage(): Promise<PageData> {
  const response = await request("GET", "/api/page");
  return pageData.parse(await response.json());
}

export async function logIn(password: string): Promise<void> {
  await request("POST", "/api/login", { password });
}

export async function setFirstPassword(input: FirstPassword): Promise<void> {
  await request("POST", "/api/password", input);
}

export async function changePassword(input: PasswordChange): Promise<void> {
  await request("PUT", "/api/password", input);
}

export async function logOut(): Promise<void> {
  await request("POST", "/api/logout");
}

export async function addLink(link: LinkInput): Promise<void> {
  await request("POST", "/api/links", link);
}

export async function changeLink(id: string, change: LinkChange): Promise<void> {
  await request("PUT", `/api/links/${id}`, change);
}

export async function removeLink(id: string): Promise<void> {
  await request("DELETE", `/api/links/${id}`);
}

export async function moveLink(id: string, place: LinkPlace): Promise<void> {
  await request("PUT", `/api/links/${id}/place`, place);
}

export async function addName(list: NamedList, name: string): Promise<void> {
  await request("POST", `/api/${list}`, { name });
}

export async function rename(list: NamedList, id: string, name: string): Promise<void> {
  await request("PUT", `/api/${list}/${id}`, { name });
}

export async function moveName(list: NamedList, id: string, place: Place): Promise<void> {
  await request("PUT", `/api/${list}/${id}/place`, place);
}

export async function removeName(list: NamedList, id: string): Promise<void> {
  await request("DELETE", `/api/${list}/${id}`);
}

export async function makeDefaultScope(id: string): Promise<void> {
  await request("PUT", "/api/default-scope", { id });
}
