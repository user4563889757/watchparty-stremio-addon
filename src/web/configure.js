const { escapeHtml } = require('../util');
const { MOVIE_GENRES, SERIES_GENRES, MOODS, BASE_URL: BASE_URL_DEFAULT } = require('../config');

function renderConfigure({ baseUrl, room, created }) {
  const b = baseUrl || BASE_URL_DEFAULT;
  const manifestUrl = room ? `${b}/r/${room.id}/manifest.json` : `${b}/manifest.json`;
  const stremioUrl = manifestUrl.replace(/^https?:/, 'stremio:');
  const installWeb = `https://web.stremio.com/#/addons?addon=${encodeURIComponent(manifestUrl)}`;
  const roomBlock = room ? `
    <div class="card success">
      <h2>Room ready: ${escapeHtml(room.name)}</h2>
      <p class="muted">Share this link in your group chat. Everyone who installs it sees the same WatchParty picks. Room expires in 48 hours.</p>
      <label>Manifest URL (paste in Stremio &rarr; Addons &rarr; Install addon)</label>
      <div class="row"><input id="manifest" readonly value="${escapeHtml(manifestUrl)}"><button class="btn" onclick="copy('manifest')">Copy</button></div>
      <div class="actions">
        <a class="btn primary" href="${escapeHtml(stremioUrl)}">Install in Stremio</a>
        <a class="btn" href="${escapeHtml(installWeb)}" target="_blank" rel="noopener">Install via Stremio Web</a>
      </div>
      <p class="small muted">Tip: the share link <em>is</em> the addon install. No accounts, no tracking.</p>
    </div>` : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WatchParty — Stremio addon</title>
<style>
  :root{--bg:#0f1220;--card:#181c2f;--ink:#eef1ff;--muted:#a7b0d6;--accent:#7b6cff;--accent2:#4fd1a5;--line:#2a2f4a}
  *{box-sizing:border-box} body{margin:0;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:linear-gradient(180deg,#0b0e1a,#151936);color:var(--ink)}
  .wrap{max-width:860px;margin:0 auto;padding:32px 20px 60px}
  h1{font-size:2.2rem;margin:0 0 6px} h2{margin:0 0 10px;font-size:1.25rem}
  p{margin:0 0 12px} .muted{color:var(--muted)} .small{font-size:.9rem}
  .hero{margin-bottom:22px} .badge{display:inline-block;background:#23284a;color:#c9d1ff;padding:4px 10px;border-radius:999px;font-size:.8rem;margin-bottom:10px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:18px} @media(max-width:720px){.grid{grid-template-columns:1fr}}
  .card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px;margin:16px 0}
  .card.success{border-color:#2f7a5f;box-shadow:0 0 0 1px #2f7a5f44}
  label{display:block;font-size:.9rem;color:var(--muted);margin:10px 0 6px}
  input,select{width:100%;padding:11px 12px;border-radius:10px;border:1px solid #3a4066;background:#101426;color:var(--ink);font:inherit}
  .row{display:flex;gap:10px} .row input{flex:1}
  .actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
  .btn{display:inline-block;padding:11px 16px;border-radius:10px;border:1px solid #4a5180;background:#23284a;color:var(--ink);text-decoration:none;cursor:pointer;font:inherit}
  .btn.primary{background:var(--accent);border-color:var(--accent);color:white;font-weight:600}
  .btn:hover{filter:brightness(1.08)}
  .pill{display:inline-block;background:#20264a;padding:6px 10px;border-radius:999px;margin:4px 6px 0 0;font-size:.85rem;color:#d7dcff}
  footer{margin-top:28px;color:var(--muted);font-size:.85rem}
  .note{font-size:.85rem;color:var(--muted);margin-top:10px}
  ul{margin:8px 0 0 18px;color:var(--muted)}
</style>
</head>
<body>
<div class="wrap">
  <div class="hero">
    <span class="badge">Discovery-only &middot; Open source &middot; No tracking</span>
    <h1>WatchParty</h1>
    <p class="muted">A Stremio addon that answers “what do we watch?” Create a room, share one link, and everyone gets the same movie/series picks. Plays using the stream addons you already have &mdash; WatchParty adds no streams.</p>
  </div>

  ${roomBlock}

  <div class="grid">
    <div class="card">
      <h2>Create a group room</h2>
      <p class="muted small">Pick a vibe. Get a shareable install link for your group chat.</p>
      <form method="POST" action="/api/rooms/form">
        <label>Room name</label>
        <input name="name" placeholder="Friday Movie Night" maxlength="60" value="Movie Night">
        <label>Type</label>
        <select name="type"><option value="movie">Movies</option><option value="series">Series</option></select>
        <label>Mood</label>
        <select name="mood">
          ${Object.entries(MOODS).map(([k,v])=>`<option value="${k}">${escapeHtml(v.label)}</option>`).join('')}
        </select>
        <label>Max runtime (movies)</label>
        <select name="maxRuntime">
          <option value="any">Any</option>
          <option value="90">Up to 90 min</option>
          <option value="120" selected>Up to 120 min</option>
          <option value="150">Up to 150 min</option>
        </select>
        <label>Preferred genres (comma-separated, optional)</label>
        <input name="genres" placeholder="Comedy, Drama">
        <div class="actions"><button class="btn primary" type="submit">Create room link</button></div>
      </form>
      <p class="note">Rooms expire after 48 hours. No account needed.</p>
    </div>

    <div class="card">
      <h2>Just install the base addon</h2>
      <p class="muted small">Use WatchParty solo — curated picks for movies & series, no room needed.</p>
      <label>Base manifest URL</label>
      <div class="row"><input id="base" readonly value="${escapeHtml(b + '/manifest.json')}"><button class="btn" onclick="copy('base')">Copy</button></div>
      <div class="actions">
        <a class="btn" href="${escapeHtml((b+'/manifest.json').replace(/^https?:/,'stremio:'))}">Install base addon</a>
      </div>
      <div style="margin-top:16px">
        <span class="pill">Movies + Series</span>
        <span class="pill">No streams</span>
        <span class="pill">No tracking</span>
        <span class="pill">Open source (AGPL)</span>
      </div>
      <h2 style="margin-top:18px">How it works</h2>
      <ul>
        <li>Create a room and share the manifest link.</li>
        <li>Friends install it in Stremio (paste the URL in Addons).</li>
        <li>Everyone sees the same “WatchParty Picks” catalog.</li>
        <li>Open a title and play it with your existing stream addons.</li>
      </ul>
    </div>
  </div>

  <div class="card">
    <h2>Ethical &amp; open</h2>
    <p class="muted small">WatchParty is discovery-only: it recommends titles (TMDB/metadata) and never provides or links to streams/torrents. No ads, no data selling, no behavioral tracking, no pay-to-rank. Rooms auto-expire. The code is open source (AGPL-3.0) so you can self-host the full thing.</p>
    <p class="muted small"><strong>Sustainable hosting:</strong> the core stays free/self-hostable. Paid hosted plans (optional) fund running the public instance: saved/recurring rooms &amp; club features — never paywalled ranking or locked core features.</p>
  </div>

  <footer>WatchParty v0.1.0 &middot; Metadata via TMDB (attribution) when configured; works with built-in picks otherwise. Not affiliated with Stremio or TMDB.</footer>
</div>
<script>
function copy(id){ const el=document.getElementById(id); el.select(); el.setSelectionRange(0,99999); navigator.clipboard.writeText(el.value).then(()=>{});
  const b=event.target; const t=b.textContent; b.textContent='Copied!'; setTimeout(()=>b.textContent=t,1200);
}
</script>
</body>
</html>`;
}

module.exports = { renderConfigure };
