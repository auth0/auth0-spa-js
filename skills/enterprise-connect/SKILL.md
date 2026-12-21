---
name: enterprise-connect
description: Use when adding Enterprise Connect (customer-IdP SSO by email domain) to an app built with @auth0/auth0-spa-js — domain discovery, work-email login, callback handling and federated logout.
metadata:
  library_version: 2.32.0
---

# @auth0/auth0-spa-js — Enterprise Connect

**Minimum version:** 2.26.0

Discover with the standalone `isFederatedDomain` export, then call `loginWithRedirect` with `login_hint`. A bare `login_hint` redirect for every email is not Enterprise Connect: the browser can check the domain.

```js
import { createAuth0Client, isFederatedDomain } from '@auth0/auth0-spa-js';

const AUTH0_DOMAIN = import.meta.env.VITE_AUTH0_DOMAIN;
export const auth0Ready = createAuth0Client({
  domain: AUTH0_DOMAIN,
  clientId: import.meta.env.VITE_AUTH0_CLIENT_ID, // the B2B Integration's
  enterpriseConnect: true, // enables config warnings only
  authorizationParams: { redirect_uri: window.location.origin, scope: 'openid profile email' },
});

export async function signIn(email) {
  const auth0 = await auth0Ready;
  const emailDomain = email.trim().split('@')[1];
  if (emailDomain && (await isFederatedDomain(AUTH0_DOMAIN, emailDomain))) {
    await auth0.loginWithRedirect({ authorizationParams: { login_hint: email.trim() } });
  } else {
    // not federated: continue to the app's existing login
  }
}

// Call on every load of the redirect_uri page.
export async function handleCallback() {
  const auth0 = await auth0Ready;
  const q = window.location.search;
  if ((q.includes('code=') || q.includes('error=')) && q.includes('state=')) {
    await auth0.handleRedirectCallback();
    window.history.replaceState({}, document.title, window.location.pathname);
  }
  return (await auth0.isAuthenticated()) ? auth0.getUser() : undefined; // user.org_id
}

export async function signOut() { // SDK-authenticated user
  const auth0 = await auth0Ready;
  await auth0.logout({ logoutParams: { federated: true, returnTo: `${window.location.origin}/login` } });
}
```

## Gotchas

- There is no `startEnterpriseLogin` in this SDK. `isFederatedDomain` is a package export, not a client method, and resolves `false` on failure: treat `false` as "use the existing login".
- Plain spa-js does not process the callback itself: call `handleRedirectCallback()` on the `redirect_uri` load.
- Tokens live in memory. A full page navigation (`location.assign`, `href`, a plain link) empties the cache; the SDK then restores the user only through `prompt=none` silent auth, which needs a live Auth0 session (and, where the browser blocks third-party cookies, a custom domain). So after the callback, render the signed-in view in the same page load or route client-side. Don't switch to `cacheLocation: 'localstorage'` to work around it.
- Every existing guard or protected view must also accept the SDK user (`await auth0.isAuthenticated()`, then `getUser()`), not only the app's own session.
- No refresh token is issued. When the access token expires, `getTokenSilently` can only fall back to `prompt=none` silent auth; if that fails (`login_required`), send the user through login again.
- `logout` needs `logoutParams.federated: true`; the SDK default is not federated.
- `returnTo` (`${origin}/login` above) must be listed exactly in the application's Allowed Logout URLs (the path is case-sensitive). The SDK always sends `client_id`, so Auth0 checks it against that list.

Tenant setup (the B2B Integration, Local Resource Discovery, organizations and SSO tickets), the shared flow and logout rules, and the protocol values (`login_hint`, `org_id`, `federated`) are SDK-independent and not covered here.
