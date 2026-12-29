// The app's push notification service: permission, the FCM token, incoming
// notifications from any source (shown once), and taps.
//
//   registerForPushNotifications()   ask permission, get and keep the token
//   startPushNotifications({...})    listen for messages and taps (once, in React)
//   receiveRealtimeNotification(p)   hand in a notification that arrived over Ably
//   unregisterPushNotifications()    on sign-out
//   getPushState() / subscribePushState(fn)
//
// React code uses it through components/PushNotificationsBridge.jsx.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createDeduper } from "./dedupe";
import {
  deleteFcmToken,
  getFcmInitialNotification,
  getFcmToken,
  isFirebaseAvailable,
  onFcmForegroundMessage,
  onFcmNotificationOpened,
  onFcmTokenRefresh,
} from "./firebase";
import {
  configureForegroundPresentation,
  ensureAndroidChannel,
  getPermission,
  onNotificationTapped,
  presentLocalNotification,
  requestPermission,
  takeLaunchNotificationTap,
  tappedNotificationData,
} from "./localNotifications";
import { fromRealtimePayload, fromRemoteMessage, fromTappedData } from "./payload";
import { getStoredToken, storeToken, syncToken, unsyncToken } from "./tokenSync";

/** Shared by the foreground service and the background handler. */
export const notificationDeduper = createDeduper({ storage: AsyncStorage });

const log = (...args) => {
  if (__DEV__) console.log("[push]", ...args);
};

// ---------------------------------------------------------------------------
// State: { available, permission, token, registered, problem }
//
// `registered`: the school's server has this phone's token (true), the last
// attempt failed (false), or not known yet (null). `problem`: why this phone
// cannot get push, for Settings > Notifications ("no-firebase": a build
// without Firebase, e.g. Expo Go; "no-token": FCM gave no token, usually no
// Google Play services or no internet; "not-registered": the server did not
// take the token), or null.

let state = {
  available: isFirebaseAvailable(),
  permission: "unknown",
  token: null,
  registered: null,
  problem: isFirebaseAvailable() ? null : "no-firebase",
};
const stateListeners = new Set();

const setState = (patch) => {
  state = { ...state, ...patch };
  stateListeners.forEach((fn) => fn(state));
};

export const getPushState = () => state;

