/** The wind rose and the name, as the heading of the page. The name shows where there is room. */
export function Brand() {
  return (
    <h1 className="flex items-center gap-2.5 @3xl:mr-2">
      <WindRose />
      <span className="sr-only text-sm font-medium tracking-wordmark uppercase @3xl:not-sr-only">
        Portolan
      </span>
    </h1>
  );
}

/** The same drawing as `public/favicon.svg`, in the colour of the theme. */
function WindRose() {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
      className="size-7 shrink-0 text-primary"
    >
      <path d="M22.79 9.21L19.2 16L16 16ZM22.79 22.79L16 19.2L16 16ZM9.21 22.79L12.8 16L16 16ZM9.21 9.21L16 12.8L16 16Z" />
      <path
        opacity="0.4"
        d="M22.79 9.21L16 12.8L16 16ZM22.79 22.79L19.2 16L16 16ZM9.21 22.79L16 19.2L16 16ZM9.21 9.21L12.8 16L16 16Z"
      />
      <path d="M16 0.5L19.25 12.75L16 16ZM31.5 16L19.25 19.25L16 16ZM16 31.5L12.75 19.25L16 16ZM0.5 16L12.75 12.75L16 16Z" />
      <path
        opacity="0.45"
        d="M16 0.5L12.75 12.75L16 16ZM31.5 16L19.25 12.75L16 16ZM16 31.5L19.25 19.25L16 16ZM0.5 16L12.75 19.25L16 16Z"
      />
    </svg>
  );
}
