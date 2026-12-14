// Remembers which notifications were already shown, so one that arrives over
// two channels (FCM and Ably) or twice over one is only shown once.
//
// The memory is kept in storage as well as in memory: an FCM message handled
// while the app was in the background must still count when the app comes
// back and the same notification arrives over Ably.

import { CONTENT_KEY_PREFIX } from "./payload";

const HOUR = 60 * 60 * 1000;

/**
 * @param {Object} options
 * @param {{ getItem(k): Promise<string|null>, setItem(k, v): Promise<void> }} [options.storage]
 * @param {string} [options.storageKey]
 * @param {number} [options.ttlMs]         How long an id-based key is remembered.
 * @param {number} [options.contentTtlMs]  How long a text-based key is remembered: two
 *   notifications with the same text minutes apart are different notifications.
 * @param {number} [options.max]           Most keys kept.
 * @param {() => number} [options.now]
 */
export function createDeduper({
  storage = null,
  storageKey = "push.seenNotifications",
  ttlMs = 48 * HOUR,
  contentTtlMs = 2 * 60 * 1000,
  max = 300,
  now = () => Date.now(),
} = {}) {
  /** key -> time first seen */
  let seen = new Map();
  let loading = null;

  const ttlFor = (key) => (key.startsWith(CONTENT_KEY_PREFIX) ? contentTtlMs : ttlMs);

  const prune = () => {
    const t = now();
    for (const [key, at] of seen) if (t - at > ttlFor(key)) seen.delete(key);
    if (seen.size > max) seen = new Map([...seen.entries()].sort((a, b) => b[1] - a[1]).slice(0, max));
  };

  const load = () => {
    if (!storage) return Promise.resolve();
    if (!loading) {
      loading = storage
        .getItem(storageKey)
        .then((raw) => {
          const saved = raw ? JSON.parse(raw) : [];
          // Keys claimed before the load finished win over the saved times.
          for (const [key, at] of Array.isArray(saved) ? saved : []) {
            if (typeof key === "string" && typeof at === "number" && !seen.has(key)) seen.set(key, at);
          }
          prune();
        })
        .catch(() => {});
    }
    return loading;
  };

  const save = () => {
    if (!storage) return Promise.resolve();
    return storage.setItem(storageKey, JSON.stringify([...seen.entries()])).catch(() => {});
  };

  return {
    /**
     * True the first time a key is claimed (show it); false when it was seen
     * within its time to live (a duplicate: refresh data, show nothing).
     */
    async claim(key) {
      if (!key) return true;
      await load();
      prune();
      if (seen.has(key)) return false;
      seen.set(key, now());
      prune();
      await save();
      return true;
    },
    /** Whether a key was seen, without claiming it. */
    async has(key) {
      await load();
      prune();
      return seen.has(key);
    },
    /** Forget everything (sign-out: the next student starts clean). */
    async clear() {
      seen = new Map();
      loading = Promise.resolve();
      await save();
    },
    /** For tests: re-read storage as a new process would. */
    _reload() {
      seen = new Map();
      loading = null;
    },
  };
}
