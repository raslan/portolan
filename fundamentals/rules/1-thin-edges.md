---
id: thin-edges
version: 1
dormant_when: never
---

# Edges are thin

## Rule

The edge is where the program meets the outside: a screen, a route, a command, a job. An edge receives input, calls something, and presents the result. Decisions, data fetching and business rules live in modules that do not know which edge called them.

## Bad

A component that fetches, filters, groups and formats, then renders. A route handler that validates, queries, computes a total and sends email.

## Good

A component that receives prepared data and renders it, with the fetching and grouping in a hook or library module. A route that parses the request, calls one function and maps its result or error to a response.

## Before writing

Where will logic live, and what is each kind of edge allowed to import?

## In review

Data calls, queries or business decisions inside a component, route, command or job. A rule that could not be tested without rendering or starting a server.

## Machine check

Partial. Forbid data clients and query libraries from being imported by interface or route files. Cap file and function size.
