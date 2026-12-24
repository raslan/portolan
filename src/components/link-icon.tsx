import { useState } from "react";
import type { Layout } from "@/hooks/use-view";
import { cn } from "@/lib/utils";

interface LinkIconProps {
  name: string;
  /** Empty for a link without one. */
  icon: string;
  layout: Layout;
}

/** The picture for a link, or the first letter of its name if this machine has no picture. */
export function LinkIcon({ name, icon, layout }: LinkIconProps) {
  const [missing, setMissing] = useState<string>();
  const size = layout === "grid" ? "shelf-icon" : "size-8";

  if (icon !== "" && icon !== missing) {
    return (
      <img
        src={iconUrl(icon)}
        alt=""
        draggable={false}
        className={cn("shrink-0 object-contain", size)}
        onError={() => {
          setMissing(icon);
        }}
      />
    );
  }
  const [letter = "?"] = name;
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center bg-secondary font-medium text-secondary-foreground uppercase",
        layout === "grid" ? "rounded-2xl text-2xl" : "rounded-lg text-sm",
        size,
      )}
    >
      {letter}
    </span>
  );
}

export function iconUrl(icon: string): string {
  return `/icons/${icon}`;
}
