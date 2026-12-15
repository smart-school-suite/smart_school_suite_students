# Android CI/CD — Smart School Suite student app

This explains how GitHub Actions builds and releases the student app
(`com.schoolsmartsuite.student`) for Android, how to set it up, and what to do
when something fails. It covers the **student app only**.

---

## A. Architecture

```
push to master ──────────► android-beta.yml ──┐
(or "Run workflow")                           │   uses
                                              ├──────────► android-build.yml (reusable)
push tag v1.2.0 ─────────► android-release.yml┘             checks, prebuild, signed
(or "Run workflow" with a tag)        │                     assembleRelease, verify APK,
                                      │                     upload artifact
                                      └──► publish job: GitHub Release + APK
```

| File | What it does |
|---|---|
| `.github/workflows/android-build.yml` | Reusable build. Checks the inputs and secrets, checks out the exact commit, runs `npm ci`, lint, type-check and the test scripts, runs `expo prebuild`, decodes the keystore, runs `./gradlew assembleRelease`, deletes the keystore, verifies the APK and uploads it as an artifact. |
| `.github/workflows/android-beta.yml` | Beta builds on every push to `master` (docs-only changes are skipped) and on manual runs. Produces an artifact only, never a release. |
| `.github/workflows/android-release.yml` | Production releases from `v*` tags. Validates the tag, makes sure its commit is on `master`, refuses if a published release already exists, builds that exact commit, then creates the GitHub Release and attaches the APK. |
| `plugins/withAndroidReleaseSigning.js` | Expo config plugin. Adds the release signing config to the generated `android/app/build.gradle`, read from environment variables. |
| `app.config.js` | Reads `APP_VERSION_NAME` and `ANDROID_VERSION_CODE` so CI can set the version without editing `app.json`. |
| `scripts/ci/android-version.mjs` | Works out `versionName` and `versionCode` (tested by `npm run test:ci`). |
| `scripts/ci/verify-apk.sh` | Checks the built APK: package, version, not debuggable, signed with v2/v3 by exactly one non-debug certificate, and that certificate's fingerprint. |

**Why this shape**

- The app uses Expo's Continuous Native Generation: there is no `android/`
  folder in Git. CI generates it with `npx expo prebuild --platform android --clean`
  and builds with Gradle directly. No EAS, no paid services, no extra
  distribution tools.
- Both workflows call one reusable build, so a beta and a release are built and
  checked the same way.
- The workflows run with read-only permissions. Only the release's final
  `publish` job gets `contents: write`, and it runs only after the APK has been
  built and verified.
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

Missing secrets stop the build at the start with an error that lists the
missing names. Secrets are never available to workflows run from forks.

### 2. Variables (Settings → Secrets and variables → Actions → Variables)

