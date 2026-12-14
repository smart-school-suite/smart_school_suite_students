// Expo reads app.json first and passes it here as `config`. This only lets a
// build (EAS Build, CI) override a few values with environment variables:
//
//   GOOGLE_SERVICES_JSON       path to google-services.json      (Android)
//   GOOGLE_SERVICE_INFO_PLIST  path to GoogleService-Info.plist  (iOS)
//   APS_ENVIRONMENT            "development" or "production": the APNs
//                              environment written to the iOS entitlements
//
// Without them the copies in the repository and app.json's values are used.
// See docs/PUSH_NOTIFICATIONS.md.

module.exports = ({ config }) => {
  const env = process.env;
  const plugins = (config.plugins ?? []).map((plugin) =>
    Array.isArray(plugin) && plugin[0] === "expo-notifications" && env.APS_ENVIRONMENT
      ? [plugin[0], { ...plugin[1], mode: env.APS_ENVIRONMENT }]
      : plugin,
  );
  return {
    ...config,
    ios: { ...config.ios, googleServicesFile: env.GOOGLE_SERVICE_INFO_PLIST ?? config.ios?.googleServicesFile },
    android: { ...config.android, googleServicesFile: env.GOOGLE_SERVICES_JSON ?? config.android?.googleServicesFile },
    plugins,
  };
};
