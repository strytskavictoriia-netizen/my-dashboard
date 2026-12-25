// Збирає кіноновини й трейлери для вкладок «Кіноновини» і «Трейлери».
// Запуск: node kino/collect.mjs [папка]  → папка/news.json і папка/trailers.json (типово kino-data)
import fs from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname, out = path.resolve(process.argv[2] || path.join(here, '..', 'kino-data'));
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const sources = read(path.join(here, 'sources.json'), []), tr = read(path.join(here, 'trailers.json'), { channels: [] });
const NOW = Date.now(), H = 36e5, NEWS_H = 48, TRAILER_DAYS = 30;

const ent = s => String(s || '').replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const text = s => ent(ent(s).replace(/<br\s*\/?>/gi, ' ').replace(/<\/?[a-z!][^>]*>/gi, '').replace(/<([^<>]{1,60})>/g, '«$1»')).replace(/\s+/g, ' ').trim();
const tag = (x, n) => (x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i')) || [])[1] || '';
const cut = (s, n) => s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s;

async function get(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) FeedReader/1.0' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } catch (e) { if (i || /HTTP 4/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 1500)); }
  }
}
async function pool(list, n, fn) { const res = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; res[k] = await fn(list[k]); } })); return res; }

/* ---------- Розбір стрічок ---------- */
const parse = {
  feed: x => [...x.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/g)].map(([m]) => ({
    t: text(tag(m, 'title')), d: Date.parse(ent(tag(m, 'pubDate') || tag(m, 'published') || tag(m, 'updated') || tag(m, 'dc:date')).trim()),
    u: (text(tag(m, 'link')) || ent((m.match(/<link[^>]+rel="alternate"[^>]*href="([^"]+)"/) || m.match(/<link[^>]+href="([^"]+)"/) || m.match(/<enclosure[^>]+url="([^"]+)"/) || [])[1])).trim(), pub: text(tag(m, 'source')), x: text(tag(m, 'description') || tag(m, 'summary')),
  })),
  tg: x => x.split(/<div class="tgme_widget_message_wrap/).slice(1).map(m => ({
    t: cut(text((m.match(/<div class="tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/) || [])[1]), 190), d: Date.parse((m.match(/<time[^>]+datetime="([^"]+)"/) || [])[1]),
    u: (m.match(/tgme_widget_message_date" href="([^"]+)"/) || [])[1] || '',
  })),
  lemmy: x => JSON.parse(x).posts.map(p => ({ t: p.post.name, d: Date.parse(p.post.published), u: p.post.ap_id, k: p.counts.comments })),
  bsky: x => JSON.parse(x).feed.filter(f => !f.reason).map(({ post: p }) => ({ t: cut(p.record.text.replace(/\s+/g, ' '), 190), d: Date.parse(p.record.createdAt), u: `https://bsky.app/profile/${p.author.handle}/post/${p.uri.split('/').pop()}`, k: p.replyCount })),
};

/* ---------- Відбір і рубрики ---------- */
const MIXED = new Set(['Vulture', 'Vanity Fair', 'BBC Entertainment', 'Radio Times', 'PlayUA', 'LB.ua Культура', 'Yonhap Entertainment', 'Korea Herald: кіно й дорами', 'Korea JoongAng Daily', 'Soompi', 'Держкіно', 'A.V. Club', 'Den of Geek']);
// Видання, що пишуть про все: Google шукає «фільм» по всій сторінці, тож без кіно в заголовку новину спершу перевіряє модель (translate.mjs)
const GENERAL = new Set(['Межа: кіно й серіали', 'ITC: кіно й серіали', 'Детектор медіа: кіно', 'Суспільне Культура', 'НВ: кіно', "Прем'єри й режисери"]);
const OFF = /(^|[^\p{L}])(гра|гри|гру|ігри|ігор|ігров\p{L}*|книжк\p{L}*|xbox|playstation|steam|games?|gaming|books?|album|camera|lens|nfl|nba|football)(?![\p{L}])/iu;
// Точно не про кіно, хоч би що сказала модель
const NEVER = /винищувач|ракет[иуаою]|\bf-?(16|18|35)\b|бпла|безпілотник|windows 1\d|\bgta\b|(^|[^\p{L}])гра (про|від|за мотивами)(?![\p{L}])|wb games/iu;
const FILM = /\b(films?|movies?|cinema|box office|trailer|teaser|director|actors?|actress|oscars?|emmys?|netflix|hbo|hulu|disney|series|seasons?|k-?dramas?|dramas?|sequel|screenplay|screenwriter|showrunner|cast|streaming)\b|фільм|кіно|серіал|прем.єр|режисер|актор|актрис|сценарист|трейлер|прокат|стрічк|документальн|\b(review|documentary|premieres?)\b|кіноакадем|оскар|екраніз|дубляж|мультфільм|мультсеріал|аніме|стримінг|netflix|megogo|영화|드라마|배우|감독/i;
const CAT = [
  ['writers', /\b(screenwriters?|screenwriting|screenplay|showrunners?|writers?.room|wga|directors?|filmmakers?)\b|сценарист|сценарі|режисер|감독|작가/i],
  ['actors', /\b(cast|casts|casting|joins?|stars?|starring|actors?|actress|sag-aftra)\b|актор|актрис|зіграє|배우|캐스팅/i],
];
const catOf = (s, t) => /^Корея/.test(s.group) ? 'korea' : /^Україна/.test(s.group) ? 'ua' : /^Обговорення/.test(s.group) ? 'talk' : /^Сценаристи/.test(s.group) ? 'writers' : /що дивитися/.test(s.group) && /review|рецензі|best|watch/i.test(t) ? 'watch' : (CAT.find(([, r]) => r.test(t)) || ['industry'])[0];
const junk = /^(\d{1,2}:\d\d|донат)|monobank|crossword|horoscope|wordle|^sign in\b|^screen international news|photo gallery$|coupon|promo code|- Picture( - |$)/i;
const russian = t => /[ыэъё]/i.test(t) && !/[іїєґ]/i.test(t);
const STOP = new Set('the a an of in on to and for with at by from is are as its his her it be after new first will has have who that this how why what trailer official movie film films series season says say star stars about into over out up du de la le el los las en und der die das про для від над під що які який його після новий нова нові фільм серіал фільму серіалу став стала box office collection day domestic weekend best netflix christmas найкращі найкращий найкраще року рік роки топ головні головне підсумки тижня україні україна year years ranked review top best most'.split(' '));
const words = t => [...new Set((t.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).filter(w => !STOP.has(w) && !/^\d+$/.test(w)))];

/* ---------- Новини ---------- */
const status = [];
const raw = (await pool(sources, 12, async s => {
  try {
    const list = parse[s.type === 'tg' || s.type === 'lemmy' || s.type === 'bsky' ? s.type : 'feed'](await get(s.url));
    status.push({ name: s.name, ok: list.length > 0 });
    return list.map(x => {
      let t = x.t; if (s.type === 'gn') t = t.replace(/\s[-–—]\s[^-–—]{2,60}$/, '');
      return { ...x, x: s.type === 'rss' ? cut((x.x || '').replace(/(The post .* appeared first on.*|Read more.*|Continue reading.*|\[…\]|\[\.\.\.\])$/i, '').trim(), 260) : '', t: cut(t, 220), s: s.type === 'gn' && x.pub ? x.pub : s.name, src: s };
    }).filter(x => x.t.length > 14 && /^https?:\/\//.test(x.u) && x.d <= NOW + H && NOW - x.d < NEWS_H * H && !junk.test(x.t) && !(NEVER.test(x.t) && !/фільм|серіал|\b(film|movie|series)\b/i.test(x.t)) && !russian(x.t) && (!MIXED.has(s.name) || FILM.test(x.t)))
      .sort((a, b) => b.d - a.d).slice(0, s.core ? 15 : 8);
  } catch (e) { status.push({ name: s.name, ok: false, err: String(e.message || e) }); return []; }
})).flat();

// Однакову новину з різних видань зводимо в одну: чим більше видань, тим вона важливіша
const clusters = [];
for (const x of raw.sort((a, b) => (b.src.core - a.src.core) || (b.d - a.d))) {
  const w = words(x.t);
  const c = clusters.find(c => c.lang === x.src.lang && (o => { const n = w.filter(v => o.has(v)).length; return n >= 3 && n / Math.min(w.length, o.size) >= 0.5; })(c.set));
  if (c) c.items.push(x); else clusters.push({ lang: x.src.lang, items: [x], set: new Set(w) });
}
const items = clusters.map(c => {
  const a = c.items[0], names = [...new Set(c.items.map(x => x.s))];
  const o = { t: a.t, u: a.u, s: a.s, d: Math.max(...c.items.map(x => x.d)), c: catOf(a.src, a.t), l: a.src.lang, n: names.length, r: names.length * 3 + (a.src.core ? 2 : 0) + Math.min(4, (a.k || 0) / 10) };
  if (names.length > 1) o.also = c.items.slice(1).filter((x, i, l) => x.s !== a.s && l.findIndex(y => y.s === x.s) === i).slice(0, 4).map(x => ({ s: x.s, u: x.u }));
  if (a.k) o.k = a.k;
  // q: 1 — модель має перевірити, чи це про кіно; 2 — і до перевірки не показувати
  if (!FILM.test(a.t) || OFF.test(a.t)) o.q = GENERAL.has(a.src.name) ? 2 : 1;
  const x = [a.x || ''].find(v => v.length > 60 && !/^(Link URL|Comments|Votes)/.test(v) && v.slice(0, 40) !== a.t.slice(0, 40)); if (x) o.x = x;
  return o;
}).sort((a, b) => b.r - a.r || b.d - a.d);
const per = {}, news = items.filter(x => (per[x.c] = (per[x.c] || 0) + 1) <= 60).map(({ r, ...x }) => x);

/* ---------- Трейлери ---------- */
const TR = new RegExp(tr.titleFilter || 'trailer', 'i'), notTR = /\d+\s*화|\d+회|weeks? ahead|reaction|breakdown|#shorts|collection trailer|dcui|re-release|trailers this week|featurette/i;
const region = g => g === 'Корея' ? 'kr' : g === 'Україна' ? 'ua' : 'us';
const nameOf = t => { let n = t.replace(/^\s*\[([^\]]{2,60})\].*$/, '$1').replace(/^《(.+?)》.*$/, '$1').split(/\s*[|–—]\s*|\s+-\s+/)[0]; n = n.replace(/\b(official|final|new|red band|teaser|trailer|hd|4k)\b.*$/i, '').replace(/(офіційний|український|фінальний)?\s*(трейлер|тизер).*$/i, '').replace(/[«»"]/g, '').replace(/\s+movie$/i, '').replace(/[\s,:-]+$/, '').trim(); return n.length > 1 ? n : t; };
let okCh = 0;
const fresh = (await pool(tr.channels, 10, async c => {
  try {
    const x = await get(c.url); okCh++;
    return [...x.matchAll(/<entry>[\s\S]*?<\/entry>/g)].map(([m]) => ({ id: tag(m, 'yt:videoId'), t: text(tag(m, 'title')), d: Date.parse(tag(m, 'published')), short: /\/shorts\//.test(m), ch: c.name, g: region(c.group), agg: c.group === 'Збірні канали' }))
      .filter(v => /^[\w-]{11}$/.test(v.id) && !v.short && TR.test(v.t) && !notTR.test(v.t) && !russian(v.t)).map(({ short, ...v }) => ({ ...v, name: nameOf(v.t) }));
  } catch (e) { status.push({ name: 'YouTube: ' + c.name, ok: false, err: String(e.message || e) }); return []; }
})).flat();
const oldT = read(path.join(out, 'trailers.json'), { items: [] }).items, byKey = new Map();
for (const v of [...fresh, ...oldT].filter(v => NOW - v.d < TRAILER_DAYS * 24 * H).sort((a, b) => (a.agg - b.agg) || (b.d - a.d))) {
  const key = v.g + '|' + v.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '') + '|' + ((v.t.match(/(?:trailer|трейлер)\s*#?(\d)/i) || [])[1] || '').replace(/^1$/, '') + (/teaser|тизер|티저/i.test(v.t) ? 't' : '');
  if (!byKey.has(key) && ![...byKey.values()].some(o => o.id === v.id)) byKey.set(key, v);
}
const trailers = [...byKey.values()].sort((a, b) => b.d - a.d);

/* ---------- Запис: якщо майже нічого не прийшло, старі файли не чіпаємо ---------- */
const bad = status.filter(s => !s.ok);
console.log(`Джерела: ${sources.length - bad.filter(b => !b.name.startsWith('YouTube: ')).length}/${sources.length}, канали: ${okCh}/${tr.channels.length}, новин: ${news.length}, трейлерів: ${trailers.length} (нових ${fresh.length})`);
bad.forEach(b => console.log('  не відповіло:', b.name, b.err || 'порожньо'));
fs.mkdirSync(out, { recursive: true });
const write = (f, d) => fs.writeFileSync(path.join(out, f), JSON.stringify({ updated: NOW, ...d }));
if (news.length >= 20) write('news.json', { items: news }); else process.exitCode = 1;
if (okCh >= tr.channels.length / 3) write('trailers.json', { items: trailers }); else process.exitCode = 1;
