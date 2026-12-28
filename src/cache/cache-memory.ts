import { Cacheable, ICache, MaybePromise } from './shared';

/**
 * A token cache that keeps entries in memory, so they are lost on page reload.
 * It is the cache used when `cacheLocation` is `memory`. The cache itself is on `enclosedCache`.
 */
export class InMemoryCache {
  /** The cache object, with `set`, `get`, `remove` and `allKeys`. */
  public enclosedCache: ICache = (function () {
    const cache: Record<string, unknown> = {};

    return {
      set<T = Cacheable>(key: string, entry: T) {
        cache[key] = entry;
      },

      get<T = Cacheable>(key: string): MaybePromise<T | undefined> {
        const cacheEntry = cache[key] as T;

        if (!cacheEntry) {
          return;
        }

        return cacheEntry;
      },

      remove(key: string) {
        delete cache[key];
      },

      allKeys(): string[] {
        return Object.keys(cache);
      }
    };
  })();
}
