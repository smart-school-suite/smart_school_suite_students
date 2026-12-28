// The Node test runners copy a util next to its tests as .mjs. Utils that
// translate their texts import ../i18n/t: this copies that module (and its
// French dictionary) along, with the imports pointed at the copies.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function copyUtil(name, work, as = `${name}.mjs`) {
  const code = readFileSync(join(root, "utils", `${name}.js`), "utf8").replace(/from "\.\.\/i18n\/t"/g, 'from "./i18n-t.mjs"');
  writeFileSync(join(work, as), code);
  writeFileSync(join(work, "i18n-t.mjs"), readFileSync(join(root, "i18n", "t.js"), "utf8").replace('from "./fr"', 'from "./i18n-fr.mjs"'));
  copyFileSync(join(root, "i18n", "fr.js"), join(work, "i18n-fr.mjs"));
}
