import {
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  LinkChange,
  LinkInput,
  LinkPlace,
  NamedList,
  PageData,
  Place,
} from "@shared/library.ts";
import * as api from "@/api/client";
import type { RequestFailed } from "@/api/request";

/** Everything the server knows that the page shows. Refreshes when the tab regains focus. */
export function usePage() {
  return useQuery<PageData, RequestFailed>({ queryKey: ["page"], queryFn: api.fetchPage });
}

/** A change on the server. Everything shown refreshes once it is done. */
export type Change<Input> = UseMutationResult<void, RequestFailed, Input>;

export function useChange<Input>(change: (input: Input) => Promise<void>): Change<Input> {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries();
  return useMutation({
    mutationFn: change,
    onSuccess: refresh,
    // A refusal often means the page is out of date, such as a link deleted on another machine.
    onError: () => {
      void refresh();
    },
  });
}

export const useLogIn = () => useChange(api.logIn);
export const useSetFirstPassword = () => useChange(api.setFirstPassword);
export const useChangePassword = () => useChange(api.changePassword);
export const useLogOut = (): Change<void> => useChange(api.logOut);
export const useMakeDefaultScope = () => useChange(api.makeDefaultScope);

export const useAddLink = () => useChange((link: LinkInput) => api.addLink(link));
/** Changes only the fields in the change. */
export const useChangeLink = (id: string) =>
  useChange((change: LinkChange) => api.changeLink(id, change));
export const useRemoveLink = () => useChange(api.removeLink);
export const useMoveLink = () =>
  useChange(({ id, place }: { id: string; place: LinkPlace }) => api.moveLink(id, place));

export const useAddName = (list: NamedList) => useChange((name: string) => api.addName(list, name));
export const useRename = (list: NamedList, id: string) =>
  useChange((name: string) => api.rename(list, id, name));
export const useRemoveName = (list: NamedList) =>
  useChange((id: string) => api.removeName(list, id));
export const useMoveName = (list: NamedList) =>
  useChange(({ id, place }: { id: string; place: Place }) => api.moveName(list, id, place));
