// Простий локальний сервер: node server.js → http://localhost:5173
const http = require('http'), fs = require('fs'), path = require('path'), dns = require('dns').promises, net = require('net');
const root = __dirname, port = Number(process.env.PORT) || 5173;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8',
};

/* ---------- Читання посилання на подію (Telegram, YouTube, сайти афіш) ---------- */
const ent = s => String(s || '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const toText = h => ent(String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
const meta = (html, name) => { const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*>`, 'i')); return m ? ent((m[0].match(/content=["']([^"']*)["']/i) || [])[1] || '') : ''; };

function privateIp(ip) {
  if (net.isIPv4(ip)) { const [a, b] = ip.split('.').map(Number); return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168); }
  const l = ip.toLowerCase(); return l === '::1' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80') || l.startsWith('::ffff:127.');
}
async function fetchPage(url) {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol)) throw new Error('BAD_URL');
  const { address } = await dns.lookup(u.hostname); if (privateIp(address)) throw new Error('BAD_URL');
  const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36', 'Accept-Language': 'uk,en;q=0.8' } });
  if (!r.ok) throw new Error('HTTP_' + r.status);
  return { html: (await r.text()).slice(0, 3_000_000), url: r.url };
}
function jsonLdEvent(html) {
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const stack = [JSON.parse(m[1].trim())];
      while (stack.length) {
        const o = stack.pop(); if (!o || typeof o !== 'object') continue;
        if (Array.isArray(o)) { stack.push(...o); continue; }
        const t = [].concat(o['@type'] || []).join(' ');
        if (/Event/i.test(t) && o.startDate) {
          const loc = [].concat(o.location || [])[0] || {};
          const place = typeof loc === 'string' ? loc : [loc.name, typeof loc.address === 'string' ? loc.address : loc.address?.streetAddress].filter(Boolean).join(', ');
          return { title: ent(o.name || ''), start: String(o.startDate), place: ent(place), text: toText(o.description || '') };
        }
        if (o['@graph']) stack.push(o['@graph']);
      }
    } catch (e) { }
  }
  return null;
}
async function readLink(url) {
  const out = { url };
  // Telegram: пост каналу t.me/канал/123 → віджет з повним текстом
  const tg = url.match(/^https?:\/\/(?:t\.me|telegram\.me)\/(?:s\/)?([A-Za-z0-9_]+)\/(\d+)/);
  if (tg) {
    const { html } = await fetchPage(`https://t.me/${tg[1]}/${tg[2]}?embed=1&mode=tme`);
    const msg = html.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/);
    out.text = msg ? toText(msg[1]) : meta(html, 'og:description');
    out.source = toText((html.match(/<a class="tgme_widget_message_owner_name"[^>]*>([\s\S]*?)<\/a>/) || [])[1] || '') || 'Telegram';
    out.posted = (html.match(/<time[^>]+datetime="([^"]+)"/) || [])[1] || '';
    if (!out.text) throw new Error('EMPTY');
    return out;
  }
  const { html, url: final } = await fetchPage(url);
  out.url = final;
  const ev = jsonLdEvent(html);
  if (ev) Object.assign(out, ev);
  out.title = out.title || meta(html, 'og:title') || toText((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
  let desc = '';
  const yt = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/); // YouTube: повний опис відео
  if (yt) { try { desc = JSON.parse(`"${yt[1]}"`); } catch (e) { } }
  desc = desc || meta(html, 'og:description') || meta(html, 'description');
  out.text = [out.text, desc].filter(Boolean).join('\n');
  out.source = meta(html, 'og:site_name') || new URL(final).hostname.replace(/^www\./, '');
  if (!out.text && (!out.title || out.title === out.source || /^instagram$/i.test(out.title))) throw new Error('EMPTY');
  return out;
}

const json = (res, d) => { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(d)); };
const isLocal = req => /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress || '');
const FILES = path.join(root, 'work-files');

http.createServer(async (req, res) => {
  if (req.url.startsWith('/api/') && !isLocal(req)) { res.writeHead(403); return res.end(); }
  if (req.url.startsWith('/api/read?')) {
    const url = new URL(req.url, 'http://x').searchParams.get('url') || '';
    try { json(res, await readLink(url)); } catch (e) { json(res, { error: String(e.message || e) }); }
    return;
  }
  // Файли для «Робочих моментів»: зберігаються в папці work-files поруч із дашбордом
  if (req.url.startsWith('/api/upload')) {
    const q = new URL(req.url, 'http://x').searchParams;
    if (req.method === 'POST') {
      const name = (q.get('name') || 'file').replace(/[^\p{L}\p{N}._-]+/gu, '_').slice(-80) || 'file';
      fs.mkdirSync(FILES, { recursive: true });
      const fn = `${Date.now().toString(36)}-${name}`, ws = fs.createWriteStream(path.join(FILES, fn));
      req.pipe(ws);
      ws.on('finish', () => json(res, { url: 'work-files/' + encodeURIComponent(fn) }));
      ws.on('error', e => json(res, { error: e.message }));
      return;
    }
    if (req.method === 'DELETE') {
      const fn = path.basename(decodeURIComponent(q.get('url') || ''));
      if (!fn) return json(res, { ok: false });
      fs.unlink(path.join(FILES, fn), () => json(res, { ok: true }));
      return;
    }
  }
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(root, path.normalize(p));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const type = types[path.extname(file).toLowerCase()] || 'application/octet-stream', range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (range) { // відео: перемотування
      const start = Number(range[1] || 0), end = range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
}).listen(port, () => console.log(`Мій простір: http://localhost:${port}`));
