# Deploy Nero Bot on Altare

This app runs the Discord bot and web dashboard together from the repository root.

## Build and run settings

- Runtime: Node.js 20 or newer
- Root directory: `.`
- Install command: `npm ci`
- Start command: `npm start`

`npm start` launches `index.js`, which starts the bot and website. The website uses Altare's `PORT` environment variable.

## App variables

Add these under **Deployments → Settings → Variables**. Keep the values private.

- `DISCORD_TOKEN`
- `DISCORD_CLIENT_ID`
- `DISCORD_CLIENT_SECRET`
- `DISCORD_REDIRECT_URI` — set to `https://<your-app-domain>/auth/discord/callback`
- `DISCORD_OWNER_ID`
- `DISCORD_GUILD_ID`
- `SESSION_SECRET` — generate a long random value
- `API_KEY`
- `FUKU_API_KEY`
- `REMOVE_BG_API_KEY`
- `GOMERCH_ACCESS_TOKEN`
- `GOMERCH_REFRESH_TOKEN`
- `GOMERCH_STATIC_QR` (only if the payment QR feature is used)

The SQLite database files and the previous local config are not part of this repository. The app creates its databases on startup; configure backups in Altare before relying on stored data.