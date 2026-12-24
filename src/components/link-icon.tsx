/** The picture for a link. Falls back to the first letter of its name. */
export function LinkIcon({ name }: { name: string }) {
  const [letter = "?"] = name;
  return (
    <span
      aria-hidden
      className="grid shelf-icon place-items-center rounded-2xl bg-secondary text-2xl font-medium text-secondary-foreground uppercase"
    >
      {letter}
    </span>
  );
}
