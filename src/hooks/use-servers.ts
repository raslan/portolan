import { useQuery } from "@tanstack/react-query";
import type { ServerSettings } from "@shared/servers.ts";
import type { RequestFailed } from "@/api/request";
import * as api from "@/api/servers";
import { type Change, useChange } from "@/hooks/use-page";

const REFRESH = 5_000;

/** The servers with their addresses and how syncing goes. Only for the owner. */
export function useServerSettings() {
  return useQuery<ServerSettings, RequestFailed>({
    queryKey: ["servers"],
    queryFn: api.fetchServerSettings,
    refetchInterval: REFRESH,
  });
}

export const useAddServer = () => useChange(api.addServer);
export const useRemoveServer = () => useChange(api.removeServer);
export const useRenewKey = (): Change<void> => useChange(api.renewKey);
export const useRenameServer = (id: string) =>
  useChange((name: string) => api.renameServer(id, name));
export const useChangeAddress = (id: string) =>
  useChange((address: string) => api.changeAddress(id, address));
