const express = require('express');
const path = require('path');
const { addonBuilder, getRouter, publishToCentral } = require('stremio-addon-sdk');
const { buildManifest } = require('./addon/manifest');
const { getCatalog } = require('./addon/catalog');
const { createRoom, getRoom, deleteExpired } = require('./rooms');
const { renderConfigure } = require('./web/configure');
const { PORT, BASE_URL } = require('./config');
const { normalizeGenres, escapeHtml } = require('./util');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// CORS (needed for Stremio web / linter)
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

app.use('/public', express.static(path.join(__dirname, '..', 'public')));

// --- base addon (no room) ---
function makeAddonInterface(room) {
  const manifest = buildManifest(room || null);
  const builder = new addonBuilder(manifest);
  builder.defineCatalogHandler(({ type, id, extra }) => getCatalog({ type, id, extra, room: room || null }));
  return builder.getInterface();
}

const baseInterface = makeAddonInterface(null);
const baseRouter = getRouter(baseInterface);

// Mount base addon at root (serves /manifest.json, /catalog/...)
app.use((req, res, next) => {
  // let our custom routes win for /configure and /r/ and /api/
  if (req.path === '/configure' || req.path.startsWith('/api/') || req.path.startsWith('/r/')) return next();
  return baseRouter(req, res, next);
});

// --- room-scoped addon ---
app.get('/r/:room/manifest.json', (req, res) => {
  const room = getRoom(req.params.room);
  if (!room) return res.status(404).json({ err: 'room not found or expired' });
  res.setHeader('Cache-Control', 'no-cache');
  return res.json(buildManifest(room));
});

async function handleRoomCatalog(req, res) {
  const room = getRoom(req.params.room);
  if (!room) return res.status(404).json({ err: 'room not found or expired' });
  try {
    const extra = req.params.extra ? req.params.extra : {};
    const result = await getCatalog({ type: req.params.type, id: req.params.id, extra, room });
    res.setHeader('Cache-Control', `max-age=${result.cacheMaxAge || 300}, public`);
    return res.json(result);
  } catch (e) {
    console.error('[watchparty] catalog error', e);
    return res.json({ metas: [] });
  }
}
app.get('/r/:room/catalog/:type/:id.json', handleRoomCatalog);
app.get('/r/:room/catalog/:type/:id/:extra.json', handleRoomCatalog);

// --- configure / landing ---
app.get('/configure', (req, res) => {
  const room = req.query.room ? getRoom(String(req.query.room)) : null;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(renderConfigure({ baseUrl: BASE_URL, room, created: !!room }));
});

// also support /:config/configure (SDK pattern) - redirect to main configure
app.get('/:config/configure', (req, res) => res.redirect('/configure'));

// --- room creation API ---
app.post('/api/rooms', (req, res) => {
  try {
    const body = req.body || {};
    const room = createRoom({
      name: body.name,
      type: body.type,
      mood: body.mood,
      maxRuntime: body.maxRuntime,
      genres: normalizeGenres(body.genres)
    });
    const manifestUrl = `${BASE_URL}/r/${room.id}/manifest.json`;
    return res.json({
      ok: true,
      room,
      manifestUrl,
      stremioUrl: manifestUrl.replace(/^https?:/, 'stremio:'),
      installWebUrl: `https://web.stremio.com/#/addons?addon=${encodeURIComponent(manifestUrl)}`
    });
  } catch (e) {
    console.error('[watchparty] create room error', e);
    return res.status(500).json({ ok: false, error: 'failed to create room' });
  }
});

// HTML form fallback
app.post('/api/rooms/form', (req, res) => {
  try {
    const body = req.body || {};
    const room = createRoom({
      name: body.name,
      type: body.type,
      mood: body.mood,
      maxRuntime: body.maxRuntime,
      genres: normalizeGenres(body.genres)
    });
    return res.redirect(`/configure?room=${encodeURIComponent(room.id)}`);
  } catch (e) {
    console.error('[watchparty] create room form error', e);
    return res.status(500).send('Failed to create room');
  }
});

app.get('/api/rooms/:id', (req, res) => {
  const room = getRoom(req.params.id);
  if (!room) return res.status(404).json({ ok: false, error: 'not found' });
  return res.json({ ok: true, room });
});

// health
app.get('/healthz', (req, res) => res.json({ ok: true, name: 'watchparty', version: '0.1.0' }));

// root
app.get('/', (req, res) => res.redirect('/configure'));

// periodic cleanup
setInterval(() => { try { deleteExpired(); } catch (_) {} }, 60 * 60 * 1000).unref();

const server = app.listen(PORT, () => {
  console.log(`WatchParty addon running at ${BASE_URL}`);
  console.log(`Manifest:   ${BASE_URL}/manifest.json`);
  console.log(`Configure:  ${BASE_URL}/configure`);
  // publishToCentral can be enabled when publicly reachable:
  // if (BASE_URL.startsWith('https://')) publishToCentral(`${BASE_URL}/manifest.json`).catch(()=>{});
});

module.exports = { app, server };
