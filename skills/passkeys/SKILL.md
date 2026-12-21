---
name: passkeys
description: Use when adding passkey sign-up/sign-in to an app built with @auth0/auth0-spa-js — in-app passkey buttons via the client's passkey API, or hosted Universal Login passkeys.
metadata:
  library_version: 2.32.0
---

# @auth0/auth0-spa-js — Passkeys

**Minimum version:** 2.21.0 (`getSignupChallenge` / `getLoginChallenge` / `getTokenWithPasskey`: 2.24.0; `continueSignup`: 2.29.0).

With Universal Login passkeys enabled on the connection, the existing `loginWithRedirect` needs no change. For passkey sign-up/sign-in inside the app's own UI, use `auth0.passkey.signup` / `auth0.passkey.login`.

```ts
import { createAuth0Client } from '@auth0/auth0-spa-js';

const auth0 = await createAuth0Client({
  domain: 'YOUR_CUSTOM_DOMAIN',
  clientId: 'YOUR_CLIENT_ID',
  useRefreshTokens: true,
  authorizationParams: { redirect_uri: window.location.origin },
});

await auth0.passkey.signup({ email });   // or: await auth0.passkey.login();
const user = await auth0.getUser();      // tokens are cached; getTokenSilently() works as usual
```

## Gotchas

- Set `useRefreshTokens: true` (plus Refresh Token Rotation). Without it, a later `getTokenSilently()` falls back to `prompt=none` silent auth, which fails with `login_required` or returns another session's user if a different Auth0 session exists.
- The default in-memory cache is emptied by a page reload, and the in-memory refresh token goes with it (`checkSession` swallows the `MissingRefreshTokenError`), so the user comes back signed out unless an Auth0 browser session lets silent auth restore them (`useRefreshTokensFallback`). Persist with `cacheLocation: 'localstorage'` (higher XSS risk) or have the user sign in with their passkey again.
- Pass the database connection as `realm`, not `connection`.
- To own the WebAuthn call, use `passkey.getSignupChallenge` / `getLoginChallenge` / `getTokenWithPasskey` (2.24.0+), all under `auth0.passkey`. The challenge methods return a `publicKey` already decoded for `navigator.credentials.create()` / `.get()`; don't decode it again. `getTokenWithPasskey` takes the raw `PublicKeyCredential`.
- With identifier verification enabled on the connection, `signup()` throws `PasskeyVerificationRequiredError`. Collect a code for every identifier in `error.verificationRequired` and pass them all: `passkey.continueSignup({ email: code })`, or `{ email: emailCode, phone: phoneCode }` when both are listed (2.29.0+). A wrong code throws `PasskeyGetTokenError`; when `error.isRetryable`, call `continueSignup` again with new codes for `error.verificationRequired` (the same passkey is reused). The pending signup is kept in memory only: after a reload, or a failed token exchange that isn't retryable, `continueSignup` throws a `PasskeyError` with code `no_pending_signup`; call `signup()` again.
- With the granular API (2.29.0+), if `getSignupChallenge` returns `verificationRequired`, collect the codes before calling `navigator.credentials.create()`, then pass them as `getTokenWithPasskey({ authSession, credential, verification })`. On a wrong code, when `error.isRetryable`, retry with the same `credential` and `error.authSession`.

Tenant passkey setup (custom domain, passkey grant, connection settings, device settings), the shared protocol and the My Account enrollment prerequisites are SDK-independent and not covered here.
