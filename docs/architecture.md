# Architecture of the build-engineer agent

## What the agent solves

Setting up even a trivial cross-platform project takes many small, error-prone steps: sources, a build, unit
tests, a single executable for each OS, CI on three operating systems, and a correct `.gitignore`. The
`build-engineer` agent turns these steps into named, repeatable commands with explicit checks, so that a run from
an empty `develop` branch reproduces the same project every time and no step is reported as done without being
verified.

Variant 6: TypeScript, npm scripts, Vitest. The program is bundled with esbuild and wrapped into a native
executable with Node single executable applications (SEA), so CI produces `hello` / `hello.exe` for each OS.

## Format: GitHub Copilot in VS Code

The agent uses the file formats that GitHub Copilot Chat in VS Code reads. They match the lab's recommended layout
one to one, with one addition: a script that backs the `check` command.

| Role in the lab | File | Copilot feature |
| --- | --- | --- |
| Agent manifest | `.github/agents/build-engineer.agent.md` | custom agent (chat mode) |
| Skills | `.github/skills/<name>/SKILL.md` | agent skills |
| Commands | `.github/prompts/<name>.prompt.md` | prompt files, run as `/<name>` in chat |
| Orchestrator | `.github/prompts/init.prompt.md` | prompt file that links the other five |
| Deterministic checks | `.github/agent-tools/check.mjs` | plain Node script run by `/check` (also by hand) |
| CI | `.github/workflows/ci.yml` (generated) | GitHub Actions |

Each prompt file sets `agent: build-engineer`, so every command runs with the manifest's rules.

## Skills

| Skill | Inputs | Outputs |
| --- | --- | --- |
| `project-scaffold` | language, project name | `src/hello.ts`, `src/greeting.ts`, `package.json`, `.gitignore`, README section |
| `build-and-test` | scaffolded sources, Node 24+ | tests, configs, npm scripts, `scripts/build-exe.mjs`, `scripts/ci.sh`, `scripts/ci.bat` |
| `github-actions` | CI scripts, branches, Node version | `.github/workflows/ci.yml` |

## Commands

| Command | Skill | Changes files | Verification |
| --- | --- | --- | --- |
| `git-init` | none | `.gitignore` | `git check-ignore`, `git ls-files build node_modules` |
| `create-project` | project-scaffold | sources, `package.json`, README section | skill checks |
| `create-build` | build-and-test | configs, tests, scripts | typecheck, tests, executable build and run |
| `create-actions` | github-actions | `ci.yml` | YAML parse and structure checks |
| `check` | all checks | none (only ignored `build/`) | `node .github/agent-tools/check.mjs` exit code |
| `init` | orchestrator | through the five commands | `check` at the end |

## Interaction

```mermaid
flowchart LR
  M[build-engineer.agent.md<br/>role, rules, criteria] --> I[/init/]
  I --> G[/git-init/] --> P[/create-project/] --> B[/create-build/] --> A[/create-actions/] --> C[/check/]
  P -. uses .-> S1[project-scaffold]
  B -. uses .-> S2[build-and-test]
  A -. uses .-> S3[github-actions]
  C -. runs .-> T[check.mjs]
```

## Data passed between steps

| From | To | Data |
| --- | --- | --- |
| `git-init` | all | the repository exists; `build/`, `node_modules/`, `.env` are ignored |
| `create-project` | `create-build` | project name `hello-ts`, language, entry point `src/hello.ts`, `greet()` in `src/greeting.ts` |
| `create-build` | `create-actions` | CI entry points `scripts/ci.sh` and `scripts/ci.bat`; the `yaml` package for checks |
| `create-build` | `check` | npm script names, executable path `build/hello[.exe]`, expected output `Hello, World!` |
| `create-actions` | `check` | `.github/workflows/ci.yml` |

## Error handling in the orchestrator

- Each step ends with its own verification; `init` starts the next step only after it passes.
- On a failure `init` stops, does not run later steps, and ends with `init: stopped at <step>: <reason>`.
- `check` prints one PASS/FAIL line per check and exits with 1 if anything failed, so a broken build, a failing
  test or a wrong workflow cannot be reported as success.
- Every command is idempotent: a second `init` leaves the files unchanged and ends with a passing `check`.
- The manifest forbids destructive Git operations, pushing, committing for the user, deleting files outside
  build output, handling secrets and weakening tests or checks.
