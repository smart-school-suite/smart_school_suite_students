import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef } from "react";

/**
 * Opens one item of a screen's list when the link that opened the screen
 * names it, e.g. /setting/finances/Transaction?reference=TXN-42 from a
 * notification: once `items` has it, `open(item)` runs (after the screen's
 * transition) and the param is cleared, so it opens only once.
 *
 *   useOpenFromLink("reference", transactions, openReceipt, (t, ref) => t.reference === ref);
 */
export function useOpenFromLink(name, items, open, match = (item, id) => String(item?.id) === id) {
  const params = useLocalSearchParams();
  const router = useRouter();
  const id = typeof params[name] === "string" && params[name] ? params[name] : null;
  const opened = useRef(null);
  const openRef = useRef(open);
  openRef.current = open;
  const matchRef = useRef(match);
  matchRef.current = match;

  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!id) {
      opened.current = null;
      return;
    }
    if (opened.current === id || !Array.isArray(items) || !items.length) return;
    const item = items.find((it) => matchRef.current(it, id));
    if (!item) return;
    opened.current = id;
    // Clearing the param re-runs this effect, so the open is not tied to it.
    timer.current = setTimeout(() => {
      openRef.current(item);
      router.setParams({ [name]: undefined });
    }, 350);
  }, [id, items, name, router]);
}
