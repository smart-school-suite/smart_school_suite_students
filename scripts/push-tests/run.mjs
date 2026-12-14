// Runs the push notification service tests with Node's own test runner, no
// extra dependencies: copies services/push into a temporary folder, points
// its React Native / Expo / Firebase imports at the fakes in ./mocks, and
// runs the *.test.mjs files against the copies.
//
//   npm run test:push

import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "..", "..", "services", "push");
const work = mkdtempSync(join(tmpdir(), "push-tests-"));

const rewrites = [
  [/from "@react-native-async-storage\/async-storage"/g, 'from "./mocks/asyncStorage.mjs"'],
  [/from "@ably\/pubsub-device"/g, 'from "./mocks/ably.mjs"'],
  [/from "expo-constants"/g, 'from "./mocks/constants.mjs"'],
  [/from "expo-device"/g, 'from "./mocks/device.mjs"'],
  [/from "react-native"/g, 'from "./mocks/rn.mjs"'],
  [/from "\.\/firebase"/g, 'from "./mocks/firebase.mjs"'],
  [/from "\.\/localNotifications"/g, 'from "./mocks/local.mjs"'],
  [/from "\.\/(\w+)"/g, 'from "./$1.mjs"'],
];

try {
  for (const name of ["payload", "dedupe", "tokenSync", "pushService", "background", "deviceApi", "realtime"]) {
    let code = readFileSync(join(source, `${name}.js`), "utf8");
    for (const [pattern, replacement] of rewrites) code = code.replace(pattern, replacement);
    writeFileSync(join(work, `${name}.mjs`), code);
  }
  cpSync(join(here, "mocks"), join(work, "mocks"), { recursive: true });
  const tests = readdirSync(here).filter((f) => f.endsWith(".test.mjs"));
  for (const t of tests) cpSync(join(here, t), join(work, t));
  const result = spawnSync(process.execPath, ["--test", "--test-concurrency=1", ...tests], { cwd: work, stdio: "inherit" });
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
