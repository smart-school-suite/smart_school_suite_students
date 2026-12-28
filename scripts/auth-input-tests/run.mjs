// Runs the sign-in input helper tests with Node's own test runner: copies
// utils/authInputs.js and utils/accountActivation.js next to the tests as .mjs,
// with the i18n helpers they use (scripts/i18n-copy.mjs).
//
//   npm run test:auth-inputs

import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { copyUtil } from "../i18n-copy.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), "auth-input-tests-"));
try {
  copyUtil("authInputs", work);
  copyFileSync(join(here, "authInputs.test.mjs"), join(work, "authInputs.test.mjs"));
  copyUtil("accountActivation", work);
  copyFileSync(join(here, "accountActivation.test.mjs"), join(work, "accountActivation.test.mjs"));
  copyFileSync(join(here, "i18n.test.mjs"), join(work, "i18n.test.mjs"));
  const run = spawnSync(
    process.execPath,
    ["--test", ...["authInputs", "accountActivation", "i18n"].map((n) => join(work, `${n}.test.mjs`))],
    { stdio: "inherit" },
  );
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
