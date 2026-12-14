# WatchParty — Stremio addon (discovery-only)

WatchParty is a shareable "what do we watch?" addon for [Stremio](https://www.stremio.com/).  
Create a room, share one manifest link, and everyone in the group sees the same movie/series picks.  
**Discovery-only:** WatchParty provides catalogs/metadata only — **no streams, no torrents, no P2P**. Playback uses the stream addons the user already has installed.

## Why it spreads (the viral loop)

1. Host opens `/configure`, picks a mood/runtime/genres.
2. WatchParty creates a room and shows a **manifest URL** + "Install in Stremio" link.
3. Host drops the link in a group chat.
4. Friends install the addon from that URL and see the same "WatchParty: <room>" catalog.
5. The group picks a title and plays it using their existing Stremio stream addons.

The share *is* the install.

## Features (MVP)

- Movies + series catalogs (`/catalog/movie/watchparty_movie.json`, `/catalog/series/watchparty_series.json`)
- Shareable room links: `/r/<roomId>/manifest.json` (same picks per room, deterministic)
- Config/landing page: `/configure` (create a room, copy/install manifest URL)
- Genre + skip extras (Stremio catalog extras)
- Deterministic ranking (mood/genre/runtime fit + seeded room shuffle) — no pay-to-rank
- Works with **no API key** via built-in sample picks (`DATA_PROVIDER=mock`)
- Real metadata via TMDB when `TMDB_API_KEY` is set
- Rooms auto-expire after 48h, no accounts, no tracking, no ads

## Quick start (local)

```bash
cd watchparty
npm install
cp .env.example .env   # optional: add TMDB_API_KEY
npm start
```

Then open:

- Configure / create room: http://127.0.0.1:7000/configure
- Base manifest: http://127.0.0.1:7000/manifest.json

Install in Stremio: open Stremio → Addons → paste the manifest URL (or use the Install button on `/configure`).

## Configuration

`.env`:

```env
PORT=7000
BASE_URL=http://127.0.0.1:7000          # set to your public HTTPS URL when deployed
TMDB_API_KEY=                           # https://www.themoviedb.org/settings/api (free)
DATA_PROVIDER=tmdb                      # tmdb | mock
```

- No `TMDB_API_KEY` → falls back to mock sample data automatically.
- For real/public use, set `BASE_URL` to your public HTTPS domain.

## How to publish on Stremio

Stremio addons are installed by manifest URL (there is no closed "app store" required).

1. Deploy this server to a public **HTTPS** URL (see Docker below).
2. Confirm the manifest is reachable: `https://your-domain/manifest.json`.
3. Confirm CORS works (this server enables `Access-Control-Allow-Origin: *`).
4. Test install by pasting the manifest URL into Stremio (desktop/web) or via `/configure` → "Install in Stremio".
5. (Optional) Announce/submit the manifest URL to community addon directories/lists.
6. (Optional, from SDK) publish to central when public: `publishToCentral('https://your-domain/manifest.json')`.

Manifest linter (community): https://stremio-addon-linter.vercel.app/ (or any current linter) — verify before submitting.

## Docker (self-host)

```bash
docker compose up --build
```

This runs the addon on port 7000. Put it behind Caddy/Nginx for HTTPS and set `BASE_URL=https://your-domain`.

Example Caddyfile:

```
your-domain.com {
  reverse_proxy watchparty:7000
}
```

## Project structure

```
src/
  index.js            # Express server, routes, room endpoints
  config.js           # env/config
  rooms.js            # SQLite room store (48h TTL, no PII)
  ranking.js          # deterministic ranking + "why this fits" blurb
  util.js
  addon/manifest.js   # Stremio manifest (movie+series, configurable)
  addon/catalog.js    # catalog handler
  providers/mock.js   # built-in sample IMDB picks
  providers/tmdb.js   # TMDB discover adapter (optional)
  web/configure.js    # landing/config page
public/               # static assets (add logo/bg here)
test/                 # node:test
```

## Ethical & privacy

- Discovery-only. **No streams, no torrents, no piracy facilitation.**
- No accounts for guests, no ads, no behavioral tracking, no data selling.
- No pay-to-rank; ranking is deterministic and transparent.
- Rooms store only the room config (name/mood/genres) and expire after 48h. No personal profiles.
- TMDB is used only for metadata when configured; show TMDB attribution where required.

## Monetization (open-core, ethical)

The full addon is free and self-hostable (AGPL-3.0). Sustainable revenue comes from **convenience/hosting**, not lock-in:
- **Free/self-host:** full core, same ranking/features.
- **Hosted Pro (optional):** saved/recurring rooms, custom branding, calendar export.
- **Community (optional):** club/Discord page, multiple hosts, aggregate-only stats.

No ads. No data monetization. No paid ranking.

## Development

```bash
npm test
npm run dev
```

## License

AGPL-3.0-only. See `LICENSE`.  
Not affiliated with Stremio or TMDB.
