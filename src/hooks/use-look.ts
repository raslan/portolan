import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { saveAppearance, saveBackground } from "@/api/appearance";
import type { RequestFailed } from "@/api/request";
import { readLook, showBackground, showFont, showTheme } from "@/lib/look";

/** How this machine's page looks. A change shows at once and is then saved on the server. */
export function useLook() {
  const [look, setLook] = useState(readLook);
  const refresh = () => {
    setLook(readLook());
  };

  const save = useMutation({ mutationFn: saveAppearance });
  const background = useMutation<string | null, RequestFailed, File | string | null>({
    mutationFn: saveBackground,
    onSuccess: (path) => {
      showBackground(path);
      refresh();
    },
  });

  return {
    ...look,
    save,
    background,
    chooseTheme: (theme: string) => {
      showTheme(theme);
      refresh();
      save.mutate({ theme });
    },
    chooseFont: (font: string) => {
      showFont(font);
      refresh();
      save.mutate({ font });
    },
  };
}
