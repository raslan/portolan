---
id: reuse-first
version: 1
dormant_when: never
---

# Reuse before writing

## Rule

Before writing something, look in this order: the language and platform, the standard library, a library the project already has, the project's own code. Then, for a solved problem, a well known library. Write your own only when none of those fit. Use one library per job.

## Bad

A hand-built dialog, date formatter, debounce or argument parser when the platform or an installed library has one. A second date library beside the first.

## Good

The component library's dialog. The project's existing helper, extended if it falls short. A new dependency added on purpose, with its reason.

## Before writing

What exists already that this needs? Which libraries are being added, and for which job each?

## In review

Code that reimplements the platform, a dependency or another module in the project. Two dependencies doing one job.

## Machine check

Partial. Forbid raw elements or calls where the project has its own, and forbid a second library for a job that has one.
