---
id: check-at-edges
version: 1
dormant_when: never
---

# Check at the edge, then trust

## Rule

Validate data where it enters: requests, files, environment, other services. Turn it into a typed value, and inside the program trust it. Raise specific errors, translate them once at the edge, and log each once. Expected failures are handled. Bugs fail loudly.

## Bad

The same null check at every layer. `try` around everything, catching all errors and returning an empty list. An error logged, rethrown and logged again.

## Good

A schema at the boundary and plain code behind it. A named error raised where the problem is found and turned into a message by the edge.

## Before writing

Where does outside data enter, what validates it, and which failures are expected?

## In review

Unvalidated input, repeated defensive checks, swallowed or blanket-caught errors, untyped escapes.

## Machine check

Partial. Forbid blind catches, ignored errors and untyped escapes such as `any`.
