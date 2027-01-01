import { ICache } from './cache';
import type { Dpop } from './dpop/dpop';
import { CompleteResponse } from './myaccount';

/**
 * Configuration option for automatic interactive error handling.
 *
 * - `'popup'`: SDK automatically opens Universal Login popup on MFA error
 *
 * @category Configuration
 */
export type InteractiveErrorHandler = 'popup';

/**
 * The refresh-token variant used when `useRefreshTokens: true`.
 *
 * - {@link RefreshTokenMode.Offline} (default): rotating offline refresh tokens.
 * - {@link RefreshTokenMode.Online}: non-rotating Online Refresh Tokens (ORTs).
 *
 * @category Configuration
 */
// `const` object, not a TS `enum`, so members stay string-literal types and
// remain assignable to the `createAuth0Client` overloads.
export const RefreshTokenMode = {
  Offline: 'offline',
  Online: 'online'
} as const;

/**
 * The refresh token mode of the client, either offline or online.
 * See the RefreshTokenMode constant for what each mode does.
 *
 * @category Configuration
 */
export type RefreshTokenMode =
  (typeof RefreshTokenMode)[keyof typeof RefreshTokenMode];

/**
 * The parameters sent to the Auth0 authorization endpoint (`/authorize`).
 *
 * It covers the standard OpenID Connect parameters, such as `audience`, `scope`,
 * `redirect_uri` and `prompt`. Any other key you add is sent as a custom parameter.
 *
 * @category Configuration
 */
export interface AuthorizationParams {
  /**
   * - `'page'`: displays the UI with a full page view
   * - `'popup'`: displays the UI with a popup window
   * - `'touch'`: displays the UI in a way that leverages a touch interface
   * - `'wap'`: displays the UI with a "feature phone" type interface
   */
  display?: 'page' | 'popup' | 'touch' | 'wap';

  /**
   * - `'none'`: do not prompt user for login or consent on reauthentication
   * - `'login'`: prompt user for reauthentication
   * - `'consent'`: prompt user for consent before processing request
   * - `'select_account'`: prompt user to select an account
   */
  prompt?: 'none' | 'login' | 'consent' | 'select_account';

  /**
   * Maximum allowable elapsed time (in seconds) since authentication.
   * If the last time the user authenticated is greater than this value,
   * the user must be reauthenticated.
   */
  max_age?: string | number;

  /**
   * The space-separated list of language tags, ordered by preference.
   * For example: `'fr-CA fr en'`.
   */
  ui_locales?: string;

  /**
   * Previously issued ID Token.
   */
  id_token_hint?: string;

  /**
   * Provides a hint to Auth0 as to what flow should be displayed.
   * The default behavior is to show a login page but you can override
   * this by passing 'signup' to show the signup page instead.
   *
   * This only affects the New Universal Login Experience.
   */
  screen_hint?: 'signup' | 'login' | string;

  /**
   * The user's email address or other identifier. When your app knows
   * which user is trying to authenticate, you can provide this parameter
   * to pre-fill the email box or select the right session for sign-in.
   *
   * This currently only affects the classic Lock experience.
   */
  login_hint?: string;

  /**
   * The authentication context class reference values you request, separated by spaces,
   * in order of preference.
   */
  acr_values?: string;

  /**
   * The default scope to be used on authentication requests.
   *
   * This defaults to `profile email` if not set. If you are setting extra scopes and require
   * `profile` and `email` to be included then you must include them in the provided scope.
   *
   * Note: The `openid` scope is **always applied** regardless of this setting.
   */
  scope?: string;

  /**
   * The default audience to be used for requesting API access.
   */
  audience?: string;

  /**
   * The name of the connection configured for your application.
   * If null, it will redirect to the Auth0 Login Page and show
   * the Login Widget.
   */
  connection?: string;

  /**
   * The organization to log in to.
   *
   * This will specify an `organization` parameter in your user's login request.
   *
   * - If you provide an Organization ID (a string with the prefix `org_`), it will be validated against the `org_id` claim of your user's ID Token. The validation is case-sensitive.
   * - If you provide an Organization Name (a string *without* the prefix `org_`), it will be validated against the `org_name` claim of your user's ID Token. The validation is case-insensitive.
   *   To use an Organization Name you must have "Allow Organization Names in Authentication API" switched on in your Auth0 settings dashboard.
   *   More information is available on the [Auth0 documentation portal](https://auth0.com/docs/manage-users/organizations/configure-organizations/use-org-name-authentication-api)
   *
   */
  organization?: string;

  /**
   * The Id of an invitation to accept. This is available from the user invitation URL that is given when participating in a user invitation flow.
   */
  invitation?: string;

  /**
   * The default URL where Auth0 will redirect your browser to with
   * the authentication result. It must be whitelisted in
   * the "Allowed Callback URLs" field in your Auth0 Application's
   * settings. If not provided here, it should be provided in the other
   * methods that provide authentication.
   */
  redirect_uri?: string;

