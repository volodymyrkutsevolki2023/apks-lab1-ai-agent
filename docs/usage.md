# Usage

## Requirements

- Git 2.40 or newer.
- Node.js 24 or newer with npm (the single-executable build relies on Node's SEA support).
- For running the agent: VS Code with the GitHub Copilot and GitHub Copilot Chat extensions, signed in with an
  account that has Copilot (for example GitHub Copilot Student).

## Run the agent

```sh
git clone https://github.com/volodymyrkutsevolki2023/apks-lab1-ai-agent.git
cd apks-lab1-ai-agent
git switch develop
git switch -c feature/my-run
code .
```

In Copilot Chat choose the **Agent** mode and send:

| Chat input | What runs |
| --- | --- |
| `/init` | the full scenario: `git-init` → `create-project` → `create-build` → `create-actions` → `check` |
| `/git-init` | repository check, `.gitignore`, Git state |
| `/create-project` | Hello World sources and README section (skill `project-scaffold`) |
| `/create-build` | npm scripts, tests, executable build, CI scripts (skill `build-and-test`) |
| `/create-actions` | `.github/workflows/ci.yml` (skill `github-actions`) |
| `/check` | all checks; changes no tracked file |

The agent does not commit or push. Review the changes and commit each step separately, for example:

```sh
git add -A && git commit -m "Scaffold the hello-ts project (agent step create-project)"
git update-index --chmod=+x scripts/ci.sh   # once, after create-build
```

## Local check

Run from the repository root:

```sh
npm ci
node .github/agent-tools/check.mjs     # the agent's check: 29 PASS lines and "check: all 29 checks passed."
bash scripts/ci.sh                     # Linux, macOS: the same sequence CI runs
scripts\ci.bat                         # Windows
```

Individual steps:

```sh
npm run typecheck    # TypeScript type check
npm test             # Vitest: BasicAddition and GreetingText
npm run build:exe    # build/hello (Linux, macOS) or build/hello.exe (Windows)
./build/hello        # prints: Hello, World!
```

## Run the built program

From CI: open a successful run in the repository's **Actions** tab and download the `hello-Linux`,
`hello-macOS` or `hello-Windows` artifact. On Linux and macOS make the file executable first
(`chmod +x hello`), because artifact downloads do not keep file permissions. The macOS binary has an ad-hoc
signature; if Gatekeeper blocks it, run `xattr -d com.apple.quarantine hello`.
