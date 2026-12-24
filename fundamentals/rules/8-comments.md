---
id: comments
version: 1
dormant_when: never
---

# Comment only what the code cannot say

## Rule

Knowledge belongs in the project's documents, not in stories told beside the code. Comment only where it strictly adds something the code cannot say, such as a real trap, in 3 lines or fewer, saying why. If a comment explains confusing code, fix the code. No history of changes, no narration, no commented-out code. Documentation of a public interface (JSDoc, docstrings) is welcome: it says what a caller can rely on.

## Bad

`// increment the counter`. A paragraph about how this used to work and why it was changed. A block of old code kept just in case.

## Good

`// The service returns 200 with an error body, so check the body.`

## Before writing

Where will knowledge that does not fit in the code be written down?

## In review

Comments that repeat the code, tell its history, run long or keep dead code.

## Machine check

Partial. Forbid commented-out code and cap the length of comments inside code.
