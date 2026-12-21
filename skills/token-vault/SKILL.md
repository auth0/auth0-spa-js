---
name: token-vault
description: Use when adding Token Vault (Connected Accounts / calling third-party APIs with the user's connection token) to a browser app built with @auth0/auth0-spa-js — linking a provider account from the browser.
metadata:
  library_version: 2.32.0
---

# @auth0/auth0-spa-js — Token Vault

**Minimum version:** 2.9.0 (`connectAccountWithRedirect` with the top-level `scopes` option).

A SPA is a public client: it only links the provider account (Connected Accounts) and never receives the provider token. Your backend does the exchange; spa-js has no exchange method.

## Connect an account

```js
import { Auth0Client, ResponseType } from '@auth0/auth0-spa-js';

const auth0 = new Auth0Client({
  domain: '<AUTH0_DOMAIN>',
  clientId: '<AUTH0_CLIENT_ID>',
  useRefreshTokens: true,         // required
  useMrrt: true,                  // required
  useRefreshTokensFallback: true, // keeps the connect callback working after the redirect (see Gotchas)
  authorizationParams: {
    redirect_uri: window.location.origin,
    audience: '<YOUR_API_IDENTIFIER>', // the backend that performs the exchange
  },
});

// "Connect Google Calendar" button handler
async function connectGoogle() {
  await auth0.connectAccountWithRedirect({
    connection: 'google-oauth2',
    scopes: ['openid', 'profile', 'https://www.googleapis.com/auth/calendar.readonly'],
  });
}

// Callback page: login returns `code`, connect returns `connect_code` (same redirect URI)
async function handleCallback() {
  const query = new URLSearchParams(window.location.search);
  if ((query.has('code') || query.has('connect_code') || query.has('error')) && query.has('state')) {
    const result = await auth0.handleRedirectCallback();
    if (result.response_type === ResponseType.ConnectCode) {
      // result.connection, result.scopes, result.id
    }
  }
}
handleCallback().catch(console.error); // ConnectError / MyAccountApiError reject here
```

## Gotchas

- `useRefreshTokens` and `useMrrt` are both required: the SDK gets the My Account API (`https://<domain>/me/`) token from the refresh token through MRRT. With refresh tokens but no `useMrrt`, the connect call throws `MissingRefreshTokenError`, unless `useRefreshTokensFallback` is on: then the SDK falls back to silent authentication for the `/me/` audience, with the limits in the next bullet.
- The provider redirect reloads the page and empties the default in-memory cache, so the connect callback has no refresh token to get the `/me/` token from and throws `MissingRefreshTokenError`. `useRefreshTokensFallback` lets the SDK fall back to silent authentication there; that doesn't work where the browser blocks third-party cookies unless the tenant uses a custom domain. `cacheLocation: 'localstorage'` avoids the fallback but exposes the refresh token to XSS.
- `handleRedirectCallback()` returns a login result or a connect result; narrow on `response_type`. A provider-side failure throws `ConnectError`; a rejected My Account call (including from `connectAccountWithRedirect`) throws `MyAccountApiError`.
- `useDpop` is optional for Connected Accounts. If the API or tenant requires DPoP, set `useDpop: true` and call your API with `auth0.createFetcher({ dpopNonceId: '<id>' }).fetchWithAuth(url)`, not `getTokenSilently()` plus a hand-built header. The API must then verify DPoP.

Tenant setup (grant types, refresh-token rotation, Custom API Client, My Account API and MRRT policy, connection settings), the exchange protocol values, and Token Vault error codes are SDK-independent and not covered here.
