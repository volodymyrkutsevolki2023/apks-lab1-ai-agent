---
name: project-scaffold
description: Create the minimal cross-platform Hello World project (sources, directory layout, README project section, .gitignore entries) for a given language and project name. Use it from the create-project command or when the project sources are missing.
---

# project-scaffold

## When to use

When the repository has no program sources yet, or when `src/hello.ts` or the README project section is missing.
The `create-project` command calls this skill.

## Inputs

| Input | Default | Allowed values |
| --- | --- | --- |
| `language` | `typescript` | `typescript` only; for anything else stop and report that the skill does not support it |
| `projectName` | `hello-ts` | lowercase letters, digits and `-` |

## Outputs

| Path | Content |
| --- | --- |
| `src/greeting.ts` | `greet(name)` that returns `` `Hello, ${name}!` `` |
| `src/hello.ts` | the program entry point: prints `greet("World")` |
| `tests/` | empty directory placeholder `tests/.gitkeep` (tests come from build-and-test) |
| `package.json` | minimal manifest: `name`, `version` `1.0.0`, `private: true`, `type: "module"`, `engines.node: ">=24"` |
| `.gitignore` | contains at least `node_modules/`, `build/`, `dist/`, `coverage/`, `*.log`, `.env`, `.env.*` |
| `README.md` | a `## Project` section between `<!-- project:start -->` and `<!-- project:end -->` |

### `src/greeting.ts`

```ts
/** Builds the greeting line that the hello program prints. */
export function greet(name: string): string {
  return `Hello, ${name}!`;
}
```

### `src/hello.ts`

```ts
import { greet } from "./greeting";

console.log(greet("World"));
```

### README project section

The section names the project, its layout (`src/`, `tests/`, `scripts/`, `build/`) and how to run the program:
`npm ci`, `npm run build:exe`, then `./build/hello` (Linux, macOS) or `build\hello.exe` (Windows). Add the section
at the end of `README.md` when the markers are absent; replace only the text between the markers when they exist.

## Steps

1. Validate the inputs. Stop with an error for an unsupported language or an invalid name.
2. Create each output that is missing. For an existing file, compare it with the output above and fix only the
   parts that differ from the requirements.
3. Append missing `.gitignore` lines; never duplicate a line.
4. Run the checks.

## Checks

- `src/hello.ts` and `src/greeting.ts` exist; `src/hello.ts` imports `greet` and prints `greet("World")`.
- `package.json` parses as JSON and has `"type": "module"`.
- `git check-ignore -q build/x && git check-ignore -q node_modules/x` exits with 0 (both paths are ignored;
  `-q` accepts only one path per call).
- `README.md` contains exactly one `<!-- project:start -->` marker and one `<!-- project:end -->` marker.
- The run command named in the README (`npm run build:exe`) exists in `package.json` after `create-build`; until
  then the skill reports it as pending, not as failed.

## Example

Input: `language=typescript`, `projectName=hello-ts` in a repository that only has the agent files.

Expected result: the files listed in Outputs are created, `git status` shows them as untracked or modified, and
the checks pass except the pending run command.

## Typical error

`language=python` → the skill stops with `project-scaffold: language "python" is not supported (expected
"typescript")` and creates no files.
