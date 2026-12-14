const { parseExtra, normalizeGenres } = require('../util');
const { rankItems, toMetaPreview } = require('../ranking');
const { DATA_PROVIDER, TMDB_API_KEY } = require('../config');
const mock = require('../providers/mock');
const tmdb = require('../providers/tmdb');

async function getCatalog({ type, id, extra, room }) {
  // only our catalogs
  if (id !== 'watchparty_movie' && id !== 'watchparty_series') {
    return { metas: [] };
  }
  const e = parseExtra(extra);
  const skip = Number(e.skip || 0) || 0;
  const genre = e.genre ? String(e.genre) : null;
  const search = e.search ? String(e.search).toLowerCase() : null;

  // Determine effective config: room overrides defaults; extra.genre refines
  const effectiveRoom = room ? { ...room } : { mood: 'anything', maxRuntime: null, genres: [], seed: 1, name: 'WatchParty' };
  if (genre) effectiveRoom.genres = normalizeGenres([genre, ...(effectiveRoom.genres || [])]).slice(0, 4);

  let items = [];
  const useTmdb = DATA_PROVIDER === 'tmdb' && TMDB_API_KEY;
  if (useTmdb) {
    try {
      items = await tmdb.discover({ type, genres: effectiveRoom.genres, maxRuntime: effectiveRoom.maxRuntime, mood: effectiveRoom.mood });
    } catch (err) {
      console.error('[watchparty] TMDB failed, falling back to mock:', err.message);
      items = await mock.discover({ type });
    }
  } else {
    items = await mock.discover({ type });
  }

  // search filter (simple)
  if (search) {
    items = items.filter(it => (it.name || '').toLowerCase().includes(search) || (it.description || '').toLowerCase().includes(search));
  }

  // genre filter (when user picked genre extra but we used mock / or to be safe)
  if (genre) {
    const gl = genre.toLowerCase();
    items = items.filter(it => (it.genres || []).some(g => g.toLowerCase() === gl) || (it.genres || []).length === 0 ? true : (it.genres || []).some(g => g.toLowerCase().includes(gl)));
  }

  const ranked = rankItems(items, effectiveRoom, e);
  const pageSize = 20;
  const page = ranked.slice(skip, skip + pageSize).map(it => toMetaPreview(it, effectiveRoom));

  return {
    metas: page,
    cacheMaxAge: 600,
    staleRevalidate: 3600,
    staleError: 86400
  };
}

module.exports = { getCatalog };
