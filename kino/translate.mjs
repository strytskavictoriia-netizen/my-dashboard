// Перекладає новини та іншомовні назви трейлерів українською відкритою моделлю, що працює прямо на GitHub (llama-server, без ключів).
// Запуск: node kino/translate.mjs папка --cached   лише підставити вже готові переклади
//         node kino/translate.mjs папка            перекласти нове (потрібен llama-server на порту 8080)
import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve(process.argv[2] || path.join(import.meta.dirname, '..', 'kino-data')), CACHED = process.argv.includes('--cached');
const BUDGET = (+process.env.KINO_MINUTES || 40) * 6e4, KEEP = 14 * 864e5, START = Date.now();
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(out, f), 'utf8')); } catch (e) { return d; } };
const news = read('news.json', { items: [] }), trailers = read('trailers.json', { items: [] }), prem = read('premieres.json', { items: [] }), uk = read('uk.json', {});
const LANG = { en: 'English', ko: 'Korean', es: 'Spanish', de: 'German', fr: 'French', it: 'Italian', pl: 'Polish', ja: 'Japanese' };
const foreign = t => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(t);

// Словник: офіційні українські назви з календаря прем'єр і власний список імен (kino/glossary.json)
const GL = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'glossary.json'), 'utf8')), low = s => s.toLowerCase().replace(/[‘’]/g, "'");
const TERMS = [...Object.entries(GL), ...prem.items.filter(x => x.uk && x.uk !== x.t && (/\s/.test(x.t) || x.t.length > 9)).map(x => [x.t, x.uk])].map(([a, b]) => [low(a), a, b]);
const hints = s => { const l = low(s), w = c => !c || !/[\p{L}\p{N}]/u.test(c); return TERMS.filter(([a]) => { const i = l.indexOf(a); return i >= 0 && (/[\uac00-\ud7af]/.test(a) || (w(l[i - 1]) && w(l[i + a.length]))); }).slice(0, 8).map(([, a, b]) => `${a} = ${b}`).join('; '); };
// Індійські крори та лакхи одразу переводимо в мільйони
const plain = s => s.replace(/(?:Rs\.?|₹|INR)\s*([\d.,]+)\s*crores?/gi, (_, n) => `${+(parseFloat(n.replace(/,/g, '')) * 10).toFixed(1)} million rupees`);

