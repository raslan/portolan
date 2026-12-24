---
id: design-system
version: 1
dormant_when: the project has no visual interface
---

# Use a design system

## Rule

The project has a design system, chosen or built, and pages are made from it. Colours, sizes, spacing, type and basic controls are defined in one place. Using a raw one anywhere else is a mistake. Which system is the project's choice.

## Bad

A hex colour in a page. A one-off button styled by hand. Two pages with their own idea of a card, a loading state and an empty state.

## Good

Tokens for values, shared components for controls, and repeated states built once and used everywhere.

## Before writing

Which design system, where are its values and components, and what does one example page look like?

## In review

Raw values or controls outside the system, near-copies of an existing component, pages that lay out the same thing differently.

## Machine check

Partial. Lint raw colours and sizes outside the token files, and raw elements where a component exists.
