// The single source of truth for fonts. Adding one = its package here, a `[data-font="<id>"]`
// block in fonts.css and one entry below. Browsers only load the files of fonts in use.
import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/figtree";
import "@fontsource-variable/geist";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";

// Order is the picker order.
export const FONTS = [
  { id: "geist", label: "Geist" },
  { id: "inter", label: "Inter" },
  { id: "figtree", label: "Figtree" },
  { id: "atkinson", label: "Atkinson Hyperlegible" },
  { id: "jetbrains-mono", label: "JetBrains Mono" },
];
