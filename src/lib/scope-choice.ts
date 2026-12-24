const KEY = "scope";

/** The id of the scope this browser chose earlier, if any. It may have been deleted since. */
export function readScopeChoice(): string | null {
  return localStorage.getItem(KEY);
}

export function saveScopeChoice(id: string): void {
  localStorage.setItem(KEY, id);
}
