// App entry. The FCM background handler has to be registered before the app
// registers its root component (Android runs it headless when a message
// arrives while the app is quit), so it is set up first and Expo Router is
// started after it. `require` keeps that order: imports would be hoisted.
import { registerBackgroundMessageHandler } from "./services/push/background";

registerBackgroundMessageHandler();

// eslint-disable-next-line @typescript-eslint/no-require-imports
require("expo-router/entry");
