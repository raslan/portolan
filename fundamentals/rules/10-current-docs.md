---
id: current-docs
version: 1
dormant_when: the project has only one feature
---

# Docs describe what exists

## Rule

Each feature has one short area doc in `docs/areas/`, committed with the code. It opens with a `Read before touching:` line naming its files and folders in backticks, folders ending in `/`. It holds only what the code cannot tell a competent reader: invariants, traps and decisions, each with its reason. It describes what exists now. No history, plans or to-do lists. The root instructions file stays short and lists the docs.

Update a doc once the work is verified and settled, by rewriting the affected part from the code.

## Bad

A design or plan kept as documentation. "This used to poll, now it uses events." A list of every function. "Now also..." appended under the old text.

## Good

"Links are saved by writing a new file and renaming it, because a half written file loses them all."

## Before writing

What are the features, and which files belong to each?

## In review

A feature without a doc, a doc the change made untrue, history or plans in a doc, text that restates the code. Docs for work that is still changing are not a finding.

## Machine check

Partial. Every path a doc names exists, and every doc names some. In Claude Code a hook adds the doc when a covered file is opened.
