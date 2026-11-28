/**
 * A small per-isolate cache. A Worker isolate serves many requests, so a repeat view within the
 * TTL skips the fetch and the JSON parse (the CPU-heavy part). Promises are stored, so concurrent
 * requests for the same key share one fetch; failures are dropped so they are retried.
 * shortcut: memory only and per isolate, so hit rate depends on traffic; upgrade to the Cache API
 * once the site has a custom domain.
 */
export function memoCache<T>(limit: number, ttlMs: number) {
  const store = new Map<string, { expires: number; value: Promise<T> }>();
  return (key: string, load: () => Promise<T>): Promise<T> => {
    const now = Date.now();
    const hit = store.get(key);
    if (hit && hit.expires > now) return hit.value;
    store.delete(key);
    // Map keeps insertion order, so the first key is the oldest.
    if (store.size >= limit) store.delete(store.keys().next().value as string);
    const value = load();
    store.set(key, { expires: now + ttlMs, value });
    value.catch(() => {
      if (store.get(key)?.value === value) store.delete(key);
    });
    return value;
  };
}
