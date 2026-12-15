#!/usr/bin/env node
// Works out the Android version for a CI build and writes it to
// $GITHUB_OUTPUT (and prints it). Plain Node, no dependencies.
//
//   node scripts/ci/android-version.mjs beta    --commit-time <unix seconds> --run <run number>
//   node scripts/ci/android-version.mjs release --commit-time <unix seconds> --tag v1.2.0
//
// versionCode: whole minutes from 2025-01-01T00:00:00Z to the build commit's
// committer time. It only goes up as commits get newer (beta and release
// alike), a rerun of the same commit gets the same code, and two different
// commits can't collide unless committed in the same minute. It stays below
// Google Play's limit (2,100,000,000) until about year 6000.
//
// versionName: the tag without its "v" for releases (v1.2.0 -> 1.2.0,
// v1.3.0-beta.2 -> 1.3.0-beta.2); "<app.json version>-beta.<run>" for beta
// builds, so a beta is never mistaken for a release.
//
// See docs/ANDROID_CICD.md.

import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const EPOCH_SECONDS = Date.UTC(2025, 0, 1) / 1000;
export const MAX_VERSION_CODE = 2100000000;

// Stable: v1.2.3. Prerelease: v1.2.3-alpha.1, -beta.1 or -rc.1. Nothing else.
export const TAG_PATTERN =
  /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(alpha|beta|rc)\.(0|[1-9]\d*))?$/;

export function versionCodeFor(commitTimeSeconds) {
  const t = Number(commitTimeSeconds);
  if (!Number.isInteger(t) || t <= EPOCH_SECONDS) {
    throw new Error(`Commit time must be a Unix time after 2025-01-01, got "${commitTimeSeconds}".`);
  }
  const code = Math.floor((t - EPOCH_SECONDS) / 60);
  if (code < 1 || code > MAX_VERSION_CODE) throw new Error(`versionCode ${code} is out of range.`);
  return code;
}

export function parseTag(tag) {
  const m = TAG_PATTERN.exec(String(tag ?? ""));
  if (!m) {
    throw new Error(
      `"${tag}" is not a release tag. Use vMAJOR.MINOR.PATCH (e.g. v1.2.0), optionally with -alpha.N, -beta.N or -rc.N.`,
    );
  }
  return { versionName: String(tag).slice(1), prerelease: Boolean(m[4]) };
}

export function betaVersionName(baseVersion, runNumber) {
  const base = String(baseVersion ?? "").trim();
  if (!/^\d+\.\d+\.\d+$/.test(base)) throw new Error(`app.json "version" must be MAJOR.MINOR.PATCH, got "${baseVersion}".`);
  const run = Number(runNumber);
  if (!Number.isInteger(run) || run < 1) throw new Error(`Run number must be a positive integer, got "${runNumber}".`);
  return `${base}-beta.${run}`;
}

function arg(args, name) {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
}

function main(argv) {
  const [kind, ...args] = argv;
  const versionCode = versionCodeFor(arg(args, "--commit-time"));
  let out;
  if (kind === "release") {
    const { versionName, prerelease } = parseTag(arg(args, "--tag"));
    out = { version_name: versionName, version_code: versionCode, tag_prerelease: prerelease };
  } else if (kind === "beta") {
    const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
    const appVersion = JSON.parse(readFileSync(join(root, "app.json"), "utf8")).expo?.version;
    out = { version_name: betaVersionName(appVersion, arg(args, "--run")), version_code: versionCode, tag_prerelease: true };
  } else {
    throw new Error('First argument must be "beta" or "release".');
  }
  for (const [k, v] of Object.entries(out)) {
    console.log(`${k}=${v}`);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exit(1);
  }
}
