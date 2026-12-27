// Runs the sign-in input helper tests with Node's own test runner: copies
// utils/authInputs.js (plain ES module, no imports) next to the tests as .mjs.
//
//   npm run test:auth-inputs

import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), "auth-input-tests-"));
try {
  copyFileSync(join(here, "..", "..", "utils", "authInputs.js"), join(work, "authInputs.mjs"));
  copyFileSync(join(here, "authInputs.test.mjs"), join(work, "authInputs.test.mjs"));
  copyFileSync(join(here, "..", "..", "utils", "accountActivation.js"), join(work, "accountActivation.mjs"));
  copyFileSync(join(here, "accountActivation.test.mjs"), join(work, "accountActivation.test.mjs"));
  const run = spawnSync(
    process.execPath,
    ["--test", join(work, "authInputs.test.mjs"), join(work, "accountActivation.test.mjs")],
    { stdio: "inherit" },
  );
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
