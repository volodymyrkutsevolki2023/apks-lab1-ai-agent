---
description: Create the build configuration, unit tests and CI scripts with the build-and-test skill.
agent: build-engineer
---

# create-build

Use the skill [build-and-test](../skills/build-and-test/SKILL.md).

## Preconditions

- `src/hello.ts` and `src/greeting.ts` exist (`create-project` has run).
- `node --version` reports 24 or newer; `npm --version` works.

## Actions

1. Follow the skill's steps: config files, `src/math.ts`, tests, `scripts/build-exe.mjs`, `scripts/ci.sh`,
   `scripts/ci.bat`, npm scripts and dev dependencies.
2. Run `npm install` only when `package.json` dependencies changed or `node_modules/` is missing.
3. Report every file as `created`, `updated` or `unchanged`.

## Expected files

`src/math.ts`, `tests/math.test.ts`, `tests/greeting.test.ts`, `tsconfig.json`, `vitest.config.ts`,
`package.json` (scripts and dev dependencies), `package-lock.json`, `scripts/build-exe.mjs`, `scripts/ci.sh`,
`scripts/ci.bat`.

## Verification

```sh
npm run typecheck
npm test
npm run build:exe
./build/hello          # build\hello.exe on Windows; must print: Hello, World!
```

## Error message

`create-build: "<command>" exited with <code>: <last lines of output>. Fix: <proposed fix>.` Then stop.
