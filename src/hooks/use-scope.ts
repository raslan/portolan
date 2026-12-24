import { useState } from "react";
import type { PageData } from "@shared/library.ts";
import { readScopeChoice, saveScopeChoice } from "@/lib/scope-choice";

/** The scope in use: the one this browser chose, or the default if that one is gone. */
export function useScope({ scopes, defaultScope }: Pick<PageData, "scopes" | "defaultScope">) {
  const [choice, setChoice] = useState(readScopeChoice);
  const exists = scopes.some((scope) => scope.id === choice);

  return {
    scope: exists ? choice : defaultScope,
    chooseScope: (id: string) => {
      saveScopeChoice(id);
      setChoice(id);
    },
  };
}