  /**
   * Session transfer token from a native application for Native to Web SSO.
   * When `sessionTransferTokenQueryParamName` is set, this is automatically
   * extracted from the specified URL query parameter if present.
   *
   * @see https://auth0.com/docs/authenticate/single-sign-on/native-to-web
   */
  session_transfer_token?: string;

  /**
   * Forces a specific Experiment Center variant for this `/authorize` request
   * instead of letting Auth0 assign one via its hash. Use together with
   * `variation_id`.
   *
   * Pass per-call (on `loginWithRedirect`/`loginWithPopup`) rather than at
   * client construction time so the override does not bleed into silent
   * `prompt=none` token-renewal calls, where Experiment Center does not run.
   *
   * **Testing:** drive from test automation (e.g. Cypress/Playwright) with IDs
   * from a CI environment variable against a staging tenant. Do not hard-code
   * this in shipped app code.
   *
   * **Production:** pass the variant decision from a feature-flag tool
   * (e.g. LaunchDarkly) that has already decided which variant the user should
   * see for this request.
   */
  experiment_id?: string;

  /**
   * The variation to force within the experiment identified by `experiment_id`.
   * Auth0 uses this value instead of computing an assignment for the current
   * request. The override applies to this request only; the next login without
   * these params reverts to normal server-side assignment.
   */
  variation_id?: string;

  /**
   * An optional segment identifier to pass alongside `experiment_id` and
   * `variation_id` when forcing a variant.
   */
  segment_id?: string;

  /**
   * If you need to send custom parameters to the Authorization Server,
   * make sure to use the original parameter name.
   */
  [key: string]: any;
}

/**
 * The authorization parameters that can be set once on the client through
 * {@link Auth0ClientOptions.authorizationParams}.
 *
 * It accepts every parameter of {@link AuthorizationParams}, such as `audience`,
 * `redirect_uri`, `organization` and `connection`. The only difference is `scope`,
 * which can also be an object that maps an audience to its scope.
 *
 * @category Configuration
 */
export interface ClientAuthorizationParams extends Omit<AuthorizationParams, 'scope'> {
  /**
   * The scopes to request. Either a string of scopes separated by spaces, or an object
   * that maps an audience to its scopes.
   */
  scope?: string | Record<string, string>
};

interface BaseLoginOptions {
  /**
   * URL parameters that will be sent back to the Authorization Server. This can be known parameters
   * defined by Auth0 or custom parameters that you define.
   */
  authorizationParams?: AuthorizationParams;
}

/**
 * The options used to configure the client, passed to `createAuth0Client`
 * or to the `Auth0Client` constructor. `domain` and `clientId` are required.
 *
 * @category Configuration
 */
export interface Auth0ClientOptions {
  /**
   * Your Auth0 account domain such as `'example.auth0.com'`,
   * `'example.eu.auth0.com'` or , `'example.mycompany.com'`
   * (when using [custom domains](https://auth0.com/docs/custom-domains))
   */
  domain: string;
  /**
   * The issuer to be used for validation of JWTs, optionally defaults to the domain above
   */
  issuer?: string;
  /**
   * The Client ID found on your Application settings page
   */
  clientId: string;
  /**
   * The value in seconds used to account for clock skew in JWT expirations.
   * Typically, this value is no more than a minute or two at maximum.
   * Defaults to 60s. Set to `0` to allow no clock skew.
   */
  leeway?: number;

  /**
   * The location to use when storing cache data. Valid values are `memory` or `localstorage`.
   * The default setting is `memory`.
   *
   * Read more about [changing storage options in the Auth0 docs](https://auth0.com/docs/libraries/auth0-single-page-app-sdk#change-storage-options)
   */
  cacheLocation?: CacheLocation;

  /**
   * Specify a custom cache implementation to use for token storage and retrieval. This setting takes precedence over `cacheLocation` if they are both specified.
   */
  cache?: ICache;

  /**
   * If true, refresh tokens are used to fetch new access tokens from the Auth0 server. If false, the standard technique of using a hidden iframe and the `authorization_code` grant with `prompt=none` is used.
   * The default setting is `false`.
   *
   * Standard technique relies on cookies. Because browsers increasingly block third-party cookies, it requires a Custom Domain to function reliably. Refresh tokens serve as a fallback for environments where third-party cookies are blocked.
   * Using a Custom Domain with this set to `false` is the most secure and recommended approach.
   *
   * **Note**: Use of refresh tokens must be enabled by an administrator on your Auth0 client application.
   */
  useRefreshTokens?: boolean;