export function subscribePushState(listener) {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

// ---------------------------------------------------------------------------
// Permission and token

async function adoptToken(token, why, { force = false } = {}) {
  if (!token) {
    setState({ problem: "no-token" });
    return;
  }
  const previous = await getStoredToken();
  await storeToken(token);
  setState({ token });
  if (token !== previous) log(`FCM token ${why}:`, token);
  const result = await syncToken(token, { force });
  // Without an adapter (signed out) the server is simply not asked yet.
  if (result.ok || result.error) {
    setState({ registered: result.ok, problem: result.ok ? null : "not-registered" });
  }
  if (result.sent) log("FCM token sent to the server");
}

/**
 * Asks for notification permission (unless `prompt` is false), then gets the
 * FCM token, keeps it, and sends it to the server once an adapter is set.
 * The token is fetched even without permission: it identifies the device,
 * and the server can start sending as soon as the student allows them.
 */
export async function registerForPushNotifications({ prompt = true, force = false } = {}) {
  let permission = "unavailable";
  try {
    permission = (prompt ? await requestPermission() : await getPermission()).status;
  } catch (error) {
    log("permission check failed", error);
  }
  setState({ permission });
  if (!state.available) return { permission, token: null };
  try {
    await adoptToken(await getFcmToken(), "ready", { force });
  } catch (error) {
    // Usually no network or Google Play services, or (iOS) no APNs token
    // yet, e.g. on a simulator without push support. The refresh listener,
    // the next return to the app and the next start-up try again.
    log("could not get the FCM token", error);
    setState({ problem: "no-token" });
  }
  return { permission, token: state.token };
}

/**
 * When the app comes back to the foreground: re-reads the permission (the
 * student may have changed it in the phone's settings) and makes sure the
 * server still has the token, without asking anything. Cheap when nothing
 * changed: the token is cached by Firebase and only re-sent once a day.
 */
export const refreshPushRegistration = () => registerForPushNotifications({ prompt: false });

/**
 * Tells the server to stop pushing to this device. Call it on sign-out
 * before the session is ended: the request needs the student's token.
 */
export async function forgetDeviceOnServer() {
  await unsyncToken();
}

/**
 * On sign-out: tells the server to stop sending to this device, deletes the
 * token so the next student gets a fresh one, and forgets which
 * notifications were shown. Call forgetDeviceOnServer() first, while the
 * session is still valid; here it is a no-op if that already ran.
 */
export async function unregisterPushNotifications() {
  await unsyncToken();
  try {
    await deleteFcmToken();
  } catch (error) {
    log("could not delete the FCM token", error);
  }
  await storeToken(null);
  await notificationDeduper.clear();
  setState({ token: null, registered: null, problem: state.available ? null : "no-firebase" });
}

// ---------------------------------------------------------------------------
// Incoming notifications

const receivedListeners = new Set();
const openedListeners = new Set();

/**
 * One path for every incoming notification: the first copy of a notification
 * is shown (when it has text) and reported; later copies, from FCM or Ably,
 * are only reported as duplicates so data can still be refreshed.
 * Returns true when this was the first copy.
 */
export async function handleIncomingNotification(n, { present = true } = {}) {
  // Nothing to show (a silent data message): refresh data only, and leave
  // the key unclaimed so a visible copy that follows is still shown.
  if (!n.displayable) {
    receivedListeners.forEach((fn) => fn(n, { duplicate: false }));
    return false;
  }
  const first = await notificationDeduper.claim(n.key);
  receivedListeners.forEach((fn) => fn(n, { duplicate: !first }));
  if (first && present) {
    try {
      await presentLocalNotification(n);
    } catch (error) {
      log("could not show the notification", error);
    }
  }
  if (!first) log(`duplicate ${n.source} notification dropped:`, n.key);
  return first;
}

/** FCM message received while the app is in the foreground. */
export const receiveRemoteMessage = (message) => handleIncomingNotification(fromRemoteMessage(message, "fcm"));

/**
 * A Laravel broadcast notification received over Ably (the student's private
 * channel App.Models.Student.{id}). Ably is not set up in this app yet; when
 * it is, its listener should call this instead of showing anything itself.
 */
export const receiveRealtimeNotification = (payload) => handleIncomingNotification(fromRealtimePayload(payload));

// ---------------------------------------------------------------------------
// Taps

// The same tap can be reported twice (on iOS both Firebase and
// expo-notifications see it, and a cold start is reported by both launch
// APIs), so a key opened in the last few seconds is not opened again.
const recentlyOpened = new Map();
const OPEN_WINDOW_MS = 5000;

function openNotification(n) {
  const now = Date.now();
  for (const [key, at] of recentlyOpened) if (now - at > OPEN_WINDOW_MS) recentlyOpened.delete(key);
  if (recentlyOpened.has(n.key)) return;
  recentlyOpened.set(n.key, now);
  // A tapped notification counts as shown, so a copy arriving later over
  // Ably does not pop up again.
  notificationDeduper.claim(n.key).catch(() => {});
  log("opened", n.key, "->", n.route);
  openedListeners.forEach((fn) => fn(n));
}

const openFromResponse = (response) => {
  const { data, title, body, messageId } = tappedNotificationData(response);
  openNotification(fromTappedData(data, { title, body, messageId }));
};

/**
 * Starts listening for notifications and taps. `onReceive(n, { duplicate })`
 * runs for every incoming notification while the app is open; `onOpen(n)`
 * once per tap, including the tap that launched the app. Returns a function
 * that stops everything.
 */
export function startPushNotifications({ onReceive, onOpen } = {}) {
  if (onReceive) receivedListeners.add(onReceive);
  if (onOpen) openedListeners.add(onOpen);
  configureForegroundPresentation();
  ensureAndroidChannel().catch(() => {});

  const stops = [
    onFcmForegroundMessage((message) => receiveRemoteMessage(message).catch(() => {})),
    onFcmTokenRefresh((token) => adoptToken(token, "refreshed").catch(() => {})),
    onFcmNotificationOpened((message) => message && openNotification(fromRemoteMessage(message, "fcm"))),
    onNotificationTapped(openFromResponse),
  ];

  // The tap that launched the app from quit: a notification FCM showed, or
  // one the app showed itself.
  getFcmInitialNotification()
    .then((message) => message && openNotification(fromRemoteMessage(message, "fcm")))
    .catch(() => {});
  takeLaunchNotificationTap()
    .then((response) => response && openFromResponse(response))
    .catch(() => {});

  return () => {
    stops.forEach((stop) => stop());
    if (onReceive) receivedListeners.delete(onReceive);
    if (onOpen) openedListeners.delete(onOpen);
  };
}
