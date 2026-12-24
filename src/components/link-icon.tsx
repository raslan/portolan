import type { Layout } from "@/hooks/use-view";
import { cn } from "@/lib/utils";

/** The picture for a link. Falls back to the first letter of its name. */
export function LinkIcon({ name, layout }: { name: string; layout: Layout }) {
  const [letter = "?"] = name;
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center bg-secondary font-medium text-secondary-foreground uppercase",
        layout === "grid" ? "shelf-icon rounded-2xl text-2xl" : "size-8 rounded-lg text-sm",
      )}
    >
      {letter}
    </span>
  );
}
