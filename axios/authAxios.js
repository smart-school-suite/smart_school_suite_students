import axios from "axios";
import { API_TIMEOUT_MS, API_URL } from "../constants/api";
import { STORAGE_KEYS, secureStorage } from "../utils/securesStore";
import { isInactiveError } from "../utils/accountActivation";

const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: API_TIMEOUT_MS,
});

// Set by the AuthProvider so an expired or revoked session logs the user out
// instead of leaving every screen failing.
let unauthorizedHandler = null;
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

// Set by the AuthProvider: a student whose account activation is missing or
// has ended is signed out and shown the "account not activated" page.
let inactiveHandler = null;
export const setInactiveHandler = (handler) => {
  inactiveHandler = handler;
};

axiosInstance.interceptors.request.use(async (config) => {
  const [apiKey, authToken] = await Promise.all([
    secureStorage.getItem(STORAGE_KEYS.API_KEY),
    secureStorage.getItem(STORAGE_KEYS.AUTH_TOKEN),
  ]);

  config.headers = config.headers ?? {};
  if (apiKey) config.headers["API-KEY"] = apiKey;
  if (authToken) config.headers["Authorization"] = `Bearer ${authToken}`;
  config.headers["Accept"] = "application/json";
  // Uploads (FormData) keep the multipart type axios gives them, with its boundary.
  const isUpload = typeof FormData !== "undefined" && config.data instanceof FormData;
  if (!isUpload && !config.headers["Content-Type"]) {
    config.headers["Content-Type"] = "application/json";
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error?.response?.status === 401 &&
      typeof unauthorizedHandler === "function"
    ) {
      try {
        unauthorizedHandler();
      } catch (handlerError) {
        console.warn("Unauthorized handler failed", handlerError);
      }
    }
    if (isInactiveError(error) && typeof inactiveHandler === "function") {
      try {
        inactiveHandler(error);
      } catch (handlerError) {
        console.warn("Inactive account handler failed", handlerError);
      }
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
