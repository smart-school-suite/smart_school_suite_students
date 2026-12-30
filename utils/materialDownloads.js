// The course materials kept on the phone, apart from any screen: downloads go
// on while the student uses the rest of the app. No imports, so the tests run
// it as it is.
//
// A file only counts as saved once all of it has arrived and it has been moved
// to its place. What is remembered is the material, never the download link:
// that one works for a few minutes only. A material's file never changes, so a
// saved one is never downloaded again.

/**
 * @param getLink (id) => { url }
 * @param disk  where files and the list of them are kept, per student:
 *   load(owner) => list, save(owner, list), size(owner, material) => bytes or null,
 *   fetch(url, owner, material, { signal, onProgress(0..1) }) => bytes received, apart from the saved files,
 *   keep(owner, material): moves what fetch received to its place,
 *   remove(owner, id), tidy(owner, ids): removes all but these
 * @param messageOf (error) => the text to show
 */
export function createDownloads({ getLink, disk, messageOf, incomplete = () => "The file did not arrive whole. Please try again.", now = () => Date.now() }) {
  const EMPTY = { owner: null, ready: false, saved: {}, active: {} };
  let state = EMPTY;
  const running = new Map(); // material id -> AbortController
  const ending = new Map(); // material id -> the last download of it, until it has stopped
  const listeners = new Set();

  const set = (change) => {
    state = { ...state, ...change };
    listeners.forEach((listener) => listener());
  };
  const setActive = (id, change) => set({ active: { ...state.active, [id]: { ...state.active[id], ...change } } });
  const without = (map, id) => Object.fromEntries(Object.entries(map).filter(([key]) => key !== id));
  // One at a time, so an older list never lands on a newer one.
  let saving = Promise.resolve();
  const keepList = () => {
    const { owner, saved } = state;
    saving = saving.then(() => disk.save(owner, saved)).catch(() => {});
    return saving;
  };
  const whole = async (owner, material) => (await disk.size(owner, material)) === Number(material.size_bytes);

  const forget = async (id) => {
    set({ saved: without(state.saved, id) });
    await keepList();
  };

  const fetchOne = async (material, controller, previous) => {
    const { id } = material;
    const { owner } = state;
    const { signal } = controller;
    let saved = false;
    try {
      // A cancelled one may still be letting go of the file.
      await previous;
      if (signal.aborted) return;
      const link = await getLink(id);
      if (signal.aborted) return;
      setActive(id, { status: "downloading" });
      const onProgress = (part) => {
        const progress = Math.min(1, Math.floor(part * 100) / 100);
        if (!signal.aborted && progress > (state.active[id]?.progress ?? 1)) setActive(id, { progress });
      };
      const received = await disk.fetch(link.url, owner, material, { signal, onProgress });
      if (signal.aborted) return;
      if (received !== Number(material.size_bytes)) throw Object.assign(new Error(incomplete()), { shown: true });
      await disk.keep(owner, material);
      if (signal.aborted) return;
      saved = true;
      set({ saved: { ...state.saved, [id]: { material, savedAt: now() } }, active: without(state.active, id) });
      await keepList();
    } catch (error) {
      if (!signal.aborted) setActive(id, { status: "failed", error: error.shown ? error.message : messageOf(error) });
    } finally {
      if (running.get(id) === controller) running.delete(id);
      // Half a file, or one that was cancelled as it arrived.
      if (!saved) await Promise.resolve(disk.remove(owner, id)).catch(() => {});
    }
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: () => state,

    /** Whose files these are; null when signed out. Another student never sees them. */
    async use(owner) {
      if (owner === state.owner) return;
      running.forEach((controller) => controller.abort());
      running.clear();
      state = EMPTY;
      set({ owner });
      if (!owner) return;
      const listed = await Promise.resolve(disk.load(owner)).catch(() => null);
      const saved = {};
      for (const [id, entry] of Object.entries(listed ?? {})) {
        // A file the student or the phone deleted is no longer saved.
        if (entry?.material?.id === id && (await whole(owner, entry.material).catch(() => false))) saved[id] = entry;
      }
      if (state.owner !== owner) return;
      set({ saved: { ...saved, ...state.saved }, ready: true });
      // What an interrupted download left behind.
      await Promise.resolve(disk.tidy(owner, [...Object.keys(state.saved), ...running.keys()])).catch(() => {});
    },

    download(material) {
      const { id } = material;
      if (!state.ready || running.has(id) || state.saved[id]) return Promise.resolve();
      const controller = new AbortController();
      running.set(id, controller);
      setActive(id, { status: "preparing", progress: 0, error: null });
      const task = fetchOne(material, controller, ending.get(id)).finally(() => {
        if (ending.get(id) === task) ending.delete(id);
      });
      ending.set(id, task);
      return task;
    },

    /** Stops a download, or puts away a failed one. */
    cancel(id) {
      running.get(id)?.abort();
      running.delete(id);
      set({ active: without(state.active, id) });
    },

    /** Whether the file is still there, whole; asked before opening it. */
    async has(id) {
      const entry = state.saved[id];
      if (!entry) return false;
      if (await whole(state.owner, entry.material).catch(() => false)) return true;
      await forget(id);
      return false;
    },

    async remove(id) {
      const { owner } = state;
      await forget(id);
      await disk.remove(owner, id);
    },

    /** Keeps the titles of saved files as the teacher last wrote them. */
    learn(materials) {
      const saved = { ...state.saved };
      let changed = false;
      for (const material of materials) {
        const entry = saved[material.id];
        if (!entry || (entry.material.title === material.title && entry.material.description === material.description)) continue;
        saved[material.id] = { ...entry, material: { ...entry.material, title: material.title, description: material.description } };
        changed = true;
      }
      if (!changed) return;
      set({ saved });
      keepList();
    },
  };
}
