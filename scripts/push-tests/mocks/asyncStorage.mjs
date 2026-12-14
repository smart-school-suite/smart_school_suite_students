const m = new Map();
export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, String(v)), removeItem: async (k) => void m.delete(k), _m: m };
