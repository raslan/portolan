import type { AppearanceInput } from "../shared/appearance.ts";
import type { Background } from "./background.ts";
import type { Settings } from "./storage/settings.ts";

/** How this machine's page looks. The theme and font do not sync, the background does. */
export type Appearance = ReturnType<typeof createAppearance>;

export function createAppearance(settings: Settings, background: Background) {
  return {
    background,
    change({ theme, font }: AppearanceInput): void {
      if (theme !== undefined) settings.set("theme", theme);
      if (font !== undefined) settings.set("font", font);
    },

    /** Writes the chosen look into index.html, so the first paint is already right. */
    stamp(html: string): string {
      const path = background.path();
      return [
        ["data-theme", settings.get("theme")],
        ["data-font", settings.get("font")],
        ["style", path && `--page-image: url(${path})`],
      ].reduce(
        (page, [attribute, value]) =>
          value
            ? page.replace(new RegExp(`${attribute}="[^"]*"`), `${attribute}="${value}"`)
            : page,
        html,
      );
    },
  };
}
