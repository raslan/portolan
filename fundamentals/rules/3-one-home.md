---
id: one-home
version: 1
dormant_when: never
---

# Every fact has one home

## Rule

A list, type, constant, rule or piece of state is defined in one place and everything else reads or derives from it. Duplicated knowledge matters more than duplicated lines. Two similar lines that can change for different reasons are fine.

## Bad

The allowed values written in a type, again in a dropdown and again in a validator. State copied from props or server data and then kept in step by hand.

## Good

One definition of the allowed values, from which the type, the dropdown and the validator are derived. A value computed when needed from the state that owns it.

## Before writing

Which facts in this feature are shared, and where does each one live?

## In review

The same list, shape or decision written twice. State that mirrors other state. Siblings that do the same job in different ways.

## Machine check

Partial. A duplicate code detector with a threshold.
