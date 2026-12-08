// Wraps the bundled program build/hello.cjs into a native executable with Node single executable applications:
// build/hello on Linux and macOS, build/hello.exe on Windows. Run after `npm run build` (see `npm run build:exe`).
import { execFileSync } from "node:child_process";
import { chmodSync, copyFileSync, writeFileSync } from "node:fs";

const SEA_CONFIG = "build/sea-config.json";
const BLOB = "build/hello.blob";
// Fixed sentinel that Node looks for to detect an injected SEA blob (from the Node SEA documentation).
const SEA_FUSE = "NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2";
const POSTJECT_CLI = "node_modules/postject/dist/cli.js";

const isWindows = process.platform === "win32";
const isMac = process.platform === "darwin";
const executable = isWindows ? "build/hello.exe" : "build/hello";

writeFileSync(SEA_CONFIG, JSON.stringify({
  main: "build/hello.cjs",
  output: BLOB,
  disableExperimentalSEAWarning: true,
}, null, 2));
run(process.execPath, ["--experimental-sea-config", SEA_CONFIG]);

copyFileSync(process.execPath, executable);
if (isMac) run("codesign", ["--remove-signature", executable]);
run(process.execPath, [POSTJECT_CLI, executable, "NODE_SEA_BLOB", BLOB, "--sentinel-fuse", SEA_FUSE,
  ...(isMac ? ["--macho-segment-name", "NODE_SEA"] : [])]);
if (isMac) run("codesign", ["--sign", "-", executable]);
if (!isWindows) chmodSync(executable, 0o755);

console.log(`Built ${executable}`);

function run(command, args) {
  execFileSync(command, args, { stdio: "inherit" });
}
