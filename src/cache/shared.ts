import { IdToken, User } from '../global';

export const CACHE_KEY_PREFIX = '@@auth0spajs@@';
export const CACHE_KEY_ID_TOKEN_SUFFIX = '@@user@@';

/**
 * The values that identify a cache entry: the client, and optionally the audience and scope of the token.
 *
 * @interface
 */
export type CacheKeyData = {
  /** The audience of the token. */
  audience?: string;
  /** The scope of the token. */
  scope?: string;
  /** The client ID the token was issued to. */
  clientId: string;
};

/**
 * The key under which the SDK stores a token in the cache, built from the client ID,
 * audience and scope. Use `toKey` to get the string form passed to a custom `ICache`.
 */
export class CacheKey {
  /** The client ID the token was issued to. */
  public clientId: string;
  /** The scope of the token. */
  public scope?: string;
  /** The audience of the token. */
  public audience?: string;

  /**
   * @param data - The client ID, and optionally the audience and scope, that identify the entry.
   * @param prefix - The prefix of the key. Defaults to the prefix the SDK uses for its cache entries.
   * @param suffix - An optional suffix that tells entries of the same client apart.
   */
  constructor(
    data: CacheKeyData,
    /** The prefix of the key. Defaults to the prefix the SDK uses for its cache entries. */
    public prefix: string = CACHE_KEY_PREFIX,
    /** An optional suffix that tells entries of the same client apart, such as the one for the ID token. */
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
  /** The claims of the ID token. */
  claims: IdToken;
  /** The user built from the claims. */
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
  /** The ID token, if one was issued. */
  id_token?: string;
  /** The type of the access token, such as `Bearer` or `DPoP`. */
  token_type?: string;
  /** The access token. */
  access_token: string;
  /** The lifetime of the access token, in seconds. */
  expires_in: number;
  /** The decoded ID token, if there is one. */
  decodedToken?: DecodedToken;
  /** The audience the access token is for. */
  audience: string;
  /** The scope the access token was requested with. */
  scope: string;
  /** The client ID the tokens were issued to. */
  client_id: string;
  /** The refresh token, if one was issued. */
  refresh_token?: string;
  /** The scope that Auth0 granted, as returned by the token endpoint. */
  oauthTokenScope?: string;
};

/**
 * A cache entry together with the time at which it expires.
 *
 * @interface
 */
export type WrappedCacheEntry = {
  /** The cache entry. */
  body: Partial<CacheEntry>;
  /** The time the entry expires, in seconds since the Unix epoch. */
  expiresAt: number;
};

/**
 * The list of cache keys the SDK has stored. It is used when a custom cache does not implement `allKeys`.
 *
 * @interface
 */
export type KeyManifestEntry = {
  /** The cache keys the SDK has stored. */
  keys: string[];
};

/**
 * The values the SDK stores in a cache: a wrapped token entry or a key manifest. The list is not
 * exhaustive. The SDK also stores the ID token and its decoded claims as a separate entry, and a
 * custom `ICache` must keep it as well.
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
