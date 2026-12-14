const { seededShuffle } = require('./util');
const { MOODS } = require('./config');

function genreMatchScore(itemGenres = [], wanted = [], mood) {
  const wantedSet = new Set((wanted || []).map(g => g.toLowerCase()));
  const bias = new Set(((MOODS[mood] && MOODS[mood].genresBias) || []).map(g => g.toLowerCase()));
  let score = 0;
  for (const g of itemGenres) {
    const gl = g.toLowerCase();
    if (wantedSet.has(gl)) score += 3;
    if (bias.has(gl)) score += 1.5;
  }
  return score;
}

function runtimeFit(runtime, maxRuntime) {
  if (!maxRuntime || !runtime) return 0.5;
  if (runtime <= maxRuntime) return 1;
  if (runtime <= maxRuntime + 15) return 0.4;
  return -1;
}

function rankItems(items, room, extra = {}) {
  const wantedGenres = (room && room.genres && room.genres.length) ? room.genres : (extra.genre ? [extra.genre] : []);
  const mood = (room && room.mood) || 'anything';
  const maxRuntime = room ? room.maxRuntime : null;

  const scored = items.map(item => {
    const rating = parseFloat(item.imdbRating || item.rating || '7') || 7;
    const voteNorm = Math.min(rating / 10, 1);
    const gScore = genreMatchScore(item.genres, wantedGenres, mood);
    const rt = runtimeFit(item.runtime, maxRuntime);
    const s = (gScore * 0.45) + (voteNorm * 0.35) + (rt * 0.20);
    return { item, s };
  });

  // stable order per room: sort by score desc then seeded tie-break
  const seed = (room && room.seed) || 1;
  const shuffled = seededShuffle(scored, seed);
  shuffled.sort((a, b) => b.s - a.s);
  return shuffled.map(x => x.item);
}

function toMetaPreview(item, room) {
  const why = buildWhy(item, room);
  return {
    id: item.id,
    type: item.type,
    name: item.name,
    poster: item.poster,
    posterShape: 'poster',
    genres: item.genres,
    releaseInfo: item.releaseInfo,
    imdbRating: item.imdbRating,
    description: why
  };
}

function buildWhy(item, room) {
  const parts = [];
  if (room && room.mood && room.mood !== 'anything') parts.push(MOODS[room.mood].label);
  if (room && room.maxRuntime) parts.push(`<= ${room.maxRuntime} min`);
  if (room && room.genres && room.genres.length) parts.push(room.genres.join('/'));
  const base = item.description || '';
  const tag = parts.length ? `WatchParty pick (${parts.join(' · ')}). ` : 'WatchParty pick. ';
  return (tag + base).slice(0, 320);
}

module.exports = { rankItems, toMetaPreview, buildWhy };
