export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (typeof globalThis.localStorage === "undefined" || typeof globalThis.localStorage.getItem === "function") return;
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true, writable: true,
    value: {
      getItem:    (k: string)         => store.get(k) ?? null,
      setItem:    (k: string, v: string) => { store.set(k, String(v)); },
      removeItem: (k: string)         => { store.delete(k); },
      clear:      ()                  => { store.clear(); },
      key:        (i: number)         => [...store.keys()][i] ?? null,
      get length()                    { return store.size; },
    },
  });
}
