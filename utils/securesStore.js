import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export const STORAGE_KEYS = {
  LOGIN_OTP_TOKEN_HEADER: "LOGIN-OTP-TOKEN-HEADER",
  AUTH_TOKEN: "AUTH-TOKEN",
  API_KEY: "API-KEY",
  PASSWORD_OTP_TOKEN_HEADER: "PASSWORD-OTP-TOKEN-HEADER",
  PASSWORD_RESET_TOKEN: "PASSWORD-RESET-TOKEN",
};

// expo-secure-store has no web implementation; the web build uses
// localStorage so the app can still be run in a browser during development.
const store =
  Platform.OS === "web"
    ? {
        setItemAsync: async (key, value) => globalThis.localStorage?.setItem(key, value),
        getItemAsync: async (key) => globalThis.localStorage?.getItem(key) ?? null,
        deleteItemAsync: async (key) => globalThis.localStorage?.removeItem(key),
      }
    : SecureStore;

// SecureStore throws on non-string values and can fail on some devices
// (for example a locked keychain). These wrappers never throw: reads return
// null and writes report success with a boolean.
export const secureStorage = {
  async setItem(key, value) {
    if (value === null || value === undefined) {
      await this.removeItem(key);
      return false;
    }
    try {
      await store.setItemAsync(key, String(value));
      return true;
    } catch (error) {
      console.warn(`secureStorage.setItem(${key}) failed`, error);
      return false;
    }
  },
  async getItem(key) {
    try {
      return await store.getItemAsync(key);
    } catch (error) {
      console.warn(`secureStorage.getItem(${key}) failed`, error);
      return null;
    }
  },
  async removeItem(key) {
    try {
      await store.deleteItemAsync(key);
    } catch (error) {
      console.warn(`secureStorage.removeItem(${key}) failed`, error);
    }
  },
  async clearAuth() {
    await Promise.all(Object.values(STORAGE_KEYS).map((key) => this.removeItem(key)));
  },
};
