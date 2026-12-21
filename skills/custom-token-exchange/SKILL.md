---
name: custom-token-exchange
description: Use when adding Custom Token Exchange (exchanging an external or legacy token for Auth0 tokens) to an app built with @auth0/auth0-spa-js — signing the user in with the exchanged token, or getting tokens without changing the session.
metadata:
  library_version: 2.32.0
---

# @auth0/auth0-spa-js — Custom Token Exchange

**Minimum version:** 2.14.0 (`loginWithCustomTokenExchange`); 2.20.0 for the session-free `customTokenExchange`.

Options are snake_case. `loginWithCustomTokenExchange` caches the tokens, so `getUser()` and `isAuthenticated()` work afterwards.

```js
// `auth0` is the app's existing client from createAuth0Client()
async function signInWithPartnerToken(externalToken) {
  await auth0.loginWithCustomTokenExchange({
    subject_token: externalToken,                 // raw token
    subject_token_type: 'urn:acme:legacy-token',  // must match the tenant profile
    audience: 'https://api.example.com',          // optional; defaults to the client's audience
    scope: 'openid profile email',
  });
  return auth0.getUser();                         // signed in
}
// Tokens only, no session change (2.20.0+): auth0.customTokenExchange({ ...same options })
```

## Gotchas

- Use `loginWithCustomTokenExchange` / `customTokenExchange`, not the deprecated `exchangeToken` alias.
- The default in-memory cache is emptied by a page reload, and with `useRefreshTokens: true` the in-memory refresh token goes with it (`checkSession` swallows the `MissingRefreshTokenError`). The SDK can then only restore the user through `prompt=none` silent auth (`useRefreshTokensFallback` enables it when refresh tokens are on), which needs a live Auth0 browser session. Test a reload: if the user comes back signed out, run the exchange again on load, or opt into `cacheLocation: 'localstorage'` (higher XSS risk).
- When the access token expires without a refresh token, `getTokenSilently` tries the same silent auth; on `login_required` the SDK clears the local session, so handle that by running the exchange again.
- `customTokenExchange` stores nothing and returns the raw token response. Without the web worker (`useRefreshTokens` off, `cacheLocation: 'localstorage'`, or a custom `cache`) that includes any `refresh_token` the server issued: discard it. With the worker, it is dropped inside the worker.

Tenant setup (client enablement, the Custom Token Exchange Action and profile), `subject_token_type` rules, and CTE error codes are SDK-independent and not covered here.
