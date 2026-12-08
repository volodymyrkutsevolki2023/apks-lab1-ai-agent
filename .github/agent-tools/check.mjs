#!/usr/bin/env node
// Backs the agent's `check` command: verifies the agent files, the generated project, its build and tests, the
// CI workflow and the Git state. Prints one PASS/FAIL line per check and exits with 1 if any check failed.
// It changes no tracked file; it only writes ignored build output under build/.
// Usage: node .github/agent-tools/check.mjs   (from the repository root)
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const ROOT = process.cwd();
const IS_WINDOWS = process.platform === "win32";
const EXECUTABLE = IS_WINDOWS ? "build/hello.exe" : "build/hello";
const EXPECTED_OUTPUT = "Hello, World!";
const TEST_REPORT = "build/test-results.json";
const RUNNERS = ["ubuntu-latest", "windows-latest", "macos-latest"];
const ALLOWED_ACTIONS = ["actions/checkout", "actions/setup-node", "actions/upload-artifact"];

const MANIFEST = ".github/agents/build-engineer.agent.md";
const MANIFEST_SECTIONS = ["Role", "Area of responsibility", "Rules for working with files", "Forbidden actions",
  "Skills", "Commands", "Completion criteria"];
const SKILLS = ["project-scaffold", "build-and-test", "github-actions"];
const SKILL_SECTIONS = ["When to use", "Inputs", "Outputs", "Checks", "Example", "Typical error"];
const STEP_COMMANDS = ["git-init", "create-project", "create-build", "create-actions", "check"];
const COMMAND_SECTIONS = ["Preconditions", "Actions", "Expected files", "Verification", "Error message"];
const ORCHESTRATOR_SECTIONS = ["Preconditions", "Rules", "Report"];
const PROJECT_FILES = ["src/hello.ts", "src/greeting.ts", "src/math.ts", "tests/math.test.ts",
  "tests/greeting.test.ts", "package.json", "package-lock.json", "tsconfig.json", "vitest.config.ts",
  "scripts/build-exe.mjs", "scripts/ci.sh", "scripts/ci.bat", ".github/workflows/ci.yml"];
const NPM_SCRIPTS = ["typecheck", "test", "build", "build:exe"];

const results = [];
const trackedStateBefore = git(["status", "--porcelain", "--untracked-files=no"]).stdout;

checkAgent();
checkProject();
checkWorkflow();
checkGit(trackedStateBefore);
printSummaryAndExit();

// ---------- agent ----------

function checkAgent() {
  const manifest = readText(MANIFEST);
  record("agent manifest exists", manifest !== undefined, MANIFEST);
  if (manifest !== undefined) {
    record("agent manifest sections", missingSections(manifest, MANIFEST_SECTIONS));
  }
  for (const skill of SKILLS) {
    const file = `.github/skills/${skill}/SKILL.md`;
    const text = readText(file);
    if (text === undefined) {
      record(`skill ${skill}`, false, `${file} is missing`);
      continue;
    }
    const nameProblem = frontMatterValue(text, "name") === skill ? [] : [`front matter name is not "${skill}"`];
    record(`skill ${skill}`, [...nameProblem, ...missingSections(text, SKILL_SECTIONS)]);
  }
  for (const command of STEP_COMMANDS) {
    checkCommand(command, COMMAND_SECTIONS);
  }
  const init = checkCommand("init", ORCHESTRATOR_SECTIONS);
  if (init !== undefined) {
    const positions = STEP_COMMANDS.map((command) => init.indexOf(`(${command}.prompt.md)`));
    const inOrder = positions.every((position, i) => position >= 0 && (i === 0 || position > positions[i - 1]));
    record("init runs the commands in order", inOrder, STEP_COMMANDS.join(" -> "));
  }
}

function checkCommand(command, sections) {
  const file = `.github/prompts/${command}.prompt.md`;
  const text = readText(file);
  if (text === undefined) {
    record(`command ${command}`, false, `${file} is missing`);
    return undefined;
  }
  const agentProblem = frontMatterValue(text, "agent") === "build-engineer" ? [] : ["agent is not build-engineer"];
  record(`command ${command}`, [...agentProblem, ...missingSections(text, sections)]);
  return text;
}

