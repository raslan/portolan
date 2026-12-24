import { readFileSync } from "node:fs";
import { projectFiles, report } from "./project-files.ts";

const STYLE_HOMES = /^src\/(index\.css|themes\/[a-z0-9-]+\.css)$/;
const REMOTE = /(url\(|@import|src=|href=)\s*["']?(https?:)?\/\//;

const files = projectFiles();
const strayStyles = files.filter((file) => file.endsWith(".css") && !STYLE_HOMES.test(file));
const remoteAssets = files
  .filter((file) => /\.(css|html)$/.test(file))
  .filter((file) => REMOTE.test(readFileSync(file, "utf8")));

report([
  ...strayStyles.map((file) => `${file}: styles belong in src/index.css or src/themes/.`),
  ...remoteAssets.map(
    (file) => `${file}: loads something from the internet. Ship it with the app.`,
  ),
]);
