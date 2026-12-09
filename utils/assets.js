import { ASSET_CDN_URL } from "../constants/api";

const ABSOLUTE_URL = /^(https?:|data:|blob:|file:)/i;

/** Public URL of an uploaded file from its storage object key (same rules as the desktop app). */
export function assetUrl(objectKey) {
  if (!objectKey || typeof objectKey !== "string") return null;
  const trimmed = objectKey.trim();
  if (ABSOLUTE_URL.test(trimmed)) return trimmed;
  const key = trimmed.replace(/\\\//g, "/").replace(/\\/g, "/").replace(/^\/+/, "");
  if (!key) return null;
  return `${ASSET_CDN_URL}/${key.split("/").map(encodeURIComponent).join("/")}`;
}