// Чи новина справді про кіно й серіали
async function about(x) {
  const r = await fetch('http://127.0.0.1:8080/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(60000),
    body: JSON.stringify({ messages: [{ role: 'system', content: `You filter a news feed for a reader interested only in films and TV series. Answer with one word: yes or no.
Yes: films, series, anime, cartoons, trailers, streaming releases, box office, film festivals and awards, actors, directors, screenwriters, screen adaptations, film criticism and discussion. A headline that names a film, a series or a character from one is also yes.
No: video games, puzzles, gadgets, software, cameras and lighting gear, sport, war, politics, business outside film and TV, music albums, books without a screen adaptation, holiday greetings, fundraising, website service pages.` }, { role: 'user', content: `Source: ${x.s}\nHeadline: ${x.t}${x.x ? '\nSummary: ' + x.x : ''}` }], temperature: 0, max_tokens: 4, chat_template_kwargs: { enable_thinking: false } }),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const a = ((await r.json()).choices?.[0]?.message?.content || '').toLowerCase();
  return /yes/.test(a) ? 1 : /no/.test(a) ? 0 : null;
}
const rk = x => 'кіно? ' + x.t;
const sift = () => { news.items = news.items.filter(x => { const c = x.q && uk[rk(x)]; if (!c) return true; c.s = START; if (c.r === 1) delete x.q; return c.r === 1; }); };
if (!CACHED) for (const x of news.items) if (x.q && !uk[rk(x)]) try { const r = await about(x); if (r !== null) uk[rk(x)] = { r, s: START }; } catch (e) { console.log('  перевірка теми:', e.message); break; }
sift();

// Черга: спершу по кілька найважливіших з кожної рубрики, щоб перекладене з'являлося всюди
const jobs = [], seen = {};
news.items.forEach((x, i) => { if (x.l !== 'uk') { seen[x.c] = (seen[x.c] || 0) + 1; jobs.push({ o: x, src: x.t, f: 'ut', l: x.l, r: i < 20 ? 0 : seen[x.c] }, ...(x.x ? [{ o: x, src: x.x, f: 'ux', l: x.l, r: (i < 20 ? 0 : seen[x.c]) + .5 }] : [])); } });
trailers.items.forEach((x, i) => { if (foreign(x.name)) jobs.push({ o: x, src: x.name, f: 'nu', l: /[\u3040-\u30ff]/.test(x.name) ? 'ja' : 'ko', r: i / 4, name: 1 }); });
// описи прем'єр: спершу головні й найближчі
let pt = 0, pr = 0;
prem.items.forEach(x => { if (x.x) jobs.push({ o: x, src: x.x, f: 'ux', l: 'en', r: x.top ? 3 + pt++ / 8 : 40 + pr++ / 8, plot: 1 }); });
jobs.sort((a, b) => a.r - b.r);

const SYS = `You translate film and TV news into natural, fluent Ukrainian for a Ukrainian reader. Output only the translation, one line, no comments.
Rules: never use Russian words or letters ы, э, ъ, ё. Put titles of films and series in «». If you know the official Ukrainian title, use it, otherwise translate the title literally. Write names of people in Ukrainian letters. Keep names of studios, streaming services and media (Netflix, HBO, Variety) in Latin letters. Do not add or drop facts.`;
async function ask(j) {
  const h = hints(j.src);
  const r = await fetch('http://127.0.0.1:8080/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(120000),
    body: JSON.stringify({ messages: [{ role: 'system', content: SYS }, { role: 'user', content: `Translate this ${LANG[j.l] || ''} ${j.name ? 'film or series title (output the title only, without quotes)' : j.plot ? `short description of the ${j.o.k === 'film' ? 'film' : j.o.k === 'series' ? 'TV series' : 'animated title'} "${j.o.uk || j.o.t}"` : j.f === 'ut' ? 'headline' : 'news summary'} into Ukrainian:${h ? `\n(Use these names, in the right grammatical case: ${h})` : ''}\n${plain(j.src)}` }], temperature: 0, max_tokens: 330, chat_template_kwargs: { enable_thinking: false } }),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return ((await r.json()).choices?.[0]?.message?.content || '').replace(/\s+/g, ' ').trim().replace(/СПІЙЛЕР/g, 'СПОЙЛЕР').replace(/спійлер/g, 'спойлер');
}
// Сумнівний переклад не показуємо: краще оригінал, ніж вигадка
const nums = s => (s.replace(/(\d)[,. \u00a0](?=\d)/g, '$1').match(/\d{2,}/g) || []);
const good = (y, src) => y && nums(y).every(n => nums(plain(src)).includes(n)) && /[а-яіїєґ]/i.test(y) && !/[ыэъё]/i.test(y) && !foreign(y) && y.length < src.length * 3 + 40;

let done = 0, bad = 0, fail = 0, left = 0;
const apply = () => { for (const j of jobs) { const c = uk[j.src]; if (c) { c.s = START; if (c.y) j.o[j.f] = j.name ? c.y.replace(/^«|»$/g, '') : c.y; } } };
if (!CACHED) for (const j of jobs) {
  if (uk[j.src]) continue;
  if (Date.now() - START > BUDGET || fail > 5) { left++; continue; }
  try { const y = await ask(j); if (good(y, j.src)) { uk[j.src] = { y, s: START }; done++; } else { uk[j.src] = { y: '', s: START }; bad++; console.log('  відкинуто:', j.src.slice(0, 60), '=>', y.slice(0, 80)); } } catch (e) { fail++; console.log('  помилка:', e.message); }
}
apply();
for (const k in uk) if (START - uk[k].s > KEEP) delete uk[k];
const write = (f, d) => fs.writeFileSync(path.join(out, f), JSON.stringify(d));
if (news.items.length) write('news.json', news);
if (trailers.items.length) write('trailers.json', trailers);
if (prem.items.length) write('premieres.json', prem);
write('uk.json', uk);
console.log(`Перекладено ${done}, відкинуто ${bad}, помилок ${fail}, лишилося ${CACHED ? jobs.filter(j => !uk[j.src]).length : left}; за ${Math.round((Date.now() - START) / 1000)} с`);
