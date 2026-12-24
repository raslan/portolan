import { cn } from "@/lib/utils";

interface NoticeProps {
  title: string;
  /** For a part of the page instead of all of it. */
  compact?: boolean;
  children?: React.ReactNode;
}

/** The one way the page says there is nothing to show: empty, not found or failed. */
export function Notice({ title, compact = false, children }: NoticeProps) {
  return (
    <div
      role="status"
      className={cn(
        "mx-auto flex max-w-md animate-fade-in flex-col items-center text-center",
        compact ? "gap-2 py-10" : "gap-4 py-24",
      )}
    >
      <h2 className={cn("font-medium text-balance", !compact && "text-xl")}>{title}</h2>
      {children}
    </div>
  );
}
