# Android CI/CD — Smart School Suite student app

This explains how GitHub Actions builds and releases the student app
(`com.schoolsmartsuite.student`) for Android, how to set it up, and what to do
when something fails. It covers the **student app only**.

**Branches**

| Branch / ref | Role | What CI does |
|---|---|---|
| `dev` | Development | Every push builds a signed **beta APK**, kept as a workflow artifact. Never a release. |
| `master` | Production | Nothing on push. A **version tag** (`v1.2.0`) on a `master` commit builds a signed APK and publishes a **GitHub Release**. |

---

## A. Architecture

```
push to dev ───────────────┐
Run workflow (kind: beta) ─┤                          ┌──────────────────────────────┐
                           ├─► android.yml: prepare ─►│ android-build.yml (reusable) │
push tag v1.2.0 ───────────┤   (beta or release,      │ lint, types, tests, prebuild,│
Run workflow (kind:        │    commit, version)      │ signed :app:assembleRelease, │
  release, tag: v1.2.0) ───┘                          │ verify APK, upload artifact  │
                                                      └──────────────┬───────────────┘
                                                                     │ releases only
                                                                     ▼
                                                      publish: GitHub Release + APK
```

| File | What it does |
|---|---|
| `.github/workflows/android.yml` | The single entry point. Decides beta or release, picks the exact commit, works out the version, calls the build, and (for releases) publishes. |
| `.github/workflows/android-build.yml` | Reusable build. Checks the inputs and secrets, checks out the exact commit, runs `npm ci`, the Expo config check, lint, type-check and the tests, runs `expo prebuild`, decodes the keystore, runs `./gradlew :app:assembleRelease`, deletes the keystore, verifies the APK and uploads it as an artifact. It never publishes anything. |
| `plugins/withAndroidReleaseSigning.js` | Expo config plugin. Adds the release signing config to the generated `android/app/build.gradle`, read from environment variables. |
| `app.config.js` | Reads `APP_VERSION_NAME` and `ANDROID_VERSION_CODE` so CI can set the version without editing `app.json`. |
| `scripts/ci/android-version.mjs` | Works out `versionName` and `versionCode` (tested by `npm run test:ci`). |
| `scripts/ci/verify-apk.sh` | Checks the built APK: package, versionName, versionCode, not debuggable, signed with v2/v3 by exactly one non-debug certificate, and that certificate's fingerprint. |

**Why this shape**

- The app uses Expo's Continuous Native Generation: there is no `android/`
  folder in Git. CI generates it with `npx expo prebuild --platform android --clean`
  and builds with Gradle directly. No EAS, no paid services, no extra
  distribution tools.
- Betas and releases run in **one workflow** (`android.yml`) so they share one
  run counter, which is where versionCodes come from (section D). Both call the
  same reusable build, so a beta and a release are built and checked the same way.
- Only `:app:assembleRelease` is built. A bare `assembleRelease` would also
  package every library module on its own, and
  `@react-native-firebase/messaging` can't find the app's notification colour
  that way.
- Permissions are read-only. Only the release's `publish` job gets
  `contents: write`, and it runs only after the APK has been built and verified.
- Every third-party action is pinned to a full commit SHA (the version is in a
  comment next to it).
- Firebase stays as it is: the app uses Firebase Cloud Messaging for push
  notifications (`google-services.json`). Nothing here uses Firebase for
  distribution.

---

## B. One-time setup

### 1. Secrets (Settings → Secrets and variables → Actions → Secrets)

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | The upload keystore file, base64-encoded on one line |
| `ANDROID_KEYSTORE_PASSWORD` | The keystore password |
| `ANDROID_KEY_ALIAS` | The key's alias in the keystore |
| `ANDROID_KEY_PASSWORD` | The key's password (for a PKCS12 keystore, the same as the keystore password) |

If any is missing, the build stops in its first seconds with an error naming
the missing secrets. Workflows started from forks never get secrets.

### 2. Variables (Settings → Secrets and variables → Actions → Variables)

