@echo off
rem Full CI sequence for Windows: install, type check, unit tests, executable build, smoke run.
setlocal
cd /d "%~dp0.."

set "EXPECTED_OUTPUT=Hello, World!"

echo == Install dependencies
call npm ci || exit /b 1

echo == Type check
call npm run typecheck || exit /b 1

echo == Unit tests
call npm test || exit /b 1

echo == Build executable
call npm run build:exe || exit /b 1

echo == Run build\hello.exe
build\hello.exe > build\hello-output.txt || exit /b 1
set /p OUTPUT=<build\hello-output.txt
echo %OUTPUT%
set "RESULT=passed"
if not "%OUTPUT%"=="%EXPECTED_OUTPUT%" set "RESULT=failed: expected "%EXPECTED_OUTPUT%""

if defined GITHUB_STEP_SUMMARY (
  echo ### hello-ts on Windows>> "%GITHUB_STEP_SUMMARY%"
  for /f "delims=" %%v in ('node --version') do echo - Node.js: %%v>> "%GITHUB_STEP_SUMMARY%"
  echo - Unit tests: passed>> "%GITHUB_STEP_SUMMARY%"
  echo - Program output: `%OUTPUT%` ^(%RESULT%^)>> "%GITHUB_STEP_SUMMARY%"
)

if not "%RESULT%"=="passed" (
  echo Smoke run %RESULT%, got "%OUTPUT%" 1>&2
  exit /b 1
)
echo == CI passed
