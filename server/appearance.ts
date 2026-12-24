import type { AppearanceInput } from "../shared/appearance.ts";
import { download } from "./download.ts";
import { prepareBackground } from "./image-files.ts";
import type { Image, ImageStore } from "./storage/image-store.ts";
import type { Settings } from "./storage/settings.ts";

export const LARGEST_BACKGROUND = 25 * 1024 * 1024;

/** How this machine's page looks. None of it syncs. */
export type Appearance = ReturnType<typeof createAppearance>;

export function createAppearance(settings: Settings, images: ImageStore) {
  function useBackground(name: string): string | null {
    const previous = settings.get("background");
    settings.set("background", name);
    if (previous && previous !== name) images.remove(previous);
    return background();
  }

  /** The path the background is served from. */
  function background(): string | null {
    const name = settings.get("background");
    return name ? `/backgrounds/${name}` : null;
  }

  async function setBackground(picture: Uint8Array<ArrayBuffer>): Promise<string | null> {
    const image = await prepareBackground(picture);
    images.save(image);
    return useBackground(image.name);
  }

  return {
    change({ theme, font }: AppearanceInput): void {
      if (theme !== undefined) settings.set("theme", theme);
      if (font !== undefined) settings.set("font", font);
    },
    setBackground,
    /** Keeps a copy of the picture at an address, so it also shows without the internet. */
    setBackgroundFrom: async (url: string) =>
      setBackground(await download(url, LARGEST_BACKGROUND)),
    removeBackground: () => useBackground(""),
    /** The background in use. Uploaded icons are kept with it and need headers of their own. */
    readBackground: (name: string): Image | undefined =>
      name === settings.get("background") ? images.read(name) : undefined,

    /** Writes the chosen look into index.html, so the first paint is already right. */
    stamp(html: string): string {
      const path = background();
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