  /**
   * If true, fallback to the technique of using a hidden iframe and the `authorization_code` grant with `prompt=none` when unable to use refresh tokens. If false, the iframe fallback is not used and
   * errors relating to a failed `refresh_token` grant should be handled appropriately. The default setting is `false`.
   *
   * **Note**: There might be situations where doing silent auth with a Web Message response from an iframe is not possible,
   * like when you're serving your application from the file system or a custom protocol (like in a Desktop or Native app).
   * In situations like this you can disable the iframe fallback and handle the failed `refresh_token` grant and prompt the user to login interactively with `loginWithRedirect` or `loginWithPopup`."
   *
   * E.g. Using the `file:` protocol in an Electron application does not support that legacy technique.
   *
   * @example
   * let token: string;
   * try {
   *   token = await auth0.getTokenSilently();
   * } catch (e) {
   *   if (e.error === 'missing_refresh_token' || e.error === 'invalid_grant') {
   *     auth0.loginWithRedirect();
   *   }
   * }
   */
  useRefreshTokensFallback?: boolean;

  /**
   * A maximum number of seconds to wait before declaring background calls to /authorize as failed for timeout
   * Defaults to 60s.
   */
  authorizeTimeoutInSeconds?: number;

  /**
   * Specify the timeout for HTTP calls using `fetch`. The default is 10 seconds.
   */
  httpTimeoutInSeconds?: number;

  /**
   * Internal property to send information about the client to the authorization server.
   * @internal
   */
  auth0Client?: {
    name: string;
    version: string;
    env?: { [key: string]: string };
  };

  /**
   * Sets an additional cookie with no SameSite attribute to support legacy browsers
   * that are not compatible with the latest SameSite changes.
   * This will log a warning on modern browsers, you can disable the warning by setting
   * this to false but be aware that some older useragents will not work,
   * See https://www.chromium.org/updates/same-site/incompatible-clients
   * Defaults to true
   */
  legacySameSiteCookie?: boolean;

  /**
   * If `true`, the SDK will use a cookie when storing information about the auth transaction while
   * the user is going through the authentication flow on the authorization server.
   *
   * The default is `false`, in which case the SDK will use session storage.
   *
   * @notes
   *
   * You might want to enable this if you rely on your users being able to authenticate using flows that
   * may end up spanning across multiple tabs (e.g. magic links) or you cannot otherwise rely on session storage being available.
   */
  useCookiesForTransactions?: boolean;

  /**
   * Number of days until the cookie `auth0.is.authenticated` will expire
   * Defaults to 1.
   */
  sessionCheckExpiryDays?: number;

  /**
   * The domain the cookie is accessible from. If not set, the cookie is scoped to
   * the current domain, including the subdomain.
   *
   * Note: setting this incorrectly may cause silent authentication to stop working
   * on page load.
   *
   *
   * To keep a user logged in across multiple subdomains set this to your
   * top-level domain and prefixed with a `.` (eg: `.example.com`).
   */
  cookieDomain?: string;

  /**
   * If true, data to the token endpoint is transmitted as x-www-form-urlencoded data, if false it will be transmitted as JSON. The default setting is `true`.
   *
   * **Note:** Setting this to `false` may affect you if you use Auth0 Rules and are sending custom, non-primitive data. If you disable this,
   * please verify that your Auth0 Rules continue to work as intended.
   */
  useFormData?: boolean;

  /**
   * Modify the value used as the current time during the token validation.
   *
   * **Note**: Using this improperly can potentially compromise the token validation.
   */
  nowProvider?: () => Promise<number> | number;

  /**
   * If provided, the SDK will load the token worker from this URL instead of the integrated `blob`. An example of when this is useful is if you have strict
   * Content-Security-Policy (CSP) and wish to avoid needing to set `worker-src: blob:`. We recommend either serving the worker, which you can find in the module
   * at `<module_path>/dist/auth0-spa-js.worker.production.js`, from the same host as your application or using the Auth0 CDN
   * `https://cdn.auth0.com/js/auth0-spa-js/<version>/auth0-spa-js.worker.production.js`.
   *
   * **Note**: The worker is only used when `useRefreshTokens: true`, `cacheLocation: 'memory'`, and the `cache` is not custom.
   */
  workerUrl?: string;


  /**
   * If `true`, the SDK will allow the refreshing of tokens using MRRT
   */
  useMrrt?: boolean;

  /**
   * If `true`, DPoP (OAuth 2.0 Demonstrating Proof of Possession, RFC9449)
   * will be used to cryptographically bind tokens to this specific browser
   * so they can't be used from a different device in case of a leak.
   *
   * The default setting is `false`.
   */
  useDpop?: boolean;

  /**
   * Selects the refresh-token variant used when `useRefreshTokens: true`.
   * Defaults to {@link RefreshTokenMode.Offline}.
   *
   * - {@link RefreshTokenMode.Offline} (default): rotating offline refresh tokens (`offline_access`).
   * - {@link RefreshTokenMode.Online}: non-rotating, session-bound Online Refresh Tokens (`online_access`).
   *
   * Online mode requires `useRefreshTokens: true` and `useDpop: true`. The
   * `online_access` and `offline_access` scopes are mutually exclusive.
   */
  refreshTokenMode?: RefreshTokenMode;

