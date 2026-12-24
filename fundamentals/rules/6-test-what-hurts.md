---
id: test-what-hurts
version: 1
dormant_when: never
---

# Test what would hurt

## Rule

Test what would hurt if it broke: access control, loss or damage of data, money, core logic with real branches, and every bug that has happened. One behaviour per test, named for it. Test behaviour, not how it is written. Fake only what is slow or unreliable. A passing suite is not done: run the real thing.

## Bad

A test that a component renders its label. A test per getter. Mocks asserted against mocks. No test of the path that deletes data.

## Good

A test that an anonymous request is refused. A test that a failed save leaves the old file intact. A test named for the bug it keeps fixed.

## Before writing

What would hurt if it broke here? That list, agreed with the user, is what gets tested.

## In review

A risk on the list with no test. A test that would still pass if the behaviour broke. Tests of trivia.

## Machine check

Almost none. Changed files run their tests on commit. Coverage is not a goal.
