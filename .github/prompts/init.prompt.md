---
description: Orchestrator. Run git-init, create-project, create-build, create-actions and check in order and stop at the first failure.
agent: build-engineer
---

# init (orchestrator)

Run the full scenario. Each step is the command of the same name; follow its prompt file exactly:

1. [git-init](git-init.prompt.md)
2. [create-project](create-project.prompt.md)
3. [create-build](create-build.prompt.md)
4. [create-actions](create-actions.prompt.md)
5. [check](check.prompt.md)

## Preconditions

- The workspace is a Git repository on a `feature/...` branch. On `master` or `develop`, ask the user to create a
  feature branch first and stop.
- Node.js 24 or newer and npm are on `PATH`.

## Rules

1. Run the steps strictly in the order above. Do not start a step until the previous one has passed its own
   verification.
2. Pass results forward: the project name and language from step 2 go to step 3; the CI script paths from step 3
   go to step 4; step 5 checks everything the earlier steps created.
3. When a step fails, stop the scenario. Do not run later steps, do not mark the run as successful, and do not
   hide or work around the failure.
4. Running `init` again on a finished project must leave every file `unchanged` and end with a passing `check`.

## Report

End with a table: step, status (`passed`, `failed`, `not run`), files created/updated/unchanged, and the
verification command with its exit code. The last line is either
`init: completed, check passed` or `init: stopped at <step>: <reason>`.
