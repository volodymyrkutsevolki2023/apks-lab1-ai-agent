---
name: build-and-test
description: Set up the npm-scripts build (TypeScript type check, esbuild bundle, Node single executable "hello"), the Vitest unit tests including BasicAddition, and the ci.sh / ci.bat scripts that CI runs. Use it from the create-build command or when the build or tests are missing or broken.
---

# build-and-test

## When to use

After `project-scaffold`, when `package.json` has no build or test scripts, when the tests are missing, or when
`npm run build:exe` does not produce the `hello` executable. The `create-build` command calls this skill.

## Inputs

| Input | Default |
| --- | --- |
| Project sources | `src/hello.ts`, `src/greeting.ts` from project-scaffold |
| Node.js | 24 or newer on `PATH` |

Stop with an error when `src/hello.ts` is missing (run `create-project` first) or when `node --version` reports a
major version below 24.

## Outputs

| Path | Purpose |
| --- | --- |
| `src/math.ts` | `add(a, b)`, the function under the `BasicAddition` test |
| `tests/math.test.ts` | Vitest test named `BasicAddition`: `add(2, 3)` is `5` |
| `tests/greeting.test.ts` | Vitest test named `GreetingText`: `greet("World")` is `Hello, World!` |
| `tsconfig.json` | strict type check of `src/` and `tests/`, no emit |
| `vitest.config.ts` | tests in `tests/**/*.test.ts`, Node environment |
| `package.json` | dev dependencies and npm scripts (below) |
| `package-lock.json` | created by `npm install` |
| `scripts/build-exe.mjs` | wraps `build/hello.cjs` into a Node single executable `build/hello[.exe]` |
| `scripts/ci.sh`, `scripts/ci.bat` | the full CI sequence for Linux/macOS and Windows |

### npm scripts

| Script | Command |
| --- | --- |
| `typecheck` | `tsc --noEmit -p tsconfig.json` |
| `test` | `vitest run` |
| `build` | `esbuild src/hello.ts --bundle --platform=node --format=cjs --outfile=build/hello.cjs` |
| `build:exe` | `npm run build && node scripts/build-exe.mjs` |
| `start` | `npm run build && node build/hello.cjs` |

Dev dependencies, installed with exact versions (`npm install --save-dev --save-exact`): `typescript`, `vitest`,
`esbuild`, `postject`, `yaml`, `@types/node`.

### `src/math.ts`

```ts
/** Adds two numbers. The BasicAddition unit test checks this function. */
export function add(a: number, b: number): number {
  return a + b;
}
```

### `scripts/build-exe.mjs`

Uses only Node built-ins plus `postject`, in this order:

1. write `build/sea-config.json` with `main: "build/hello.cjs"`, `output: "build/hello.blob"`,
   `disableExperimentalSEAWarning: true`;
2. run `node --experimental-sea-config build/sea-config.json`;
3. copy `process.execPath` to `build/hello` (`build/hello.exe` on Windows);
4. on macOS run `codesign --remove-signature build/hello`;
5. run postject's CLI (`node_modules/postject/dist/cli.js`) with `NODE_SEA_BLOB build/hello.blob`,
   `--sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2`, plus `--macho-segment-name NODE_SEA` on macOS;
6. on macOS run `codesign --sign - build/hello`; elsewhere set mode `0o755`.

Every external command runs with `execFileSync` and `stdio: "inherit"`, so a failure stops the script with the
command's exit code.

### `scripts/ci.sh` and `scripts/ci.bat`

Both run the same steps from the repository root and stop at the first failure:

1. `npm ci`
2. `npm run typecheck`
3. `npm test`
4. `npm run build:exe`
5. run `build/hello` (`build\hello.exe`) and compare its output with `Hello, World!`; exit with 1 on a mismatch.

Each step prints a `== <step>` header. When the `GITHUB_STEP_SUMMARY` variable is set, the script appends a
short Markdown summary (OS, Node version, program output, result) to that file. `ci.sh` starts with
`#!/usr/bin/env bash` and `set -euo pipefail` and is committed with the executable bit
(`git update-index --chmod=+x scripts/ci.sh`). `ci.bat` uses `call npm ... || exit /b 1` for every npm step.

## Steps

1. Check the inputs. 2. Create missing outputs and fix differing parts of existing ones (merge npm scripts and
dependencies; never duplicate them). 3. Run `npm install` once if dependencies changed, then the checks.

## Checks

- `npm run typecheck` exits with 0.
- `npm test` exits with 0 and its output lists `BasicAddition` as passed.
- `npm run build:exe` exits with 0 and creates `build/hello` (`build/hello.exe` on Windows).
- Running the executable prints exactly `Hello, World!`.
- `scripts/ci.sh` (or `scripts\ci.bat` on Windows) runs to the end with exit code 0.

## Example

Input: the scaffolded project on Windows with Node 24.

Expected result: `npm test` reports 2 passed tests (`BasicAddition`, `GreetingText`), `build\hello.exe` exists and
prints `Hello, World!`, and `scripts\ci.bat` exits with 0.

## Typical error

`add` returns `a - b` → `npm test` fails with `BasicAddition: expected -1 to be 5`. The skill reports the failed
test and the assertion, fixes `src/math.ts` (not the test) and runs the checks again.
