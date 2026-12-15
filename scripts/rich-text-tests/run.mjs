// Runs the rich text parser tests with Node's own test runner: copies
// utils/richText.js (plain ES module, no imports) next to the tests as .mjs.
//
//   npm run test:rich-text

import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), "rich-text-tests-"));
try {
  copyFileSync(join(here, "..", "..", "utils", "richText.js"), join(work, "richText.mjs"));
  copyFileSync(join(here, "richText.test.mjs"), join(work, "richText.test.mjs"));
  const run = spawnSync(process.execPath, ["--test", join(work, "richText.test.mjs")], { stdio: "inherit" });
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
