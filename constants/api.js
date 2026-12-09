// Base URL of the Smart School Suite API.
// Set EXPO_PUBLIC_API_URL (e.g. in a .env file) to point the app at another server
// without editing code. The fallback keeps the previous development address.
const DEFAULT_API_URL = "http://172.20.10.4:8000/api/v1/";

const withTrailingSlash = (url) => (url.endsWith("/") ? url : `${url}/`);

export const API_BASE_URL = withTrailingSlash(
  (process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL).trim()
);

export const API_TIMEOUT_MS = 20000;
