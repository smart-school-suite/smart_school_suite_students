import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { betaVersionName, EPOCH_SECONDS, parseTag, versionCodeFor } from "./android-version.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "android-version.mjs");

test("versionCode is minutes since 2025-01-01 and only goes up", () => {
  assert.equal(versionCodeFor(EPOCH_SECONDS + 60), 1);
  assert.equal(versionCodeFor(EPOCH_SECONDS + 119), 1);
  const dec2026 = Date.UTC(2026, 11, 15, 5, 39, 47) / 1000;
  assert.equal(versionCodeFor(dec2026), Math.floor((dec2026 - EPOCH_SECONDS) / 60));
  assert.ok(versionCodeFor(dec2026 + 60) > versionCodeFor(dec2026));
  assert.throws(() => versionCodeFor(EPOCH_SECONDS));
  assert.throws(() => versionCodeFor("abc"));
  assert.throws(() => versionCodeFor(EPOCH_SECONDS + 60 * 2100000001));
});

test("only semantic version tags are releases", () => {
  assert.deepEqual(parseTag("v1.0.0"), { versionName: "1.0.0", prerelease: false });
  assert.deepEqual(parseTag("v2.10.3"), { versionName: "2.10.3", prerelease: false });
  assert.deepEqual(parseTag("v1.1.0-beta.2"), { versionName: "1.1.0-beta.2", prerelease: true });
  assert.deepEqual(parseTag("v1.1.0-rc.1"), { versionName: "1.1.0-rc.1", prerelease: true });
  for (const bad of ["1.0.0", "v1.0", "v01.0.0", "v1.0.0-beta", "v1.0.0-preview.1", "v1.0.0+build.5", "vlatest", "v1.0.0 ", ""]) {
    assert.throws(() => parseTag(bad), undefined, bad);
  }
});

test("beta builds are named after app.json's version and the run", () => {
  assert.equal(betaVersionName("1.0.0", 25), "1.0.0-beta.25");
  assert.throws(() => betaVersionName("1.0", 1));
  assert.throws(() => betaVersionName("1.0.0", 0));
});

test("the CLI prints the outputs and fails with a GitHub error line", () => {
  const ok = spawnSync(process.execPath, [script, "release", "--tag", "v1.2.0", "--commit-time", String(EPOCH_SECONDS + 600)], { encoding: "utf8", env: { ...process.env, GITHUB_OUTPUT: "" } });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /version_name=1\.2\.0\nversion_code=10\ntag_prerelease=false/);
  const beta = spawnSync(process.execPath, [script, "beta", "--run", "7", "--commit-time", String(EPOCH_SECONDS + 600)], { encoding: "utf8", env: { ...process.env, GITHUB_OUTPUT: "" } });
  assert.equal(beta.status, 0, beta.stderr);
  assert.match(beta.stdout, /version_name=\d+\.\d+\.\d+-beta\.7/);
  const bad = spawnSync(process.execPath, [script, "release", "--tag", "release-1", "--commit-time", String(EPOCH_SECONDS + 600)], { encoding: "utf8" });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /::error::"release-1" is not a release tag/);
});
