// The only file that talks to @react-native-firebase/messaging (modular API).
// Everything else uses these wrappers, so the web build and Expo Go (which
// has no Firebase native code) can use the stub in firebase.js instead.

import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

let messagingModule = null;
let instance = null;

// Expo Go has no React Native Firebase native modules: requiring them there
// throws. A development build (expo-dev-client) or a release build has them.
const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

function messaging() {
  if (inExpoGo) return null;
  if (!instance) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      messagingModule = require("@react-native-firebase/messaging");
      instance = messagingModule.getMessaging();
    } catch (error) {
      if (__DEV__) console.warn("[push] React Native Firebase is not available in this build", error);
      instance = null;
    }
  }
  return instance;
}

/** Whether FCM can be used in this build. */
export const isFirebaseAvailable = () => messaging() !== null;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The FCM registration token. On iOS the token needs the APNs token first;
 * right after the app registers for remote notifications it can be missing
 * for a moment, so this waits for it briefly.
 */
export async function getFcmToken() {
  const m = messaging();
  if (!m) return null;
  const { getToken, getAPNSToken, isDeviceRegisteredForRemoteMessages, registerDeviceForRemoteMessages } = messagingModule;
  if (Platform.OS === "ios") {
    if (!isDeviceRegisteredForRemoteMessages(m)) await registerDeviceForRemoteMessages(m);
    for (let i = 0; i < 10 && !(await getAPNSToken(m)); i += 1) await sleep(500);
  }
  return getToken(m);
}

/** Drops the current token; the next getFcmToken() returns a new one. */
export async function deleteFcmToken() {
  const m = messaging();
  if (m) await messagingModule.deleteToken(m);
}

export function onFcmTokenRefresh(listener) {
  const m = messaging();
  return m ? messagingModule.onTokenRefresh(m, listener) : () => {};
}

/** Messages received while the app is in the foreground. */
export function onFcmForegroundMessage(listener) {
  const m = messaging();
  return m ? messagingModule.onMessage(m, listener) : () => {};
}

/** A notification shown by the system was tapped while the app was in the background. */
export function onFcmNotificationOpened(listener) {
  const m = messaging();
  return m ? messagingModule.onNotificationOpenedApp(m, listener) : () => {};
}

/** The notification shown by the system that launched the app from quit, if any. */
export async function getFcmInitialNotification() {
  const m = messaging();
  return m ? messagingModule.getInitialNotification(m) : null;
}

/**
 * Messages received while the app is in the background or quit. Must be set
 * at start-up, outside React (index.js).
 */
export function setFcmBackgroundHandler(handler) {
  const m = messaging();
  if (m) messagingModule.setBackgroundMessageHandler(m, handler);
}
