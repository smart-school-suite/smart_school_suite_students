// The device's FCM token, kept locally, and the one place that will hand it
// to the school's server once the API has device registration endpoints.
//
// There is no server side yet, so no adapter is set and nothing is sent. To
// connect it later, call setPushTokenSyncAdapter() once at start-up with an
// object that calls the API. For example, with whatever routes the API ends
// up with (these do not exist yet; see docs/PUSH_NOTIFICATIONS.md):
//
//   setPushTokenSyncAdapter({
//     register: (registration) => authAxios.post("student/devices", registration),
//     unregister: (registration) => authAxios.delete(`student/devices/${registration.device_id}`),
//   });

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

/**
 * Sends the token to the server if it has changed since the last time it was
 * sent. Without an adapter it only keeps the token locally. Errors are kept
 * quiet: the next start-up or token refresh tries again.
 */
export async function syncToken(token) {
  if (!token || !adapter) return false;
  try {
    const registration = await buildDeviceRegistration(token);
    const last = await AsyncStorage.getItem(KEYS.synced);
    const fingerprint = JSON.stringify([registration.token, registration.app_version, registration.app_build]);
    if (last && JSON.parse(last)?.fingerprint === fingerprint) return true;
    await adapter.register(registration);
    await AsyncStorage.setItem(KEYS.synced, JSON.stringify({ fingerprint, registration }));
    return true;
  } catch (error) {
    if (__DEV__) console.warn("[push] could not send the FCM token to the server", error);
    return false;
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
