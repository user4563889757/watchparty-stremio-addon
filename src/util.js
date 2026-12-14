const { randomBytes } = require('crypto');

function makeRoomId() {
  // url-safe, short, easy to share
  return randomBytes(6).toString('base64url').slice(0, 8);
}

function parseExtra(extra) {
  if (!extra) return {};
  if (typeof extra === 'object') return extra;
  // SDK passes "genre=Action&skip=20" style string
  const out = {};
  for (const part of String(extra).split('&')) {
    if (!part) continue;
    const idx = part.indexOf('=');
    if (idx === -1) { out[decodeURIComponent(part)] = true; continue; }
    const k = decodeURIComponent(part.slice(0, idx));
    const v = decodeURIComponent(part.slice(idx + 1));
    out[k] = v;
  }
  return out;
}

function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

function seededRandom(seed) {
  // simple deterministic PRNG (mulberry32)
  let t = Number(seed) || 1;
  return function () {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(arr, seed) {
  const out = arr.slice();
  const rnd = seededRandom(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function normalizeGenres(input) {
  if (!input) return [];
  const raw = Array.isArray(input) ? input : String(input).split(',');
  return raw.map(s => String(s).trim()).filter(Boolean).slice(0, 4);
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

module.exports = { makeRoomId, parseExtra, clamp, seededShuffle, seededRandom, normalizeGenres, escapeHtml };
