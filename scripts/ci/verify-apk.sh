#!/usr/bin/env bash
# Checks a built APK before it is distributed:
#   - the file exists and is not empty
#   - package name, versionName and versionCode are the expected ones
#   - the signature verifies (APK Signature Scheme v2+)
#   - it is not signed with an Android debug key
#   - the signing certificate's SHA-256 matches EXPECTED_CERT_SHA256, when set
#     (required with REQUIRE_CERT_MATCH=true)
#
# Usage: verify-apk.sh <apk> <package> <versionName> <versionCode>
# Env:   BUILD_TOOLS_DIR (default: newest under $ANDROID_HOME/build-tools)
#        EXPECTED_CERT_SHA256 (hex, colons/spaces/case ignored)
#        REQUIRE_CERT_MATCH=true|false
# Writes apk_size, apk_sha256 and cert_sha256 to $GITHUB_OUTPUT when set.
set -euo pipefail

apk="${1:?apk path}"; want_package="${2:?package}"; want_name="${3:?versionName}"; want_code="${4:?versionCode}"
fail() { echo "::error title=APK verification failed::$*"; exit 1; }

[[ -f "$apk" ]] || fail "No APK at $apk."
size=$(stat -c %s "$apk")
(( size > 1000000 )) || fail "$apk is only $size bytes; the build did not produce a real APK."

tools="${BUILD_TOOLS_DIR:-}"
if [[ -z "$tools" ]]; then
  sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
  [[ -n "$sdk" ]] || fail "ANDROID_HOME is not set, so apksigner and aapt2 cannot be found."
  tools=$(find "$sdk/build-tools" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | sort -V | tail -1)
fi
[[ -x "$tools/apksigner" && -x "$tools/aapt2" ]] || fail "apksigner/aapt2 not found in ${tools:-<none>}."

badging=$("$tools/aapt2" dump badging "$apk") || fail "aapt2 could not read $apk."
pkg_line=$(grep -m1 "^package:" <<<"$badging")
got_package=$(sed -n "s/.* name='\([^']*\)'.*/\1/p" <<<"$pkg_line")
got_code=$(sed -n "s/.* versionCode='\([^']*\)'.*/\1/p" <<<"$pkg_line")
got_name=$(sed -n "s/.* versionName='\([^']*\)'.*/\1/p" <<<"$pkg_line")
[[ "$got_package" == "$want_package" ]] || fail "Package is '$got_package', expected '$want_package'."
[[ "$got_code" == "$want_code" ]] || fail "versionCode is '$got_code', expected '$want_code'."
[[ "$got_name" == "$want_name" ]] || fail "versionName is '$got_name', expected '$want_name'."
grep -q "application-debuggable" <<<"$badging" && fail "The APK is debuggable: this is a debug build, not a release build."

certs=$("$tools/apksigner" verify --verbose --print-certs "$apk") || fail "apksigner could not verify the signature of $apk."
grep -Eq "Verified using v2 scheme \(APK Signature Scheme v2\): true|Verified using v3 scheme \(APK Signature Scheme v3\): true" <<<"$certs" \
  || fail "The APK is not signed with APK Signature Scheme v2 or v3."
# apksigner prints either "Number of signers: N" with "V2 Signer: certificate ..."
# lines (newer build-tools) or "Signer #N certificate ..." lines (older ones).
signers=$(sed -n 's/^Number of signers: //p' <<<"$certs" | head -1)
[[ -n "$signers" ]] || signers=$(grep -c "^Signer #[0-9]* certificate DN:" <<<"$certs" || true)
[[ "$signers" == "1" ]] || fail "Expected exactly one signer, found ${signers:-0}."
cert_line='^(Signer #1 |V[0-9.]+ Signer: |Signer: )certificate'
dns=$(grep -E "${cert_line} DN: " <<<"$certs" | sed -E 's/^.*certificate DN: //' | sort -u)
[[ -n "$dns" ]] || fail "Could not read the signing certificate."
grep -qi "CN=Android Debug" <<<"$dns" && fail "The APK is signed with an Android debug key. Check the ANDROID_KEYSTORE_* secrets."
certs_sha=$(grep -E "${cert_line} SHA-256 digest: " <<<"$certs" | sed -E 's/^.*SHA-256 digest: //' | tr -d ' :' | tr 'A-F' 'a-f' | sort -u)
[[ -n "$certs_sha" ]] || fail "Could not read the signing certificate digest."
[[ "$(wc -l <<<"$certs_sha")" == "1" ]] || fail "The signature schemes name different certificates: $(tr '\n' ' ' <<<"$certs_sha")"
cert=$certs_sha

want_cert=$(tr -d ' :' <<<"${EXPECTED_CERT_SHA256:-}" | tr 'A-F' 'a-f')
if [[ -n "$want_cert" ]]; then
  [[ "$cert" == "$want_cert" ]] || fail "Signed with certificate $cert, but ANDROID_SIGNING_CERT_SHA256 is $want_cert. The wrong keystore was used."
  match="matches ANDROID_SIGNING_CERT_SHA256"
elif [[ "${REQUIRE_CERT_MATCH:-false}" == "true" ]]; then
  fail "Set the repository variable ANDROID_SIGNING_CERT_SHA256 (see docs/ANDROID_CICD.md) so releases can be checked against the permanent key."
else
  echo "::warning title=Signing certificate not pinned::Set the repository variable ANDROID_SIGNING_CERT_SHA256 so builds are checked against the permanent key."
  match="not checked (ANDROID_SIGNING_CERT_SHA256 not set)"
fi

apk_sha=$(sha256sum "$apk" | cut -d' ' -f1)
echo "APK OK: $apk"
echo "  package      $got_package"
echo "  versionName  $got_name"
echo "  versionCode  $got_code"
echo "  size         $size bytes"
echo "  sha256       $apk_sha"
echo "  signer       $dns"
echo "  cert sha256  $cert ($match)"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  { echo "apk_size=$size"; echo "apk_sha256=$apk_sha"; echo "cert_sha256=$cert"; } >> "$GITHUB_OUTPUT"
fi
