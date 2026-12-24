---
id: commit-gates
version: 1
dormant_when: never
---

# Set up hard commit gates

## Rule

A project without hard gates collects poor code. Gates slow delivery a little, so propose them without being asked.

The table is a shopping list. Go through it together with the user: find what exists for this stack and these needs, add whatever else would catch real problems here, and say what each is worth. Leaving a listed gate out takes the user's agreement and a reason.

Every chosen gate runs on commit and again in CI, fails the build, and needs no agent. Set them up before feature code. If no tool exists, write a small script. Show each gate failing once before trusting it.

| Gate | Example tool |
|---|---|
| Tests for changed files | the test runner's related or changed mode |
| Unused code, exports and dependencies | knip |
| Circular imports | madge |
| Lint and format, no warnings | eslint, ruff |
| Type check | tsc, basedpyright |
| No secrets | gitleaks |
| Commit message format | commitlint |
| Suppression count only falls | a count script |

The mechanical parts of the other rules are gates too.

Existing violations are recorded in a file that may only shrink.

## Bad

A rule that lives only in a document. A warning nobody reads. A gate that has never been seen failing.

## Good

A commit hook on staged files that stays fast, the whole project checked in CI, and a failure message that says what is wrong.

## Before writing

Which gates does this project need, which tool covers each in this stack, and which need a script?

## In review

A gate that is missing, loosened or bypassed, and new suppressions without a reason.

## Machine check

The rule is the check.
