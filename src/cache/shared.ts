import { IdToken, User } from '../global';

export const CACHE_KEY_PREFIX = '@@auth0spajs@@';
export const CACHE_KEY_ID_TOKEN_SUFFIX = '@@user@@';

/**
 * The values that identify a cache entry: the client, and optionally the audience and scope of the token.
 *
 * @interface
 */
export type CacheKeyData = {
  audience?: string;
  scope?: string;
  clientId: string;
};

/**
 * The key under which the SDK stores a token in the cache, built from the client ID,
 * audience and scope. Use `toKey` to get the string form passed to a custom `ICache`.
 */
export class CacheKey {
  public clientId: string;
  public scope?: string;
  public audience?: string;

  constructor(
    data: CacheKeyData,
    public prefix: string = CACHE_KEY_PREFIX,
    public suffix?: string
  ) {
    this.clientId = data.clientId;
    this.scope = data.scope;
    this.audience = data.audience;
  }

  /**
   * Converts this `CacheKey` instance into a string for use in a cache
   * @returns A string representation of the key
   */
  toKey(): string {
    return [this.prefix, this.clientId, this.audience, this.scope, this.suffix]
      .filter(Boolean)
      .join('::');
  }

  /**
   * Converts a cache key string into a `CacheKey` instance.
   * @param key The key to convert
   * @returns An instance of `CacheKey`
   */
  static fromKey(key: string): CacheKey {
    const [prefix, clientId, audience, scope] = key.split('::');

    return new CacheKey({ clientId, scope, audience }, prefix);
  }

  /**
   * Utility function to build a `CacheKey` instance from a cache entry
   * @param entry The entry
   * @returns An instance of `CacheKey`
   */
  static fromCacheEntry(entry: CacheEntry): CacheKey {
    const { scope, audience, client_id: clientId } = entry;

    return new CacheKey({
      scope,
      audience,
      clientId
    });
  }
}

/**
 * The decoded ID token: its claims and the user derived from them.
 */
export interface DecodedToken {
  claims: IdToken;
  user: User;
}

export interface IdTokenEntry {
  id_token: string;
  decodedToken: DecodedToken;
}

/**
 * The tokens the SDK stores for one client, audience and scope combination.
 *
 * @interface
 */
export type CacheEntry = {
  id_token?: string;
  token_type?: string;
  access_token: string;
  expires_in: number;
  decodedToken?: DecodedToken;
  audience: string;
  scope: string;
  client_id: string;
  refresh_token?: string;
  oauthTokenScope?: string;
};

/**
 * A cache entry together with the time at which it expires.
 *
 * @interface
 */
export type WrappedCacheEntry = {
  body: Partial<CacheEntry>;
  expiresAt: number;
};

/**
 * The list of cache keys the SDK has stored. It is used when a custom cache does not implement `allKeys`.
 *
 * @interface
 */
export type KeyManifestEntry = {
  keys: string[];
};

/**
 * The values a cache stores: a wrapped token entry or a key manifest.
 */
export type Cacheable = WrappedCacheEntry | KeyManifestEntry;

/**
 * A value, or a promise of that value. Cache methods can return either.
 */
export type MaybePromise<T> = Promise<T> | T;

/**
 * The interface for a custom token cache, passed through the `cache` client option.
 *
 * Each method can be synchronous or return a promise.
 */
export interface ICache {
  /**
   * Stores an entry under the given key, replacing any existing entry.
   *
   * @param key - The cache key.
   * @param entry - The value to store.
   * @returns Nothing, or a promise that resolves once the entry is stored.
   */
  set<T = Cacheable>(key: string, entry: T): MaybePromise<void>;
  /**
   * Reads the entry stored under the given key.
   *
   * @param key - The cache key.
   * @returns The stored entry, or `undefined` if there is none.
   */
  get<T = Cacheable>(key: string): MaybePromise<T | undefined>;
  /**
   * Deletes the entry stored under the given key.
   *
   * @param key - The cache key.
   * @returns Nothing, or a promise that resolves once the entry is removed.
   */
  remove(key: string): MaybePromise<void>;
  /**
   * Lists the keys of all entries in the cache. Optional: when a cache does not
   * implement it, the SDK keeps its own manifest of the keys it has stored.
   *
   * @returns The cache keys, or a promise that resolves to them.
   */
  allKeys?(): MaybePromise<string[]>;
}
