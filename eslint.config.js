import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import sonarjs from "eslint-plugin-sonarjs";
import tseslint from "typescript-eslint";
import commentLength from "./scripts/eslint-comment-length.js";

const swallowedErrors = [
  {
    selector: "CatchClause[param=null]",
    message: "Name the error and handle the one you expect; let the rest fail loudly.",
  },
  {
    selector:
      "CallExpression[callee.property.name='catch'] > ArrowFunctionExpression[body.type='BlockStatement'][body.body.length=0]",
    message: "This swallows the error. Handle it or let it fail.",
  },
];

const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black";
const RAW_VALUES = [
  ["#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b", "Raw colour. Use a theme token."],
  ["\\b(rgb|hsl|oklch|oklab)a?\\(", "Raw colour. Use a theme token."],
  [
    `\\b(bg|text|border|ring|fill|stroke|from|to|via|outline|shadow|accent|caret|divide|decoration)-(${PALETTE})\\b`,
    "Tailwind palette colour. Use a theme token such as bg-card or text-muted-foreground.",
  ],
  ["-\\[-?[0-9.]+(px|rem|em|vh|vw|%)\\]", "One-off size. Use the spacing or type scale."],
  ["^https?://", "The page must work offline. Serve this from the app."],
];

const rawValues = RAW_VALUES.flatMap(([pattern, message]) => {
  const regex = pattern.replaceAll("/", "\\/");
  return [
    { selector: `Literal[value=/${regex}/]`, message },
    { selector: `TemplateElement[value.raw=/${regex}/]`, message },
  ];
});

const rawElements = ["button", "input", "select", "textarea", "dialog", "label", "table"].map(
  (element) => ({
    selector: `JSXOpeningElement[name.name='${element}']`,
    message: `Use the shared component from @/components/ui instead of <${element}>.`,
  }),
);

const browserStorage = ["localStorage", "sessionStorage", "indexedDB"].map((name) => ({
  name,
  message: "Only the selected scope may be stored in the browser, in src/lib/scope-choice.ts.",
}));
const network = {
  name: "fetch",
  message: "Requests live in src/api/ and reach components through a hook.",
};
const onWindow = (globals) =>
  globals.flatMap(({ name, message }) =>
    ["window", "globalThis"].map((object) => ({ object, property: name, message })),
  );
const forbidGlobals = (...globals) => ({
  "no-restricted-globals": ["error", ...globals],
  "no-restricted-properties": ["error", ...onWindow(globals)],
});

export default defineConfig(
  { ignores: ["dist/", "design-kit/", "docs/"] },
  {
    files: ["**/*.{ts,tsx,js}"],
    extends: [js.configs.recommended, tseslint.configs.strictTypeChecked],
    linterOptions: { reportUnusedDisableDirectives: "error" },
    languageOptions: { parserOptions: { projectService: true } },
    plugins: { sonarjs, local: { rules: { "comment-length": commentLength } } },
    rules: {
      "local/comment-length": "error",
      "sonarjs/no-commented-code": "error",
      "no-restricted-syntax": ["error", ...swallowedErrors],
      // Size limits only warn. Every other rule fails the check.
      "max-lines": ["warn", { max: 250, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["warn", { max: 60, skipBlankLines: true, skipComments: true }],
      complexity: ["error", 10],
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
    },
  },
  {
    files: ["**/*.js"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { parserOptions: { projectService: false } },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended],
    rules: {
      // The plugin only warns about these three.
      "react-hooks/exhaustive-deps": "error",
      "react-hooks/incompatible-library": "error",
      "react-hooks/unsupported-syntax": "error",
      "no-restricted-syntax": ["error", ...swallowedErrors, ...rawValues, ...rawElements],
      ...forbidGlobals(...browserStorage, network),
    },
  },
  {
    files: ["src/components/ui/**", "src/themes/**"],
    rules: { "no-restricted-syntax": ["error", ...swallowedErrors] },
  },
  { files: ["src/api/**"], rules: forbidGlobals(...browserStorage) },
  { files: ["src/lib/scope-choice.ts"], rules: forbidGlobals(network) },
  {
    // Playwright reads which fixtures a fixture needs from this pattern, even when it is empty.
    files: ["e2e/**"],
    rules: { "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }] },
  },
  {
    files: ["**/*.test.{ts,tsx}"],
    rules: { "max-lines-per-function": "off" },
  },
);
