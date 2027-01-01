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

/** Which of these ids the cached list has as unread. */
export const unreadAmong = (body, ids) => {
  const wanted = new Set(ids.map(String));
  const unread = Array.isArray(body?.data?.unread) ? body.data.unread : [];
  return unread.map((n) => String(n?.id)).filter((id) => wanted.has(id));
};

/**
 * `markRead(ids)` marks notifications read: at once in the list (and its
 * count), then on the API with the others seen around the same time. The list
 * is asked for again afterwards, which also brings back any that failed.
 */
export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  const waiting = useRef([]);
  const timer = useRef(null);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    timer.current = null;
    const ids = waiting.current;
    waiting.current = [];
    if (!ids.length) return;
    await markNotificationsRead(ids).catch(() => {});
    // While more are waiting the API would still call those unread; their own turn follows.
    if (!waiting.current.length) queryClient.invalidateQueries({ queryKey: KEY, exact: true });
  }, [queryClient]);

  const markRead = useCallback(
    (ids) => {
      const unread = unreadAmong(queryClient.getQueryData(KEY), ids);
      if (!unread.length) return;
      // An answer already on its way would bring them back as unread.
      queryClient.cancelQueries({ queryKey: KEY, exact: true });
      queryClient.setQueryData(KEY, (old) => markReadInCache(old, new Set(unread)));
      waiting.current.push(...unread);
      timer.current ??= setTimeout(flush, BATCH_MS);
    },
    [queryClient, flush],
  );

  // Leaving the screen sends what is still waiting.
  useEffect(
    () => () => {
      flush();
    },
    [flush],
  );

  return markRead;
}
