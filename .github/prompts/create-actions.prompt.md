---
description: Create the GitHub Actions CI workflow with the github-actions skill.
agent: build-engineer
---

# create-actions

Use the skill [github-actions](../skills/github-actions/SKILL.md).

## Preconditions

- `scripts/ci.sh` and `scripts/ci.bat` exist (`create-build` has run).
- The `yaml` package is installed (`node_modules/yaml`).

## Actions

1. Follow the skill's steps to create or fix `.github/workflows/ci.yml`.
2. Report the file as `created`, `updated` or `unchanged`.
3. Do not push. Tell the user that the workflow runs after they push the branch.

## Expected files

`.github/workflows/ci.yml`.

## Verification

```sh
node --input-type=module -e "import { parse } from 'yaml'; import { readFileSync } from 'node:fs'; const w = parse(readFileSync('.github/workflows/ci.yml', 'utf8')); console.log(Object.keys(w.jobs), w.jobs['build-and-test'].strategy.matrix.os)"
```

Then run the skill's other checks.

## Error message

`create-actions: ci.yml <check> failed: <details>. Fix: <proposed fix>.` Then stop.
