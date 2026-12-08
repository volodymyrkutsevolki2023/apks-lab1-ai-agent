# AI interaction log

AI tool: **Claude Code** (model Claude Opus 5.5) in VS Code, in one session on 2026-12-08. It wrote the agent files,
then ran the agent's `init` scenario by following the prompt files step by step, the way Copilot Chat runs `/init`.
The agent targets GitHub Copilot's file formats (see [architecture.md](architecture.md)); the same files run in
Copilot Chat with `/init`.

Raw command output of every step was saved outside the repository and is quoted in the lab report.

## Requests and decisions

| # | Request (student) | AI response and decision |
| --- | --- | --- |
| 1 | «Виконай ЛР 1 у відповідному форматі» (do Lab 1 as the manual requires), with the lab manual attached | Asked three questions it could not settle from the manual: the variant, the course data for the report, and the repository visibility and owner. |
| 2 | Variant 6 (TypeScript + Vitest); course АПКС; a public repository on the account `volodymyrkutsevolki2023` | Chose GitHub Copilot's formats (`.github/agents`, `.github/prompts`, `.github/skills`), because the manual's recommended layout is Copilot's. Chose Node single executable applications so that CI produces a real `hello` executable for each OS, not a script. |
| 3 | (design) | Put all checks into one script, `.github/agent-tools/check.mjs`, so that `/check` gives the same PASS/FAIL result in any AI client and by hand, and cannot report success without running the build and tests. |
| 4 | (design) | The manifest forbids pushing, committing for the user, destructive Git commands, deleting files outside build output, secrets and weakening tests. The student commits each agent step separately. |
| 5 | «Готово, зроби все згідно вимог» (signed in to the account; do everything the manual requires) | Created the public repository, pushed `master`, `develop`, `feature/lab1-hello-world`, waited for CI and opened the pull request `lab1/finish`. |

## Run of `init` on `feature/lab1-hello-world`

| Step | Result | Verification |
| --- | --- | --- |
| `git-init` | `.gitignore` unchanged (all entries present) | `git check-ignore` for `build/`, `node_modules/`, `.env`: exit 0 |
| `create-project` | created `src/greeting.ts`, `src/hello.ts`, `tests/.gitkeep`, `package.json`; README section added | skill checks passed (after fix 1 below) |
| `create-build` | created configs, `src/math.ts`, 2 tests, `scripts/build-exe.mjs`, `ci.sh`, `ci.bat`; installed 6 dev dependencies | `npm run typecheck` 0, `npm test` 2/2 passed, `npm run build:exe` 0, `build\hello.exe` printed `Hello, World!`, `scripts\ci.bat` 0 |
| `create-actions` | created `.github/workflows/ci.yml` | YAML parsed: job `build-and-test`, matrix `ubuntu-latest, windows-latest, macos-latest` |
| `check` | 29 of 29 checks passed | `node .github/agent-tools/check.mjs`: exit 0 |
| `init` again | every file unchanged, `git status` clean | `check`: 29 of 29 passed |

## Errors and fixes

### 1. Wrong `.gitignore` check in the `project-scaffold` skill

- **What happened.** During `create-project`, the skill's check
  `git check-ignore -q build/x node_modules/x` failed with
  `fatal: --quiet is only valid with a single pathname`.
- **Cause.** An error in the agent's own instruction: `git check-ignore -q` accepts one path per call.
- **Fix.** The instruction was fixed, not the result: the skill now runs
  `git check-ignore -q build/x && git check-ignore -q node_modules/x`. Commit `24789f5` on `develop`, merged into the
  feature branch; the check then returned 0.

### 2. `check` hid the name of the failing test

- **What happened.** To test the check, `add()` was broken on purpose (`return a - b;`). `check` failed, as it
  should, but printed only `JSON report written to …` and dropped the `BasicAddition` line (28 checks instead
  of 29), so the reason was not visible.
- **Cause.** `check.mjs` stopped at Vitest's non-zero exit code before reading the JSON report, which Vitest
  writes even when tests fail.
- **Fix.** `check.mjs` now removes the old report, runs the tests, reads the report in every case and lists each
  failing test with its assertion. Commit `1c1fb83` on `develop`. The same broken `add()` now gives:
  `FAIL unit tests - 1/2 passed; BasicAddition: AssertionError: expected -1 to be 5` and
  `FAIL test BasicAddition passes`; after `git restore src/math.ts` all 29 checks pass again.

### 3. The macOS CI job never got a runner

- **What happened.** On GitHub the `ubuntu-latest` and `windows-latest` jobs passed in 16 s and 49 s, but
  `macos-latest` stayed queued and was cancelled after 15 minutes with
  `The job was not acquired by Runner of type hosted even after multiple attempts` and the note
  `Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times.`
  Re-running the failed job twice gave the same result; GitHub's status page showed no incident.
- **Cause.** GitHub did not assign a hosted macOS arm64 runner; the job never reached the repository's code.
- **Decision.** The workflow keeps `macos-latest`, because the lab requires that runner. Switching to another
  macOS label to get a green check would hide the problem. The failed job is re-run when runners are available.

- `npm install` warned that the `esbuild` postinstall script is not in `allowScripts`. The script only verifies the
  platform binary, which npm installs as an optional dependency; the build was run and works, so no scripts were
  allowed.
- postject printed `warning: The signature seems corrupted!` on Windows. Injecting the blob into a copy of the
  signed `node.exe` invalidates its Authenticode signature; the executable runs and is simply unsigned.

## Verification of the result

- Local (Windows 11, Node 24.21.0): `scripts\ci.bat` and `check` pass; `build\hello.exe` prints `Hello, World!`.
- GitHub Actions: see the run list in the repository's Actions tab and the pull request `lab1/finish`.
