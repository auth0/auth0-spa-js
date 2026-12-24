---
name: organizations
description: Use when adding Auth0 Organizations to a browser SPA built with @auth0/auth0-spa-js — org login, accepting invitation links, and reading org_id.
metadata:
  library_version: 2.32.0
---

# @auth0/auth0-spa-js — Organizations

**Minimum version:** 2.0.0.

Pass `organization` and `invitation` inside `authorizationParams`; the invitation route forwards the link's own `organization`. Login and callback are separate page loads, so they are separate code paths.

Login route (the invitation link's login route or a login button). It redirects away, so nothing after it runs on this page load, and it must not run on the callback page:

```js
const auth0 = await createAuth0Client({ domain, clientId, authorizationParams: { redirect_uri: window.location.origin } });

const params = new URLSearchParams(window.location.search);
const invitation = params.get('invitation');
const organization = params.get('organization');
await auth0.loginWithRedirect({
  authorizationParams: invitation && organization ? { organization, invitation } : { organization: 'org_abc123' },
});
```

Callback page (the `redirect_uri`, when Auth0 returns with `?code=&state=`). This is the app's existing callback handling and never calls `loginWithRedirect`:

```js
await auth0.handleRedirectCallback();
const orgId = (await auth0.getUser())?.org_id;
```

## Gotchas

- Switching organizations needs a new login: `loginWithRedirect({ authorizationParams: { organization } })`. The token cache isn't keyed by organization, so `getTokenSilently` with a different `organization` returns the cached token for the current one. `logout` also clears the stored organization hint.

Tenant setup (application organization settings, connections, invitation prerequisites), the invitation link format, and `org_id`/`org_name` token semantics are SDK-independent and not covered here.
