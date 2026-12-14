const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DB_PATH = ':memory:'; // won't work with node:sqlite file path style; use temp file
const fs = require('fs');
const path = require('path');
const os = require('os');
const tmp = path.join(os.tmpdir(), `watchparty-test-${Date.now()}.db`);
process.env.DB_PATH = tmp;
process.env.DATA_PROVIDER = 'mock';

const { buildManifest } = require('../src/addon/manifest');
const { createRoom, getRoom } = require('../src/rooms');
const { getCatalog } = require('../src/addon/catalog');
const { rankItems } = require('../src/ranking');

test('manifest has required fields', () => {
  const m = buildManifest(null);
  assert.equal(m.id, 'community.watchparty.picks');
  assert.equal(m.version, '0.1.0');
  assert.ok(m.name);
  assert.ok(m.description);
  assert.deepEqual(m.types, ['movie', 'series']);
  assert.deepEqual(m.resources, ['catalog']);
  assert.equal(m.catalogs.length, 2);
  assert.equal(m.behaviorHints.configurable, true);
  assert.equal(m.behaviorHints.p2p, false);
});

test('room manifest is personalized', () => {
  const room = { id:'abc', name:'Friday Night', mood:'funny', maxRuntime:120, genres:['Comedy'], seed:42 };
  const m = buildManifest(room);
  assert.match(m.name, /Friday Night/);
  assert.match(m.catalogs[0].name, /Friday Night/);
});

test('create and get room', () => {
  const room = createRoom({ name:'Test', type:'movie', mood:'funny', maxRuntime:'120', genres:'Comedy,Drama' });
  assert.ok(room.id);
  assert.equal(room.name, 'Test');
  assert.deepEqual(room.genres, ['Comedy', 'Drama']);
  const got = getRoom(room.id);
  assert.equal(got.id, room.id);
});

test('catalog returns metas for movie and series', async () => {
  const movie = await getCatalog({ type:'movie', id:'watchparty_movie', extra:{} , room:null });
  assert.ok(Array.isArray(movie.metas));
  assert.ok(movie.metas.length > 0);
  assert.ok(movie.metas[0].id.startsWith('tt'));
  assert.equal(movie.metas[0].type, 'movie');

  const series = await getCatalog({ type:'series', id:'watchparty_series', extra:{} , room:null });
  assert.ok(series.metas.length > 0);
  assert.equal(series.metas[0].type, 'series');
});

test('ranking is deterministic per room seed', () => {
  const items = [
    { id:'tt1', type:'movie', name:'A', genres:['Comedy'], imdbRating:'7.0', runtime:100 },
    { id:'tt2', type:'movie', name:'B', genres:['Comedy'], imdbRating:'8.0', runtime:100 },
    { id:'tt3', type:'movie', name:'C', genres:['Drama'], imdbRating:'9.0', runtime:100 },
  ];
  const room = { mood:'funny', genres:['Comedy'], maxRuntime:120, seed:123 };
  const a = rankItems(items, room).map(x=>x.id);
  const b = rankItems(items, room).map(x=>x.id);
  assert.deepEqual(a, b);
  assert.equal(a[0], 'tt2'); // comedy + higher rating
});

test('cleanup temp db', () => {
  try { fs.unlinkSync(tmp); } catch {}
});
