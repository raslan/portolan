import {
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { LinkInput, PageData } from "@shared/library.ts";
import {
  addLink,
  changeLink,
  fetchPage,
  logIn,
  logOut,
  removeLink,
  type RequestFailed,
} from "@/api/client";

const PAGE = ["page"];

/** Everything the server knows that the page shows. Refreshes when the tab regains focus. */
export function usePage() {
  return useQuery<PageData, RequestFailed>({ queryKey: PAGE, queryFn: fetchPage });
}

type Change<Input> = UseMutationResult<void, RequestFailed, Input>;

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

/** Adds a link, or changes the one with this id. */
export const useSaveLink = (id: string | undefined) =>
  useChange((link: LinkInput) => (id === undefined ? addLink(link) : changeLink(id, link)));
