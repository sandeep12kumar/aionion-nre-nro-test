# Aionion Capital — NRI account opening — TEST MODE frontends

Click-through test build for the requirements team: the same steps and screens as live, filled with one
fixed sample application (read-only). No database, emails, OTPs, payments or e-signs — those are simulated.
The video IPV call is real (browser to browser via PeerJS), and the PDFs come from the test Lambda.

```
rm-portal/       Relationship Manager's portal   -> Amplify app 1
client-portal/   client's portal (base /nri/)    -> Amplify app 2
server/demo/     the sample application + images both portals display (data only)
amplify.yml      Amplify build settings for both apps (monorepo)
```

Edit `server/demo/demoApplication.json` to change what testers see (keep it in step with the test
Lambda's copy, which fills the PDFs).

## Run locally

```
cd rm-portal     && npm install && npm run dev   # http://localhost:5173
cd client-portal && npm install && npm run dev   # http://localhost:5174/nri/
```

Both expect the test API on http://localhost:5077/api (`.env`), or set `VITE_API_BASE_URL`.

## Build settings (Amplify environment variables)

| App | Variable | Value |
|---|---|---|
| both | `VITE_API_BASE_URL` | test Lambda URL + `/api` |
| rm-portal | `VITE_CLIENT_PORTAL_URL` | client portal address including `/nri` |
| both (optional) | `VITE_PEERJS_HOST` / `_PORT` / `_PATH` / `_KEY`, `VITE_ICE_SERVERS` | own PeerJS server / TURN |