| Variable | Required | Meaning |
|---|---|---|
| `ANDROID_SIGNING_CERT_SHA256` | **Yes, for releases** | SHA-256 fingerprint of the signing certificate (64 hex characters; colons and case don't matter). A release fails if the APK isn't signed with exactly this certificate; a beta only warns. This catches a secret being replaced with a different key. |
| `ANDROID_RELEASE_PRERELEASE` | No | Unset (or anything but `true`): stable tags such as `v1.0.0` are published as normal releases marked "Latest", like the desktop app's. Set it to `true` to publish them as **prereleases** instead. Tags such as `v1.3.0-beta.1` are always prereleases. |
| `ANDROID_VERSION_CODE_OFFSET` | No | Whole number added to every versionCode (default 0). Only needed if APKs were distributed outside this pipeline, or if the counter restarts (section D). Only ever raise it. |

### 3. Repository settings

- **Settings → Actions → General → Workflow permissions:** "Read repository
  contents and packages permissions". The release job asks for write access
  itself, only where it needs it.
- **Branch protection (or a branch ruleset) on `master` and `dev`:** require
  pull requests and block force pushes and deletion. Releases only come from
  commits on `master`, so `master`'s protection is what protects them.
- **Tag ruleset for `v*`** (Settings → Rules → Rulesets → New tag ruleset,
  target pattern `v*`): restrict creation to maintainers and block updates and
  deletions. The release also checks, just before publishing, that the tag
  still points to the commit it built.
- The repository is public. Workflow artifacts (beta APKs) can only be
  downloaded by people signed in to GitHub. **Releases are public**: anyone can
  download a released APK.

---

## C. Signing

Android only installs an update if it is signed with **the same key** as the
installed app. Losing or changing the key means everyone has to uninstall and
reinstall. So:

- Create the key **once**. Keep the keystore and its passwords in the team's
  secret store (Infisical) and put a copy in the GitHub secrets.
- The workflows never create a key. If the secrets are missing they fail; they
  never fall back to the debug key.
- Never commit the keystore. `*.jks` and `*.keystore` files are ignored by Git.

### Create the upload key (once)

On a trusted computer with a JDK installed:

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore smart-school-suite-upload.keystore -alias smartschoolsuite -keyalg RSA -keysize 4096 -validity 10000
```

`keytool` asks for a password (for PKCS12 this is both the keystore password
and the key password) and the certificate details.

### Put it in GitHub

```bash
base64 -w0 smart-school-suite-upload.keystore | gh secret set ANDROID_KEYSTORE_BASE64 --repo smart-school-suite/smart_school_suite_students
```

```bash
gh secret set ANDROID_KEYSTORE_PASSWORD --repo smart-school-suite/smart_school_suite_students
```

```bash
gh secret set ANDROID_KEY_PASSWORD --repo smart-school-suite/smart_school_suite_students
```

```bash
gh secret set ANDROID_KEY_ALIAS --repo smart-school-suite/smart_school_suite_students --body smartschoolsuite
```

`gh secret set` without `--body` prompts for the value, so passwords don't end
up in your shell history. On macOS use `base64 -i smart-school-suite-upload.keystore`.

### Record the certificate fingerprint

```bash
keytool -list -v -keystore smart-school-suite-upload.keystore -alias smartschoolsuite
```

Copy the `SHA256:` value under "Certificate fingerprints" into the
`ANDROID_SIGNING_CERT_SHA256` variable. The first beta build's summary also
shows it as "Signing certificate SHA-256".

### What happens during a build

1. The keystore is decoded into `$RUNNER_TEMP/signing/` (owner-only
   permissions) and opened with `keytool` before Gradle runs, so a bad secret
   fails with a clear message.
2. Gradle reads the path and passwords from environment variables. Passwords
   are never written to files or command lines, and GitHub masks secrets in logs.
3. The keystore is deleted afterwards, even if the build failed.
4. `verify-apk.sh` rejects an APK that is debuggable, unsigned, signed with the
   Android debug certificate, or signed by more than one key.

If you later publish to Google Play with Play App Signing, this key becomes the
"upload key", and people who installed the APK keep updating normally.

---

## D. Versions

| | versionName | versionCode |
|---|---|---|
| Beta (`dev`) | `<app.json version>-beta.<versionCode>`, e.g. `1.0.0-beta.1025` | `1000 + ANDROID_VERSION_CODE_OFFSET + run number` |
| Release (tag) | the tag without `v`, e.g. `1.2.0` | same formula |

The run number is that of `android.yml`, the one workflow that makes both betas
and releases. So:

- **One sequence for betas and releases.** GitHub gives every run of a workflow
  its own number, strictly increasing, so no two builds share a versionCode,
  however many run at the same time.
- **Ordered by when the build was started.** A release started after a beta
  always has a higher versionCode than that beta, even if the tag is on an older
  commit. So an installed beta can always be updated to a later release, and a
  release to a later beta.
- **Retries are safe.** Re-running a run (all jobs or failed jobs) keeps its run
  number: it rebuilds the same version with the same versionCode, replaces its
  own artifact, and reuses its own draft release. It never makes a new number.
- **Cancelled or failed runs** use up their number. Gaps are harmless.
- **Guard against going backwards.** Each published release records its
  versionCode in a hidden line of its notes. Every build checks it is above the
  highest one and fails otherwise, with the offset that fixes it. One
  consequence: an old run can't be re-run after a newer release has been
  published. Start a new run instead.
- **Starts at 1001.** Builds made outside CI (`expo run:android`) keep Expo's
  default of 1, so they never clash with CI builds. Existing versioning isn't
  reset: `app.json`'s `version` stays the source of the beta name, and the tag
  sets the release name.

**When to raise `ANDROID_VERSION_CODE_OFFSET`.** Only raise it, never lower it.

- APKs were already distributed outside this pipeline: set it so `1001 + offset`
  is above their highest versionCode.
- The counter restarted: GitHub restarts run numbers if `android.yml` is
  renamed, deleted and re-created, or replaced. The next build fails with "is
  not above …". Set the offset to the value the error suggests.

Test the version logic locally with `npm run test:ci`.

---

## E. Development workflow (beta builds)

- Push or merge to **`dev`** → the "Android" workflow builds a beta. Changes
  that touch only `docs/`, Markdown files or `.vscode/` don't trigger a build.
- A newer push to `dev` cancels a beta still building for an older push.
- To build another branch by hand: Actions → **Android** → **Run workflow** →
  choose the branch, kind **beta**.
- Beta builds never create a GitHub Release.

### Download a beta APK

1. Open the repository's **Actions** tab → **Android** → the run for your commit.
2. Scroll to **Artifacts** at the bottom of the run summary.
3. Download `smart-school-suite-android-beta-build-<versionCode>`, a zip
   containing `SmartSchoolSuite-Android-Beta-<version>-build-<versionCode>.apk`.

Artifacts are kept for 30 days, and you must be signed in to GitHub. The run
summary lists the version, versionCode, commit, APK SHA-256 and certificate
fingerprint.

---

## F. Production workflow (releases)

1. Merge `dev` into `master` through a pull request.
2. Update `"version"` in `app.json` if needed. The workflow warns when it
   doesn't match the tag, but the tag wins.
3. Tag the `master` commit and push the tag:

   ```bash
   git fetch origin && git checkout master && git pull --ff-only
   ```

   ```bash
   git tag -a v1.0.0 -m "Smart School Suite Android 1.0.0"
   ```

   ```bash
   git push origin v1.0.0
   ```

4. The "Android" workflow runs as a release:
   - **prepare:**
     - the tag must be `vMAJOR.MINOR.PATCH`, optionally with `-alpha.N`,
       `-beta.N` or `-rc.N`;
     - its commit must be on `master`. A tag on a `dev`-only commit fails here,
       whichever branch it was made from;
     - there must be no published release for it yet;
     - the versionCode must be above every released one.
   - **build:** the reusable build checks out exactly the tagged commit. The
     certificate must match `ANDROID_SIGNING_CERT_SHA256`. The artifact is kept
     for 90 days.
   - **publish:** runs only if the build and APK checks succeeded. It:
     1. checks the downloaded APK is byte-for-byte the verified one;
     2. checks the tag still points to the commit that was built;
     3. creates a **draft** release and attaches
        `sss_1.0.0_android.apk` (named like the desktop installers);
     4. publishes the release.

     The release is titled `SSS v1.0.0` and its notes follow the desktop
     app's: a short install note and the latest-download URL pattern, with
     the version, versionCode, commit, build date and the APK and certificate
     fingerprints folded under "Build details".

**Retrying and duplicates**

- *Re-run* the failed run: same versionCode. If it got as far as creating the
  draft, the draft is reused and the APK in it replaced.
- Or start a new run: Actions → Android → Run workflow → kind **release**, tag
  `v1.0.0`. The same checks apply.
- A **published release is never changed or overwritten**. Pushing or re-running
  a tag that's already released fails with "Already released". To fix a release,
  tag a new version (e.g. `v1.0.1`).
- Two runs for the same tag never run at the same time; the second waits.
- A tag that doesn't match the version pattern fails without building.

---

## G. Distribution

- **Testers (beta):** share the link to the workflow run. Testers need a GitHub
  account to download artifacts.
- **Users (release):** share the release page or the APK's direct link:
  `https://github.com/smart-school-suite/smart_school_suite_students/releases/download/v1.0.0/sss_1.0.0_android.apk`.
  The latest stable (non-prerelease) release is at `.../releases/latest`, and
  its APK at `.../releases/latest/download/sss_<version>_android.apk`.
- **Installing:** open the APK on the phone (Android 7.0 or newer). The first
  time, Android asks to allow installs from the browser or file manager.
- **Updating:** installing a newer APK keeps the app's data. It must be signed
  with the same key and have a versionCode at least as high as the installed one.
- To check a downloaded APK, compare its SHA-256 with the release notes:
  `sha256sum sss_1.0.0_android.apk`.

---

## H. Troubleshooting

| Error | Cause and fix |
|---|---|
| "Signing secrets missing: Add these repository secrets: ..." | Add the named secrets (section B). Forked pull requests never get secrets. |
| "Bad keystore" or "Keystore check failed" | The secret is not the base64 of the keystore, or the password or alias is wrong. Re-create it with `base64 -w0` as in section C. |
| "Release signing is required but ANDROID_KEYSTORE_PATH is not set" | Gradle ran without the decoded keystore. Check the "Decode the upload keystore" step. |
| "Signed with certificate ..., but ANDROID_SIGNING_CERT_SHA256 is ..." | The secrets hold a different key from the recorded one. Restore the right keystore. Change the variable only if the key change is intentional, and expect users to have to reinstall. |
| "Set the repository variable ANDROID_SIGNING_CERT_SHA256" (release) | Set the variable (section C). |
| "... is not a release tag" | Use `v1.2.0` or `v1.2.0-beta.1`. Delete the wrong tag with `git push origin :refs/tags/<tag>` (if the ruleset allows it). |
| "Not on master" | The tagged commit isn't on `master`. Merge into `master` first, then tag a `master` commit. |
| "Already released" | That version is published. Tag a new version. |
| "versionCode N is not above M" | The run counter restarted, or you re-ran an old run after a newer release. Start a new run; if it still fails, set `ANDROID_VERSION_CODE_OFFSET` as the message says. |
| "Tag moved" | The tag changed during the run. Find out who changed it, then run again. |
| "Expo config ... expected ..." | `app.config.js` or a plugin changed the package or version. The package must stay `com.schoolsmartsuite.student`. |
| Lint, type-check or test step fails | Run the same commands locally: `npx eslint .`, `npx tsc --noEmit`, `npm run test:push`, `npm run test:rich-text`, `npm run test:profile-edit`, `npm run test:ci`. |
| `:react-native-firebase_messaging:verifyReleaseResources` fails with `color/notification_icon_color not found` | Something ran a bare `assembleRelease`. Build `:app:assembleRelease`. |
| Gradle runs out of memory or time | Re-run the job (same versionCode). If it keeps happening, raise `org.gradle.jvmargs` through a config plugin; the job has a 75-minute limit. |
| "App not installed" / package conflict on the phone | The APK is signed with a different key (e.g. a local debug build) or has a lower versionCode than the installed app. Uninstall the installed app first. |

**Local build** (needs JDK 17 and the Android SDK, with `ANDROID_HOME` set):

```bash
APP_VERSION_NAME=1.0.0-local ANDROID_VERSION_CODE=1 npx expo prebuild --platform android --clean --no-install
```

```bash
cd android && ./gradlew :app:assembleRelease
```

Without the signing variables, a local release build is signed with the debug
key, which `verify-apk.sh` rejects. That's expected. The generated `android/`
folder is ignored by Git. `expo prebuild` also rewrites the `android` and `ios`
scripts in `package.json`. Don't commit that change.

---

## I. Future iOS support

The same layout extends to iOS without changing the Android files:

- add `.github/workflows/ios-build.yml`, a reusable workflow on `macos-*`
  runners: `expo prebuild --platform ios`, `pod install`, then `xcodebuild archive`
  and `-exportArchive`;
- signing from secrets such as `IOS_DIST_CERT_P12_BASE64`,
  `IOS_DIST_CERT_PASSWORD` and `IOS_PROVISIONING_PROFILE_BASE64`, imported into
  a temporary keychain that's deleted afterwards (the same pattern as the
  Android keystore);
- `CFBundleShortVersionString` from the same tag, and `CFBundleVersion` from the
  same versionCode, so both platforms share one build number;
- call it from `android.yml`'s jobs (or a renamed `mobile.yml` with an offset)
  next to the Android build, and attach the IPA to the same release or upload to
  TestFlight (needs an App Store Connect API key and a paid Apple Developer
  account).
