import { readFileSync } from "node:fs";
import { gitLines, projectFiles, report } from "./project-files.ts";

const BASELINE = "fundamentals/suppressions.txt";
const SELF = "scripts/check-suppressions.ts";
const MARKERS =
  /eslint-disable|@ts-(ignore|expect-error|nocheck)|prettier-ignore|jscpd:ignore|gitleaks:allow/;

const found = projectFiles()
  .filter((file) => /\.(ts|tsx|js|css|html|sh|yml)$/.test(file) && file !== SELF)
  .flatMap((file) =>
    readFileSync(file, "utf8")
      .split("\n")
      .flatMap((line, index) => (MARKERS.test(line) ? [`${file}:${index + 1}`] : [])),
  );

const allowed = Number(readFileSync(BASELINE, "utf8"));
const earlier = gitLines("log", "--all", "--format=%H", "--diff-filter=AM", "--", BASELINE).map(
  (commit) => Number(gitLines("show", `${commit}:${BASELINE}`)[0]),
);
const lowest = Math.min(...earlier);

const problems: string[] = [];
if (allowed > lowest) {
  problems.push(`${BASELINE} went up from ${lowest} to ${allowed}. It may only fall.`);
}
if (found.length > allowed) {
  problems.push(
    `${found.length} suppressions, ${allowed} allowed. Fix the cause instead:`,
    ...found,
  );
}
if (found.length < allowed) {
  problems.push(`Only ${found.length} suppressions left. Lower ${BASELINE} to match.`);
}
report(problems);
