---
description: Check the Git repository, create or update .gitignore, and show the Git state.
agent: build-engineer
---

# git-init

## Preconditions

- The workspace root is the repository root.
- `git --version` works.

## Actions

1. Run `git rev-parse --is-inside-work-tree`. If it fails, stop with the error below; do not run `git init`
   yourself, because creating a repository is the user's decision.
2. Make sure `.gitignore` contains each of these lines, appending only the missing ones:
   `node_modules/`, `.npm/`, `.vitest/`, `*.tsbuildinfo`, `build/`, `dist/`, `coverage/`, `*.log`, `.env`,
   `.env.*`, `*.pem`, `*.key`.
3. Show `git status --short --branch` and `git log --oneline -5`.
4. Warn (do not fix) when the current branch is `master` or `develop`: generated work belongs on a `feature/...`
   branch.

## Expected files

`.gitignore` with all the lines above, each exactly once.

## Verification

```sh
git check-ignore -q build/x && git check-ignore -q node_modules/x && git check-ignore -q .env
git ls-files build node_modules   # must print nothing
```

## Error message

`git-init: <path> is not a Git repository. Run "git init" or clone the repository, then run /git-init again.`
