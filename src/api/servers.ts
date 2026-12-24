import { type AddServerInput, type ServerSettings, serverSettings } from "@shared/servers.ts";
import { request } from "@/api/request";

export async function fetchServerSettings(): Promise<ServerSettings> {
  const response = await request("GET", "/api/servers");
  return serverSettings.parse(await response.json());
}

export async function addServer(server: AddServerInput): Promise<void> {
  await request("POST", "/api/servers", server);
}

export async function renameServer(id: string, name: string): Promise<void> {
  await request("PUT", `/api/servers/${id}`, { name });
}

export async function changeAddress(id: string, address: string): Promise<void> {
  await request("PUT", `/api/servers/${id}/address`, { address });
}

export async function removeServer(id: string): Promise<void> {
  await request("DELETE", `/api/servers/${id}`);
}

export async function renewKey(): Promise<void> {
  await request("POST", "/api/servers/key");
}
