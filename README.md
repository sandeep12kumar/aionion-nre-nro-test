# Aionion Capital — NRI account opening — TEST MODE frontends

Click-through test build for the requirements team: the same steps and screens as live, filled with one
fixed sample application (read-only). No database, emails, OTPs, payments or e-signs — those are simulated.
The video IPV call is real (browser to browser via PeerJS), and the PDFs come from the test Lambda.

```
rm-portal/       Relationship Manager's portal   -> https://<app>/
client-portal/   client's portal               -> https://<app>/nri/
server/demo/     the sample application + images both portals display (data only)
amplify.yml      builds both into ONE Amplify app (not a monorepo app)
```

Edit `server/demo/demoApplication.json` to change what testers see (keep it in step with the test
Lambda's copy, which fills the PDFs).

## Run locally

```
cd rm-portal     && npm install && npm run dev   # http://localhost:5173
cd client-portal && npm install && npm run dev   # http://localhost:5174/nri/
```

Both expect the test API on http://localhost:5077/api (`.env`), or set `VITE_API_BASE_URL`.

## Amplify (one app for both portals)

Connect the repo as a normal app (do not tick "monorepo"). Environment variable:
`VITE_API_BASE_URL` = test Lambda URL + `/api`. Rewrites and redirects, in this order:

| Source | Target | Type |
|---|---|---|
| `</^\/nri\/[^.]*$/>` | `/nri/index.html` | 200 (Rewrite) |
| `</^[^.]+$/>` | `/index.html` | 200 (Rewrite) |

Optional: `VITE_PEERJS_HOST` / `_PORT` / `_PATH` / `_KEY`, `VITE_ICE_SERVERS` (own PeerJS server / TURN).