  /**
   * Configures automatic handling of interactive authentication errors.
   *
   * When set, the SDK intercepts `mfa_required` errors from `getTokenSilently()`
   * and handles them automatically instead of throwing to the caller.
   *
   * - `'popup'`: Opens Universal Login in a popup to complete MFA.
   *   The original `authorizationParams` (audience, scope) are preserved.
   *   On success, the token is returned. On failure, popup errors are thrown.
   *
   * This option only affects `getTokenSilently()`. Other methods are not affected.
   *
   * @default undefined (MFA errors are thrown to the caller)
   */
  interactiveErrorHandler?: InteractiveErrorHandler;

  /**
   * URL parameters that will be sent back to the Authorization Server. This can be known parameters
   * defined by Auth0 or custom parameters that you define.
  */
  authorizationParams?: ClientAuthorizationParams;

  /**
   * Where to store the anonymous session token.
   *
   * - `'localStorage'` (default): the session token survives page reloads. Suitable for most SPAs.
   * - `'memory'`: the session token lives only for the current page load. Use this if you do not
   *   want anonymous session data written to disk.
   *
   * @default 'localStorage'
   */
  anonymousSessionsCacheMode?: 'localStorage' | 'memory';

  /**
   * When `true`, `checkSession()` automatically creates (or restores) an anonymous
   * session when the user is not authenticated. This does not affect standalone
   * `getTokenSilently()` calls. `checkSession()` does not throw in this case.
   *
   * **Metadata limitation:** the session is created without metadata. If you need
   * to attach metadata to the anonymous identity, do not use this option. Call
   * `auth0.anonymous.createSession({ metadata })` explicitly instead.
   *
   * @default false
   */
  createAnonymousSessionOnFailedSilentAuth?: boolean;

  /**
   * Query parameter name to extract the session transfer token from for Native to Web SSO.
   *
   * When set, the SDK automatically extracts the token from the specified URL query
   * parameter and includes it as `session_transfer_token` in authorization requests.
   * This enables seamless single sign-on when users transition from a native mobile
   * application to a web application.
   *
   * After extraction, the token is automatically removed from the URL using
   * `window.history.replaceState()` to prevent accidental reuse on subsequent
   * authentication requests.
   *
   * **Default:** `undefined` (feature disabled)
   *
   * **Common values:**
   * - `'session_transfer_token'` - Standard parameter name
   * - `'stt'` - Shortened version
   * - Custom parameter name of your choice
   *
   * Set to `undefined` to disable automatic extraction if you prefer to handle
   * session transfer tokens manually.
   *
   * @example
   * ```js
   * const auth0 = await createAuth0Client({
   *   domain: '<AUTH0_DOMAIN>',
   *   clientId: '<AUTH0_CLIENT_ID>',
   *   sessionTransferTokenQueryParamName: 'session_transfer_token'
   * });
   * ```
   *
   * @see https://auth0.com/docs/authenticate/single-sign-on/native-to-web
   */
  sessionTransferTokenQueryParamName?: string;

  /**
   * Set to `true` when this client drives an Enterprise Connect login (enterprise
   * SSO resolved from the email domain via {@link isFederatedDomain} and `login_hint`).
   *
   * Enterprise Connect issues no refresh token and resolves the organization from
   * Home Realm Discovery at login. When enabled, the SDK warns at initialization if
   * the configuration contradicts that: `useRefreshTokens: true` or `offline_access`
   * in `scope` (no refresh token is issued) or a static `organization` (HRD resolves
   * it, and a static value breaks multi-customer setups).
   *
   * This is a routing/telemetry flag only; it does not by itself change the login flow.
   *
   * **Default:** `false`
   */
  enterpriseConnect?: boolean;
}

/**
 * Configuration details exposed by the Auth0Client after initialization.
 *
 * @category Configuration
 */
export interface ClientConfiguration {
  /**
   * The Auth0 domain that was configured
   */
  domain: string;

  /**
   * The Auth0 client ID that was configured
   */
  clientId: string;
}

/**
 * The possible locations where tokens can be stored
 *
 * @category Configuration
 */
export type CacheLocation = 'memory' | 'localstorage';

/**
 * @ignore
 */
export interface AuthorizeOptions extends AuthorizationParams {
  response_type: string;
  response_mode: string;
  redirect_uri?: string;
  nonce: string;
  state: string;
  scope: string;
  code_challenge: string;
  code_challenge_method: string;
}

/**
 * The options for `loginWithRedirect`.
 *
 * @typeParam TAppState - The type of the application state persisted through the redirect.
 *
 * @category Login & Logout
 */
export interface RedirectLoginOptions<TAppState = any>
  extends BaseLoginOptions {
  /**
   * Used to store state before doing the redirect
   */
  appState?: TAppState;
  /**
   * Used to add to the URL fragment before redirecting
   */
  fragment?: string;
  /**
   * Used to control the redirect and not rely on the SDK to do the actual redirect.
   *
   * @example
   * const client = new Auth0Client({
   *   async onRedirect(url) {
   *     window.location.replace(url);
   *   }
   * });
   * @deprecated since v2.0.1, use `openUrl` instead.
   */
  onRedirect?: (url: string) => Promise<void>;

  /**
   * Used to control the redirect and not rely on the SDK to do the actual redirect.
   *
   * @example
   * const client = new Auth0Client({
   *   openUrl(url) {
   *     window.location.replace(url);
   *   }
   * });
   *
   * @example
   * import { Browser } from '@capacitor/browser';
   *
   * const client = new Auth0Client({
   *   async openUrl(url) {
   *     await Browser.open({ url });
   *   }
   * });
   */
  openUrl?: (url: string) => Promise<void> | void;
}

