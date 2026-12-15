// Expo reads app.json first and passes it here as `config`. This only lets a
// build (EAS Build, CI) override a few values with environment variables:
//
//   GOOGLE_SERVICES_JSON       path to google-services.json      (Android)
//   GOOGLE_SERVICE_INFO_PLIST  path to GoogleService-Info.plist  (iOS)
//   APS_ENVIRONMENT            "development" or "production": the APNs
//                              environment written to the iOS entitlements
//   APP_VERSION_NAME           the version shown to users (e.g. 1.2.0); CI
//                              sets it from the release tag
//   ANDROID_VERSION_CODE       Android versionCode (positive integer); CI sets
//                              it, see docs/ANDROID_CICD.md
//
// Without them the copies in the repository and app.json's values are used.
// See docs/PUSH_NOTIFICATIONS.md.

/** A versionCode from the environment, or undefined. Throws on a bad value so a build never ships a wrong one. */
function versionCodeFrom(value) {
  if (value === undefined || value === "") return undefined;
  const code = Number(value);
  if (!Number.isInteger(code) || code < 1 || code > 2100000000) {
    throw new Error(`ANDROID_VERSION_CODE must be an integer from 1 to 2100000000, got "${value}".`);
  }
  return code;
}

module.exports = ({ config }) => {
  const env = process.env;
  const versionCode = versionCodeFrom(env.ANDROID_VERSION_CODE);
  const plugins = (config.plugins ?? []).map((plugin) =>
    Array.isArray(plugin) && plugin[0] === "expo-notifications" && env.APS_ENVIRONMENT
      ? [plugin[0], { ...plugin[1], mode: env.APS_ENVIRONMENT }]
      : plugin,
  );
  return {
    ...config,
    version: env.APP_VERSION_NAME || config.version,
    ios: { ...config.ios, googleServicesFile: env.GOOGLE_SERVICE_INFO_PLIST ?? config.ios?.googleServicesFile },
    android: {
      ...config.android,
      googleServicesFile: env.GOOGLE_SERVICES_JSON ?? config.android?.googleServicesFile,
      ...(versionCode ? { versionCode } : null),
    },
    plugins,
  };
};
