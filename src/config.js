const PORT = Number(process.env.PORT || 7000);
const BASE_URL = (process.env.BASE_URL || `http://127.0.0.1:${PORT}`).replace(/\/$/, '');
const TMDB_API_KEY = (process.env.TMDB_API_KEY || '').trim();
const DATA_PROVIDER = (process.env.DATA_PROVIDER || (TMDB_API_KEY ? 'tmdb' : 'mock')).trim().toLowerCase();
const ROOM_TTL_HOURS = 48;

const MOODS = {
  'anything':   { label: 'Anything',       sort: 'popularity.desc',    voteMin: 200 },
  'feel-good':  { label: 'Feel-good',      sort: 'vote_average.desc',  voteMin: 500, genresBias: ['Comedy', 'Family', 'Animation', 'Romance', 'Music'] },
  'intense':    { label: 'Intense',        sort: 'popularity.desc',    voteMin: 300, genresBias: ['Thriller', 'Action', 'Crime', 'War', 'Mystery'] },
  'funny':      { label: 'Funny',          sort: 'popularity.desc',    voteMin: 300, genresBias: ['Comedy'] },
  'scary':      { label: 'Scary',          sort: 'popularity.desc',    voteMin: 200, genresBias: ['Horror', 'Thriller'] },
  'thoughtful': { label: 'Thoughtful',     sort: 'vote_average.desc',  voteMin: 400, genresBias: ['Drama', 'Documentary', 'History'] }
};

const MOVIE_GENRES = ['Action','Adventure','Animation','Comedy','Crime','Documentary','Drama','Family','Fantasy','History','Horror','Music','Mystery','Romance','Science Fiction','Thriller','War','Western'];
const SERIES_GENRES = ['Action & Adventure','Animation','Comedy','Crime','Documentary','Drama','Family','Kids','Mystery','Sci-Fi & Fantasy','War & Politics','Western'];

module.exports = { PORT, BASE_URL, TMDB_API_KEY, DATA_PROVIDER, ROOM_TTL_HOURS, MOODS, MOVIE_GENRES, SERIES_GENRES };
