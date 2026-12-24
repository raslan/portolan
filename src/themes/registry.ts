// The single source of truth for themes. Adding one = a new `<id>.css` file in this folder
// (a `[data-theme="<id>"]` block of shadcn variables) + one entry below. The CSS ends up in the
// production stylesheet, so the server-stamped `data-theme` paints without a flash.
import "./base.css";

// Eagerly pulls every theme stylesheet into the bundle; nothing is read from the result.
import.meta.glob("./*.css", { eager: true });

export const THEME_GROUPS = ["Signature", "Colour", "Classic palettes"] as const;

interface Theme {
  id: string;
  label: string;
  group: (typeof THEME_GROUPS)[number];
}

// Order is the picker order.
export const THEMES: readonly Theme[] = [
  { id: "nightfall", label: "Nightfall", group: "Signature" },
  { id: "elegance", label: "Elegance", group: "Signature" },
  { id: "graphite", label: "Graphite", group: "Signature" },
  { id: "rose", label: "Rose Quartz", group: "Signature" },
  { id: "oled", label: "OLED", group: "Signature" },
  { id: "violet", label: "Deep Space", group: "Colour" },
  { id: "cyan", label: "Modern HUD", group: "Colour" },
  { id: "emerald", label: "Neon Grid", group: "Colour" },
  { id: "catppuccin", label: "Catppuccin Mocha", group: "Classic palettes" },
  { id: "dracula", label: "Dracula", group: "Classic palettes" },
  { id: "nord", label: "Nord", group: "Classic palettes" },
  { id: "tokyo-night", label: "Tokyo Night", group: "Classic palettes" },
  { id: "gruvbox", label: "Gruvbox Dark", group: "Classic palettes" },
  { id: "solarized", label: "Solarized Dark", group: "Classic palettes" },
  { id: "one-dark", label: "One Dark", group: "Classic palettes" },
  { id: "rose-pine", label: "Rose Pine", group: "Classic palettes" },
];
