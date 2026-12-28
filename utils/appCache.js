import { t } from "../i18n/t";
// "Clear cache" in settings: the data the app has loaded from the school
// (timetables, courses, results, fees, notifications...) and keeps in
// memory. Clearing it keeps the student signed in and keeps their settings
// (dark mode, push), which are stored apart from it.

/** Rough size of the loaded data in bytes (its JSON length). */
export function cachedDataSize(queryClient) {
  let bytes = 0;
  for (const query of queryClient.getQueryCache().getAll()) {
    const data = query.state.data;
    if (data === undefined) continue;
    try {
      bytes += JSON.stringify(data)?.length ?? 0;
    } catch {
      // Not plain data; leave it out of the estimate.
    }
  }
  return bytes;
}

/** 0 -> "Empty", 812 -> "812 B", 245760 -> "240 KB", 3.4e6 -> "3.2 MB". */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return t("Empty");
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Drops everything loaded, then loads again what is on screen now, so no
 * page is left empty. Returns the bytes freed (the estimate before clearing).
 */
export async function clearCachedData(queryClient) {
  const before = cachedDataSize(queryClient);
  await queryClient.cancelQueries();
  queryClient.removeQueries({ type: "inactive" });
  // Active queries are reset to no data and fetched again.
  await queryClient.resetQueries({ type: "active" }).catch(() => {});
  return before;
}
