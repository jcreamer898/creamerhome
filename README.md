# CreamerHome (HomeHub)

Self-hosted HomeHub dashboard built with React + Remix-style React Router framework mode.

## Current Integrations

- Philips Hue (local bridge API v2)
- Outlook Calendar (Microsoft Graph via OAuth sign-in)

## Run Locally

```bash
npm install
npm run dev
```

Then open `http://localhost:5173`.

## App Structure

- Dashboard: `/`
- Hue settings: `/settings/hue`
- Calendar settings: `/settings/calendar`
- Microsoft auth endpoints: `/auth/microsoft` and `/auth/logout`

## Configuration Notes

### Philips Hue

1. Open **Settings → Hue**
2. Run **Discover Bridge** or enter bridge IP manually
3. Press the physical bridge button
4. Click **Pair (Press Bridge Button)**

### Outlook / Microsoft Graph

1. Register an app in Azure AD (Microsoft Entra ID)
2. Add redirect URI for web app:
   - `http://localhost:5173/auth/microsoft/callback` (dev)
   - Your deployed URL + `/auth/microsoft/callback` (prod)
3. Enable access token issuance and add delegated permissions: `User.Read` and `Calendars.Read`
4. Create a client secret and copy the value
5. Copy the app's **Client ID** (and optional **Tenant ID**)
6. Open **Settings → Calendar**, save config, then click **Sign in with Microsoft**
7. Set `MICROSOFT_CLIENT_SECRET` in your `.env`
8. Calendar events are now scoped to the logged-in Microsoft user session

## Data Storage

- SQLite database file: `homehub.db` in the repo root
- Override path with `HOMEHUB_DB_PATH`

## Session/Auth Configuration

- Set `SESSION_SECRET` for secure cookie signing in production
- If omitted locally, a development fallback secret is used
- Optional env defaults: `MICROSOFT_CLIENT_ID` and `MICROSOFT_TENANT_ID`
- Required for OAuth code exchange: `MICROSOFT_CLIENT_SECRET`

## Build

```bash
npm run typecheck
npm run build
```
