---
id: only-whats-needed
version: 1
dormant_when: never
---

# Build only what is needed

## Rule

Write what today's requirement needs. No option, layer, fallback or extension point for a case nobody has. Wait for the third copy before abstracting. Delete what stops being used.

## Bad

An interface with one implementation. A settings object for a value that never changes. A plugin system for two cases. Support for an old format that never shipped.

## Good

A function that does the one thing asked. A constant. The abstraction added when a third case shows what it should be.

## Before writing

What is the smallest version that meets the request, and what is being left out on purpose?

## In review

Parameters nothing passes, branches nothing reaches, wrappers that only forward, features nobody asked for.

## Machine check

Weak. Unused code, exports and dependencies fail.
