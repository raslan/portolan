import { useEffect, useState } from "react";

export const SETTINGS_SECTIONS = ["links", "servers", "look"] as const;
export type SettingsSectionName = (typeof SETTINGS_SECTIONS)[number];

const PARAMETER = "settings";

/**
 * Which section of the settings is open, or undefined for the links. It lives in the page's
 * address, so the browser's back button and a reload work as on any page.
 */
export function useSettingsSection() {
  const [section, setSection] = useState(readSection);
  useEffect(() => {
    const follow = () => {
      setSection(readSection());
    };
    window.addEventListener("popstate", follow);
    return () => {
      window.removeEventListener("popstate", follow);
    };
  }, []);

  const open = (next: SettingsSectionName | undefined) => {
    // A click on a tab reports the choice twice. A second entry would break the back button.
    if (next === readSection()) return;
    const url = new URL(window.location.href);
    if (next) url.searchParams.set(PARAMETER, next);
    else url.searchParams.delete(PARAMETER);
    window.history.pushState(null, "", url);
    setSection(next);
  };
  return [section, open] as const;
}

function readSection(): SettingsSectionName | undefined {
  const given = new URLSearchParams(window.location.search).get(PARAMETER);
  return SETTINGS_SECTIONS.find((candidate) => candidate === given);
}
