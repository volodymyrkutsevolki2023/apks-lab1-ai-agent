---
description: Check the agent, the project, the build, the tests and the CI workflow without changing any tracked file.
agent: build-engineer
---

# check

This command changes no tracked file. It only writes ignored build output to `build/`.

## Preconditions

- Node.js 24 or newer.
- For the project checks: `create-project`, `create-build` and `create-actions` have run and the dependencies
  are installed (`npm ci`); a missing `node_modules/` is reported as a failed check.

## Actions

1. Run `node .github/agent-tools/check.mjs` from the repository root.
2. Show its full output. Every line is `PASS` or `FAIL` with the check's name and details.
3. If the exit code is not 0, list the failed checks and propose a fix for each, naming the command that owns it
   (`create-project`, `create-build` or `create-actions`). Do not apply the fixes.
4. Run `git status --short` and confirm that no tracked file changed.

## Expected files

None. `build/` output is ignored by Git.

## Verification

The exit code of `node .github/agent-tools/check.mjs`: 0 means every check passed.

## Error message

`check: <N> of <M> checks failed: <names>.` The command ends with this line, so the orchestrator stops.
