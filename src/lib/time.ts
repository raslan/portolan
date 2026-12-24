const UNITS = [
  { unit: "day", seconds: 86_400 },
  { unit: "hour", seconds: 3_600 },
  { unit: "minute", seconds: 60 },
] as const;

/** Says how long ago something was, such as "3 minutes ago". */
export function timeAgo(time: number): string {
  const seconds = (Date.now() - time) / 1000;
  const fitting = UNITS.find((candidate) => seconds >= candidate.seconds);
  if (!fitting) return "just now";
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  return format.format(-Math.floor(seconds / fitting.seconds), fitting.unit);
}
