// Runs the course material tests with Node's own test runner: copies the
// helpers (ES modules with no imports) next to their test as .mjs.
//
//   npm run test:materials

import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), "material-tests-"));
try {
  for (const name of ["materials", "materialDownloads"]) copyFileSync(join(here, "..", "..", "utils", `${name}.js`), join(work, `${name}.mjs`));
  copyFileSync(join(here, "materials.test.mjs"), join(work, "materials.test.mjs"));
  process.exitCode = spawnSync(process.execPath, ["--test", join(work, "materials.test.mjs")], { stdio: "inherit" }).status ?? 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
