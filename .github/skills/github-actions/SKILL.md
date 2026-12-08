---
name: github-actions
description: Create .github/workflows/ci.yml, one job with a Windows, Linux and macOS matrix that checks out the code, sets up Node and runs only the repository's ci.sh / ci.bat, then uploads the hello executable. Use it from the create-actions command or when the workflow is missing or wrong.
---

# github-actions

## When to use

After `build-and-test`, when `.github/workflows/ci.yml` is missing or fails the checks below. The
`create-actions` command calls this skill.

## Inputs

| Input | Required |
| --- | --- |
| `scripts/ci.sh`, `scripts/ci.bat` | yes; stop with an error and ask to run `create-build` when either is missing |
| Branches | `develop`, `master` (pushes to `feature/**` also run CI) |
| Node.js version | `24` |

## Outputs

`.github/workflows/ci.yml` with:

- `name: CI`;
- triggers: `push` to `master`, `develop`, `feature/**`; `pull_request` to `master`, `develop`; `workflow_dispatch`;
- `permissions: contents: read`;
- one job `build-and-test` with `strategy.fail-fast: false` and
  `matrix.os: [ubuntu-latest, windows-latest, macos-latest]`, job name `${{ matrix.os }}`;
- steps, and nothing else:
  1. `actions/checkout@v7`;
  2. `actions/setup-node@v7` with `node-version: 24`;
  3. `Build and test` on Linux and macOS: `bash scripts/ci.sh` (condition `runner.os != 'Windows'`);
  4. `Build and test` on Windows: `scripts\ci.bat` with `shell: cmd` (condition `runner.os == 'Windows'`);
  5. `actions/upload-artifact@v7` named `hello-${{ runner.os }}` with paths `build/hello` and `build/hello.exe`
     and `if-no-files-found: error`.

All build, test and packaging logic lives in the CI scripts; the workflow only prepares the runner and calls them.
No secrets or tokens appear in the workflow.

## Steps

1. Check the inputs. 2. Create the workflow, or fix only the failing parts of an existing one. 3. Run the checks.

## Checks

- The file parses as YAML (`node -e` with the `yaml` package from the project's dev dependencies).
- `on.push.branches` and `on.pull_request.branches` both include `develop` and `master`.
- There is exactly one job, and its `matrix.os` holds exactly the three runners above.
- Every `run` step calls `scripts/ci.sh` or `scripts\ci.bat`; the only `uses` steps are checkout, setup-node and
  upload-artifact.
- No line contains `secrets.`, `token` or `password`.

## Example

Input: a project where `scripts/ci.sh` and `scripts/ci.bat` exist.

Expected result: `.github/workflows/ci.yml` as described; after a push, GitHub Actions shows three green
`build-and-test` runs (`ubuntu-latest`, `windows-latest`, `macos-latest`) with artifacts `hello-Linux`,
`hello-Windows`, `hello-macOS`.

## Typical error

The matrix lists only `ubuntu-latest` and `windows-latest` → the check reports
`ci.yml: matrix.os is missing macos-latest`; the skill adds the missing runner and keeps the rest of the file.
