#!/usr/bin/env bash
# Full CI sequence for Linux and macOS: install, type check, unit tests, executable build, smoke run.
set -euo pipefail
cd "$(dirname "$0")/.."

readonly EXPECTED_OUTPUT="Hello, World!"

step() { echo "== $1"; }

step "Install dependencies"
npm ci

step "Type check"
npm run typecheck

step "Unit tests"
npm test

step "Build executable"
npm run build:exe

step "Run build/hello"
output="$(./build/hello)"
echo "$output"
result="passed"
[ "$output" = "$EXPECTED_OUTPUT" ] || result="failed: expected \"$EXPECTED_OUTPUT\""

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  {
    echo "### hello-ts on $(uname -s)"
    echo "- Node.js: $(node --version)"
    echo "- Unit tests: passed"
    echo "- Program output: \`$output\` ($result)"
  } >> "$GITHUB_STEP_SUMMARY"
fi

if [ "$result" != "passed" ]; then
  echo "Smoke run $result, got \"$output\"" >&2
  exit 1
fi
echo "== CI passed"
