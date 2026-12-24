/** Shown only when loading takes long enough to notice. */
export function Loading() {
  return (
    <p
      role="status"
      className="animate-in py-24 text-center text-muted-foreground delay-500 fade-in-0 fill-mode-backwards"
    >
      Loading
    </p>
  );
}