/**
 * The types of responses expected from the authorization server.
 * - `code`: used for the standard login flow.
 * - `connect_code`: used for the connect account flow.
 *
 * @category Login & Logout
 */
export enum ResponseType {
  Code = 'code',
  ConnectCode = 'connect_code'
}

/**
 * The result returned by `handleRedirectCallback` after a login started with `loginWithRedirect`.
 *
 * @typeParam TAppState - The type of the application state persisted through the redirect.
 *
 * @category Login & Logout
 */
export interface RedirectLoginResult<TAppState = any> {
  /**
   * State stored when the redirect request was made
   */
  appState?: TAppState;

  /**
   * The type of response, for login it will be `code`
   */
  response_type: ResponseType.Code;
}

/**
 * The options for logging in with a popup, passed to loginWithPopup.
 * Use `authorizationParams` to customize the `/authorize` request.
 *
 * @category Login & Logout
 */
export interface PopupLoginOptions extends BaseLoginOptions { }

/**
 * The settings for the popup window used by loginWithPopup and getTokenWithPopup.
 *
 * @category Login & Logout
 */
export interface PopupConfigOptions {
  /**
   * The number of seconds to wait for a popup response before
   * throwing a timeout error. Defaults to 60s
   */
  timeoutInSeconds?: number;

  /**
   * Accepts an already-created popup window to use. If not specified, the SDK
   * will create its own. This may be useful for platforms like iOS that have
   * security restrictions around when popups can be invoked (e.g. from a user click event)
   */
  popup?: any;

  /**
   * Controls whether the SDK automatically closes the popup window.
   *
   * - `true` (default): SDK closes the popup automatically after receiving the authorization response
   * - `false`: SDK does not close the popup. The caller is responsible for closing it, including on errors.
   *
   * Setting this to `false` is useful when you need full control over the popup lifecycle,
   * such as in Chrome extensions where closing the popup too early can terminate the
   * extension's service worker before authentication completes.
   *
   * When `closePopup: false`, you should close the popup in a try/finally block:
   * ```
   * const popup = window.open('', '_blank');
   * try {
   *   await auth0.loginWithPopup({}, { popup, closePopup: false });
   * } finally {
   *   popup.close();
   * }
   * ```
   *
   * @default true
   */
  closePopup?: boolean;
}

/**
 * The options for `getTokenSilently`.
 *
 * @category Tokens & Users
 */
export interface GetTokenSilentlyOptions {
  /**
   * When `off`, ignores the cache and always sends a
   * request to Auth0. Concurrent `off` calls for the same audience and scope
   * share a single request, but never share a request with `on` or
   * `cache-only` calls.
   * When `cache-only`, only reads from the cache and never sends a request to Auth0.
   * Defaults to `on`, where it both reads from the cache and sends a request to Auth0 as needed.
   */
  cacheMode?: 'on' | 'off' | 'cache-only';

  /**
   * Parameters that will be sent back to Auth0 as part of a request.
   */
  authorizationParams?: {
    /**
     * There's no actual redirect when getting a token silently,
     * but, according to the spec, a `redirect_uri` param is required.
     * Auth0 uses this parameter to validate that the current `origin`
     * matches the `redirect_uri` `origin` when sending the response.
     * It must be whitelisted in the "Allowed Web Origins" in your
     * Auth0 Application's settings.
     */
    redirect_uri?: string;

    /**
     * The scope that was used in the authentication request
     */
    scope?: string;

    /**
     * The audience that was used in the authentication request
     */
    audience?: string;

    /**
     * If you need to send custom parameters to the Authorization Server,
     * make sure to use the original parameter name.
     */
    [key: string]: any;
  };

  /** A maximum number of seconds to wait before declaring the background /authorize call as failed for timeout
   * Defaults to 60s.
   */
  timeoutInSeconds?: number;

  /**
   * If true, the full response from the /oauth/token endpoint (or the cache, if the cache was used) is returned
   * (minus `refresh_token` if one was issued). Otherwise, just the access token is returned.
   *
   * The default is `false`.
   */
  detailedResponse?: boolean;
}

/**
 * The options for getTokenWithPopup. They are the popup login options, plus a
 * `cacheMode` to control whether the token cache is used.
 *
 * @category Tokens & Users
 */
export interface GetTokenWithPopupOptions extends PopupLoginOptions {
  /**
   * When `off`, ignores the cache and always sends a request to Auth0.
   * When `cache-only`, only reads from the cache and never sends a request to Auth0.
   * Defaults to `on`, where it both reads from the cache and sends a request to Auth0 as needed.
   */
  cacheMode?: 'on' | 'off' | 'cache-only';
}

