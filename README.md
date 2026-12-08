# AI build agent for a cross-platform Hello World (Lab 1)

| | |
| --- | --- |
| Student | Volodymyr Kutsevol (Куцевол В. С.) |
| Group | KI-404 |
| Course | Computer-aided design of computer systems (АПКС) |
| Variant | 6: TypeScript, npm scripts, Vitest |

This repository holds a GitHub Copilot custom agent, `build-engineer`, that generates, builds, tests and checks a
minimal cross-platform TypeScript Hello World project with a GitHub Actions matrix for Windows, Linux and macOS.

- Branch `develop` holds only the agent: its manifest, skills, commands (prompt files) and docs.
- Branch `feature/lab1-hello-world` holds the result of running the agent's `init` command on `develop`.

## Run the agent

Requirements: VS Code with the GitHub Copilot and GitHub Copilot Chat extensions (signed in with an account that
has Copilot), Git, and Node.js 24 or newer.

1. Clone the repository and check out `develop`, then create a working branch from it:
   `git switch develop && git switch -c feature/<name>`.
2. Open the folder in VS Code and open Copilot Chat in **Agent** mode.
3. Type `/init` and send it. The orchestrator runs `git-init`, `create-project`, `create-build`, `create-actions`
   and `check` in this order and stops at the first failed step.
4. Review the changes, then commit them step by step (see [docs/usage.md](docs/usage.md) on the feature branch).

Each step can also be run on its own: `/git-init`, `/create-project`, `/create-build`, `/create-actions`, `/check`.
`/check` changes no tracked files; it can be run by hand too: `node .github/agent-tools/check.mjs`.

The agent's design is described in [docs/architecture.md](docs/architecture.md).

<!-- project:start -->
## Project

`hello-ts` is the program the agent generates: a TypeScript Hello World that is bundled with esbuild and wrapped
into a native executable with Node single executable applications.

| Path | Content |
| --- | --- |
| `src/` | `hello.ts` (entry point), `greeting.ts`, `math.ts` |
| `tests/` | Vitest unit tests (`BasicAddition`, `GreetingText`) |
| `scripts/` | `build-exe.mjs`, `ci.sh` (Linux, macOS), `ci.bat` (Windows) |
| `build/` | build output, ignored by Git |

Build and run (Node.js 24 or newer):

```sh
npm ci
npm run build:exe
./build/hello          # Linux, macOS
build\hello.exe        # Windows
```

The full local check, the same one CI runs: `bash scripts/ci.sh` or `scripts\ci.bat`.
<!-- project:end -->
