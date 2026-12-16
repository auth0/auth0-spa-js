import { ICache, Cacheable, CACHE_KEY_PREFIX, MaybePromise } from './shared';

/**
 * A token cache that stores entries in the browser's `localStorage`, so they survive page reloads.
 */
export class LocalStorageCache implements ICache {
  /**
   * Stores an entry, serialized as JSON, under the given key.
   *
   * @param key - The cache key.
   * @param entry - The value to store.
   */
  public set<T = Cacheable>(key: string, entry: T) {
    localStorage.setItem(key, JSON.stringify(entry));
  }

  /**
   * Reads the entry stored under the given key.
   *
   * @param key - The cache key.
   * @returns The stored entry, or `undefined` if there is none or it cannot be parsed.
   */
  public get<T = Cacheable>(key: string): MaybePromise<T | undefined> {
    const json = window.localStorage.getItem(key);

    if (!json) return;

    try {
      const payload = JSON.parse(json) as T;
      return payload;
      /* c8 ignore next 3 */
    } catch (e) {
      return;
    }
  }

  /**
   * Deletes the entry stored under the given key.
   *
   * @param key - The cache key.
   */
  public remove(key: string) {
    localStorage.removeItem(key);
  }

  /**
   * Lists the keys of the entries this SDK has stored in `localStorage`.
   *
   * @returns The `localStorage` keys that start with the SDK's cache prefix.
   */
  public allKeys() {
    return Object.keys(window.localStorage).filter(key =>
      key.startsWith(CACHE_KEY_PREFIX)
    );
  }
}
