/** How the page looks. The server writes it into <html>, and that is where it is kept. */
export interface Look {
  theme: string;
  font: string;
  hasBackground: boolean;
}

const html = document.documentElement;

export function readLook(): Look {
  return {
    theme: html.dataset["theme"] ?? "",
    font: html.dataset["font"] ?? "",
    hasBackground: html.style.getPropertyValue("--page-image") !== "none",
  };
}

export function showTheme(id: string): void {
  html.dataset["theme"] = id;
}

export function showFont(id: string): void {
  html.dataset["font"] = id;
}

/** `path` is where the picture is served from. Null shows none. */
export function showBackground(path: string | null): void {
  html.style.setProperty("--page-image", path === null ? "none" : `url(${path})`);
}
