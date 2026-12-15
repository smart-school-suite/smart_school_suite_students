// Runs the exam timetable and exam PDF helper tests with Node's own test
// runner: copies utils/examTimetable.js and utils/examDocuments.js (plain ES
// modules, no imports) next to the tests as .mjs.
//
//   npm run test:exam

import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), "exam-tests-"));
try {
  for (const name of ["examTimetable", "examDocuments"]) {
    copyFileSync(join(here, "..", "..", "utils", `${name}.js`), join(work, `${name}.mjs`));
  }
  copyFileSync(join(here, "exam.test.mjs"), join(work, "exam.test.mjs"));
  // Local times in the tests are Douala's (UTC+1), whatever the machine's zone.
  const run = spawnSync(process.execPath, ["--test", join(work, "exam.test.mjs")], {
    stdio: "inherit",
    env: { ...process.env, TZ: "Africa/Douala" },
  });
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
