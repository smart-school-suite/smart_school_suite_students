import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { betaVersionName, parseTag, VERSION_CODE_BASE, versionCodeFor } from "./android-version.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "android-version.mjs");
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8", env: { ...process.env, GITHUB_OUTPUT: "" } });

test("versionCode is base + offset + run number, one sequence for beta and release", () => {
  assert.equal(VERSION_CODE_BASE, 1000);
  assert.equal(versionCodeFor(1), 1001);
  assert.equal(versionCodeFor(25), 1025);
  assert.equal(versionCodeFor("25", "", ""), 1025);
  assert.equal(versionCodeFor(25, 5000), 6025);
  // A later run always gets a higher code; the same run (a retry) the same code.
  assert.ok(versionCodeFor(26) > versionCodeFor(25));
  assert.equal(versionCodeFor(25), versionCodeFor(25));
  for (const bad of [0, -1, "abc", "1.5", "", undefined]) assert.throws(() => versionCodeFor(bad), undefined, String(bad));
  assert.throws(() => versionCodeFor(1, -5));
  assert.throws(() => versionCodeFor(1, "x"));
  assert.throws(() => versionCodeFor(2100000000));
});

test("a build never gets a code at or below the highest released one", () => {
  assert.equal(versionCodeFor(30, 0, 1029), 1030);
  assert.throws(() => versionCodeFor(30, 0, 1030), /not above 1030/);
  // After a counter restart (run 1) the error says which offset fixes it.
  assert.throws(() => versionCodeFor(1, 0, 1500), /OFFSET to at least 500/);
  assert.equal(versionCodeFor(1, 500, 1500), 1501);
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

test("beta builds are named after app.json's version and the versionCode", () => {
  assert.equal(betaVersionName("1.0.0", 1025), "1.0.0-beta.1025");
  assert.throws(() => betaVersionName("1.0", 1025));
  assert.throws(() => betaVersionName("1.0.0", 0));
});

test("the CLI prints the outputs and fails with a GitHub error line", () => {
  const ok = run("release", "--tag", "v1.2.0", "--run", "10");
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /version_name=1\.2\.0\nversion_code=1010\ntag_prerelease=false/);
  const beta = run("beta", "--run", "7", "--offset", "100");
  assert.equal(beta.status, 0, beta.stderr);
  assert.match(beta.stdout, /version_name=\d+\.\d+\.\d+-beta\.1107\nversion_code=1107/);
  const bad = run("release", "--tag", "release-1", "--run", "10");
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /::error::"release-1" is not a release tag/);
  const low = run("beta", "--run", "3", "--after", "1003");
  assert.equal(low.status, 1);
  assert.match(low.stderr, /::error::versionCode 1003 is not above 1003/);
});
