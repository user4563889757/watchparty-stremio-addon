const { TMDB_API_KEY } = require('../config');

const BASE = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p/w500';

// TMDB genre id maps (common subset)
const MOVIE_GENRE_IDS = { Action:28, Adventure:12, Animation:16, Comedy:35, Crime:80, Documentary:99, Drama:18, Family:10751, Fantasy:14, History:36, Horror:27, Music:10402, Mystery:9648, Romance:10749, 'Science Fiction':878, Thriller:53, War:10752, Western:37 };
const SERIES_GENRE_IDS = { 'Action & Adventure':10759, Animation:16, Comedy:35, Crime:80, Documentary:99, Drama:18, Family:10751, Kids:10762, Mystery:9648, 'Sci-Fi & Fantasy':10765, 'War & Politics':10768, Western:37 };

async function tmdb(path, params = {}) {
  if (!TMDB_API_KEY) throw new Error('TMDB_API_KEY missing');
  const url = new URL(BASE + path);
  url.searchParams.set('api_key', TMDB_API_KEY);
  url.searchParams.set('language', 'en-US');
  url.searchParams.set('include_adult', 'false');
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, { headers: { 'accept': 'application/json' } });
  if (!res.ok) throw new Error(`TMDB ${res.status} ${path}`);
  return res.json();
}

async function discover({ type, genres = [], maxRuntime, mood }) {
  const isSeries = type === 'series';
  const genreMap = isSeries ? SERIES_GENRE_IDS : MOVIE_GENRE_IDS;
  const genreIds = genres.map(g => genreMap[g]).filter(Boolean);
  const params = {
    sort_by: mood === 'feel-good' || mood === 'thoughtful' ? 'vote_average.desc' : 'popularity.desc',
    'vote_count.gte': mood === 'feel-good' || mood === 'thoughtful' ? 400 : 200,
    page: 1
  };
  if (genreIds.length) params.with_genres = genreIds.join(',');
  if (!isSeries && maxRuntime) params['with_runtime.lte'] = maxRuntime;
  const data = await tmdb(isSeries ? '/discover/tv' : '/discover/movie', params);
  const results = (data.results || []).slice(0, 30);
  // Resolve IMDB ids (needed for Stremio interop)
  const mapped = [];
  for (const item of results) {
    try {
      const ext = await tmdb(`/${isSeries ? 'tv' : 'movie'}/${item.id}/external_ids`);
      const imdb = ext.imdb_id;
      if (!imdb) continue;
      mapped.push({
        id: imdb,
        type,
        name: isSeries ? item.name : item.title,
        poster: item.poster_path ? IMG + item.poster_path : `https://images.metahub.space/poster/medium/${imdb}/img`,
        genres: namesFromIds(item.genre_ids || [], genreMap),
        releaseInfo: String((isSeries ? item.first_air_date : item.release_date) || '').slice(0, 4) || undefined,
        imdbRating: item.vote_average ? item.vote_average.toFixed(1) : undefined,
        runtime: undefined,
        description: item.overview || undefined
      });
      if (mapped.length >= 20) break;
    } catch (_) { /* skip item */ }
  }
  return mapped;
}

function namesFromIds(ids, map) {
  const inv = Object.entries(map).reduce((a,[k,v]) => (a[v]=k,a), {});
  return ids.map(id => inv[id]).filter(Boolean);
}

module.exports = { discover };