// ---------- project, build and tests ----------

function checkProject() {
  const missing = PROJECT_FILES.filter((file) => !existsSync(path.join(ROOT, file)));
  record("project files exist", missing.length === 0, missing.length ? `missing: ${missing.join(", ")}` : "");
  const readme = readText("README.md") ?? "";
  record("README project section", count(readme, "<!-- project:start -->") === 1
    && count(readme, "<!-- project:end -->") === 1, "one pair of project markers");
  if (missing.includes("package.json")) return;

  const scripts = JSON.parse(readText("package.json")).scripts ?? {};
  const missingScripts = NPM_SCRIPTS.filter((name) => !scripts[name]);
  record("npm scripts", missingScripts.length === 0,
    missingScripts.length ? `missing: ${missingScripts.join(", ")}` : NPM_SCRIPTS.join(", "));
  if (!existsSync(path.join(ROOT, "node_modules"))) {
    record("dependencies installed", false, "node_modules is missing; run npm ci");
    return;
  }
  if (missingScripts.length) return;

  recordCommand("type check", "npm run typecheck");
  checkTests();
  const build = recordCommand("executable build", "npm run build:exe");
  if (build) checkExecutable();
}

function checkTests() {
  // Vitest writes the JSON report even when tests fail; remove the old one so a crashed run is not misread.
  rmSync(path.join(ROOT, TEST_REPORT), { force: true });
  const run = shell(`npm test -- --reporter=json --outputFile=${TEST_REPORT}`);
  const report = readText(TEST_REPORT);
  if (report === undefined) {
    record("unit tests", false, `no test report: ${lastLines(run)}`);
    return;
  }
  const tests = JSON.parse(report).testResults.flatMap((file) => file.assertionResults);
  const failed = tests.filter((test) => test.status !== "passed");
  const failures = failed.map((test) => `${test.title}: ${test.failureMessages[0]?.split("\n")[0] ?? test.status}`);
  record("unit tests", run.status === 0 && failed.length === 0,
    [`${tests.length - failed.length}/${tests.length} passed`, ...failures].join("; "));
  const basicAddition = tests.find((test) => test.title === "BasicAddition");
  record("test BasicAddition passes", basicAddition?.status === "passed", basicAddition?.status ?? "not found");
}

function checkExecutable() {
  if (!existsSync(path.join(ROOT, EXECUTABLE))) {
    record("hello executable", false, `${EXECUTABLE} was not created`);
    return;
  }
  const run = spawnSync(path.join(ROOT, EXECUTABLE), { encoding: "utf8" });
  const output = (run.stdout ?? "").trim();
  record("hello executable", run.status === 0 && output === EXPECTED_OUTPUT, `${EXECUTABLE} printed "${output}"`);
}

// ---------- CI workflow ----------

function checkWorkflow() {
  const text = readText(".github/workflows/ci.yml");
  if (text === undefined) {
    record("workflow parses as YAML", false, ".github/workflows/ci.yml is missing");
    return;
  }
  let yaml;
  try {
    yaml = createRequire(path.join(ROOT, "package.json"))("yaml");
  } catch {
    record("workflow parses as YAML", false, "the yaml package is not installed; run npm ci");
    return;
  }
  let workflow;
  try {
    workflow = yaml.parse(text);
  } catch (error) {
    record("workflow parses as YAML", false, error.message.split("\n")[0]);
    return;
  }
  record("workflow parses as YAML", true);

  const triggers = workflow.on ?? {};
  const branchProblems = ["push", "pull_request"].flatMap((event) => ["develop", "master"]
    .filter((branch) => !(triggers[event]?.branches ?? []).includes(branch))
    .map((branch) => `${event} lacks ${branch}`));
  record("workflow triggers", branchProblems, "push and pull_request to develop and master");

  const jobs = Object.values(workflow.jobs ?? {});
  const runners = jobs[0]?.strategy?.matrix?.os ?? [];
  const sameRunners = runners.length === RUNNERS.length && RUNNERS.every((runner) => runners.includes(runner));
  record("workflow matrix", jobs.length === 1 && sameRunners, `jobs: ${jobs.length}, os: ${runners.join(", ")}`);

  const steps = jobs[0]?.steps ?? [];
  const foreignRuns = steps.filter((step) => step.run !== undefined && !/scripts[\\/]ci\.(sh|bat)/.test(step.run));
  const foreignActions = steps.filter((step) => step.uses !== undefined
    && !ALLOWED_ACTIONS.some((action) => step.uses.startsWith(`${action}@`)));
  const problems = [...foreignRuns.map((step) => `extra run step "${step.run}"`),
    ...foreignActions.map((step) => `extra action ${step.uses}`)];
  record("workflow runs only the CI scripts", problems, "checkout, setup-node, ci.sh/ci.bat, upload-artifact");
  record("workflow has no secrets", !/secrets\.|token|password/i.test(text));
}

