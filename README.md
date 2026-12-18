# Goongoonalo Smart Links

Make one shareable link per song. Upload the cover, paste the song's streaming links, and publish a page like `yourdomain.com/l/dz` that lists every platform.

- **Frontend:** React 19 + Vite. There are two pages: the builder (`/create`) and the public smart link page (`/l/<slug>`; the older `/<slug>` still works).
- **Backend:** Node.js + Express. It provides a JSON API, cover uploads, view and click counts, and social-preview tags for every link.
- **Storage:** a JSON file plus an uploads folder in `data/`. There's no database to set up. `server/store.js` is the only file to change if you move to one.

Requires Node.js 20.11 or newer.

## Run it

```bash
npm install
npm run dev                  # development with hot reload: http://localhost:3000/create
```

For production:

```bash
npm run build                # builds the React pages into dist/
npm start                    # serves dist/ + API on PORT (default 3000)
```

## Creating a smart link

1. **Cover art**: drop in the square cover. It's resized to 1400px in the browser before upload.
2. **Song details**: title, artist(s), and optionally a custom link name (`/l/dz`) and release date.
3. **Streaming links**: paste all the links at once, in any format. Text such as "Listen to DZ here: https://gaana.com/…" works too. Platforms are detected and sorted automatically. If the pasted text has a short line with no link (like `DZ`), it fills in the title. You can rename buttons, reorder them, change the button text or remove them.
4. **Publish**: you get the live URL.

The live preview on the right shows the real smart link page, in mobile or desktop size. **Your smart links** lists every song, with views and clicks, plus Copy, Open, Edit and Delete buttons. Editing keeps the same URL.

## Going live (for the backend team)

| Env var | Purpose |
| --- | --- |
| `PORT` | Port to listen on (default `3000`). |
| `ADMIN_KEY` | **Set this in production.** Creating, editing and deleting then need the key. The builder asks for it once and remembers it. |
| `PUBLIC_URL` | The public address, e.g. `https://link.goongoonalo.com`. Used for share links and social previews. |
| `DATA_DIR` | Where releases and covers are stored (default `./data`). Put it on persistent storage and back it up. |

Example: `ADMIN_KEY=change-me PUBLIC_URL=https://link.goongoonalo.com npm start`. Run it behind nginx or Caddy for HTTPS, and keep it running with pm2 or systemd.

## API

| Method | Path | Auth | |
| --- | --- | --- | --- |
| GET | `/api/releases` | admin | List all releases |
| POST | `/api/releases` | admin | Create `{ title, artist, releaseDate, slug?, cover (data URL), links: [{ platform, name, url, action }] }` |
| GET / PUT / DELETE | `/api/releases/:slug` | admin | Read, update or delete one release |
| POST | `/api/releases/:slug/click` | public | Count a platform click `{ platform }` |

## Project layout

```
server/index.js          Express app: API, page routes, Vite dev middleware
server/store.js          JSON-file storage for releases and covers
src/shared/platforms.js  Link detection and platform list (add new platforms here)
src/shared/icons.js      Brand icons (Simple Icons, CC0)
src/shared/PlatformIcon.jsx
src/smartlink/           Public smart link page (React)
src/builder/             Builder app: App, CoverPicker, LinksEditor, Preview, Library
create.html, smartlink.html   Vite entry pages
data/                    Saved releases + covers (DZ is already included)
index.html               Earlier static template, kept for reference (not used)
```
# smart-link-
