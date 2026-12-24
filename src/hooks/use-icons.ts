import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import type { IconSearchResult } from "@shared/icons.ts";
import { searchIcons, uploadIcon } from "@/api/icons";
import type { RequestFailed } from "@/api/request";

/** The icons that match a search. Earlier results stay until the new ones arrive. */
export function useIconSearch(text: string) {
  return useQuery<IconSearchResult, RequestFailed>({
    queryKey: ["icons", text],
    queryFn: () => searchIcons(text),
    placeholderData: keepPreviousData,
  });
}

export function useUploadIcon() {
  return useMutation<string, RequestFailed, File>({ mutationFn: uploadIcon });
}
