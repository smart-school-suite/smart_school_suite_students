import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { markNotificationsRead } from "../../../services/notification";

const KEY = ["notifications"];
// Ids seen within this long go to the API in one request.
const BATCH_MS = 800;

/** Moves the given ids from unread to read in the cached list. */
export const markReadInCache = (old, ids, readAt = new Date().toISOString()) => {
  if (!old?.data || !ids.size) return old;
  const unread = Array.isArray(old.data.unread) ? old.data.unread : [];
  const read = Array.isArray(old.data.read) ? old.data.read : [];
  const now = unread.filter((n) => ids.has(String(n?.id)));
  if (!now.length) return old;
  return {
    ...old,
    data: {
      ...old.data,
      unread: unread.filter((n) => !ids.has(String(n?.id))),
      read: [...now.map((n) => ({ ...n, read_at: readAt })), ...read],
    },
  };
};

/**
 * `markRead(id)` marks a notification read: at once in the list (and the
 * bell's count), then on the API with the others seen around the same time.
 * A failed request brings the list back from the API.
 */
export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  const pending = useRef(new Set());
  const sent = useRef(new Set());
  const timer = useRef(null);

  const flush = useCallback(() => {
    timer.current = null;
    const ids = [...pending.current];
    pending.current = new Set();
    if (!ids.length) return;
    markNotificationsRead(ids).catch(() => {
      ids.forEach((id) => sent.current.delete(id));
      queryClient.invalidateQueries({ queryKey: KEY });
    });
  }, [queryClient]);

  const markRead = useCallback(
    (id) => {
      const key = String(id ?? "");
      if (!key || sent.current.has(key)) return;
      sent.current.add(key);
      pending.current.add(key);
      queryClient.setQueryData(KEY, (old) => markReadInCache(old, new Set([key])));
      if (!timer.current) timer.current = setTimeout(flush, BATCH_MS);
    },
    [queryClient, flush],
  );

  // Leaving the screen sends what is still waiting.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      flush();
    },
    [flush],
  );

  return markRead;
}