/**
 * The options for building the Auth0 logout URL: the `clientId` to send and
 * the `logoutParams` to add to the `/v2/logout` request.
 *
 * @category Login & Logout
 */
export interface LogoutUrlOptions {
  /**
   * The `clientId` of your application.
   *
   * If this property is not set, then the `clientId` that was used during initialization of the SDK is sent to the logout endpoint.
   *
   * If this property is set to `null`, then no client ID value is sent to the logout endpoint.
   *
   * [Read more about how redirecting after logout works](https://auth0.com/docs/logout/guides/redirect-users-after-logout)
   */
  clientId?: string | null;

  /**
   * Parameters to pass to the logout endpoint. This can be known parameters defined by Auth0 or custom parameters
   * you wish to provide.
   */
  logoutParams?: {
    /**
     * When supported by the upstream identity provider,
     * forces the user to logout of their identity provider
     * and from Auth0.
     * [Read more about how federated logout works at Auth0](https://auth0.com/docs/logout/guides/logout-idps)
     */
    federated?: boolean;
    /**
     * The URL where Auth0 will redirect your browser to after the logout.
     *
     * **Note**: If the `client_id` parameter is included, the
     * `returnTo` URL that is provided must be listed in the
     * Application's "Allowed Logout URLs" in the Auth0 dashboard.
     * However, if the `client_id` parameter is not included, the
     * `returnTo` URL must be listed in the "Allowed Logout URLs" at
     * the account level in the Auth0 dashboard.
     *
     * [Read more about how redirecting after logout works](https://auth0.com/docs/logout/guides/redirect-users-after-logout)
     */
    returnTo?: string;

    /**
     * If you need to send custom parameters to the logout endpoint, make sure to use the original parameter name.
     */
    [key: string]: any;
  };
}

/**
 * The options for `logout`. It extends the options that build the logout URL
 * with options that control the redirect.
 *
 * @category Login & Logout
 */
export interface LogoutOptions extends LogoutUrlOptions {
  /**
   * Used to control the redirect and not rely on the SDK to do the actual redirect.
   *
   * @example
   * await auth0.logout({
   *   async onRedirect(url) {
   *     window.location.replace(url);
   *   }
   * });
   * @deprecated since v2.0.1, use `openUrl` instead.
   */
  onRedirect?: (url: string) => Promise<void>;

  /**
   * Used to control the redirect and not rely on the SDK to do the actual redirect.
   *
   * Set to `false` to disable the redirect, or provide a function to handle the actual redirect yourself.
   *
   * @example
   * await auth0.logout({
   *   openUrl(url) {
   *     window.location.replace(url);
   *   }
   * });
   *
   * @example
   * import { Browser } from '@capacitor/browser';
   *
   * await auth0.logout({
   *   async openUrl(url) {
   *     await Browser.open({ url });
   *   }
   * });
   */
  openUrl?: false | ((url: string) => Promise<void> | void);
}

/**
 * The options for connectAccountWithRedirect, which links an external account
 * to the logged-in user. `connection` is required.
 *
 * @template TAppState - The type of application state persisted through the redirect.
 *
 * @category Login & Logout
 */
export interface RedirectConnectAccountOptions<TAppState = any> {
  /**
   * The name of the connection to link (e.g. 'google-oauth2').
   */
  connection: string;

  /**
   * Array of scopes to request from the Identity Provider during the connect account flow.
   * 
   * @example
   * await auth0.connectAccountWithRedirect({
   *   connection: 'google-oauth2',
   *   scopes: ['https://www.googleapis.com/auth/calendar']
   * });
   */
  scopes?: string[];

  /**
   * Additional authorization parameters for the request.
   *
   * @example
   * await auth0.connectAccountWithRedirect({
   *   connection: 'github',
   *   authorization_params: {
   *     audience: 'https://api.github.com'
   *   }
   * });
   */
  authorization_params?: AuthorizationParams;

  /**
   * The URI to redirect back to after connecting the account.
   */
  redirectUri?: string;

  /**
   * Optional application state to persist through the transaction.
   *
   * @example
   * await auth0.connectAccountWithRedirect({
   *   connection: 'google-oauth2',
   *   appState: { returnTo: '/settings' }
   * });
   */
  appState?: TAppState;

  /**
   * Optional function to handle the redirect URL.
   *
   * @example
   * await auth0.connectAccountWithRedirect({
   *   connection: 'google-oauth2',
   *   openUrl: async (url) => { myBrowserApi.open(url); }
   * });
   */
  openUrl?: (url: string) => Promise<void>;
}

