// The device's FCM token, kept locally, and the one place that hands it to
// the school's server. The adapter that calls the API is set once at
// start-up (components/PushNotificationsBridge.jsx, with deviceApi.js);
// without one the token is only kept locally.

import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

const KEYS = {
  token: "push.fcmToken",
  deviceId: "push.deviceId",
  synced: "push.syncedRegistration",
};

let adapter = null;

/**
 * @typedef {Object} DeviceRegistration  What the server will store per device.
 * @property {string} token         FCM registration token.
 * @property {"fcm"} provider
 * @property {"android"|"ios"} platform
 * @property {string} device_id     Random id for this installation, stable until reinstall.
 * @property {string|null} device_name
 * @property {string|null} device_model
 * @property {string|null} os_version
 * @property {string|null} app_version
 * @property {string|null} app_build
 */

/**
 * Sets how the token reaches the server: { register(registration),
 * unregister(registration) }, each returning a promise. Pass null to stop.
 */
export function setPushTokenSyncAdapter(next) {
  adapter = next && typeof next.register === "function" ? next : null;
}

export const hasPushTokenSyncAdapter = () => adapter !== null;

// A random id per installation, so the server can tell this device's token
// apart from the student's other devices and replace it when it changes.
async function getDeviceId() {
  let id = await AsyncStorage.getItem(KEYS.deviceId);
  if (!id) {
    const rand = () => Math.random().toString(16).slice(2, 10);
    id = `${Platform.OS}-${Date.now().toString(16)}-${rand()}${rand()}`;
    await AsyncStorage.setItem(KEYS.deviceId, id);
  }
  return id;
}

/** The registration the server will receive for a token. */
export async function buildDeviceRegistration(token) {
  return {
    token,
    provider: "fcm",
    platform: Platform.OS,
    device_id: await getDeviceId(),
    device_name: Device.deviceName ?? null,
    device_model: Device.modelName ?? null,
    os_version: Device.osVersion ?? null,
    app_version: Constants.expoConfig?.version ?? null,
    app_build: Constants.nativeBuildVersion ?? null,
  };
}

export const getStoredToken = () => AsyncStorage.getItem(KEYS.token);

export async function storeToken(token) {
  if (token) await AsyncStorage.setItem(KEYS.token, token);
  else await AsyncStorage.removeItem(KEYS.token);
}

// The server may drop a device (FCM called the token invalid, a run of
// failures, a database restore…) without the app knowing, so a token is
// sent again at least this often; the server only refreshes its row then.
export const RESYNC_AFTER_MS = 24 * 60 * 60 * 1000;

let owner = null;

/**
 * Who is signed in (the student's id), so a token sent for one student is
 * sent again when another signs in on the same phone. Set by the bridge.
 */
export function setPushTokenOwner(next) {
  owner = next === null || next === undefined ? null : String(next);
}

/** When the token last reached the server, or null. */
export async function getLastSync() {
  try {
    const last = JSON.parse((await AsyncStorage.getItem(KEYS.synced)) ?? "null");
    return last?.at ? { at: last.at, owner: last.owner ?? null } : null;
  } catch {
    return null;
  }
}

/**
 * Sends the token to the server when it is new, refreshed, for another
 * student or app version, or was last sent more than RESYNC_AFTER_MS ago
 * (`force` sends it anyway). Without an adapter it only keeps the token
 * locally. Answers whether the server has it; a failure is retried at the
 * next start-up, return to the app or token refresh.
 *
 * @returns {Promise<{ ok: boolean, sent: boolean, error?: unknown }>}
 */
export async function syncToken(token, { force = false, now = Date.now() } = {}) {
  if (!token || !adapter) return { ok: false, sent: false };
  try {
    const registration = await buildDeviceRegistration(token);
    const last = JSON.parse((await AsyncStorage.getItem(KEYS.synced)) ?? "null");
    const fingerprint = JSON.stringify([registration.token, registration.app_version, registration.app_build, owner]);
    const fresh = last?.fingerprint === fingerprint && typeof last.at === "number" && now - last.at < RESYNC_AFTER_MS;
    if (fresh && !force) return { ok: true, sent: false };
    await adapter.register(registration);
    await AsyncStorage.setItem(KEYS.synced, JSON.stringify({ fingerprint, registration, owner, at: now }));
    return { ok: true, sent: true };
  } catch (error) {
    if (__DEV__) console.warn("[push] could not send the FCM token to the server", error);
    return { ok: false, sent: false, error };
  }
}

/** On sign-out: tells the server to stop sending to this device, then forgets it. */
export async function unsyncToken() {
  const last = await AsyncStorage.getItem(KEYS.synced).catch(() => null);
  await AsyncStorage.removeItem(KEYS.synced).catch(() => {});
  const registration = last ? JSON.parse(last)?.registration : null;
  if (!registration || !adapter?.unregister) return;
  try {
    await adapter.unregister(registration);
  } catch (error) {
    if (__DEV__) console.warn("[push] could not remove the FCM token from the server", error);
  }
}
