import { readFileSync } from "node:fs";
import { report } from "./project-files.ts";

const DECISIONS = "fundamentals/decisions.md";

const manifest = JSON.parse(readFileSync("package.json", "utf8")) as {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};
const installed = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies });

const [, afterHeading = ""] = readFileSync(DECISIONS, "utf8").split(/^### Libraries$/m);
const [section = ""] = afterHeading.split(/^## /m);
const rows = [...section.matchAll(/^\| (.+?) +\| `(.+?)` +\|/gm)].map(
  ([, job = "", name = ""]) => ({
    job: job.toLowerCase(),
    name,
  }),
);
const listed = new Set(rows.map((row) => row.name));
const byJob = Map.groupBy(rows, (row) => row.job);

report([
  ...installed
    .filter((name) => !listed.has(name))
    .map((name) => `${name} has no job in the Libraries table of ${DECISIONS}.`),
  ...[...listed]
    .filter((name) => !installed.includes(name))
    .map((name) => `${name} is listed in ${DECISIONS} but not installed.`),
  ...[...byJob]
    .filter(([, sharing]) => sharing.length > 1)
    .map(
      ([job, sharing]) => `Two libraries for "${job}": ${sharing.map((r) => r.name).join(", ")}.`,
    ),
]);
