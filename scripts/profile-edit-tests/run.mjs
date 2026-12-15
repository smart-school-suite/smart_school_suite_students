// Runs the profile edit rule tests with Node's own test runner: copies
// utils/profileEdit.js (plain ES module, no imports) next to the tests as .mjs.
//
//   npm run test:profile-edit

import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), "profile-edit-tests-"));
try {
  copyFileSync(join(here, "..", "..", "utils", "profileEdit.js"), join(work, "profileEdit.mjs"));
  copyFileSync(join(here, "profileEdit.test.mjs"), join(work, "profileEdit.test.mjs"));
  const run = spawnSync(process.execPath, ["--test", join(work, "profileEdit.test.mjs")], { stdio: "inherit" });
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