/**
 * The result returned after a successful account connection redirect.
 *
 * Combines the redirect login result (including any persisted app state)
 * with the complete response from the My Account API.
 *
 * @template TAppState - The type of application state persisted through the transaction.
 * @example
 * await auth0.connectAccountWithRedirect(options);
 *
 * // Later, on the callback page
 * const result = await auth0.handleRedirectCallback();
 * if (result.response_type === 'connect_code') {
 *   console.log(result.appState); // Access persisted app state
 *   console.log(result.connection); // The connection of the account you connected to.
 * }
 *
 * @category Login & Logout
 */
export type ConnectAccountRedirectResult<TAppState = any> = CompleteResponse & {
  /**
   * State stored when the redirect request was made
   */
  appState?: TAppState;

  /**
   * The type of response, for connect account it will be `connect_code`
   */
  response_type: ResponseType.ConnectCode;
};

/**
 * @ignore
 */
export interface AuthenticationResult {
  state: string;
  code?: string;
  /**
   * This is for the redirect from the connect account flow.
   */
  connect_code?: string;
  error?: string;
  error_description?: string;
}

/**
 * @ignore
 */
export interface TokenEndpointOptions {
  baseUrl: string;
  client_id: string;
  grant_type: string;
  timeout?: number;
  auth0Client: any;
  useFormData?: boolean;
  dpop?: Pick<Dpop, 'generateProof' | 'getNonce' | 'setNonce'>;
  [key: string]: any;
}

/**
 * The response from the Auth0 `/oauth/token` endpoint.
 *
 * @category Tokens & Users
 * @interface
 */
export type TokenEndpointResponse = {
  /** The ID token, a JWT with the claims about the user. */
  id_token: string;
  /** The type of the access token: `Bearer`, or `DPoP` when the token is bound to a DPoP key. */
  token_type: string;
  /** The access token for the API. */
  access_token: string;
  /** The refresh token. Auth0 issues it only when `offline_access` is in the granted scope and the API allows offline access. */
  refresh_token?: string;
  /** The lifetime of the access token, in seconds. */
  expires_in: number;
  /** The scopes granted for the access token, separated by spaces. Omitted when there are none. */
  scope?: string;
};

/**
 * @ignore
 */
export interface OAuthTokenOptions extends TokenEndpointOptions {
  code_verifier: string;
  code: string;
  redirect_uri: string;
  audience: string;
  scope: string;
}

/**
 * @ignore
 */
export interface RefreshTokenOptions extends TokenEndpointOptions {
  refresh_token: string;
}

/**
 * @ignore
 */
export interface JWTVerifyOptions {
  iss: string;
  aud: string;
  id_token: string;
  nonce?: string;
  leeway?: number;
  max_age?: number;
  organization?: string;
  now?: number;
}

/**
 * Represents the actor claim (`act`) in an ID token returned via a token exchange response.
 *
 * The `act` claim identifies the acting party — the entity that has been delegated authority
 * to act on behalf of the subject. It is set via Auth0 Actions using the `setActor` command.
 *
 * @see {@link https://www.rfc-editor.org/rfc/rfc8693#section-4.1 | RFC 8693 Section 4.1}
 *
 * @category Tokens & Users
 */
export interface ActClaim {
  /** The identifier of the acting party. */
  sub?: string;
  [key: string]: any;
}

/**
 * The claims of the ID token, decoded and validated by the SDK.
 *
 * `__raw` holds the encoded token. The standard OpenID Connect claims are typed,
 * and any custom claim is available through the index signature.
 *
 * @category Tokens & Users
 */
export interface IdToken {
  /** The encoded ID token, as a JWT string. */
  __raw: string;
  /** The full name of the user. */
  name?: string;
  /** The given name, first name or forename of the user. */
  given_name?: string;
  /** The family name, last name or surname of the user. */
  family_name?: string;
  /** The middle name of the user. */
  middle_name?: string;
  /** The casual name of the user. */
  nickname?: string;
  /** The shorthand name the user wants to be referred to by, such as a username. */
  preferred_username?: string;
  /** The URL of the profile page of the user. */
  profile?: string;
  /** The URL of the profile picture of the user. */
  picture?: string;
  /** The URL of the website or blog of the user. */
  website?: string;
  /** The preferred email address of the user. */
  email?: string;
  /** Whether the email address of the user has been verified. */
  email_verified?: boolean;
  /** The gender of the user. */
  gender?: string;
  /** The birthday of the user. */
  birthdate?: string;
  /** The time zone of the user, for example `Europe/Paris`. */
  zoneinfo?: string;
  /** The locale of the user, for example `en-US`. */
  locale?: string;
  /** The preferred phone number of the user. */
  phone_number?: string;
  /** Whether the phone number of the user has been verified. */
  phone_number_verified?: boolean;
  /** The preferred postal address of the user. */
  address?: string;
  /** The time the profile of the user was last updated. */
  updated_at?: string;
  /** The issuer of the token: the URL of your Auth0 tenant. */
  iss?: string;
  /** The audience of the token: the client ID of your application. */
  aud?: string;
  /** The time the token expires, in seconds since the Unix epoch. */
  exp?: number;
  /** The time before which the token must not be accepted, in seconds since the Unix epoch. */
  nbf?: number;
  /** The time the token was issued, in seconds since the Unix epoch. */
  iat?: number;
  /** The unique identifier of the token. */
  jti?: string;
  /** The authorized party: the client ID the token was issued to. */
  azp?: string;
  /** The value sent in the authorization request, used to prevent replay attacks. */
  nonce?: string;
  /** The time the user last authenticated. */
  auth_time?: string;
  /** The hash of the access token that was issued with this ID token. */
  at_hash?: string;
  /** The hash of the authorization code that was issued with this ID token. */
  c_hash?: string;
  /** The authentication context class reference: the level of assurance of the authentication. */
  acr?: string;
  /** The authentication methods references: the methods used to authenticate the user. */
  amr?: string[];
  /** The public key used to check the signature of the ID token. */
  sub_jwk?: string;
  /** The confirmation claim: binds the token to a key, such as a DPoP key. */
  cnf?: string;
  /** The identifier of the session of the user. */
  sid?: string;
  /** The ID of the organization the user logged in with. */
  org_id?: string;
  /** The name of the organization the user logged in with. */
  org_name?: string;
  /**
   * IPSIE session expiry ceiling (Unix timestamp in seconds).
   * When present, the SDK will not return tokens after this point in time.
   */
  session_expiry?: number;
  /**
   * The actor claim, present in ID tokens returned via token exchange responses.
   * Identifies the acting party that has been delegated authority to act on behalf
   * of the subject. Set via Auth0 Actions using the `setActor` command.
   */
  act?: ActClaim;
  [key: string]: any;
}

