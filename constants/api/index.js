import { API_BASE_URL, API_ENV, API_ENV_META } from "./apiRoute";

export { API_ENV, API_ENV_LABEL, API_ENV_META, API_BASE_URL } from "./apiRoute";

// Like the desktop app, the mobile app talks to production unless told otherwise.
//   EXPO_PUBLIC_API_ENV=stage|dev     use another environment from apiRoute.js
//   EXPO_PUBLIC_API_URL=http://...    use any server (e.g. your laptop's IP, since
//                                     127.0.0.1 on a phone is the phone itself)
// Set them in a .env.local file or on the command line; Expo bakes
// EXPO_PUBLIC_* values into the app at build time.
const APP_API_ENV = API_ENV.PROD;

const withTrailingSlash = (url) => (url.endsWith("/") ? url : `${url}/`);

const resolveApiEnv = () => {
  const requested = (process.env.EXPO_PUBLIC_API_ENV || "").trim().toLowerCase();
  return Object.values(API_ENV).includes(requested) ? requested : APP_API_ENV;
};

export const ACTIVE_API_ENV = resolveApiEnv();

const overrideUrl = (process.env.EXPO_PUBLIC_API_URL || "").trim();

export const API_URL = withTrailingSlash(
  overrideUrl || API_ENV_META[ACTIVE_API_ENV]?.baseUrl || API_BASE_URL.PROD
);

export const API_TIMEOUT_MS = 20000;

// Uploaded files (avatars, logos...) are served from the CDN by their object
// key, like in the desktop app. EXPO_PUBLIC_ASSET_CDN_URL overrides it.
export const ASSET_CDN_URL = (
  (process.env.EXPO_PUBLIC_ASSET_CDN_URL || "").trim() || "https://cdn.smartschoolsuite.com"
).replace(/\/+$/, "");
