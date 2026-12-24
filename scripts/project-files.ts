import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const NOT_OURS = /^(design-kit|docs|fundamentals)\//;

/** Runs git and returns the non-empty lines it prints. */
export function gitLines(...args: string[]): string[] {
  return execFileSync("git", args, { encoding: "utf8" }).split("\n").filter(Boolean);
}

/** Every file of the app that is or could be committed, as paths from the project root. */
export function projectFiles(): string[] {
  return gitLines("ls-files", "--cached", "--others", "--exclude-standard").filter(
    (file) => !NOT_OURS.test(file) && existsSync(file),
  );
}

/** Prints the problems, if any, and makes the process fail. */
export function report(problems: string[]): void {
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exitCode = 1;
}
