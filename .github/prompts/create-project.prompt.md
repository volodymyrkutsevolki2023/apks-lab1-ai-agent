---
description: Create the initial Hello World project with the project-scaffold skill.
agent: build-engineer
---

# create-project

Use the skill [project-scaffold](../skills/project-scaffold/SKILL.md) with `language=typescript` and
`projectName=hello-ts`, unless the user gives other values in the chat.

## Preconditions

- `git-init` has passed (the repository exists and `.gitignore` ignores `build/` and `node_modules/`).

## Actions

1. Follow the skill's steps exactly.
2. Report every file as `created`, `updated` or `unchanged`.

## Expected files

`src/greeting.ts`, `src/hello.ts`, `tests/.gitkeep`, `package.json`, `.gitignore`, and the README project section.

## Verification

Run the skill's checks and show their results. The run command check is reported as `pending (create-build)`
until `create-build` has run.

## Error message

`create-project: <check> failed: <details>. Fix: <proposed fix>.` Then stop.
