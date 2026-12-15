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

Call `logout()` before a different user logs in on the same browser. If a different user logs in without it, the SDK clears the previous user's tokens from its cache, but their Auth0 session stays active until `logout()`, so silent authentication can still return that user.
