# SH Live frontend

Run `npm run dev` from this directory and open `http://localhost:5173`.

Development uses `.env.development`: browser API requests go to `/api/v1`
and Socket.IO connects to the current origin. Vite proxies both to
`https://api.live-system.linkpc.net`, keeping login cookies on localhost.
Direct requests from localhost to the remote domain cannot use the backend's
`SameSite=Strict` session cookies, even with Axios `withCredentials: true`.
Use the literal `localhost` hostname for the browser's Secure cookie exception.

Restart Vite after changing environment settings. Sign out and sign in again
after switching from direct API requests to the proxy to establish local cookies.
To test another backend, set `DEV_API_TARGET` in `.env.development.local`.

On the deployed backend, keep:

```env
CLIENT_ORIGIN=http://localhost:5173
FACEBOOK_OAUTH_REDIRECT_URI=https://api.live-system.linkpc.net/api/v1/facebook/oauth/callback
```

Meta's OAuth redirect and webhook URLs still point to the public backend.
The proxy changes only local frontend traffic. Keep port 5173 free; Vite exits
instead of silently changing the origin used for OAuth results.

`npm run build` uses the API URL in `.env` (or `.env.production` if present).
The Vite development proxy is not included in production builds. A deployed
frontend must share a site with the API or provide its own same-origin proxy
for the existing Strict cookies to work.
