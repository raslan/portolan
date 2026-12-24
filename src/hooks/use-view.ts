import { useState, useSyncExternalStore } from "react";
import { VIEWS } from "@/lib/groups";

export const LAYOUTS = ["grid", "list"] as const;
export type Layout = (typeof LAYOUTS)[number];

/** How the links are shown. Both choices live in the page's address, so a bookmark keeps them. */
export function useView() {
  const [view, setView] = useUrlChoice("view", VIEWS);
  const [layout, setLayout] = useUrlChoice("layout", LAYOUTS);
  const wide = useSyncExternalStore(onWidthChange, () => wideScreen.matches);
  return {
    view: view ?? "all",
    setView,
    layout: layout ?? (wide ? "grid" : "list"),
    setLayout,
  };
}

const wideScreen = window.matchMedia("(width >= 40rem)");

function onWidthChange(notify: () => void) {
  wideScreen.addEventListener("change", notify);
  return () => {
    wideScreen.removeEventListener("change", notify);
  };
}

function useUrlChoice<Choice extends string>(name: string, choices: readonly Choice[]) {
  const [choice, setChoice] = useState(() => {
    const given = new URLSearchParams(window.location.search).get(name);
    return choices.find((candidate) => candidate === given);
  });
  const choose = (next: Choice) => {
    const url = new URL(window.location.href);
    url.searchParams.set(name, next);
    window.history.replaceState(null, "", url);
    setChoice(next);
  };
  return [choice, choose] as const;
}
