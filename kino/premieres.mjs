// Збирає оголошені прем'єри на рік уперед: фільми, серіали, мультфільми, аніме.
// Запуск: node kino/premieres.mjs [папка]  → папка/premieres.json (типово kino-data)
import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve(process.argv[2] || path.join(import.meta.dirname, '..', 'kino-data'));
const FILE = path.join(out, 'premieres.json'), old = (() => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return { items: [], mx: {} }; } })();
const VER = 3; // збільшити, коли змінюється склад даних: тоді список збереться одразу, не чекаючи доби
if (process.argv.includes('--daily') && old.v === VER && Date.now() - (old.updated || 0) < 20 * 36e5) { console.log('Прем\'єри свіжі, пропускаю'); process.exit(0); }
const NOW = new Date(), iso = d => d.toISOString().slice(0, 10), FROM = iso(NOW), TO = iso(new Date(+NOW + 372 * 864e5)), YEARS = [NOW.getUTCFullYear(), NOW.getUTCFullYear() + 1];
const UA = { 'User-Agent': 'kino-calendar/1.0 (personal film calendar)' };
const pad = n => String(n).padStart(2, '0');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wq = Promise.resolve();
const get = (url, opt) => /wikipedia\.org/.test(url) ? (wq = wq.catch(() => { }).then(() => sleep(400)).then(() => load(url, opt))) : load(url, opt);
async function load(url, opt = {}) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { signal: AbortSignal.timeout(45000), ...opt, headers: { ...UA, ...opt.headers } }).catch(e => ({ ok: false, status: e.name }));
    if (r.ok) return r;
    if (i >= 2 || (r.status >= 400 && r.status < 429)) throw new Error(`${r.status} ${url.slice(0, 80)}`);
    await sleep(r.status === 429 ? Math.min(20, +r.headers.get('retry-after') || 8) * 1000 : 3000 * (i + 1));
  }
}
const ent = s => String(s || '').replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const strip = h => ent(String(h).replace(/<style[\s\S]*?<\/style>|<sup[\s\S]*?<\/sup>/g, '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
// Опис: цілі речення, приблизно до 300 знаків
const brief = s => { s = strip(s).replace(/\((Source|Note)[^)]*\)?.*$/i, '').replace(/^Note:.*$/i, '').replace(/[*_]{1,2}/g, '').trim(); if (/^The (first|second|third|fourth|fifth|sixth|final|\d+\w\w)( and final)? (season|part|cour|half)\b[^.]*\.?$/i.test(s)) return ''; const p = s.match(/[^.!?…]+(?:[.!?…]+["”»']?(?=\s|$)|[.!?…]+(?=\S)|$)/g) || []; let o = ''; for (const x of p) { if (o && (o + x).length > 300) break; o += x; } o = o.trim(); return o.length > 360 ? o.slice(0, 340).replace(/\s+\S*$/, '') + '…' : o; };
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/\(.*?\)/g, '').replace(/^(the|a|an) /, '').replace(/\b(ii|iii|iv)\b/g, m => ({ ii: '2', iii: '3', iv: '4' })[m]).replace(/[^\p{L}\p{N}]+/gu, '');
const MON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const MONU = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const items = [], log = [];
// k: film | series | anim; g: us | kr | jp | ua | eu | other; d: РРРР-ММ-ДД або РРРР-ММ, якщо дня ще не назвали
const add = x => { if (!x.t || !x.d || /^untitled|^tba/i.test(x.t)) return; const m = x.d.length === 7; if (m ? x.d < FROM.slice(0, 7) || x.d > TO.slice(0, 7) : x.d < FROM || x.d > TO) return; items.push(x); };
const step = async (name, fn) => { const n = items.length; try { await fn(); log.push(`${name}: ${items.length - n}`); return true; } catch (e) { log.push(`${name}: НЕ ВДАЛОСЯ ${e.message}`); return false; } };

/* ---------- Вікіпедія: таблиці з урахуванням rowspan/colspan ---------- */
function grid(table) {
  const rows = [], carry = [];
  for (const [, tr] of table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const row = []; let c = 0;
    const fill = () => { while (carry[c] && carry[c].n > 0) { row[c] = carry[c].v; carry[c].n--; c++; } };
    for (const [, tag, attr, html] of tr.matchAll(/<(t[dh])([^>]*)>([\s\S]*?)<\/\1>/g)) {
      fill();
      const rs = +(attr.match(/rowspan="?(\d+)/) || [])[1] || 1, cs = +(attr.match(/colspan="?(\d+)/) || [])[1] || 1;
      for (let i = 0; i < cs; i++) { row[c] = { html, text: strip(html), th: tag === 'th' }; if (rs > 1) carry[c] = { v: row[c], n: rs - 1 }; c++; }
    }
    fill(); rows.push(row);
  }
  return rows;
}
async function wiki(page) {
  const j = await (await get('https://en.wikipedia.org/w/api.php?action=parse&format=json&formatversion=2&prop=text&redirects=1&page=' + encodeURIComponent(page))).json();
  if (!j.parse) return [];
  const res = []; let h2 = '', h3 = '';
  for (const m of j.parse.text.matchAll(/<h([23])[^>]*>([\s\S]*?)<\/h\1>|<table class="wikitable[\s\S]*?<\/table>/g)) {
    if (m[1] === '2') { h2 = strip(m[2]); h3 = ''; } else if (m[1] === '3') h3 = strip(m[2]); else res.push({ h: h2 + ' / ' + h3, rows: grid(m[0]) });
  }
  return res;
}
const linkOf = html => { const m = String(html).match(/<a href="\/wiki\/([^"#:]+)"/); return m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : ''; };
const dateEn = (s, y) => { const m = String(s).match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\b\s*(\d{1,2})?/i); return m ? `${y}-${pad(MON.indexOf(m[1].toLowerCase()) + 1)}${m[2] ? '-' + pad(m[2]) : ''}` : ''; };
const cleanTitle = s => s.replace(/\s*\[[^\]]*\]/g, '').replace(/^["“]|["”]$/g, '').trim();
async function wikiFilms(page, y, g) {
  for (const { rows } of await wiki(page)) for (const r of rows) {
    const mon = MON.indexOf((r[0]?.text || '').replace(/[^a-z]/gi, '').toLowerCase()), day = (r[1]?.text || '').match(/^\d{1,2}$/);
    if (mon < 0 || !r[2] || r[2].th) continue;
    const native = g === 'us' ? '' : r[3]?.text || '';
    add({ t: cleanTitle(r[2].text), n: g === 'kr' ? native : '', d: `${y}-${pad(mon + 1)}${day ? '-' + pad(day[0]) : ''}`, p: g === 'us' ? (r[3]?.text || '').split(' / ')[0] : '', k: /animation|animated/i.test((r[3]?.text || '') + (r[2].html || '')) ? 'anim' : 'film', g, w: linkOf(r[2].html), th: 1 });
  }
}
async function wikiTv(page, y, want, kind) {
  for (const { h, rows } of await wiki(page)) {
    if (!want.test(h) || !rows.length) continue;
    const H = rows[0].map(c => c.text.toLowerCase()), col = re => H.findIndex(x => re.test(x));
    const D = col(/return date|date|first aired|premiere/), T = col(/^(title|show|series|program)/), P = Math.max(col(/^channel|network|streaming/), col(/new\/returning/)), Se = col(/^season/);
    if (D < 0 || T < 0) continue;
    for (const r of rows.slice(1)) {
      if (!r[T] || !r[D]) continue;
      let p = P >= 0 ? r[P]?.text || '' : ''; if (/^same$/i.test(p)) p = r[col(/previous/)]?.text || '';
      const se = Se >= 0 ? (r[Se]?.text.match(/^\d{1,2}$/) || [])[0] : '';
      add({ t: cleanTitle(r[T].text), d: dateEn(r[D].text, y), p, k: /film/i.test(h) ? (kind === 'anim' ? 'anim' : 'film') : kind, g: 'us', w: linkOf(r[T].html), se: +se > 1 ? +se : undefined });
    }
  }
}

/* ---------- Джерела ---------- */
const okAll = await Promise.all([
  ...YEARS.flatMap(y => [
    step(`Фільми США ${y}`, () => wikiFilms(`List of American films of ${y}`, y, 'us')),
    step(`Фільми Кореї ${y}`, () => wikiFilms(`List of South Korean films of ${y}`, y, 'kr')),
    step(`Фільми Японії ${y}`, () => wikiFilms(`List of Japanese films of ${y}`, y, 'jp')),
    step(`Анімація ${y}`, () => wikiTv(`${y} in animation`, y, /debuts|season premieres|films/i, 'anim')),
    step(`Серіали США ${y}`, () => wikiTv(`${y} in American television`, y, /debuting|films and specials|returning/i, 'series')),
  ]),
  step('TVmaze: серіали світу', async () => {
    const REG = { US: 'us', KR: 'kr', JP: 'jp', UA: 'ua', CN: 'other', TW: 'other', HK: 'other', TH: 'other', IN: 'other', AU: 'other', CA: 'other', NZ: 'other' };
    for (const e of await (await get('https://api.tvmaze.com/schedule/full')).json()) {
      const s = e._embedded?.show; if (!s || e.number !== 1 || !/^(Scripted|Animation)$/.test(s.type)) continue;
      const net = s.webChannel || s.network, cc = (s.network?.country || s.webChannel?.country)?.code;
      if (s.type === 'Scripted' && e.season > 30) continue; // щоденні мильні опери
      if (cc === 'RU' || cc === 'BY' || s.language === 'Russian' || (e.runtime || s.averageRuntime || 30) < 10 || (s.genres || []).includes('Adult')) continue;
      add({ t: s.name, d: e.airdate, p: net?.name || '', k: s.type === 'Animation' || (s.genres || []).includes('Anime') ? 'anim' : 'series', g: REG[cc] || (s.language === 'Korean' ? 'kr' : s.language === 'Japanese' ? 'jp' : cc ? 'eu' : s.language === 'English' ? 'us' : /^(German|French|Spanish|Italian|Polish|Swedish|Danish|Norwegian|Dutch|Finnish|Czech|Portuguese|Turkish)$/.test(s.language) ? 'eu' : 'other'), se: e.season > 1 && e.season < 100 ? e.season : undefined, u: s.url, img: s.image?.medium, x: brief(s.summary || ''), im: s.externals?.imdb || '' });
    }
  }),
  step('AniList: аніме', async () => {
    const q = 'query($p:Int,$a:FuzzyDateInt,$b:FuzzyDateInt){Page(page:$p,perPage:50){media(type:ANIME,startDate_greater:$a,startDate_lesser:$b,sort:POPULARITY_DESC,isAdult:false,format_in:[TV,MOVIE,ONA]){title{romaji english}format startDate{year month day}popularity siteUrl coverImage{large} description(asHtml:false)}}}';
    for (const p of [1, 2, 3]) {
      const j = await (await get('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q, variables: { p, a: +FROM.replace(/-/g, '') - 1, b: +TO.replace(/-/g, '') } }) })).json();
      for (const m of j.data.Page.media) if (m.popularity > 2000 && m.startDate.month) add({ t: m.title.english || m.title.romaji, n: m.title.english ? m.title.romaji : '', d: `${m.startDate.year}-${pad(m.startDate.month)}${m.startDate.day ? '-' + pad(m.startDate.day) : ''}`, p: '', k: 'anim', g: 'jp', pop: m.popularity, u: m.siteUrl, img: m.coverImage?.large, x: brief(m.description || ''), th: m.format === 'MOVIE' ? 1 : undefined });
    }
  }),
]);

/* ---------- Українські назви з Вікіпедії та Вікіданих ---------- */
const okUk = await step('Українські назви', async () => {
  const pages = [...new Set(items.map(x => x.w).filter(Boolean))], uk = {}, pic = {};
  for (let i = 0; i < pages.length; i += 50) {
    const j = await (await get('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=langlinks|pageimages&lllang=uk&lllimit=500&piprop=thumbnail&pithumbsize=250&pilicense=any&pilimit=50&titles=' + encodeURIComponent(pages.slice(i, i + 50).join('|')))).json();
    const back = {}; for (const r of [...(j.query.normalized || []), ...(j.query.redirects || [])]) if (!r.tofragment) back[r.to] = back[r.from] || r.from; else back[r.to] = '';
    for (const p of j.query.pages || []) if (p.thumbnail && back[p.title] !== '') pic[back[p.title] || p.title] = p.thumbnail.source.split('?')[0];
    for (const p of j.query.pages || []) if (p.langlinks?.[0] && back[p.title] !== '') uk[back[p.title] || p.title] = p.langlinks[0].title;
  }
  // лише сторінки саме цього фільму чи серіалу: інакше підставиться назва книги, гри або актора
  for (const x of items) if (uk[x.w] && norm(x.w) === norm(x.t)) x.uk = uk[x.w].replace(/\s*\([^)]*\)$/, '');
  for (const x of items) if (!x.img && pic[x.w] && (norm(x.t).startsWith(norm(x.w)) || norm(x.w).startsWith(norm(x.t)))) x.img = pic[x.w];
  const ims = [...new Set(items.map(x => x.im).filter(i => /^tt\d+$/.test(i)))], lab = {};
  for (let i = 0; i < ims.length; i += 150) {
    const j = await (await get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(`SELECT ?i ?l WHERE { VALUES ?i { ${ims.slice(i, i + 150).map(x => `"${x}"`).join(' ')} } ?x wdt:P345 ?i; rdfs:label ?l. FILTER(LANG(?l)="uk") }`))).json();
    for (const b of j.results.bindings) lab[b.i.value] = b.l.value;
  }
  for (const x of items) if (!x.uk && lab[x.im]) x.uk = lab[x.im].replace(/\s*\([^)]*\)$/, '');
});

/* ---------- Український прокат: афіша Multiplex ---------- */
const mx = old.v === VER && old.mx || {}, ua = [];
await step('Multiplex: прокат в Україні', async () => {
  const h = await (await get('https://multiplex.ua/soon')).text(); let d = '', y = NOW.getUTCFullYear(), last = NOW.getUTCMonth();
  for (const m of h.matchAll(/el_day_date">([^<]+)<|<a title="([^"]+)" href="(\/movie\/(\d+))" class="soon_fm"[\s\S]*?soon_fm_poster" style="background-image: url\(([^)]*)\)/g)) {
    if (m[1]) { const [, dd, mm] = m[1].trim().match(/(\d+)\s+(\S+)/) || []; const i = MONU.indexOf(mm); if (i < 0) { d = ''; continue; } if (i < last) y++; last = i; d = `${y}-${pad(i + 1)}-${pad(dd)}`; } else if (d) ua.push({ id: m[4], uk: ent(m[2]).replace(/- (?=\S)/g, '-').trim(), d, u: 'https://multiplex.ua' + m[3], img: m[5] ? new URL(m[5].replace(/['"]/g, ''), 'https://multiplex.ua').href : '' });
  }
  const need = [...new Set(ua.map(x => x.id))].filter(id => mx[id] === undefined);
  for (let i = 0; i < need.length; i += 5) await Promise.all(need.slice(i, i + 5).map(async id => { try { const p = await (await get('https://multiplex.ua/movie/' + id)).text(); mx[id] = { x: brief(ent((p.match(/og:description" content="([^"]*)"/) || [])[1] || '')), o: strip((p.match(/Оригінальна назва[\s\S]{0,60}?<\/[^>]+>\s*<[^>]+>([\s\S]*?)<\//i) || [])[1] || '').replace(/^\(|\)$/g, '').trim() }; } catch (e) { } }));
  for (const x of ua) {
    const o = mx[x.id]?.o || '', d = mx[x.id]?.x || '', ux = /[а-яіїєґ]{3}/i.test(d) && !/[ыэъё]/i.test(d) ? d : '', key = [norm(o), norm(x.uk)].filter(Boolean);
    const hit = items.filter(i => i.th && (key.includes(norm(i.t)) || (i.uk && key.includes(norm(i.uk)))));
    if (hit.length) hit.forEach(i => { i.uk = x.uk; i.dua = x.d; i.u = x.u; i.img = x.img || i.img; if (ux) i.ux = ux; }); else add({ t: o || x.uk, uk: x.uk, d: x.d, dua: x.d, p: '', k: 'film', g: 'other', u: x.u, img: x.img, ux, th: 1 });
  }
});

/* ---------- Серіали без постера: шукаємо за точною назвою в TVmaze ---------- */
const tv = old.v === VER && old.tv || {};
const okTv = await step('Постери серіалів', async () => {
  const have = new Set(items.filter(x => x.img).map(x => norm(x.t)));
  const need = [...new Map(items.filter(x => !x.img && x.k !== 'film' && !have.has(norm(x.t))).map(x => [norm(x.t), x.t])).entries()];
  for (const [k, t] of need) {
    if (tv[k] && Date.now() - tv[k].s < 7 * 864e5) continue;
    const r = await fetch('https://api.tvmaze.com/singlesearch/shows?q=' + encodeURIComponent(t), { headers: UA, signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (r?.ok) { const s = await r.json(); tv[k] = norm(s.name) === k && s.status !== 'Ended' ? { u: s.url, img: s.image?.medium, x: brief(s.summary || ''), s: Date.now() } : { s: Date.now() }; } else if (r?.status === 404) tv[k] = { s: Date.now() };
    await sleep(550);
  }
  for (const x of items) if (!x.img && x.k !== 'film') { const o = tv[norm(x.t)]; if (o?.u) { x.img = o.img; x.u = x.u || o.u; x.x = x.x || o.x; } }
});

/* ---------- Описи з Вікіпедії: розділ про сюжет, а якщо його ще немає, то вступ ---------- */
const wx = old.v === VER && old.wx || {};
const okWx = await step('Описи з Вікіпедії', async () => {
  const have = new Set(items.filter(x => x.x || x.ux).map(x => norm(x.t))), ok = x => x.w && (norm(x.t).startsWith(norm(x.w)) || norm(x.w).startsWith(norm(x.t)));
  const need = [...new Set(items.filter(x => ok(x) && !have.has(norm(x.t))).map(x => x.w))].filter(w => !(wx[w] && Date.now() - wx[w].s < 7 * 864e5));
  const t0 = Date.now(); let bad = 0;
  for (const w of need) if (bad < 3 && Date.now() - t0 < 5 * 6e4) try {
    const p = (await (await get('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=extracts&explaintext=1&titles=' + encodeURIComponent(w))).json()).query; const t = p.pages?.[0]?.extract || '';
    if ((p.redirects || []).some(r => r.tofragment)) { wx[w] = { s: Date.now() }; continue; }
    const plot = (t.match(/\n== *(?:Premise|Synopsis|Plot|Plot summary|Summary) *==\n+([^\n=][^\n]+)/) || [])[1] || '';
    const intro = (t.split('\n==')[0].match(/[^\n]+/) || [''])[0];
    wx[w] = { x: brief(plot), w: plot || /may refer to/.test(intro) ? '' : brief(intro), s: Date.now() };
  } catch (e) { bad++; }
  for (const x of items) if (ok(x) && wx[x.w]) { x.x = x.x || wx[x.w].x; x.xw = wx[x.w].w; }
  if (bad) throw new Error(`не всі сторінки, зібрано ${need.filter(w => wx[w]).length} з ${need.length}`);
});

/* ---------- Зведення повторів ---------- */
const map = new Map(), score = x => (x.uk ? 4 : 0) + (x.d.length === 10 ? 2 : 0) + (x.p ? 1 : 0);
for (const x of items.sort((a, b) => score(b) - score(a))) {
  const key = norm(x.t) + '|' + (x.se || 1), o = map.get(key);
  if (o && Math.abs(Date.parse(o.d.padEnd(10, '-15')) - Date.parse(x.d.padEnd(10, '-15'))) < 100 * 864e5) { for (const f of ['uk', 'p', 'u', 'n', 'dua', 'th', 'w', 'pop', 'img', 'x', 'ux', 'xw']) if (!o[f] && x[f]) o[f] = x[f]; if (o.g === 'other') o.g = x.g; if (x.k === 'anim') o.k = 'anim'; } else if (!o) map.set(key, { ...x });
}
// «Головні»: є в українському прокаті, має українську назву, виходить у великої студії чи платформи або дуже очікуване аніме
const BIG = /netflix|hbo|apple|disney|prime video|hulu|paramount|peacock|marvel|warner|universal|columbia|sony|a24|neon|focus|searchlight|lionsgate|20th|amazon|pixar|dreamworks|lucasfilm|legendary|tving/i;
// Якесь джерело не відповіло: українську назву, постер і опис беремо з попереднього списку
if (!okUk || !okTv || !okWx || okAll.includes(false)) {
  const was = new Map(old.items.map(x => [norm(x.t) + '|' + (x.se || 1), x]));
  for (const [k, x] of map) { const o = was.get(k); if (o) { for (const f of ['uk', 'img', 'u']) if (!x[f] && o[f]) x[f] = o[f]; if (!x.x && !x.ux && !x.xw) { if (o.x) x.x = o.x; else if (o.ux) x.ux = o.ux; } } }
}
const res = [...map.values()].map(({ w, im, pop, xw, ...x }) => { const o = { ...x, x: x.ux ? '' : x.x || xw, top: x.dua || x.uk || pop > 15000 || BIG.test(x.p) ? 1 : '', u: x.u || (w ? 'https://en.wikipedia.org/wiki/' + encodeURIComponent(w.replace(/ /g, '_')) : '') }; for (const f in o) if (o[f] === '' || o[f] === undefined) delete o[f]; return o; }).sort((a, b) => a.d.localeCompare(b.d) || a.t.localeCompare(b.t));
console.log(log.join('\n')); console.log("Усього прем'єр:", res.length, '| головних:', res.filter(x => x.top).length, '| з постером:', res.filter(x => x.img).length, '(головних ' + res.filter(x => x.top && x.img).length + ')', '| з описом:', res.filter(x => x.x || x.ux).length, '(головних ' + res.filter(x => x.top && (x.x || x.ux)).length + ', одразу українською ' + res.filter(x => x.ux).length + ')', '| з українською назвою:', res.filter(x => x.uk).length);
const failed = okAll.filter(x => !x).length;
if (res.length > 100 && (failed < 3 || !old.items.length)) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify({ v: VER, updated: Date.now(), items: res, mx, tv, wx })); } else { console.log('Замало даних, лишаю попередній файл'); process.exitCode = 1; }
