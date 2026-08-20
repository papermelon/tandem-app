// Runs every lib/**/*.test.ts file through node:test with jiti so TypeScript
// sources (and the "@/*" tsconfig path alias) resolve without a build step.
//
//   node scripts/run-tests.mjs                              # all tests
//   node scripts/run-tests.mjs --experimental-test-coverage  # with coverage
//   node scripts/run-tests.mjs lib/care-load.test.ts         # specific files

import { spawn } from "node:child_process";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function findTestFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await findTestFiles(full)));
    } else if (entry.name.endsWith(".test.ts")) {
      files.push(path.relative(root, full));
    }
  }
  return files.sort();
}

const args = process.argv.slice(2);
const nodeFlags = args.filter((arg) => arg.startsWith("-"));
const requested = args.filter((arg) => !arg.startsWith("-"));
const testFiles = requested.length > 0 ? requested : await findTestFiles(path.join(root, "lib"));

if (testFiles.length === 0) {
  console.error("No test files found.");
  process.exit(1);
}

const child = spawn(
  process.execPath,
  ["--import", "jiti/register", ...nodeFlags, "--test", ...testFiles],
  {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, JITI_ALIAS: JSON.stringify({ "@/": `${root}/` }) }
  }
);

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});
