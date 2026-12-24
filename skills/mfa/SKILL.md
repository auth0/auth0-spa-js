---
name: mfa
description: Use when adding MFA step-up to a browser app built with @auth0/auth0-spa-js — popup step-up via Universal Login.
metadata:
  library_version: 2.32.0
---

# @auth0/auth0-spa-js — MFA (step-up)

**Minimum version:** 2.16.0 (popup step-up with `useRefreshTokens` only) · 2.17.0 (popup step-up with or without `useRefreshTokens`).

This leaf covers popup step-up only. For a custom MFA UI (enroll, challenge and verify without Universal Login), use this SDK's own `auth0.mfa` client (2.13.0+), driven by the `MfaRequiredError` that `getTokenSilently` throws.

## Popup step-up

The SDK doesn't add `acr_values`/`max_age` for you; this flow is driven by the MFA-required response instead (you can still pass them in `authorizationParams` to a login call; a per-call `max_age` is checked against `auth_time` from 2.30.0). Set `interactiveErrorHandler: 'popup'` and `getTokenSilently` opens a Universal Login popup automatically, resolving the token once MFA completes.

```js
import { createAuth0Client } from '@auth0/auth0-spa-js';

const auth0 = await createAuth0Client({
  domain: 'YOUR_DOMAIN',
  clientId: 'YOUR_CLIENT_ID',
  interactiveErrorHandler: 'popup', // the only required addition for step-up
  useMrrt: true, // optional: multi-resource refresh tokens
  authorizationParams: { redirect_uri: 'YOUR_CALLBACK_URL' },
});
```

Request the API `audience` plus the high-value `scope`, and proceed only once the call resolves with a token:

```js
import { PopupCancelledError, PopupOpenError, PopupTimeoutError } from '@auth0/auth0-spa-js';

async function transferFunds() {
  let token;
  try {
    token = await auth0.getTokenSilently({ authorizationParams: { audience: 'https://api.example.com', scope: 'transfer:funds' } });
  } catch (err) {
    if (err instanceof PopupCancelledError || err instanceof PopupOpenError || err instanceof PopupTimeoutError) return; // abort
    throw err;
  }
  if (!token) return; // resolves undefined once the session's session_expiry ceiling is reached: send the user to log in again
  await doTransfer(); // the API enforces the scope server-side
}
```

Don't check `amr` in the browser; the API enforces the scope server-side.

## Gotchas

- Without `interactiveErrorHandler`, MFA errors throw to the caller: `MfaRequiredError` (carrying `mfa_token`) on the refresh-token path, or a `login_required` error on the default iframe path, where the SDK also clears the local session (`logout({ openUrl: false })`), so the user looks signed out.
- `PopupOpenError` = blocked, `PopupCancelledError` = user closed, `PopupTimeoutError` = timed out.
- Call it from a click handler. The popup opens only after the failed token request returns, so the browser may still block it (`PopupOpenError`): offer a retry. The handler runs inside every `getTokenSilently`, including `checkSession` at `createAuth0Client` startup and `createFetcher().fetchWithAuth`; at startup there is no user gesture, so the popup is blocked and the error is swallowed.
- After step-up the token is cached: later calls for the same audience and scope return it, with no new prompt, until it is within 60 seconds of expiry. `cacheMode: 'off'` skips the cache and requests a fresh token.

Tenant MFA setup, the step-up protocol values (`acr_values`, `max_age=0`), `amr` claim values, and MFA error codes are SDK-independent and not covered here.