| Variable | Required | Meaning |
|---|---|---|
| `ANDROID_SIGNING_CERT_SHA256` | **Yes, for releases** | SHA-256 fingerprint of the signing certificate (64 hex characters; colons and case don't matter). A release fails if the APK isn't signed with exactly this certificate. A beta build only warns. This protects against a secret being replaced by a different key. |
| `ANDROID_RELEASE_PRERELEASE` | No | Leave unset (or anything but `false`) to mark releases as **prereleases**. Set it to `false` once the app is ready for general release: stable tags then become normal releases marked "Latest". Tags such as `v1.3.0-beta.1` are always prereleases. |

### 3. Repository settings

- **Settings → Actions → General → Workflow permissions:** "Read repository
  contents and packages permissions". The release job asks for write access
  itself, only where it needs it.
- **Branch protection on `master`:** require pull requests, and block force
  pushes and deletion. Releases can only be made from commits on `master`, so
  this is what protects them.
- **Tag ruleset for `v*`** (Settings → Rules → Rulesets → New tag ruleset): limit
  who can create `v*` tags and block updating and deleting them. The release job
  also checks just before publishing that the tag still points to the commit it
  built.
- The repository is public. Workflow artifacts (beta APKs) can only be
  downloaded by people signed in to GitHub. **Releases are public**: anyone can
  download a released APK.

---

## C. Signing

Android only installs an update if it is signed with **the same key** as the
installed app. Losing the key, or changing it, means everyone has to uninstall
and reinstall. So:

- Create the key **once**, keep the keystore and its passwords in the team's
  password manager / Infisical, and put a copy in the GitHub secrets.
- The workflows never create a key. If the secrets are missing they fail; they
  don't fall back to the debug key.
- Never commit the keystore. `*.jks` and `*.keystore` files are ignored by Git.

### Create the upload key (once)

On a trusted computer with a JDK installed:

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore smart-school-suite-upload.keystore -alias smartschoolsuite -keyalg RSA -keysize 4096 -validity 10000
```

`keytool` asks for a password (this is both the keystore password and the key
password for PKCS12) and the certificate details.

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

(`gh secret set` without `--body` prompts for the value, so it doesn't end up in
your shell history. On macOS use `base64 -i smart-school-suite-upload.keystore`.)

### Record the certificate fingerprint

```bash
keytool -list -v -keystore smart-school-suite-upload.keystore -alias smartschoolsuite
```

Copy the `SHA256:` line under "Certificate fingerprints" into the
`ANDROID_SIGNING_CERT_SHA256` variable. You can also take it from the first beta
build: the run summary shows "Signing certificate SHA-256".

### What happens during a build

1. The keystore is decoded into `$RUNNER_TEMP/signing/` (permissions 700/600) and
   checked with `keytool` before Gradle runs, so a bad secret fails with a clear
   message.
2. Gradle reads the path and passwords from environment variables. Passwords
   are never written to files or command lines, and GitHub masks secrets in
   logs.
3. The keystore is deleted afterwards, even if the build failed.
4. `verify-apk.sh` rejects an APK that is debuggable, signed with the Android
   debug certificate, unsigned or signed by more than one key.

If you later publish to Google Play with Play App Signing, this key becomes the
"upload key" and the existing APK users keep updating normally.

---

## D. Development workflow (beta builds)

> Beta builds run on pushes to **`master`**, by the team's choice. Pushes to
> `dev` and other branches don't build.

- Merge to `master` → "Android beta build" runs. When it finishes, open the run
  (Actions → Android beta build → the run) and download the artifact
  `smart-school-suite-android-beta-build-<run>` from the bottom of the page. It
  contains `SmartSchoolSuite-Android-Beta-<version>-build-<run>.apk`.
- To build any branch by hand: Actions → Android beta build → **Run workflow** →
  pick the branch.
- A newer push cancels a beta build still running for the same branch.
- Beta artifacts are kept for 30 days.
- The run summary lists the version, versionCode, commit, APK SHA-256 and
  certificate fingerprint.

### Versions

| | versionName | versionCode |
|---|---|---|
| Beta | `<app.json version>-beta.<run number>`, e.g. `1.0.0-beta.25` | minutes from 2025-01-01 UTC to the commit time |
| Release | the tag without `v`, e.g. `1.2.0` | same rule |

The versionCode comes from the **commit**, not from the run, so:

- newer commits always get higher codes, whether beta or release;
- rebuilding the same commit gives the same code, and a beta and a release of
  the same commit get the same code (Android allows installing a build with an
  equal code over another one with the same key);
- there's no counter to store or keep in sync.

One thing to know: if you tag an **older** commit after testers installed a
beta of a newer commit, the release has a lower versionCode and Android refuses
to install it over the beta ("downgrade"). Tag the latest `master` commit, or ask
those testers to uninstall the beta first.

To test the version logic locally: `npm run test:ci`.

---

## E. Production workflow (releases)

1. Make sure the change is merged into `master` and the beta build is green.
2. Update `"version"` in `app.json` if needed (the workflow warns when it doesn't
   match the tag, but the tag wins).
3. Tag the `master` commit and push the tag:

   ```bash
   git checkout master && git pull
   ```

   ```bash
   git tag -a v1.0.0 -m "Smart School Suite Android 1.0.0"
   ```

   ```bash
   git push origin v1.0.0
   ```

4. "Android release" runs:
   - **prepare:** the tag must be `vMAJOR.MINOR.PATCH`, optionally with `-alpha.N`,
     `-beta.N` or `-rc.N`; its commit must be on `master`; there must be no
     published release for it yet.
   - **build:** the reusable build at that exact commit. The certificate must
     match `ANDROID_SIGNING_CERT_SHA256`. Artifacts are kept for 90 days.
   - **publish:** checks the downloaded APK is byte-for-byte the verified one,
     checks the tag hasn't moved, creates a **draft** release, attaches
     `SmartSchoolSuite-Android-v1.0.0.apk`, then publishes it. Notes contain the
     version, versionCode, commit, build date, APK and certificate fingerprints,
     install instructions, plus GitHub's generated list of changes.

**Re-running:** Actions → Android release → Run workflow → enter an existing tag.
The same checks apply. If an earlier run failed after creating the draft, the
draft is reused. A **published release is never changed or overwritten**: to fix
a release, tag a new version (e.g. `v1.0.1`).

A tag that doesn't match the version pattern fails the workflow without building.

---

## F. Distribution

- **Testers (beta):** share the link to the workflow run; testers need a GitHub
  account with access to download artifacts. The artifact is a zip containing
  the APK.
- **Users (release):** share the release page or the APK's direct link,
  `https://github.com/smart-school-suite/smart_school_suite_students/releases/download/v1.0.0/SmartSchoolSuite-Android-v1.0.0.apk`.
  The latest stable release is always at `.../releases/latest`.
- **Installing:** open the APK on the phone. Android asks to allow installing
  from the browser or file manager the first time. Android 7.0 (API 24) or newer.
- **Updating:** installing a newer APK over the app keeps its data, as long as it
  is signed with the same key and has a higher (or equal) versionCode.
- To check a downloaded APK, compare its SHA-256 with the one in the release
  notes: `sha256sum SmartSchoolSuite-Android-v1.0.0.apk`.

---

## G. Troubleshooting

| Error | Cause and fix |
|---|---|
| "Signing secrets missing: Add these repository secrets: ..." | Add the named secrets (section B). Forked pull requests never get secrets. |
| "Bad keystore" or "Keystore check failed" | The secret is not the base64 of the keystore, or the password or alias is wrong. Re-create it with `base64 -w0` as in section C. |
| "Release signing is required but ANDROID_KEYSTORE_PATH is not set" | The Gradle step ran without the decoded keystore. Check the "Decode keystore" step's log. |
| "Signed with certificate ..., but ANDROID_SIGNING_CERT_SHA256 is ..." | The secrets hold a different key from the recorded one. Restore the right keystore. Only change the variable if the key change is intentional, and expect users to have to reinstall. |
| "Set the repository variable ANDROID_SIGNING_CERT_SHA256" (release) | Set the variable (section C). |
| "... is not a release tag" | Use `v1.2.0` or `v1.2.0-beta.1`. Delete the wrong tag with `git push origin :refs/tags/<tag>` (if the ruleset allows). |
| "Not on master" | The tagged commit isn't on `master`. Merge first, then tag a `master` commit. |
| "Already released" | That version is published. Tag a new version. |
| "Tag moved" | The tag was changed during the run. Check who changed it, then run again. |
| "Expo config ... expected ..." | `app.config.js` or a plugin changed the package or version. The package must stay `com.schoolsmartsuite.student`. |
| Lint, type-check or test step fails | The same commands run locally: `npx eslint .`, `npx tsc --noEmit`, `npm run test:push`, `npm run test:rich-text`, `npm run test:profile-edit`, `npm run test:ci`. |
| Gradle runs out of memory or time | Re-run the job. If it keeps happening, raise `org.gradle.jvmargs` through a config plugin (the job has a 75-minute limit). |
| Installing fails with "App not installed" / package conflict | Signed with a different key (e.g. a local debug build), or a lower versionCode than the installed build. Uninstall the installed app first. |

**Local build** (needs JDK 17 and the Android SDK, with `ANDROID_HOME` set):

```bash
APP_VERSION_NAME=1.0.0-local ANDROID_VERSION_CODE=1 npx expo prebuild --platform android --clean --no-install
```

```bash
cd android && ./gradlew assembleRelease
```

Without the signing variables, a local release build is signed with the debug
key, which `verify-apk.sh` rejects; that is expected. The generated `android/`
folder is ignored by Git.

---

## H. Future iOS support

The same layout extends to iOS without changing the Android files:

- add `.github/workflows/ios-build.yml`, a reusable workflow on `macos-*` runners
  that runs `expo prebuild --platform ios`, `pod install`, then `xcodebuild archive`
  and `-exportArchive`;
- signing from secrets such as `IOS_DIST_CERT_P12_BASE64`,
  `IOS_DIST_CERT_PASSWORD` and `IOS_PROVISIONING_PROFILE_BASE64`, imported into a
  temporary keychain that's deleted afterwards (the same pattern as the Android
  keystore);
- `CFBundleShortVersionString` from the same tag, and `CFBundleVersion` from the
  same `android-version.mjs` versionCode;
- call it from the beta and release workflows next to the Android build, and
  attach the IPA to the same release, or upload to TestFlight (which needs an
  App Store Connect API key and a paid Apple Developer account).
