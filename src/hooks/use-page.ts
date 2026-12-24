import {
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { LinkInput, PageData } from "@shared/library.ts";
import {
  addLink,
  addScope,
  changeLink,
  fetchPage,
  logIn,
  logOut,
  makeDefaultScope,
  removeLink,
  removeScope,
  renameScope,
  type RequestFailed,
} from "@/api/client";

const PAGE = ["page"];

/** Everything the server knows that the page shows. Refreshes when the tab regains focus. */
export function usePage() {
  return useQuery<PageData, RequestFailed>({ queryKey: PAGE, queryFn: fetchPage });
}

/** A change on the server. The page refreshes once it succeeds. */
export type Change<Input> = UseMutationResult<void, RequestFailed, Input>;

function useChange<Input>(change: (input: Input) => Promise<void>): Change<Input> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PAGE }),
  });
}

export const useLogIn = () => useChange(logIn);
export const useLogOut = (): Change<void> => useChange(logOut);
export const useRemoveLink = () => useChange(removeLink);

export const useAddScope = () => useChange(addScope);
export const useRemoveScope = () => useChange(removeScope);
export const useMakeDefaultScope = () => useChange(makeDefaultScope);
export const useRenameScope = (id: string) => useChange((name: string) => renameScope(id, name));

/** Adds a link, or changes the one with this id. */
export const useSaveLink = (id: string | undefined) =>
  useChange((link: LinkInput) => (id === undefined ? addLink(link) : changeLink(id, link)));
