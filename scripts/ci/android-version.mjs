#!/usr/bin/env node
// Works out the Android version for a CI build and writes it to
// $GITHUB_OUTPUT (and prints it). Plain Node, no dependencies.
//
//   node scripts/ci/android-version.mjs beta    --run <run number> [--offset N] [--after N]
//   node scripts/ci/android-version.mjs release --run <run number> --tag v1.2.0 [--offset N] [--after N]
//
// versionCode = VERSION_CODE_BASE + offset + the run number of the single
// Android workflow (.github/workflows/android.yml). Beta builds (dev) and
// releases (v* tags) run in that one workflow, so they share one sequence:
//   - GitHub gives every run of a workflow its own run number, strictly
//     increasing, even for runs started at the same moment, so two builds
//     never get the same code;
//   - re-running a run (a retry) keeps its run number, so a retry rebuilds
//     the same version with the same code instead of inventing a new one;
//   - the code follows when a build was started, not how old its commit is,
//     so a release started after a beta always gets a higher code than that
//     beta, even if the tag is on an older commit.
// --offset (repository variable ANDROID_VERSION_CODE_OFFSET, default 0) lifts
// the whole sequence: raise it if the counter ever restarts (the workflow file
// was renamed or re-created) or to sit above builds made outside this pipeline.
// --after N (the highest versionCode of the published releases) makes the build
// fail instead of producing a code that is not above it.
//
// versionName: the tag without its "v" for releases (v1.2.0 -> 1.2.0,
// v1.3.0-beta.2 -> 1.3.0-beta.2); "<app.json version>-beta.<versionCode>" for
// beta builds, so a beta is never mistaken for a release.
//
// See docs/ANDROID_CICD.md.

import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Every CI build is above this, so it can never collide with or fall below a
// local or development build, which use Expo's default versionCode of 1.
export const VERSION_CODE_BASE = 1000;
export const MAX_VERSION_CODE = 2100000000;

// Stable: v1.2.3. Prerelease: v1.2.3-alpha.1, -beta.1 or -rc.1. Nothing else.
export const TAG_PATTERN =
  /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(alpha|beta|rc)\.(0|[1-9]\d*))?$/;

function wholeNumber(value, what, min) {
  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text) || Number(text) < min) {
    throw new Error(`${what} must be a whole number of at least ${min}, got "${value ?? ""}".`);
  }
  return Number(text);
}

export function versionCodeFor(runNumber, offset = 0, after = 0) {
  const run = wholeNumber(runNumber, "Run number", 1);
  const lift = wholeNumber(offset === "" || offset === undefined ? 0 : offset, "ANDROID_VERSION_CODE_OFFSET", 0);
  const highest = wholeNumber(after === "" || after === undefined ? 0 : after, "Highest released versionCode", 0);
  const code = VERSION_CODE_BASE + lift + run;
  if (code > MAX_VERSION_CODE) throw new Error(`versionCode ${code} is above Android's limit of ${MAX_VERSION_CODE}.`);
  if (code <= highest) {
    throw new Error(
      `versionCode ${code} is not above ${highest}, the highest versionCode already released. ` +
        `Raise the repository variable ANDROID_VERSION_CODE_OFFSET to at least ${highest - VERSION_CODE_BASE - run + 1}.`,
    );
  }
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

export function betaVersionName(baseVersion, versionCode) {
  const base = String(baseVersion ?? "").trim();
  if (!/^\d+\.\d+\.\d+$/.test(base)) throw new Error(`app.json "version" must be MAJOR.MINOR.PATCH, got "${baseVersion}".`);
  return `${base}-beta.${wholeNumber(versionCode, "versionCode", 1)}`;
}

function arg(args, name) {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
}

function main(argv) {
  const [kind, ...args] = argv;
  const versionCode = versionCodeFor(arg(args, "--run"), arg(args, "--offset"), arg(args, "--after"));
  let out;
  if (kind === "release") {
    const { versionName, prerelease } = parseTag(arg(args, "--tag"));
    out = { version_name: versionName, version_code: versionCode, tag_prerelease: prerelease };
  } else if (kind === "beta") {
    const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
    const appVersion = JSON.parse(readFileSync(join(root, "app.json"), "utf8")).expo?.version;
    out = { version_name: betaVersionName(appVersion, versionCode), version_code: versionCode, tag_prerelease: true };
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