// ---------- Git ----------

function checkGit(trackedStateBeforeChecks) {
  const ignored = ["build/x", "node_modules/x", ".env"].filter((file) => git(["check-ignore", "-q", file]).status !== 0);
  record(".gitignore covers build output and secrets", ignored.length === 0,
    ignored.length ? `not ignored: ${ignored.join(", ")}` : "build/, node_modules/, .env");
  const tracked = git(["ls-files", "build", "node_modules", "dist"]).stdout.trim();
  record("no build output in Git", tracked === "", tracked || "nothing tracked under build/, dist/, node_modules/");
  if (existsSync(path.join(ROOT, "scripts/ci.sh"))) {
    const mode = git(["ls-files", "--stage", "scripts/ci.sh"]).stdout.split(" ")[0];
    record("scripts/ci.sh is executable in Git", mode === "100755", mode ? `mode ${mode}` : "not tracked yet");
  }
  const trackedStateAfter = git(["status", "--porcelain", "--untracked-files=no"]).stdout;
  record("check changed no tracked file", trackedStateAfter === trackedStateBeforeChecks);
}

// ---------- helpers ----------

/** Records a check. `outcome` is a boolean or a list of problems (empty list = pass). */
function record(name, outcome, details = "") {
  const passed = Array.isArray(outcome) ? outcome.length === 0 : outcome;
  const text = Array.isArray(outcome) && outcome.length ? outcome.join("; ") : details;
  results.push({ name, passed });
  console.log(`${passed ? "PASS" : "FAIL"}  ${name}${text ? ` - ${text}` : ""}`);
}

function recordCommand(name, command) {
  const run = shell(command);
  record(name, run.status === 0, run.status === 0 ? command : `${command} exited with ${run.status}: ${lastLines(run)}`);
  return run.status === 0;
}

function shell(command) {
  // npm is a .cmd script on Windows, so it has to go through a shell. Commands here are fixed strings.
  return spawnSync(command, { cwd: ROOT, shell: true, encoding: "utf8" });
}

function git(args) {
  return spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
}

function readText(file) {
  const fullPath = path.join(ROOT, file);
  return existsSync(fullPath) ? readFileSync(fullPath, "utf8") : undefined;
}

function missingSections(text, sections) {
  return sections.filter((section) => !new RegExp(`^##+ ${section}\\b`, "m").test(text))
    .map((section) => `section "${section}" is missing`);
}

function frontMatterValue(text, key) {
  const frontMatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  return frontMatter.match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1].trim();
}

function count(text, fragment) {
  return text.split(fragment).length - 1;
}

function lastLines(run) {
  return `${run.stdout ?? ""}${run.stderr ?? ""}`.trim().split(/\r?\n/).slice(-3).join(" | ");
}

function printSummaryAndExit() {
  const failed = results.filter((result) => !result.passed).map((result) => result.name);
  console.log(failed.length
    ? `check: ${failed.length} of ${results.length} checks failed: ${failed.join(", ")}.`
    : `check: all ${results.length} checks passed.`);
  process.exit(failed.length ? 1 : 0);
}