/**
 * The user profile, built from the claims of the ID token.
 *
 * Returned by `getUser`. The standard OpenID Connect profile claims are typed,
 * and any custom claim is available through the index signature.
 * You do not create it yourself.
 *
 * @category Tokens & Users
 */
export class User {
  /** The full name of the user. */
  name?: string;
  /** The given name, first name or forename of the user. */
  given_name?: string;
  /** The family name, last name or surname of the user. */
  family_name?: string;
  /** The middle name of the user. */
  middle_name?: string;
  /** The casual name of the user. */
  nickname?: string;
  /** The shorthand name the user wants to be referred to by, such as a username. */
  preferred_username?: string;
  /** The URL of the profile page of the user. */
  profile?: string;
  /** The URL of the profile picture of the user. */
  picture?: string;
  /** The URL of the website or blog of the user. */
  website?: string;
  /** The preferred email address of the user. */
  email?: string;
  /** Whether the email address of the user has been verified. */
  email_verified?: boolean;
  /** The gender of the user. */
  gender?: string;
  /** The birthday of the user. */
  birthdate?: string;
  /** The time zone of the user, for example `Europe/Paris`. */
  zoneinfo?: string;
  /** The locale of the user, for example `en-US`. */
  locale?: string;
  /** The preferred phone number of the user. */
  phone_number?: string;
  /** Whether the phone number of the user has been verified. */
  phone_number_verified?: boolean;
  /** The preferred postal address of the user. */
  address?: string;
  /** The time the profile of the user was last updated. */
  updated_at?: string;
  /** The subject: the unique identifier of the user. */
  sub?: string;
  /**
   * The actor claim: the party that has been delegated authority to act on behalf of the user.
   * Set via Auth0 Actions using the `setActor` command.
   */
  act?: ActClaim;
  [key: string]: any;
}

/**
 * @ignore
 */
export type FetchOptions = {
  method?: string;
  headers?: Record<string, string>;
  credentials?: 'include' | 'omit';
  body?: string;
  signal?: AbortSignal;
};

/**
 * @ignore
 */
export type FetchResponse = {
  ok: boolean;
  headers: Record<string, string | undefined>;
  json: any;
};

/**
 * The response getTokenSilently returns when `detailedResponse` is `true`.
 *
 * It has the same fields as TokenEndpointResponse (`id_token`, `token_type`,
 * `access_token`, `expires_in` and `scope`), except the `refresh_token`, which is omitted.
 *
 * @category Tokens & Users
 */
export type GetTokenSilentlyVerboseResponse = Omit<
  TokenEndpointResponse,
  'refresh_token'
>;

/**
 * Options for revoking a refresh token
 *
 * @category Tokens & Users
 */
export interface RevokeRefreshTokenOptions {
  /** Audience to identify which refresh token to revoke. Omit for default audience. */
  audience?: string;
}

// MFA API types
export type {
  Authenticator,
  AuthenticatorType,
  OobChannel,
  MfaFactorType,
  EnrollParams,
  EnrollOtpParams,
  EnrollSmsParams,
  EnrollVoiceParams,
  EnrollEmailParams,
  EnrollPushParams,
  EnrollmentResponse,
  OtpEnrollmentResponse,
  OobEnrollmentResponse,
  ChallengeAuthenticatorParams,
  ChallengeResponse,
  VerifyParams,
  MfaGrantType,
  EnrollmentFactor
} from './mfa/types';
