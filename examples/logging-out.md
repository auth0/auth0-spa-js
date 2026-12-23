## Logging Out

```html
<button id="logout">Logout</button>
```

```js
document.getElementById('logout').addEventListener('click', () => {
  auth0.logout();
});
```

You can redirect users back to your app after logging out. This URL must appear in the **Allowed Logout URLs** setting for the app in your [Auth0 Dashboard](https://manage.auth0.com):

```js
auth0.logout({
  logoutParams: {
    returnTo: 'https://your.custom.url.example.com/'
  }
});
```

### Switching users

Call `logout()` before a different user logs in on the same browser.

If a different user logs in without it, the SDK clears the previous user's tokens from its cache, but the previous user's Auth0 session stays active until `logout()` ends it. When the SDK renews tokens with a hidden iframe (silent authentication), Auth0 answers with that session, so it can return the previous user. The SDK uses the iframe when refresh tokens are off, or when `useRefreshTokensFallback` is on and a refresh token is missing or can't be used.

In [online access](online-access.md) mode with the default in-memory cache, the SDK clears the new user's refresh token too, so they sign in again once their access token expires (or the SDK uses the iframe, if `useRefreshTokensFallback` is on).

A redirect or popup login replaces the Auth0 session, but a [passkey](passkeys.md) or [custom token exchange](custom-token-exchange.md) login doesn't. If your app uses either, also set `useRefreshTokens: true` and leave `useRefreshTokensFallback` off (the default), so the SDK doesn't use the iframe.
