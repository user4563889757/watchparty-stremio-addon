const { MOVIE_GENRES, SERIES_GENRES } = require('../config');

const BASE = {
  id: 'community.watchparty.picks',
  version: '0.1.0',
  name: 'WatchParty',
  description: 'WatchParty — shareable group movie-night picks. Discovery-only (no streams). Click a pick and play it with your existing Stremio addons.',
  logo: 'https://dl.strem.io/addon-logo.png',
  background: 'https://dl.strem.io/addon-background.jpg',
  contactEmail: 'watchparty@example.com',
  resources: ['catalog'],
  types: ['movie', 'series'],
  idPrefixes: ['tt'],
  behaviorHints: { configurable: true, configurationRequired: false, adult: false, p2p: false },
  config: [
    { key: 'roomName', type: 'text', title: 'Room name', default: 'Movie Night' },
    { key: 'mood', type: 'select', title: 'Mood', options: ['anything','feel-good','intense','funny','scary','thoughtful'], default: 'anything' },
    { key: 'maxRuntime', type: 'select', title: 'Max runtime (minutes, movie)', options: ['any','90','120','150'], default: '120' },
    { key: 'genres', type: 'text', title: 'Preferred genres (comma-separated)', default: '' }
  ]
};

function buildManifest(room) {
  const nameSuffix = room ? ` — ${room.name}` : '';
  const desc = room
    ? `WatchParty room "${room.name}" (${room.mood}${room.maxRuntime ? ', <='+room.maxRuntime+'min' : ''}). Discovery-only catalog — no streams.`
    : BASE.description;
  return {
    ...BASE,
    name: `WatchParty${nameSuffix}`.slice(0, 60),
    description: desc,
    catalogs: [
      {
        type: 'movie',
        id: 'watchparty_movie',
        name: room ? `WatchParty: ${room.name}`.slice(0, 45) : 'WatchParty Movies',
        extra: [
          { name: 'genre', isRequired: false, options: MOVIE_GENRES },
          { name: 'skip', isRequired: false }
        ]
      },
      {
        type: 'series',
        id: 'watchparty_series',
        name: room ? `WatchParty: ${room.name}`.slice(0, 45) : 'WatchParty Series',
        extra: [
          { name: 'genre', isRequired: false, options: SERIES_GENRES },
          { name: 'skip', isRequired: false }
        ]
      }
    ]
  };
}

module.exports = { buildManifest, BASE };
