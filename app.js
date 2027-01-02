'use strict';
/* =========================================================
   Мій простір — версія 2 (поки лише на комп'ютері)
   Дані зберігаються в цьому браузері (localStorage).
   ========================================================= */

const KEY = 'mydash.v5';
const isLocal = /^(localhost|127.0.0.1)$/.test(location.hostname);
const $ = (s, r = document) => r.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const today = () => ds(new Date());
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
const lastDay = (y, m) => new Date(y, m + 1, 0).getDate();
const addMonths = (s, n) => {
  const d = pd(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, lastDay(d.getFullYear(), d.getMonth()))); return ds(d);
};
const monthStart = s => s.slice(0, 8) + '01';
const monthEnd = s => addDays(addMonths(monthStart(s), 1), -1);
const diffDays = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const fmtD = (s, o = { day: 'numeric', month: 'short' }) => pd(s).toLocaleDateString('uk-UA', o);
const fmtL = s => fmtD(s, { day: 'numeric', month: 'long' });
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const round2 = n => Math.round(n * 100) / 100;
const SYM = { UAH: '₴', USD: '$', EUR: '€' };
const CURS = [['UAH', 'Гривня ₴'], ['USD', 'Долар $'], ['EUR', 'Євро €']];
const num = n => round2(n).toLocaleString('uk-UA', { maximumFractionDigits: 2 });
const money = (n, c = 'UAH') => c === 'UAH' ? `${num(n)} ₴` : `${SYM[c] || ''}${num(n)}`;
function plural(n, f) { n = Math.abs(n) % 100; const n1 = n % 10; if (n > 10 && n < 20) return f[2]; if (n1 > 1 && n1 < 5) return f[1]; if (n1 === 1) return f[0]; return f[2]; }
const DAYS = ['день', 'дні', 'днів'];
function rel(n) {
  if (n === 0) return 'сьогодні'; if (n === 1) return 'завтра'; if (n === 2) return 'післязавтра'; if (n === -1) return 'вчора';
  return n > 0 ? `через ${n} ${plural(n, DAYS)}` : `${-n} ${plural(n, DAYS)} тому`;
}
// Суми по валютах окремо, без перерахунку в гривню
function byCur(list, f = x => x.amount, cur = x => x.currency || 'UAH') { const r = {}; list.forEach(x => { const c = cur(x); r[c] = round2((r[c] || 0) + (f(x) || 0)); }); return r; }
function moneyMap(m, zero = '0 ₴') { const p = ['UAH', 'USD', 'EUR'].filter(c => m[c]).map(c => money(m[c], c)); return p.length ? p.join(' · ') : zero; }
const norm = s => String(s || '').toLowerCase().replace(/[«»"'`’ʼ]/g, '').replace(/\((2d|3d|imax|4dx|ua|eng|ориг[^)]*)\)/g, '').replace(/\b(2d|3d|imax|4dx)\b/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/* ---------- Довідники ---------- */
const SECTIONS = [
  { v: 'kino', l: 'Кіно', i: 'ti-movie', s: '--s-books' },
  { v: 'month', l: 'Місяць', i: 'ti-calendar-month', s: '--s-films' },
  { v: 'budget', l: 'Бюджет', i: 'ti-wallet', s: '--s-money' },
  { v: 'income', l: 'Додатковий заробіток', i: 'ti-coin', s: '--s-learn' },
  { v: 'work', l: 'Робочі моменти', i: 'ti-briefcase', s: '--s-money' },
  { v: 'shop', l: 'Покупки', i: 'ti-shopping-cart', s: '--s-tasks' },
  { v: 'wishes', l: 'Список бажань', i: 'ti-heart', s: '--s-subs' },
  { v: 'learn', l: 'Навчання', i: 'ti-school', s: '--s-tasks' },
  { v: 'ideas', l: 'Ідеї', i: 'ti-bulb', s: '--s-ideas' },
  { v: 'tries', l: 'Хочу спробувати', i: 'ti-sparkles', s: '--s-ideas' },
  { v: 'mytube', l: 'Мій YouTube', i: 'ti-brand-youtube', s: '--s-money' },
  { v: 'diary', l: 'Щоденник', i: 'ti-notebook', s: '--s-subs' },
  { v: 'blog', l: 'Блог', i: 'ti-writing', s: '--s-books' },
  { v: 'premieres', l: "Прем'єри місяця", i: 'ti-ticket', s: '--s-money' },
  { v: 'media', l: 'Книги та відео', i: 'ti-book', s: '--s-books' },
];
const ACC_KIND = {
  card: { l: 'Картка', i: 'ti-credit-card', g: 'free' },
  fop: { l: 'Рахунок ФОП', i: 'ti-building-bank', g: 'free' },
  cash: { l: 'Готівка / гаманець', i: 'ti-cash', g: 'free' },
  target: { l: 'Цільова банка', i: 'ti-target-arrow', g: 'target' },
  savings: { l: 'Накопичення', i: 'ti-pig-money', g: 'savings' },
  credit: { l: 'Кредит', i: 'ti-receipt-2', g: 'debt' },
};
const ACC_ORDER = ['card', 'fop', 'cash', 'target', 'savings', 'credit'];
const GROUPS = [
  ['free', 'Вільні гроші', 'var(--ok)', 'Картки, рахунок ФОП і гаманець: гроші, якими можна розпоряджатися'],
  ['target', 'Цільові банки', 'var(--s-ideas)', 'Відкладено під конкретні витрати: не вільні й не накопичення'],
  ['savings', 'Накопичення', 'var(--s-learn)', 'Гроші, які ти збираєш'],
  ['invest', 'Інвестиції', 'var(--s-subs)', 'Облігації: скільки вкладено, до погашення не чіпаєш'],
  ['debt', 'Борги', 'var(--danger)', 'Скільки ще треба повернути'],
];
const BROKERS = ['Приват24', 'Дія', 'Монобанк', 'ICU / брокер', 'Інший'];
const PER_YEAR = [['2', 'Двічі на рік'], ['1', 'Раз на рік'], ['4', 'Щокварталу'], ['12', 'Щомісяця'], ['0', 'Без купона (дисконтна)']];
const BANKS = ['Приватбанк', 'Монобанк', 'ПУМБ', 'Райффайзен', 'А-Банк', 'Sense Bank', 'ОТП Банк', 'Ощадбанк', 'Інший'];
const EXP = ['Продукти', 'Кафе і доставка', 'Транспорт', 'Оренда', 'Комуналка і зв\'язок', 'Підписки', "Здоров'я", 'Краса і косметологія', 'Лінзи', 'Одяг', 'Навчання', 'Розваги', 'Подарунки', 'Робота (стоки, POD)', 'Техніка', 'Податки ФОП', 'Кредит: відсотки', 'Інше'];
const catList = inc => S.settings[inc ? 'incCats' : 'expCats'];
const INC = ['Дохід ФОП', 'Зарплата', 'Стоки', 'Print on Demand', 'Фріланс', 'Купони облігацій', 'Подарунок', 'Повернення коштів', 'Інше'];
const MON_GEN = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const THEMES = [
  ['light', 'Світлий мінімалізм', 'Спокійно, багато повітря'], ['dark', 'Темна ніч', 'Зручно ввечері'],
  ['pastel', 'Ніжна пастель', "М'які кольори"], ['earth', 'Теплий затишок', 'Бежевий і теракота'], ['bold', 'Яскравий', 'Кожен розділ свого кольору'],
];
const THEME_COLOR = { light: '#f6f5f1', dark: '#111215', pastel: '#fbf3f5', earth: '#f2ebdf', bold: '#fffbef' };

/* ---------- Дані ---------- */
function blank() {
  const P = (stream, name, link = '') => ({ id: uid(), stream, name, link, currency: 'USD', balance: 0, earned: 0, stats: { uploaded: 0, accepted: 0, rejected: 0, pending: 0 }, updated: '' });
  return {
    _v: 5,
    settings: { theme: 'dark', pinHash: '', expCats: [...EXP], incCats: [...INC], ideaColls: ['Подорожі', 'Блог', 'Статті', 'Контент'], cinemas: [] },
    tasks: [], events: [], birthdays: [], subs: [],
    accounts: [], tx: [],
    streams: [{ id: 'stocks', name: 'Стоки', kind: 'stock', note: '' }, { id: 'pod', name: 'Print on Demand', kind: 'pod', note: '' }],
    platforms: [P('stocks', 'Adobe Stock'), P('stocks', 'Dreamstime'), P('stocks', 'Magnific'), P('stocks', 'Shutterstock'), P('pod', 'Redbubble')],
    withdrawals: [], sales: [], sideIdeas: [], materials: [], resources: [],
    courses: [], wishlist: [], ideas: [], diary: [], gone: {}, premieres: [],
    films: [], series: [], books: [], watch: [], channels: [], bonds: [], workSecs: [], work: [], blogSecs: [], blog: [], wishes: [], tries: [], myChans: [], vids: [], shopCats: [{ id: 'sc-food', name: 'Продукти' }, { id: 'sc-home', name: 'Побутова хімія' }], shop: [],
  };
}
// Посилання на твої акаунти й кінотеатри (додаються, якщо поле ще порожнє)
const MY_LINKS = { adobe: 'https://contributor.stock.adobe.com/ru/portfolio', dreamstime: 'https://ru.dreamstime.com/', shutterstock: 'https://submit.shutterstock.com/ru/portfolio/published/photo?sortOrder=newest', magnific: 'https://contributor.magnific.com/dashboard', redbubble: 'https://www.redbubble.com/account/sales/by_sale' };
const MY_CINEMAS = [{ name: "Люм'єр", city: 'Івано-Франківськ', url: 'https://kinolumiere.com/' }, { name: 'Movieland (Veles Mall)', city: 'Івано-Франківськ', url: 'https://www.movieland.com.ua/' }];
function migrate(s) {
  const d = blank(); for (const k in d) if (s[k] === undefined) s[k] = d[k]; s.settings = { ...d.settings, ...s.settings };
  if (!s.settings.linksSet) {
    s.platforms.forEach(p => { const k = Object.keys(MY_LINKS).find(k => new RegExp(k === 'magnific' ? 'magnific|freepik' : k, 'i').test(p.name)); if (k && !p.link) p.link = MY_LINKS[k]; });
    if (!s.settings.cinemas.length) s.settings.cinemas = MY_CINEMAS.map(c => ({ ...c }));
    s.settings.linksSet = true;
  }
  return s;
}
function load() { try { const r = localStorage.getItem(KEY); if (r) return migrate(JSON.parse(r)); } catch (e) { } return migrate(blank()); }
// Які записи є зараз (колекція:id) — щоб помітити, що саме видалили
function idSet(st) { const m = new Set(); for (const [k, v] of Object.entries(st)) if (Array.isArray(v)) v.forEach(x => { if (x && typeof x === 'object' && x.id) m.add(k + ':' + x.id); }); return m; }
let IDS = null;
function noteDeletes() {
  const now = idSet(S), g = S.gone || (S.gone = {}), t = today();
  if (IDS) IDS.forEach(k => { if (!now.has(k)) g[k] = t; });
  now.forEach(k => { if (g[k]) delete g[k]; });
  const old = ds(new Date(Date.now() - 200 * 864e5)); for (const k in g) if (g[k] < old) delete g[k];
  IDS = now;
}
function save() { noteDeletes(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Не вдалося зберегти дані'); } syncSoon(); }
let S = load();
IDS = idSet(S);
const V = {
  view: 'home', mMonth: monthStart(today()), mDay: today(), mTab: 'cal', bMonth: today().slice(0, 7), bAcc: 'all',
  incTab: 'stocks', learnTab: 'now', mediaTab: 'books', kinoTab: 'over', ideaColl: 'all', wishKind: 'all', ideaQ: '', ideaSort: 'new', diaryOpen: false, pMonth: monthStart(today()), kinoCat: 'top', trReg: 'all', pyMonth: '', pyKind: 'all', pyAll: false,
};
const find = (c, id) => S[c].find(x => x.id === id);
const remove = (c, id) => { S[c] = S[c].filter(x => x.id !== id); };

/* ---------- Шаблони ---------- */
const card = (sec, icon, title, body, extra = '', cls = '') =>
  `<section class="card ${cls}" style="--sec:var(${sec})"><div class="ct"><span class="ic"><i class="ti ${icon}"></i></span><span>${title}</span>${extra ? `<span class="ct-x">${extra}</span>` : ''}</div>${body}</section>`;
const bar = (p, over = false) => `<div class="bar ${over ? 'over' : ''}"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
const chip = (l, c = 'var(--accent)') => `<span class="chip" style="--c:${c}">${esc(l)}</span>`;
const head = (title, sub = '', actions = '') => `<div class="head"><div><h1>${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div><div class="head-a">${actions}</div></div>`;
const addBtn = (k, label, extra = '') => `<button class="btn primary" data-act="add" data-k="${k}" ${extra}><i class="ti ti-plus"></i><span>${label}</span></button>`;
const tabs = (cur, act, list) => `<div class="seg tabs">${list.map(([k, l, n]) => `<button class="${cur === k ? 'on' : ''}" data-act="${act}" data-k="${k}">${l}${n !== undefined ? ` <span class="n">${n}</span>` : ''}</button>`).join('')}</div>`;
const empty = t => `<p class="empty">${t}</p>`;
const linkBtn = (url, label = 'Відкрити') => url ? `<a class="mini" href="${esc(url)}" target="_blank" rel="noopener"><i class="ti ti-external-link" style="font-size:12px"></i> ${label}</a>` : '';
const pager = (act, label) => `<div class="pager"><button class="icon" data-act="${act}" data-n="-1" aria-label="Назад"><i class="ti ti-chevron-left"></i></button><span class="plabel">${label}</span><button class="icon" data-act="${act}" data-n="1" aria-label="Вперед"><i class="ti ti-chevron-right"></i></button></div>`;
const monthLabel = ms => cap(pd(ms).toLocaleDateString('uk-UA', { month: 'long', year: 'numeric' }));

/* =========================================================
   КАЛЕНДАР: усе, що має дату
   ========================================================= */
const bdayOn = (b, d) => { const md = d.slice(5); if (b.md === md) return true; const y = Number(d.slice(0, 4)); return b.md === '02-29' && md === '02-28' && lastDay(y, 1) === 28; };
function subPayOn(s, d) {
  if (!s.start || d < s.start || (s.end && d > s.end)) return false;
  const a = pd(s.start), x = pd(d);
  if (s.period === 'year' && a.getMonth() !== x.getMonth()) return false;
  return Math.min(a.getDate(), lastDay(x.getFullYear(), x.getMonth())) === x.getDate();
}
function creditDueOn(a, d) { if (a.kind !== 'credit' || !a.payDay || !(a.balance > 0)) return false; const x = pd(d); return Math.min(a.payDay, lastDay(x.getFullYear(), x.getMonth())) === x.getDate(); }
/* ---------- Облігації (ОВДП) ---------- */
const bondCost = b => round2((b.qty || 0) * (b.price || 0));
const bondBack = b => round2((b.qty || 0) * (b.nominal || 1000));
const bondTx = b => S.tx.filter(t => t.bond === b.id);
const bondClosed = b => bondTx(b).some(t => t.type === 'divest');
const bondPaid = b => bondTx(b).filter(t => t.coupon).map(t => t.coupon);
const couponAmt = b => round2(b.couponPer ? b.couponPer * (b.qty || 0) : (b.nominal || 1000) * (b.rate || 0) / 100 / (Number(b.perYear) || 1) * (b.qty || 0));
// Дати купонів: від «найближчого купона» вперед, або від погашення назад (у ОВДП останній купон у день погашення)
function bondCoupons(b) {
  const n = Number(b.perYear) || 0; if (!n || !b.maturity) return [];
  const step = 12 / n, r = [];
  if (b.firstCoupon) { for (let i = 0; i < 400; i++) { const d = addMonths(b.firstCoupon, Math.round(step * i)); if (d > b.maturity) break; r.push(d); } }
  else { for (let i = 0; i < 400; i++) { const d = addMonths(b.maturity, -Math.round(step * i)); if (b.buyDate && d <= b.buyDate) break; r.unshift(d); } }
  return r.filter(d => !b.buyDate || d > b.buyDate);
}
const bondDue = b => { const paid = bondPaid(b); return bondCoupons(b).filter(d => !paid.includes(d)); };
const activeBonds = () => S.bonds.filter(b => !bondClosed(b));
// type: task | event | bday | sub | subend | course | credit | premiere | coupon | bondend
function itemsOn(d) {
  const r = [];
  S.events.filter(e => e.date === d).sort((a, b) => (a.time || '').localeCompare(b.time || '')).forEach(e => r.push({ type: 'event', icon: 'ti-calendar-event', c: 'var(--s-films)', title: e.title, sub: [e.maybe ? 'можливо' : '', e.time, e.place].filter(Boolean).join(' · '), act: 'event-edit', id: e.id, link: e.link }));
  S.birthdays.filter(b => bdayOn(b, d)).forEach(b => r.push({ type: 'bday', icon: 'ti-cake', c: 'var(--s-subs)', title: `День народження: ${b.name}`, sub: b.year ? `${Number(d.slice(0, 4)) - b.year} ${plural(Number(d.slice(0, 4)) - b.year, ['рік', 'роки', 'років'])}` : '', act: 'bday-edit', id: b.id }));
  S.subs.filter(s => subPayOn(s, d)).forEach(s => r.push({ type: 'sub', icon: 'ti-credit-card', c: 'var(--s-money)', title: `Оплата: ${s.name}`, sub: `${money(s.price, s.currency)}${s.card ? ` · ${s.card}` : ''}`, act: 'sub-edit', id: s.id }));
  S.subs.filter(s => s.end === d).forEach(s => r.push({ type: 'subend', icon: 'ti-alert-triangle', c: 'var(--warn)', title: `Закінчується підписка: ${s.name}`, sub: 'Вирішити: продовжити чи замінити', act: 'sub-edit', id: s.id }));
  S.courses.filter(c => c.deadline === d && !c.done).forEach(c => r.push({ type: 'course', icon: 'ti-school', c: 'var(--s-tasks)', title: `Дедлайн курсу: ${c.title}`, sub: c.platform || '', act: 'course-edit', id: c.id, link: c.link }));
  S.accounts.filter(a => creditDueOn(a, d)).forEach(a => r.push({ type: 'credit', icon: 'ti-receipt-2', c: 'var(--danger)', title: `Платіж по кредиту: ${a.name}`, sub: a.monthlyPay ? money(a.monthlyPay, a.currency) : '', act: 'credit-pay', id: a.id }));
  activeBonds().forEach(b => {
    if (bondDue(b).includes(d)) r.push({ type: 'coupon', icon: 'ti-coin', c: 'var(--s-subs)', title: `Купон: ${b.name}`, sub: `${money(couponAmt(b), b.currency)}${b.broker ? ` · ${b.broker}` : ''}`, act: 'coupon-get', id: `${b.id}|${d}` });
    if (b.maturity === d) r.push({ type: 'bondend', icon: 'ti-certificate', c: 'var(--s-subs)', title: `Погашення облігацій: ${b.name}`, sub: `Повернеться ${money(bondBack(b), b.currency)}`, act: 'bond-close', id: b.id });
  });
  S.premieres.filter(p => p.date === d).forEach(p => r.push({ type: 'premiere', icon: 'ti-ticket', c: 'var(--s-money)', title: `Прем'єра: ${p.title}`, sub: (p.cinemas || []).join(', '), act: 'premiere-edit', id: p.id, link: p.link }));
  S.tasks.filter(x => !x.daily && x.date === d).forEach(x => r.push({ type: 'task', icon: x.done ? 'ti-square-check' : 'ti-square', c: 'var(--s-tasks)', title: x.title, done: x.done, act: 'task-edit', id: x.id }));
  return r;
}
const upcoming = (days = 2) => Array.from({ length: days }, (_, i) => addDays(today(), i + 1)).flatMap(d => itemsOn(d).filter(i => i.type !== 'task').map(i => ({ ...i, d })));
const subsEnding = () => S.subs.filter(s => s.end && diffDays(today(), s.end) >= 0 && diffDays(today(), s.end) <= 30).sort((a, b) => a.end.localeCompare(b.end));
function nextSubPay(s) { for (let i = 0; i < 400; i++) { const d = addDays(today(), i); if (subPayOn(s, d)) return d; } return null; }
function nextBday(b) { const y = Number(today().slice(0, 4)); for (const yy of [y, y + 1]) { const [m, dd] = b.md.split('-').map(Number); const d = `${yy}-${pad(m)}-${pad(Math.min(dd, lastDay(yy, m - 1)))}`; if (d >= today()) return d; } return null; }
const itemRow = (it, showDate) => `<div class="row ${it.act ? 'click' : ''}" ${it.act ? `data-act="${it.act}" data-id="${it.id}"` : ''}><span class="ic-s" style="--c:${it.c}"><i class="ti ${it.icon}"></i></span><div class="rm"><div class="rt ${it.done ? 'strike' : ''}">${esc(it.title)}</div>${it.sub || showDate ? `<div class="rs">${showDate ? `${cap(rel(diffDays(today(), it.d)))}, ${fmtL(it.d)}${it.sub ? ' · ' : ''}` : ''}${esc(it.sub || '')}</div>` : ''}</div>${it.link ? linkBtn(it.link) : ''}</div>`;

/* =========================================================
   ГОЛОВНА
   ========================================================= */
const isDone = x => x.daily ? x.doneOn === today() : x.done;
const byTask = (a, b) => (isDone(a) - isDone(b)) || (b.prio - a.prio) || a.title.localeCompare(b.title, 'uk');
function taskItem(x, o = {}) {
  const dn = isDone(x);
  return `<div class="task ${dn ? 'done' : ''}">
    <button class="chk" data-act="task-toggle" data-id="${x.id}" aria-label="Позначити виконаною"><i class="ti ${dn ? 'ti-square-check' : 'ti-square'}"></i></button>
    <span class="tt" data-act="task-edit" data-id="${x.id}">${x.prio ? '<i class="ti ti-flag-2 prio"></i>' : ''}${esc(x.title)}${x.daily ? '<i class="ti ti-repeat rep" title="Щодня"></i>' : ''}${o.date ? ` <span class="faint">· ${fmtD(x.date)}</span>` : ''}</span>
    ${o.move ? `<button class="mini" data-act="task-today" data-id="${x.id}">На сьогодні</button>` : ''}
  </div>`;
}
function tileSub(v) {
  const t = today();
  if (v === 'month') { const n = S.events.filter(e => e.date >= t && e.date <= monthEnd(t)).length; return n ? `${n} ${plural(n, ['подія', 'події', 'подій'])} до кінця місяця` : 'Календар місяця'; }
  if (v === 'budget') return S.accounts.length ? `Вільні: ${moneyMap(groupTotals().free)}` : 'Додай рахунки';
  if (v === 'income') return `${S.streams.length} ${plural(S.streams.length, ['напрям', 'напрями', 'напрямів'])}`;
  if (v === 'learn') { const c = S.courses.filter(c => !c.done && c.deadline >= t).sort((a, b) => a.deadline.localeCompare(b.deadline))[0]; return c ? `Дедлайн ${fmtL(c.deadline)}` : `${S.courses.filter(c => !c.done).length} курсів`; }
  if (v === 'shop') { const n = S.shop.filter(x => !x.done).length; return n ? `Купити: ${n}` : 'Список порожній'; }
  if (v === 'tries') { const a = S.tries.filter(x => x.status !== 'done').length, dn = S.tries.filter(x => x.status === 'doing').length; return a ? `${a} ${plural(a, ['справа', 'справи', 'справ'])}${dn ? `, роблю ${dn}` : ''}` : 'Що хочу зробити'; }
  if (v === 'mytube') { const n = S.vids.filter(x => x.status !== 'done').length, nx = S.vids.filter(x => x.status !== 'done' && x.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0]; return !S.myChans.length ? 'Канали й контент-план' : nx ? `Наступне: ${fmtD(nx.date)}` : `${n} ${plural(n, ['відео', 'відео', 'відео'])} у плані`; }
  if (v === 'wishes') { const n = S.wishes.filter(x => !x.done).length; return `${n} ${plural(n, ['бажання', 'бажання', 'бажань'])}`; }
  if (v === 'work') return `${S.workSecs.length} ${plural(S.workSecs.length, ['розділ', 'розділи', 'розділів'])} · ${S.work.length} ${plural(S.work.length, ['запис', 'записи', 'записів'])}`;
  if (v === 'ideas') return `${S.ideas.length} ${plural(S.ideas.length, ['ідея', 'ідеї', 'ідей'])}`;
  if (v === 'diary') return S.settings.pinHash ? 'Закрито кодом' : 'Особисті записи';
  if (v === 'blog') return `${S.blogSecs.length} ${plural(S.blogSecs.length, ['розділ', 'розділи', 'розділів'])} · ${S.blog.length} ${plural(S.blog.length, ['запис', 'записи', 'записів'])}`;
  if (v === 'premieres') { const n = S.premieres.filter(p => p.added && diffDays(p.added, t) <= 7).length; return n ? `Нових: ${n}` : `${S.premieres.filter(p => p.date >= monthStart(t)).length} у списку`; }
  if (v === 'media') { const w = S.watch.filter(x => !x.watched).length; return `Читаю: ${S.books.filter(b => b.status === 'reading').length} · Подивитись: ${w}`; }
  if (v === 'kino') { const f = S.films.filter(x => !x.watched).length, sr = S.series.filter(s => seriesProgress(s)[0] > 0 && seriesProgress(s)[0] < seriesProgress(s)[1]).length; return f || sr ? `Хочу подивитись: ${f} · Серіалів: ${sr}` : 'Новини й трейлери'; }
  return '';
}
function vHome() {
  const t = today(), h = new Date().getHours();
  const greet = h < 5 ? 'Доброї ночі' : h < 12 ? 'Доброго ранку' : h < 18 ? 'Доброго дня' : 'Доброго вечора';
  const list = S.tasks.filter(x => !x.daily && x.date === t).sort(byTask);
  const daily = S.tasks.filter(x => x.daily).sort(byTask);
  const over = S.tasks.filter(x => !x.daily && !x.done && x.date < t).sort((a, b) => a.date.localeCompare(b.date));
  const auto = itemsOn(t).filter(i => i.type !== 'task');
  const all = [...list, ...daily], dn = all.filter(isDone).length;

  const dayBody =
    (auto.length ? `<div class="auto">${auto.map(i => itemRow(i)).join('')}</div>` : '') +
    (list.length ? list.map(x => taskItem(x)).join('') : (auto.length || daily.length ? '' : empty('На сьогодні нічого немає. Додай справу нижче.'))) +
    (daily.length ? `<p class="lbl">Щодня</p>${daily.map(x => taskItem(x)).join('')}` : '') +
    (over.length ? `<p class="lbl">Не встигла раніше</p>${over.map(x => taskItem(x, { move: true, date: true })).join('')}` : '') +
    `<form class="quick" data-form="quick-task"><input type="text" name="t" placeholder="Нова справа на сьогодні" autocomplete="off"><label class="qd" title="Щоденна справа"><input type="checkbox" name="daily"> щодня</label><button class="icon" aria-label="Додати"><i class="ti ti-plus"></i></button></form>
     <div style="margin-top:8px"><button class="mini" data-act="add" data-k="task">+ справа на іншу дату</button> <button class="mini" data-act="add" data-k="event">+ подія</button></div>`;
  const dayCard = card('--s-tasks', 'ti-checkbox', `Сьогодні, ${fmtL(t)}`, dayBody, all.length ? `${dn} з ${all.length}` : '', 'day-card');

  const soon = upcoming(2), ending = subsEnding();
  const soonCard = card('--s-films', 'ti-bell', 'Найближчі 2 дні', soon.length ? soon.map(i => itemRow(i, true)).join('') : empty('Нічого особливого. Можна видихнути.'));
  const endCard = ending.length ? card('--warn', 'ti-alert-triangle', 'Підписки закінчуються', ending.map(s => `<div class="row click" data-act="sub-edit" data-id="${s.id}"><div class="rm"><div class="rt">${esc(s.name)}</div><div class="rs">до ${fmtL(s.end)} · ${rel(diffDays(t, s.end))}. Час вирішити, що далі.</div></div></div>`).join('')) : '';

  const tiles = SECTIONS.map(s => `<button class="tile" style="--sec:var(${s.s})" data-act="go" data-v="${s.v}"><span class="ic"><i class="ti ${s.i}"></i></span><span class="tl-t">${s.l}</span><span class="tl-s">${esc(tileSub(s.v))}</span></button>`).join('');
  return head(greet, cap(fmtD(t, { weekday: 'long', day: 'numeric', month: 'long' }))) +
    `<div class="grid g2"><div>${dayCard}</div><div class="stack">${soonCard}${endCard}</div></div><div class="tiles">${tiles}</div>`;
}

/* =========================================================
   МІСЯЦЬ
   ========================================================= */
const TYPE_LEG = [['event', 'Події', 'var(--s-films)'], ['bday', 'Дні народження', 'var(--s-subs)'], ['sub', 'Оплати підписок', 'var(--s-money)'], ['course', 'Дедлайни курсів', 'var(--s-tasks)'], ['credit', 'Кредит', 'var(--danger)'], ['premiere', "Прем'єри", 'var(--s-money)'], ['coupon', 'Облігації', 'var(--s-subs)'], ['task', 'Справи', 'var(--muted)']];
function vMonth() {
  const T = [['cal', 'Календар'], ['events', 'Події', S.events.filter(e => e.date >= today()).length], ['bdays', 'Дні народження', S.birthdays.length], ['subs', 'Підписки', S.subs.length]];
  const body = { cal: monthCal, events: monthEvents, bdays: monthBdays, subs: monthSubs }[V.mTab]();
  return head('Місяць', 'Події, дні народження, підписки й дедлайни в одному календарі', `<button class="btn" data-act="add" data-k="bday"><i class="ti ti-cake"></i><span>День народження</span></button><button class="btn" data-act="add" data-k="sub"><i class="ti ti-credit-card"></i><span>Підписка</span></button>${addBtn('event', 'Подія')}`) +
    `<div class="toolbar">${tabs(V.mTab, 'm-tab', T)}</div>` + body;
}
function monthCal() {
  const t = today(), ms = V.mMonth, first = pd(ms), off = (first.getDay() + 6) % 7, nd = lastDay(first.getFullYear(), first.getMonth());
  let cells = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map(x => `<div class="dow">${x}</div>`).join('');
  for (let i = 0; i < off; i++) cells += '<div class="cell blank"></div>';
  for (let i = 1; i <= nd; i++) {
    const d = `${ms.slice(0, 7)}-${pad(i)}`, items = itemsOn(d);
    cells += `<button class="cell ${d === t ? 'today' : ''} ${d === V.mDay ? 'sel' : ''}" data-act="m-day" data-d="${d}"><span class="dn">${i}</span>${items.slice(0, 3).map(it => `<span class="ln ${it.done ? 'd' : ''}" style="--c:${it.c}">${esc(it.title)}</span>`).join('')}${items.length > 3 ? `<span class="ln more">+${items.length - 3}</span>` : ''}<span class="dots">${items.map(it => `<i style="background:${it.c}"></i>`).join('')}</span></button>`;
  }
  const day = itemsOn(V.mDay);
  const dayCard = card('--s-films', 'ti-calendar', cap(fmtD(V.mDay, { weekday: 'long', day: 'numeric', month: 'long' })),
    (day.map(i => i.type === 'task' ? taskItem(find('tasks', i.id)) : itemRow(i)).join('') || empty('На цей день нічого немає')) +
    `<div class="chips" style="margin-top:12px"><button class="mini" data-act="add" data-k="task" data-d="${V.mDay}">+ справа</button><button class="mini" data-act="add" data-k="event" data-d="${V.mDay}">+ подія</button><button class="mini" data-act="add" data-k="bday" data-d="${V.mDay}">+ день народження</button></div>`);
  return `<div class="toolbar">${pager('m-shift', monthLabel(ms))}<button class="btn sm" data-act="m-today">Сьогодні</button></div>
    <div class="grid g2"><section class="card"><div class="cal">${cells}</div><div class="legend">${TYPE_LEG.map(([, l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div></section><div class="stack">${dayCard}</div></div>`;
}
function eventRow(e) {
  const n = diffDays(today(), e.date);
  return `<div class="row click" data-act="event-edit" data-id="${e.id}"><div class="evd" style="--c:var(--s-films)"><b>${pd(e.date).getDate()}</b><span>${fmtD(e.date, { month: 'short' })}</span></div><div class="rm"><div class="rt">${esc(e.title)}${e.maybe ? ' <span class="chip" style="--c:var(--s-money);margin-left:4px">можливо</span>' : ''}</div><div class="rs">${[cap(fmtD(e.date, { weekday: 'short' })) + (e.time ? ` ${esc(e.time)}` : ''), esc(e.place), n >= 0 ? rel(n) : ''].filter(Boolean).join(' · ')}</div></div>${linkBtn(e.link)}</div>`;
}
function monthEvents() {
  const t = today(), up = S.events.filter(e => e.date >= t).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))), past = S.events.filter(e => e.date < t).sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="grid g2"><div class="stack">${card('--s-films', 'ti-calendar-event', 'Попереду', up.map(eventRow).join('') || empty('Подій поки немає'))}${past.length ? card('--s-soon', 'ti-history', 'Минулі', past.slice(0, 15).map(eventRow).join('') + `<button class="mini" data-act="events-clean" style="margin-top:8px">Прибрати минулі</button>`) : ''}</div>
    <div>${card('--s-films', 'ti-link', 'Подія з посилання', `<p class="muted" style="font-size:13.5px;margin-bottom:10px">Встав посилання на пост у Telegram, відео на YouTube чи сторінку події, або просто текст. Я прочитаю і знайду назву, дату, час, місце й опис, а ти перевіриш і збережеш. Подія додасться з позначкою «можливо».</p><div class="acc-acts"><button class="btn primary" data-act="event-paste"><i class="ti ti-link"></i>Додати з посилання</button><button class="btn" data-act="add" data-k="event"><i class="ti ti-plus"></i>Вручну</button></div>`)}</div></div>`;
}
function monthBdays() {
  const list = [...S.birthdays].map(b => ({ b, d: nextBday(b) })).sort((a, b) => a.d.localeCompare(b.d));
  return card('--s-subs', 'ti-cake', 'Дні народження', list.map(({ b, d }) => { const n = diffDays(today(), d), age = b.year ? Number(d.slice(0, 4)) - b.year : null; return `<div class="row click" data-act="bday-edit" data-id="${b.id}"><span class="ic-s" style="--c:var(--s-subs)"><i class="ti ti-cake"></i></span><div class="rm"><div class="rt">${esc(b.name)}</div><div class="rs">${fmtL(d)}${age ? ` · виповнюється ${age}` : ''}${b.note ? ` · ${esc(b.note)}` : ''}</div></div><div class="ra ${n <= 2 ? 'dl soon' : ''}">${rel(n)}</div></div>`; }).join('') || empty('Додай дні народження: вони повторюватимуться щороку і з\'являтимуться в списку дня.'));
}
function monthSubs() {
  const t = today(), list = [...S.subs].map(s => ({ s, d: nextSubPay(s) })).sort((a, b) => (a.d || '9').localeCompare(b.d || '9'));
  const monthly = byCur(S.subs.filter(s => !s.end || s.end >= t), s => s.period === 'year' ? s.price / 12 : s.price);
  const rows = list.map(({ s, d }) => { const endN = s.end ? diffDays(t, s.end) : null; return `<div class="row click" data-act="sub-edit" data-id="${s.id}"><span class="ic-s" style="--c:var(--s-money)"><i class="ti ti-credit-card"></i></span><div class="rm"><div class="rt">${esc(s.name)}</div><div class="rs">${money(s.price, s.currency)} / ${s.period === 'year' ? 'рік' : 'місяць'}${s.card ? ` · ${esc(s.card)}` : ''}${s.end ? ` · <span class="${endN <= 30 ? 'dl soon' : ''}">діє до ${fmtL(s.end)}</span>` : ''}</div></div><div class="ra">${d ? `<div>${fmtL(d)}</div><div class="rs">${rel(diffDays(t, d))}</div>` : '<div class="rs">закінчилась</div>'}</div></div>`; }).join('');
  return `<div class="grid g2"><div>${card('--s-money', 'ti-credit-card', 'Мої підписки', rows || empty('Додай підписку: дату першої оплати і, якщо знаєш, до коли вона діє.'))}</div>
    <div class="stack">${card('--s-money', 'ti-calculator', 'Скільки коштують на місяць', `<div class="big">${moneyMap(monthly)}</div><p class="faint" style="font-size:12.5px">Річні підписки поділено на 12</p>`)}
    ${card('--s-money', 'ti-info-circle', 'Як це працює', '<p class="muted" style="font-size:13.5px">Оплата з\'являється в календарі й у списку дня щомісяця (або щороку) в той самий день, до дати закінчення. За 2 дні до оплати вона в блоці «Найближчі», а за місяць до кінця підписки на головній з\'явиться нагадування.</p>')}</div></div>`;
}
// Розбір вставленого тексту: дата, час, місце, посилання, назва, опис
const MON_RU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MON_EN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const cleanLine = l => l.replace(/^[^\p{L}\p{N}«"„(]+/u, '').replace(/[\s\p{Extended_Pictographic}\uFE0F]+$/u, '').trim();
function parseEventText(text) {
  const r = {}, t = String(text || '').trim(), low = t.toLowerCase(), now = pd(today());
  const link = t.match(/https?:\/\/\S+/); if (link) r.link = link[0].replace(/[),.]+$/, '');
  const tm = low.match(/(?:^|\D)([01]?\d|2[0-3]):([0-5]\d)(?!\d)\s*(pm|am)?/) || low.match(/(?:^|[^\p{L}])(?:о|об|з|початок|старт|в|at)\s*([01]?\d|2[0-3])[.\-]([0-5]\d)(?!\d)\s*(pm|am)?/u);
  if (tm) { let h = Number(tm[1]); if (tm[3] === 'pm' && h < 12) h += 12; if (tm[3] === 'am' && h === 12) h = 0; r.time = `${pad(h)}:${tm[2]}`; }
  let d = null, hasYear = false;
  const names = [...MON_GEN, ...MON_RU].join('|');
  const m2 = low.match(new RegExp(`(\\d{1,2})(?:\\s*[-–—]\\s*\\d{1,2})?\\s+(${names})(?:\\s+(\\d{4}))?`, 'i'));
  const m3 = low.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?/i);
  const m1 = [...t.matchAll(/(?:^|[^\d:])(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?(?![\d:])/g)].find(m => Number(m[2]) >= 1 && Number(m[2]) <= 12 && Number(m[1]) >= 1 && Number(m[1]) <= 31);
  if (m2) { const mi = MON_GEN.indexOf(m2[2]) >= 0 ? MON_GEN.indexOf(m2[2]) : MON_RU.indexOf(m2[2]); hasYear = !!m2[3]; d = new Date(m2[3] ? Number(m2[3]) : now.getFullYear(), mi, Number(m2[1])); }
  else if (m1) { let y = m1[3] ? Number(m1[3]) : now.getFullYear(); if (y < 100) y += 2000; hasYear = !!m1[3]; d = new Date(y, Number(m1[2]) - 1, Number(m1[1])); }
  else if (m3) { hasYear = !!m3[3]; d = new Date(m3[3] ? Number(m3[3]) : now.getFullYear(), MON_EN.indexOf(m3[1].toLowerCase()), Number(m3[2])); }
  else if (/післязавтра|послезавтра/.test(low)) d = pd(addDays(today(), 2));
  else if (/завтра/.test(low)) d = pd(addDays(today(), 1));
  else if (/сьогодні|сегодня/.test(low)) d = now;
  if (d && !isNaN(d)) { if (!hasYear && d < now) d.setFullYear(d.getFullYear() + 1); r.date = ds(d); }
  const pl = t.match(/(?:📍|🏠|🏛|📌)\s*([^\n]+)/u) || t.match(/(?:^|\n)\s*(?:місце|де|адреса|локація|место|адрес|location|venue)\s*[:\-–—]\s*([^\n]+)/i);
  if (pl) r.place = cleanLine(pl[1]).slice(0, 120);
  const firstLine = t.split('\n').map(cleanLine).find(x => x && x.length > 2 && !/^https?:\/\//.test(x));
  if (firstLine) r.title = firstLine.replace(/https?:\/\/\S+/g, '').slice(0, 120).trim();
  return r;
}
// Читає посилання через локальний сервер (server.js) і складає подію
async function readEventLink(url, pasted = '') {
  const res = await fetch('/api/read?url=' + encodeURIComponent(url)).then(r => r.json()).catch(() => ({ error: 'NET' }));
  if (res.error) return { error: res.error };
  const text = [pasted.replace(url, '').trim(), res.text].filter(Boolean).join('\n');
  const p = parseEventText(text);
  const ev = { link: res.url || url, maybe: true };
  ev.title = res.title && !/t\.me|telegram/.test(url) ? res.title : (p.title || res.title || '');
  if (res.start) { ev.date = res.start.slice(0, 10); const tt = res.start.match(/T(\d{2}:\d{2})/); if (tt && tt[1] !== '00:00') ev.time = tt[1]; }
  ev.date = ev.date || p.date; ev.time = ev.time || p.time;
  ev.place = res.place || p.place || '';
  ev.note = [res.source ? `Джерело: ${res.source}` : '', text].filter(Boolean).join('\n').slice(0, 1500);
  return ev;
}
const LINK_ERR = { BAD_URL: 'Це посилання не відкривається', EMPTY: 'Сторінка не віддала текст (Instagram часто так робить без входу). Скопіюй текст допису і встав його', NET: isLocal ? 'Сервер дашборду не відповідає. Перезапусти node server.js' : 'Читання посилань поки працює лише на комп\'ютері. Встав текст допису' };
const linkErr = e => LINK_ERR[e] || (/HTTP_40[13]/.test(e) ? 'Сайт не пускає без входу (так буває з Instagram). Скопіюй текст допису' : 'Не вдалося прочитати посилання');

/* =========================================================
   БЮДЖЕТ
   ========================================================= */
const accName = id => (id && find('accounts', id)?.name) || (id ? 'Видалений рахунок' : 'Без рахунку');
const accCur = id => (id && find('accounts', id)?.currency) || 'UAH';
const accGroup = a => ACC_KIND[a.kind]?.g || 'free';
const accSorted = () => [...S.accounts].sort((a, b) => ACC_ORDER.indexOf(a.kind) - ACC_ORDER.indexOf(b.kind) || a.name.localeCompare(b.name, 'uk'));
const accOpts = (empty) => [...(empty !== undefined ? [['', empty]] : []), ...accSorted().map(a => [a.id, `${a.name} (${SYM[a.currency]})`])];
function accDelta(id, d) { const a = id && find('accounts', id); if (a) a.balance = round2((a.balance || 0) + (a.kind === 'credit' ? -d : d)); }
function txEffect(tx, s) {
  if (tx.type === 'income') accDelta(tx.account, s * tx.amount);
  else if (tx.type === 'expense') accDelta(tx.account, -s * tx.amount);
  else if (tx.type === 'transfer') { accDelta(tx.account, -s * tx.amount); accDelta(tx.to, s * (tx.amount2 || tx.amount)); }
  else if (tx.type === 'invest') accDelta(tx.account, -s * tx.amount);
  else if (tx.type === 'divest') accDelta(tx.account, s * tx.amount);
}
function saveTx(x, v) {
  let tx = x && x.id ? find('tx', x.id) : null;
  if (tx) txEffect(tx, -1); else { tx = { id: uid() }; S.tx.push(tx); }
  Object.assign(tx, v); tx.currency = tx.account ? accCur(tx.account) : (tx.currency || 'UAH');
  txEffect(tx, 1); return tx;
}
function deleteTx(id) { const tx = find('tx', id); if (tx) { txEffect(tx, -1); remove('tx', id); } }
function groupTotals() { const r = { free: {}, target: {}, savings: {}, invest: {}, debt: {} }; S.accounts.forEach(a => { const g = accGroup(a), c = a.currency; r[g][c] = round2((r[g][c] || 0) + (a.balance || 0)); }); activeBonds().forEach(b => { r.invest[b.currency] = round2((r.invest[b.currency] || 0) + bondCost(b)); }); return r; }
function accCard(a) {
  const k = ACC_KIND[a.kind] || ACC_KIND.card, cr = a.kind === 'credit', b = a.balance || 0, g = GROUPS.find(x => x[0] === k.g);
  let body = `<div class="bal" style="${cr && b > 0 ? 'color:var(--danger)' : ''}">${money(b, a.currency)}</div>`;
  if (a.note) body += `<p class="faint" style="font-size:12.5px">${esc(a.note)}</p>`;
  if (cr) {
    if (a.limit) body += `<div class="kv" style="margin-top:6px"><span>${b <= 0 ? 'Кредит закрито' : `Сплачено ${Math.round(Math.max(0, a.limit - b) / a.limit * 100)}%`}</span><span>з ${money(a.limit, a.currency)}</span></div>${bar(Math.max(0, a.limit - b) / a.limit * 100)}`;
    if (a.payDay && b > 0) body += `<div class="kv"><span>Платіж${a.monthlyPay ? ` ${money(a.monthlyPay, a.currency)}` : ''}</span><b>щомісяця ${a.payDay}-го</b></div>`;
  }
  const acts = cr
    ? `<button class="btn sm primary" data-act="credit-pay" data-id="${a.id}">Внести платіж</button><button class="btn sm" data-act="acc-op" data-k="expense" data-id="${a.id}">Покупка</button>`
    : `<button class="btn sm" data-act="acc-op" data-k="income" data-id="${a.id}" aria-label="Надходження"><i class="ti ti-plus"></i></button><button class="btn sm" data-act="acc-op" data-k="expense" data-id="${a.id}" aria-label="Витрата"><i class="ti ti-minus"></i></button><button class="btn sm" data-act="acc-op" data-k="transfer" data-id="${a.id}"><i class="ti ti-arrows-exchange"></i>Переказ</button>`;
  return `<section class="card acc" style="--sec:${g[2]}"><div class="ct"><span class="ic"><i class="ti ${k.i}"></i></span><span>${esc(a.name)}</span><span class="ct-x">${a.bank ? `<span class="faint" style="font-size:12px">${esc(a.bank)}</span>` : ''}</span></div>
    ${body}<div class="acc-acts">${acts}<button class="btn sm" data-act="acc-edit" data-id="${a.id}"><i class="ti ti-pencil"></i>${cr ? 'Борг і платіж' : 'Залишок'}</button><button class="btn sm" data-act="b-acc" data-k="${a.id}">Історія</button></div></section>`;
}
function txRow(x) {
  if (x.type === 'transfer') {
    const c2 = accCur(x.to), diff = x.amount2 && c2 !== (x.currency || 'UAH');
    return `<div class="row click" data-act="tx-edit" data-id="${x.id}"><span class="ic-s" style="--c:var(--muted)"><i class="ti ti-arrows-exchange"></i></span><div class="rm"><div class="rt">${find('accounts', x.to)?.kind === 'credit' ? 'Платіж по кредиту' : 'Переказ'}</div><div class="rs">${fmtD(x.date)} · ${esc(accName(x.account))} → ${esc(accName(x.to))}${x.note ? ` · ${esc(x.note)}` : ''}</div></div><div class="ra">${money(x.amount, x.currency || 'UAH')}${diff ? `<div class="rs">→ ${money(x.amount2, c2)}</div>` : ''}</div></div>`;
  }
  if (x.type === 'invest' || x.type === 'divest') { const inv = x.type === 'invest'; return `<div class="row click" data-act="tx-edit" data-id="${x.id}"><span class="ic-s" style="--c:var(--s-subs)"><i class="ti ti-certificate"></i></span><div class="rm"><div class="rt">${inv ? 'Купівля облігацій' : 'Погашення облігацій'}</div><div class="rs">${fmtD(x.date)}${x.account ? ` · ${esc(accName(x.account))}` : ''}${x.note ? ` · ${esc(x.note)}` : ''}</div></div><div class="ra">${inv ? '→' : '←'} ${money(x.amount, x.currency || 'UAH')}</div></div>`; }
  const inc = x.type === 'income';
  return `<div class="row click" data-act="tx-edit" data-id="${x.id}"><span class="ic-s" style="--c:${inc ? 'var(--ok)' : 'var(--s-money)'}"><i class="ti ${inc ? 'ti-arrow-down-left' : 'ti-arrow-up-right'}"></i></span><div class="rm"><div class="rt">${esc(x.category)}</div><div class="rs">${fmtD(x.date)}${x.account ? ` · ${esc(accName(x.account))}` : ''}${x.note ? ` · ${esc(x.note)}` : ''}</div></div><div class="ra ${inc ? 'plus' : ''}">${inc ? '+' : '−'}${money(x.amount, x.currency || 'UAH')}</div></div>`;
}
function bondCard(b) {
  const due = bondDue(b), t = today(), late = due.filter(d => d <= t), next = due.find(d => d > t), cps = bondCoupons(b), paid = bondPaid(b);
  const got = byCur(bondTx(b).filter(x => x.coupon)), n = diffDays(t, b.maturity);
  const profit = round2(cps.length * couponAmt(b) + bondBack(b) - bondCost(b));
  const rows = [
    ['Кількість', `${b.qty} × ${money(b.price, b.currency)}`],
    Number(b.perYear) ? ['Купон', `${b.rate ? `${b.rate}% · ` : ''}${money(couponAmt(b), b.currency)}`] : ['Купон', 'немає (дисконтна)'],
    next ? ['Наступний купон', `${fmtL(next)} · ${rel(diffDays(t, next))}`] : null,
    cps.length ? ['Отримано купонів', `${moneyMap(got, money(0, b.currency))} · ${paid.length} з ${cps.length}`] : null,
    ['Погашення', `${fmtD(b.maturity, { day: 'numeric', month: 'long', year: 'numeric' })}${n >= 0 ? ` · ${rel(n)}` : ''}`],
    ['Повернеться', money(bondBack(b), b.currency)],
    ['Очікуваний дохід', `<span style="color:var(--ok)">+${money(profit, b.currency)}</span>`],
  ].filter(Boolean);
  const warn = late.length ? `<div class="mrow" style="background:color-mix(in srgb, var(--warn) 15%, transparent)"><span><i class="ti ti-alert-circle"></i>${late.length === 1 ? `Купон ${fmtL(late[0])} ще не відмічено` : `${late.length} купони ще не відмічено`}</span></div>` : '';
  const couponBtn = Number(b.perYear) && (late[0] || next) ? `<button class="btn sm primary" data-act="coupon-get" data-id="${b.id}|${late[0] || next}"><i class="ti ti-coin"></i>Купон прийшов</button>` : '';
  return `<section class="card acc" style="--sec:var(--s-subs)"><div class="ct"><span class="ic"><i class="ti ti-certificate"></i></span><span>${esc(b.name)}</span><span class="ct-x">${b.broker ? `<span class="faint" style="font-size:12px">${esc(b.broker)}</span>` : ''}</span></div>
    <div class="bal">${money(bondCost(b), b.currency)}</div><p class="faint" style="font-size:12.5px;margin-top:-4px">вкладено${b.isin ? ` · ${esc(b.isin)}` : ''}</p>
    <div class="mrows" style="margin-top:8px">${warn}${rows.map(([l, v]) => `<div class="mrow"><span>${l}</span><b style="font-size:14px">${v}</b></div>`).join('')}</div>
    <div class="acc-acts">${couponBtn}<button class="btn sm" data-act="bond-close" data-id="${b.id}"><i class="ti ti-circle-check"></i>Погашено</button><button class="btn sm" data-act="bond-edit" data-id="${b.id}"><i class="ti ti-pencil"></i>Змінити</button></div></section>`;
}
function bondsBlock() {
  const act = activeBonds().sort((a, b) => a.maturity.localeCompare(b.maturity)), done = S.bonds.filter(bondClosed);
  const head = `<div class="sec-h"><h2>Інвестиції</h2>${S.bonds.length ? '<button class="btn sm" data-act="add" data-k="bond"><i class="ti ti-plus"></i>Облігації</button>' : ''}</div>`;
  if (!S.bonds.length) return head + `<section class="card dashed"><p class="muted">Тут будуть твої облігації (ОВДП). Додай покупку: скільки штук, за якою ціною, ставку купона і дату погашення. Купони й погашення з'являться в календарі та в списку дня, а гроші за покупку спишуться з картки як переказ, не як витрата.</p><div class="chips" style="margin-top:12px">${addBtn('bond', 'Додати облігації')}</div></section>`;
  const doneCard = done.length ? card('--s-soon', 'ti-history', 'Погашені', done.map(b => { const cl = bondTx(b).find(t => t.type === 'divest'), cp = byCur(bondTx(b).filter(t => t.coupon)); return `<div class="row click" data-act="bond-edit" data-id="${b.id}"><span class="ic-s" style="--c:var(--s-subs)"><i class="ti ti-certificate"></i></span><div class="rm"><div class="rt">${esc(b.name)}</div><div class="rs">${fmtD(cl.date)} · купонів ${moneyMap(cp, money(0, b.currency))}</div></div><div class="ra">${money(cl.amount, cl.currency || b.currency)}</div></div>`; }).join('')) : '';
  return head + (act.length ? `<div class="grid">${act.map(bondCard).join('')}</div>` : '') + doneCard;
}
function vBudget() {
  const tot = groupTotals();
  const top = `<div class="metrics m5">${GROUPS.map(([g, l, c, hint]) => `<div class="metric" style="border-top:3px solid ${c}"><div class="ml">${l}</div><div class="mv">${moneyMap(tot[g])}</div><div class="mh">${hint}</div></div>`).join('')}</div>`;
  const accs = S.accounts.length ? GROUPS.map(([g, l]) => { const list = accSorted().filter(a => accGroup(a) === g); return list.length ? `<h3 class="grp">${l}</h3><div class="grid">${list.map(accCard).join('')}</div>` : ''; }).join('') :
    `<section class="card dashed"><p class="muted">Додай свої рахунки й банки. Для кожного обери тип: картка, рахунок ФОП, гаманець, цільова банка (оренда, лінзи, податки…), накопичення або кредит. Від типу залежить, у яку групу він потрапить угорі.</p><div class="chips" style="margin-top:12px">${addBtn('account', 'Додати рахунок')}</div></section>`;

  const m = V.bMonth, fa = V.bAcc, monthTx = S.tx.filter(x => x.date.startsWith(m));
  const list = monthTx.filter(x => fa === 'all' || x.account === fa || x.to === fa).sort((a, b) => b.date.localeCompare(a.date));
  const exp = monthTx.filter(x => x.type === 'expense'), inc = monthTx.filter(x => x.type === 'income');
  const cats = {}; exp.forEach(x => { (cats[x.category] = cats[x.category] || []).push(x); });
  const catRows = Object.entries(cats).map(([c, l]) => [c, byCur(l)]).sort((a, b) => (b[1].UAH || 0) - (a[1].UAH || 0));
  const maxU = Math.max(1, ...catRows.map(r => r[1].UAH || 0));
  const monthCard = `<section class="card" style="--sec:var(--s-money)"><div class="metrics"><div class="metric"><div class="ml">Доходи за місяць</div><div class="mv" style="color:var(--ok)">${moneyMap(byCur(inc))}</div></div><div class="metric"><div class="ml">Витрати за місяць</div><div class="mv">${moneyMap(byCur(exp))}</div></div></div><p class="faint" style="font-size:12px;margin-top:8px">Перекази між твоїми рахунками і платежі по кредиту сюди не входять</p></section>`;
  const catCard = card('--s-money', 'ti-chart-pie', 'Куди йдуть гроші', catRows.length ? catRows.map(([c, v]) => `<div style="margin-bottom:8px"><div class="kv"><span>${esc(c)}</span><b>${moneyMap(v)}</b></div>${bar((v.UAH || 0) / maxU * 100)}</div>`).join('') : empty('Витрат за цей місяць ще немає'), '<button class="mini" data-act="cats-edit">Категорії</button>');
  const filt = S.accounts.length ? `<div class="chips" style="margin-bottom:10px">${[['all', 'Усі'], ...accSorted().map(a => [a.id, a.name])].map(([k, l]) => `<button class="fchip ${fa === k ? 'on' : ''}" data-act="b-acc" data-k="${k}">${esc(l)}</button>`).join('')}</div>` : '';
  const txCard = card('--s-money', 'ti-list-details', 'Операції', filt + (list.map(txRow).join('') || empty('Операцій за цей місяць немає')));
  return head('Бюджет', '', `<button class="btn" data-act="add" data-k="transfer"><i class="ti ti-arrows-exchange"></i><span>Переказ</span></button><button class="btn" data-act="add" data-k="income"><i class="ti ti-plus"></i><span>Дохід</span></button>${addBtn('expense', 'Витрата')}`) +
    `<div class="stack">${top}
     <div class="sec-h"><h2>Рахунки і банки</h2>${S.accounts.length ? '<button class="btn sm" data-act="add" data-k="account"><i class="ti ti-plus"></i>Рахунок</button>' : ''}</div>${accs}
     ${bondsBlock()}
     <div class="sec-h"><h2>Витрати за місяць</h2>${pager('b-shift', monthLabel(m + '-01'))}</div>
     <div class="grid g2"><div class="stack">${monthCard}${txCard}</div><div class="stack">${catCard}</div></div></div>`;
}

/* =========================================================
   ДОДАТКОВИЙ ЗАРОБІТОК
   ========================================================= */
const streamPlats = sid => S.platforms.filter(p => p.stream === sid);

/* ---------- Розширення «Мій простір: оновлення даних» ---------- */
const EXT = { ok: false, pending: {}, seq: 0, version: '' };
const EXT_NEED = '1.2.0';
const verLess = (a, b) => { const x = String(a || '0').split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); } return false; };
const extOld = () => EXT.ok && verLess(EXT.version, EXT_NEED);
const extOldHint = () => `<section class="card" style="--sec:var(--warn)"><div class="ct"><span class="ic"><i class="ti ti-refresh-alert"></i></span><span>Онови розширення</span></div><p class="muted" style="font-size:13.5px">Я покращила розширення (версія ${EXT_NEED}), а в Chrome працює стара (${esc(EXT.version || '?')}). Відкрий <b>chrome://extensions</b>, на картці «Мій простір: оновлення даних» натисни круглу стрілку <b>↻</b>, потім онови цю сторінку (F5).</p></section>`;
const SYNC = { busy: {}, err: {}, cin: false, cinErr: '' };
const SRC_MAP = [['adobe', /adobe/i], ['dreamstime', /dreamstime/i], ['shutterstock', /shutterstock/i], ['magnific', /magnific|freepik/i], ['redbubble', /redbubble/i]];
const srcOf = p => (SRC_MAP.find(([, re]) => re.test(`${p.name} ${p.link || ''}`)) || [])[0];
function extCall(msg, timeout = 90000) {
  return new Promise(res => {
    const id = ++EXT.seq; EXT.pending[id] = res;
    window.postMessage({ __mydash: 'req', id, msg }, location.origin);
    setTimeout(() => { if (EXT.pending[id]) { delete EXT.pending[id]; res({ ok: false, error: 'TIMEOUT' }); } }, timeout);
  });
}
window.addEventListener('message', e => {
  if (e.source !== window || !e.data) return;
  if (e.data.__mydash === 'hello') { EXT.version = e.data.version; if (!EXT.ok) { EXT.ok = true; render(); } }
  if (e.data.__mydash === 'res') { const p = EXT.pending[e.data.id]; if (p) { delete EXT.pending[e.data.id]; p(e.data.resp); } }
});
const IS_PHONE = /Android|iPhone|iPad/i.test(navigator.userAgent);
const extHint = () => IS_PHONE ? `<section class="card dashed"><div class="ct"><span class="ic" style="--sec:var(--s-learn)"><i class="ti ti-device-desktop"></i></span><span>Автоматичне оновлення: на комп'ютері</span></div><p class="muted" style="font-size:13.5px">Дані зі стоків, Redbubble і кінотеатрів читає розширення Chrome, а на телефоні розширень немає. Онови їх на комп'ютері, і вони прийдуть сюди через синхронізацію з Google Диском. Тут можна змінити цифри вручну.</p></section>` : `<section class="card dashed"><div class="ct"><span class="ic" style="--sec:var(--s-learn)"><i class="ti ti-puzzle"></i></span><span>Автоматичне оновлення вимкнене</span></div>
  <p class="muted" style="font-size:13.5px">Щоб дані зі стоків, Redbubble і кінотеатрів підтягувались самі, встанови розширення «Мій простір: оновлення даних» (один раз):</p>
  <ol class="muted" style="font-size:13.5px;margin:8px 0 0 18px;line-height:1.7"><li>Відкрий у Chrome сторінку <b>chrome://extensions</b>.</li><li>Увімкни <b>«Режим розробника»</b> угорі праворуч.</li><li>Натисни <b>«Завантажити розпаковане»</b> і обери папку <b>D:\\My dashboard\\extension</b>.</li><li>Онови цю сторінку (F5).</li></ol><p class="muted" style="font-size:13.5px;margin-top:8px">Якщо розширення вже встановлене: на його картці в <b>chrome://extensions</b> натисни круглу стрілку <b>↻</b> і онови цю сторінку.</p></section>`;
const errText = (e, name) => ({ LOGIN: `Увійди в ${name} у цьому Chrome і спробуй ще раз.`, TIMEOUT: `${name} довго не відповідає. Спробуй пізніше.`, UNSUPPORTED: 'Для цієї платформи автоматичне оновлення ще не налаштоване.', EXT_RELOADED: 'Розширення оновилось. Онови сторінку (F5).' }[e] || `Не вдалося прочитати ${name}. Спробуй пізніше або онови вручну.`);
function applyPlatformData(p, d) {
  if (d.currency) p.currency = d.currency;
  if (d.balance != null) p.balance = round2(d.balance);
  if (d.earned != null) p.earned = round2(d.earned);
  if (d.salesCount != null) p.salesCount = d.salesCount;
  if (d.months) { p.months = d.months; p.grossUnpaid = d.grossUnpaid; }
  if (d.stats) p.stats = { ...p.stats, ...Object.fromEntries(Object.entries(d.stats).filter(([, v]) => v != null)) };
  let newSales = 0;
  (d.sales || []).forEach(s => {
    const key = `${s.order}|${s.item}`, ex = S.sales.find(x => x.platform === p.id && x.key === key);
    if (ex) Object.assign(ex, { note: s.status, amount: s.amount, link: s.link || ex.link });
    else { S.sales.push({ id: uid(), platform: p.id, key, date: s.date, item: s.item, link: s.link, qty: s.qty, amount: s.amount, currency: s.currency, note: s.status }); newSales++; }
  });
  (d.withdrawals || []).forEach(w => { const key = `${w.date}|${w.amount}`; if (!S.withdrawals.some(x => x.platform === p.id && x.key === key)) S.withdrawals.push({ id: uid(), platform: p.id, key, ...w }); });
  if (d.sales && d.earned == null) p.earned = round2(S.sales.filter(x => x.platform === p.id).reduce((a, x) => a + (x.amount || 0), 0));
  p.updated = today(); p.auto = true;
  return newSales;
}
async function syncPlatform(p, quiet) {
  SYNC.busy[p.id] = true; delete SYNC.err[p.id]; render();
  const r = await extCall({ cmd: 'platform', src: srcOf(p), link: p.link });
  delete SYNC.busy[p.id];
  if (r.ok) { const n = applyPlatformData(p, r.data); save(); if (!quiet) toast(`${p.name}: оновлено${n ? `, нових продажів: ${n}` : ''}`); }
  else SYNC.err[p.id] = errText(r.error, p.name);
  render(); return r.ok;
}
function mergePremieres(items) {
  let added = 0;
  items.forEach(it => {
    if (!it.title || !it.date) return;
    const keys = [norm(it.title), norm(it.orig)].filter(Boolean);
    const ex = S.premieres.find(p => keys.includes(norm(p.title)) || (p.orig && keys.includes(norm(p.orig))));
    if (ex) { ex.cinemas = [...new Set([...(ex.cinemas || []), it.cinema])]; if (!ex.orig && it.orig) ex.orig = it.orig; if (it.date < ex.date) ex.date = it.date; if (!ex.link) ex.link = it.link; }
    else { S.premieres.push({ id: uid(), title: it.title, orig: it.orig, date: it.date, kind: 'film', cinemas: [it.cinema], link: it.link, added: today(), auto: true }); added++; }
  });
  return added;
}
function vIncome() {
  const T = [...S.streams.map(s => [s.id, s.name]), ['res', 'Ресурси для розвитку', S.resources.length]];
  if (!S.streams.find(s => s.id === V.incTab) && V.incTab !== 'res') V.incTab = S.streams[0]?.id || 'res';
  const body = V.incTab === 'res' ? incResources() : incStream(find('streams', V.incTab));
  return head('Додатковий заробіток', '', `<button class="btn" data-act="add" data-k="stream"><i class="ti ti-plus"></i><span>Напрям</span></button>`) + `<div class="toolbar">${tabs(V.incTab, 'inc-tab', T)}</div>` + body;
}
function incResources() {
  return card('--s-learn', 'ti-compass', 'Де ще можна спробувати заробити', S.resources.map(r => `<div class="row click" data-act="res-edit" data-id="${r.id}"><span class="ic-s" style="--c:var(--s-learn)"><i class="ti ${r.tried ? 'ti-check' : 'ti-bookmark'}"></i></span><div class="rm"><div class="rt">${esc(r.title)}</div>${r.note ? `<div class="rs">${esc(r.note)}</div>` : ''}</div>${linkBtn(r.link)}</div>`).join('') || empty('Записуй сюди сайти, платформи й ідеї, де ще можна спробувати заробити.'), `<button class="mini" data-act="add" data-k="resource">+ ресурс</button>`);
}
const statsBlock = (s, small) => `<div class="stats4 s5 ${small ? 'sm' : ''}"><div title="Завантажено всього"><b>${s.uploaded || 0}</b><span>${small ? 'усього' : 'завантажено'}</span></div><div><b style="color:var(--ok)">${s.accepted || 0}</b><span>прийнято</span></div><div><b style="color:var(--danger)">${s.rejected || 0}</b><span>відхилено</span></div><div><b style="color:var(--warn)">${s.pending || 0}</b><span>на перевірці</span></div><div><b>${s.notSent || 0}</b><span>не надіслано</span></div></div>`;
function platCard(p, st) {
  const w = S.withdrawals.filter(x => x.platform === p.id).sort((a, b) => b.date.localeCompare(a.date));
  const wSum = byCur(w), sales = S.sales.filter(x => x.platform === p.id);
  const stats = st.kind === 'stock' ? statsBlock(p.stats, true) : '';
  const open = V.openW === p.id, src = srcOf(p), busy = SYNC.busy[p.id], err = SYNC.err[p.id];
  const upd = src && EXT.ok
    ? `<button class="btn sm primary" data-act="sync-plat" data-id="${p.id}" ${busy ? 'disabled' : ''}><i class="ti ti-refresh ${busy ? 'spin' : ''}"></i>${busy ? 'Оновлюю…' : 'Оновити з сайту'}</button><button class="btn sm" data-act="plat-update" data-id="${p.id}">Вручну</button>`
    : `<button class="btn sm primary" data-act="plat-update" data-id="${p.id}"><i class="ti ti-pencil"></i>Оновити цифри</button>`;
  return `<section class="card" style="--sec:var(--s-learn)"><div class="ct"><span class="ic"><i class="ti ti-world"></i></span><span>${esc(p.name)}</span><span class="ct-x">${linkBtn(p.link, 'Акаунт')}<button class="icon" data-act="plat-edit" data-id="${p.id}" aria-label="Змінити платформу"><i class="ti ti-pencil"></i></button></span></div>
    <div class="mrows"><div class="mrow"><span>${p.months ? 'До виплати (після зборів)' : 'На балансі'}</span><b>${money(p.balance || 0, p.currency)}</b></div>
    ${p.months ? (() => { const un = p.months.filter(m => m.unpaid), fees = un.reduce((a, m) => a + (m.fees || 0), 0), openF = V.openF === p.id;
      return `<button class="mrow sub click" data-act="f-toggle" data-id="${p.id}"><span>Маржа ${money(p.grossUnpaid || 0, p.currency)} мінус збори ${money(round2(fees), p.currency)} <i class="ti ti-chevron-${openF ? 'up' : 'down'}" style="font-size:13px"></i></span></button>
      ${openF ? `<div class="wlist"><div class="frow-h"><span>Місяць</span><span>Маржа</span><span>Збори</span><span>Після зборів</span></div>${[...p.months].sort((a, b) => b.month.localeCompare(a.month)).map(m => `<div class="frow-r ${m.unpaid ? '' : 'faint'}"><span>${cap(pd(m.month + '-01').toLocaleDateString('uk-UA', { month: 'short', year: 'numeric' }))}${m.unpaid ? '' : ' ✓'}</span><span>${money(m.gross || 0, p.currency)}</span><span>−${money(m.fees || 0, p.currency)}</span><b>${money(m.net, p.currency)}</b></div>`).join('')}<p class="faint" style="font-size:11.5px;margin-top:6px">Збори: платформний збір Redbubble і збір за надмірну націнку. ✓ означає, що місяць уже виплачено.</p></div>` : ''}`; })() : ''}
    <button class="mrow click" data-act="w-toggle" data-id="${p.id}"><span>Виведено <i class="ti ti-chevron-${open ? 'up' : 'down'}" style="font-size:13px"></i></span><b>${moneyMap(wSum, money(0, p.currency))}</b></button>
    <div class="mrow"><span>Зароблено загалом</span><b>${money(p.earned || 0, p.currency)}</b></div></div>
    ${open ? `<div class="wlist">${w.map(x => `<div class="row click" data-act="w-edit" data-id="${x.id}"><div class="rm"><div class="rt">${fmtL(x.date)}</div>${x.note ? `<div class="rs">${esc(x.note)}</div>` : ''}</div><div class="ra">${money(x.amount, x.currency)}</div></div>`).join('') || empty('Виведень ще не було')}</div>` : ''}
    ${stats}
    <div class="kv" style="margin-top:10px"><span class="faint">${p.updated ? `Оновлено ${fmtL(p.updated)}${p.auto ? ' з сайту' : ''}` : 'Ще не оновлювалось'}${p.salesCount != null ? ` · продажів: ${p.salesCount}` : sales.length ? ` · продажів: ${sales.reduce((a, x) => a + (x.qty || 1), 0)}` : ''}</span></div>
    ${err ? `<p class="err" style="margin-top:6px">${esc(err)}</p>` : ''}
    <div class="acc-acts">${upd}<button class="btn sm" data-act="add" data-k="withdrawal" data-p="${p.id}">+ виведення</button><button class="btn sm" data-act="add" data-k="sale" data-p="${p.id}">+ продаж</button></div></section>`;
}
function materialCard(m) {
  const left = m.files.filter(f => !f.d).length;
  return `<section class="card mat" style="--sec:var(--s-ideas)"><div class="ct"><span class="ic"><i class="ti ti-folder"></i></span><span>${esc(m.name)}</span><span class="ct-x">залишилось ${left} з ${m.files.length}<button class="icon" data-act="mat-edit" data-id="${m.id}" aria-label="Змінити матеріал"><i class="ti ti-pencil"></i></button></span></div>
    ${bar(m.files.length ? (m.files.length - left) / m.files.length * 100 : 0)}
    <div class="files">${m.files.map((f, i) => `<button class="file ${f.d ? 'd' : ''}" data-act="file-toggle" data-id="${m.id}" data-i="${i}" title="${f.d ? 'Повернути' : 'Позначити завантаженим'}">${esc(f.n)}</button>`).join('')}</div>
    <div class="acc-acts"><button class="btn sm" data-act="mat-next" data-id="${m.id}" data-n="5">Викреслити наступні 5</button>${m.folder ? `<button class="btn sm" data-act="mat-folder" data-id="${m.id}"><i class="ti ti-folder-search"></i>Оновити з папки</button>` : ''}</div></section>`;
}
function incStream(st) {
  if (!st) return empty('Додай перший напрям');
  const P = streamPlats(st.id), sales = S.sales.filter(x => P.some(p => p.id === x.platform)).sort((a, b) => b.date.localeCompare(a.date));
  const allBal = byCur(P, p => p.balance), allW = byCur(S.withdrawals.filter(w => P.some(p => p.id === w.platform))), allE = byCur(P, p => p.earned);
  const summary = `<section class="card" style="--sec:var(--s-learn)"><div class="ct"><span class="ic"><i class="ti ti-chart-dots"></i></span><span>${esc(st.name)}: разом</span><span class="ct-x">${EXT.ok && P.some(srcOf) ? `<button class="btn sm primary" data-act="sync-stream" data-id="${st.id}" ${P.some(p => SYNC.busy[p.id]) ? 'disabled' : ''}><i class="ti ti-refresh ${P.some(p => SYNC.busy[p.id]) ? 'spin' : ''}"></i>Оновити дані</button>` : ''}<button class="icon" data-act="stream-edit" data-id="${st.id}" aria-label="Змінити напрям"><i class="ti ti-pencil"></i></button></span></div>${st.note ? `<p class="muted" style="font-size:13.5px;margin-bottom:10px">${esc(st.note)}</p>` : ''}
    <div class="metrics m3"><div class="metric"><div class="ml">На балансах</div><div class="mv">${moneyMap(allBal, '$0')}</div></div><div class="metric"><div class="ml">Виведено</div><div class="mv">${moneyMap(allW, '$0')}</div></div><div class="metric"><div class="ml">Зароблено загалом</div><div class="mv">${moneyMap(allE, '$0')}</div></div></div>
    ${st.kind === 'stock' ? (() => { const s = k => P.reduce((a, p) => a + (p.stats[k] || 0), 0); return `<div style="margin-top:12px">${statsBlock({ uploaded: s('uploaded'), accepted: s('accepted'), rejected: s('rejected'), pending: s('pending'), notSent: s('notSent') })}</div>`; })() : ''}</section>`;
  const plats = `<div class="sec-h"><h2>Платформи</h2><button class="btn sm" data-act="add" data-k="platform" data-s="${st.id}"><i class="ti ti-plus"></i>Платформа</button></div><div class="grid plat-grid">${P.map(p => platCard(p, st)).join('') || empty('Додай платформи цього напряму')}</div>`;
  const salesCard = card('--s-learn', 'ti-shopping-bag', 'Продані товари', sales.map(x => `<div class="row click" data-act="sale-edit" data-id="${x.id}"><div class="rm"><div class="rt">${esc(x.item)}${x.qty > 1 ? ` × ${x.qty}` : ''}</div><div class="rs">${fmtD(x.date)} · ${esc(find('platforms', x.platform)?.name || '')}${x.note ? ` · ${esc(x.note)}` : ''}</div></div>${linkBtn(x.link)}<div class="ra plus">${x.amount ? `+${money(x.amount, x.currency)}` : ''}</div></div>`).join('') || empty('Продажів ще не записано'), `<button class="mini" data-act="add" data-k="sale" data-s="${st.id}">+ продаж</button>`);
  const ideas = S.sideIdeas.filter(x => x.stream === st.id).sort((a, b) => a.done - b.done);
  const ideasCard = card('--s-ideas', 'ti-bulb', 'Ідеї для наступного контенту', ideas.map(x => `<div class="task ${x.done ? 'done' : ''}"><button class="chk" data-act="sidea-toggle" data-id="${x.id}" aria-label="Зроблено"><i class="ti ${x.done ? 'ti-square-check' : 'ti-square'}"></i></button><span class="tt" data-act="sidea-edit" data-id="${x.id}">${esc(x.title)}${x.note ? ` <span class="faint">· ${esc(x.note.slice(0, 60))}</span>` : ''}</span></div>`).join('') + `<form class="quick" data-form="quick-sidea" data-s="${st.id}"><input type="text" name="t" placeholder="Нова ідея" autocomplete="off"><button class="icon" aria-label="Додати"><i class="ti ti-plus"></i></button></form>`);
  const mats = S.materials.filter(m => m.stream === st.id);
  const matBlock = `<div class="sec-h"><h2>Готовий, ще не завантажений контент</h2><button class="btn sm" data-act="add" data-k="material" data-s="${st.id}"><i class="ti ti-plus"></i>Матеріал</button></div>${mats.length ? `<div class="grid">${mats.map(materialCard).join('')}</div>` : `<section class="card dashed">${empty('Додай матеріал: назву і номери файлів (вписати або обрати папку на комп\'ютері). Потім викреслюй файли, які завантажила.')}</section>`}`;
  return `<div class="stack">${EXT.ok ? (extOld() ? extOldHint() : '') : extHint()}${summary}${plats}${matBlock}<div class="grid g2b">${salesCard}${ideasCard}</div></div>`;
}

/* =========================================================
   НАВЧАННЯ
   ========================================================= */
function vLearn() {
  const now = S.courses.filter(c => !c.done).sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9')), done = S.courses.filter(c => c.done);
  const T = [['now', 'Проходжу', now.length], ['wish', 'Хочу пройти', S.wishlist.length], ['done', 'Пройдені', done.length]];
  const cRow = c => { const n = c.deadline ? diffDays(today(), c.deadline) : null; return `<div class="row click" data-act="course-edit" data-id="${c.id}"><span class="ic-s" style="--c:var(--s-tasks)"><i class="ti ti-school"></i></span><div class="rm"><div class="rt">${esc(c.title)}</div><div class="rs">${[c.platform, c.note].filter(Boolean).map(esc).join(' · ')}</div></div>${linkBtn(c.link)}${c.deadline ? `<div class="ra"><div class="${n !== null && n <= 7 && !c.done ? 'dl soon' : ''}">до ${fmtL(c.deadline)}</div>${!c.done ? `<div class="rs">${rel(n)}</div>` : ''}</div>` : ''}${!c.done ? `<button class="mini" data-act="course-done" data-id="${c.id}">Пройдено</button>` : ''}</div>`; };
  const body = V.learnTab === 'now' ? card('--s-tasks', 'ti-school', 'Курси, які я проходжу', now.map(cRow).join('') || empty('Додай курс з посиланням і датою, до якої діє доступ. Дедлайн з\'явиться в календарі та в списку дня.'), `<button class="mini" data-act="add" data-k="course">+ курс</button>`)
    : V.learnTab === 'done' ? card('--s-tasks', 'ti-check', 'Пройдені', done.map(cRow).join('') || empty('Тут з\'являться пройдені курси'))
      : card('--s-tasks', 'ti-bookmark', 'Хочу пройти або подивитися', S.wishlist.map(w => `<div class="row click" data-act="wish-edit" data-id="${w.id}"><span class="ic-s" style="--c:var(--s-tasks)"><i class="ti ti-bookmark"></i></span><div class="rm"><div class="rt">${esc(w.title)}</div>${w.note ? `<div class="rs">${esc(w.note)}</div>` : ''}</div>${linkBtn(w.link)}<button class="mini" data-act="wish-start" data-id="${w.id}">Почати</button></div>`).join('') || empty('Збирай тут курси, відео й усе, що цікаво пройти колись'), `<button class="mini" data-act="add" data-k="wish">+ додати</button>`);
  return head('Навчання', '', addBtn(V.learnTab === 'wish' ? 'wish' : 'course', V.learnTab === 'wish' ? 'Хочу пройти' : 'Курс')) + `<div class="toolbar">${tabs(V.learnTab, 'learn-tab', T)}</div>` + body;
}

/* =========================================================
   ІДЕЇ
   ========================================================= */
function ideaList() {
  const q = norm(V.ideaQ), c = V.ideaColl;
  let l = S.ideas.filter(x => (c === 'all' || (c === 'star' ? x.star : c === 'none' ? !x.coll : x.coll === c)) && (!q || norm(`${x.title} ${x.note} ${(x.tags || []).join(' ')}`).includes(q)));
  l.sort(V.ideaSort === 'old' ? (a, b) => a.created.localeCompare(b.created) : V.ideaSort === 'az' ? (a, b) => a.title.localeCompare(b.title, 'uk') : (a, b) => b.created.localeCompare(a.created));
  return l.map(x => `<article class="item" style="--sec:var(--s-ideas)" data-act="idea-edit" data-id="${x.id}"><div class="it-row"><div class="it">${esc(x.title)}</div><button class="star ${x.star ? 'on' : ''}" data-act="idea-star" data-id="${x.id}" aria-label="Улюблена"><i class="ti ti-star"></i></button></div>${x.note ? `<p class="in">${esc(x.note.slice(0, 220))}${x.note.length > 220 ? '…' : ''}</p>` : ''}<div class="im">${x.coll ? chip(x.coll, 'var(--s-ideas)') : ''}${(x.tags || []).map(t => chip('#' + t, 'var(--s-soon)')).join('')}<span>${fmtD(x.created)}</span></div></article>`).join('') || empty(S.ideas.length ? 'Нічого не знайдено' : 'Запиши першу ідею');
}
/* =========================================================
   СПИСОК БАЖАНЬ
   ========================================================= */
const WISH_KIND = [['buy', 'Купити', 'ti-shopping-bag'], ['trip', 'Поїхати', 'ti-plane'], ['do', 'Спробувати', 'ti-sparkles'], ['other', 'Інше', 'ti-star']];
const wishKind = k => WISH_KIND.find(x => x[0] === k) || WISH_KIND[3];
function wishItem(w) {
  const [, kl, ki] = wishKind(w.kind);
  const imgs = (w.files || []).filter(f => fileKind(f) === 'img');
  return `<article class="item" style="--sec:var(--s-subs)" data-act="wishes-edit" data-id="${w.id}">
    ${imgs.length ? `<div class="wcover ${w.done ? 'faded' : ''}"><img ${fsrc(imgs[0])} alt="${esc(w.title)}" loading="lazy">${imgs.length > 1 ? `<span class="wmore">+${imgs.length - 1}</span>` : ''}</div>` : ''}
    <div class="kv" style="align-items:flex-start"><div class="it ${w.done ? 'strike' : ''}">${esc(w.title)}</div><button class="chk" data-act="wish-done" data-id="${w.id}" aria-label="Здійснилось"><i class="ti ${w.done ? 'ti-square-check' : 'ti-square'}"></i></button></div>
    ${w.note ? `<p class="in">${linkify(w.note)}</p>` : ''}
    <div class="im"><span><i class="ti ${ki}"></i> ${kl}</span>${w.price ? `<b style="color:var(--text)">${money(w.price, w.currency || 'UAH')}</b>` : ''}${w.when ? `<span>${esc(w.when)}</span>` : ''}${linkBtn(w.link)}</div></article>`;
}
function vWishes() {
  const cnt = k => S.wishes.filter(w => !w.done && (k === 'all' || w.kind === k)).length;
  const l = S.wishes.filter(w => V.wishKind === 'all' || w.kind === V.wishKind), open = l.filter(w => !w.done).sort((a, b) => (b.created || '').localeCompare(a.created || '')), done = l.filter(w => w.done);
  const sum = byCur(open.filter(w => w.price), w => w.price, w => w.currency || 'UAH');
  return head('Список бажань', 'Що хочу купити, куди поїхати, що спробувати', addBtn('wishes', 'Бажання')) +
    `<div class="toolbar"><div class="chips">${[['all', 'Усі'], ...WISH_KIND.map(([k, l]) => [k, l])].map(([k, l]) => `<button class="fchip ${V.wishKind === k ? 'on' : ''}" data-act="wish-kind" data-k="${k}">${l} <span class="faint">${cnt(k)}</span></button>`).join('')}</div>${Object.keys(sum).length ? `<span class="muted" style="font-size:13px">Разом: <b style="color:var(--text)">${moneyMap(sum)}</b></span>` : ''}</div>
     <div class="masonry">${open.map(wishItem).join('') || empty('Додай перше бажання: річ, поїздку чи щось, що хочеш спробувати')}</div>
     ${done.length ? `<h3 class="grp" style="margin-top:18px">Здійснилось 🎉</h3><div class="masonry">${done.map(wishItem).join('')}</div>` : ''}`;
}

/* =========================================================
   ПОКУПКИ: категорії зі списками й галочками
   ========================================================= */
function shopCard(c) {
  const l = S.shop.filter(x => x.cat === c.id).sort((a, b) => a.done - b.done || (a.created || '').localeCompare(b.created || '')), left = l.filter(x => !x.done).length, bought = l.length - left;
  return `<section class="card" style="--sec:var(--s-tasks)"><div class="ct"><span class="ic"><i class="ti ti-shopping-cart"></i></span><span>${esc(c.name)}</span><span class="ct-x"><span class="faint" style="font-size:12px">${left ? `${left} купити` : l.length ? 'все куплено' : ''}</span><button class="icon" data-act="shopcat-edit" data-id="${c.id}" aria-label="Змінити категорію"><i class="ti ti-pencil"></i></button></span></div>
    ${l.map(x => `<div class="row"><button class="chk" data-act="shop-toggle" data-id="${x.id}" aria-label="Куплено"><i class="ti ${x.done ? 'ti-square-check' : 'ti-square'}"></i></button><div class="rm click" data-act="shop-edit" data-id="${x.id}"><div class="rt ${x.done ? 'strike faint' : ''}">${esc(x.title)}</div>${x.note ? `<div class="rs">${esc(x.note)}</div>` : ''}</div>${x.qty ? `<span class="ra" style="font-weight:600;color:var(--muted)">${esc(x.qty)}</span>` : ''}</div>`).join('')}
    <form class="quick" data-form="shop-add" data-cat="${c.id}"><input type="text" name="t" placeholder="Додати…" autocomplete="off"><button class="icon" aria-label="Додати"><i class="ti ti-plus"></i></button></form>
    ${bought ? `<button class="mini" data-act="shop-clear" data-id="${c.id}" style="margin-top:10px">Прибрати куплене (${bought})</button>` : ''}</section>`;
}
function vShop() {
  return head('Покупки', 'Списки за категоріями. Відмічай, що вже купила', `<button class="btn" data-act="shopcat-add"><i class="ti ti-folder-plus"></i><span>Категорія</span></button>`) +
    (S.shopCats.length ? `<div class="grid">${S.shopCats.map(shopCard).join('')}</div>` : `<section class="card dashed">${empty('Створи категорію, наприклад «Продукти» чи «Побутова хімія»')}</section>`) +
    `<p class="faint" style="font-size:12.5px;margin-top:12px">Кількість можна писати одразу: «Молоко 2 л» або «Яйця x10». Клікни на покупку, щоб змінити чи перенести в іншу категорію.</p>`;
}
// «Молоко 2 л» → назва «Молоко», кількість «2 л»
function splitQty(t) {
  const m = t.match(/^(.*?)\s+((?:x|х|×)?\s?\d+(?:[.,]\d+)?\s*(?:штук[аи]?|шт|кілограм[аи]?|кілограмів|кіло|кг|грам[аи]?|грамів|г|літр[аи]?|літрів|л|мл|упаковк[аи]|упаковок|уп|пачк[аи]|пачок|пач|банк[аи]|банок|пляшк[аи]|пляшок|x|х)?\.?)$/i);
  return m && m[1] ? { title: m[1].trim(), qty: m[2].trim() } : { title: t, qty: '' };
}

/* =========================================================
   РОБОЧІ МОМЕНТИ: розділи → записи (текст, посилання, скріншоти, відео)
   ========================================================= */
const linkify = t => esc(t).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u.length > 60 ? u.slice(0, 57) + '…' : u}</a>`).replace(/\n/g, '<br>');
const fileKind = f => /^image\//.test(f.type) ? 'img' : /^video\//.test(f.type) ? 'video' : 'file';
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
async function uploadFile(file) {
  file = await shrinkImage(file);
  const name = file.name || 'Скріншот.png';
  if (GS.on) { // на Google Диск, щоб файл було видно на всіх пристроях
    await gAuth(true); await gEnsure();
    const r = await gUpload(file, { name, parents: [GS.filesFolder] });
    return { url: 'drive:' + r.id, name, type: file.type || '' };
  }
  if (!isLocal) throw new Error('NODRIVE');
  const r = await fetch('/api/upload?name=' + encodeURIComponent(name), { method: 'POST', body: file }).then(r => r.json()).catch(() => ({ error: 'NET' }));
  if (r.error) throw new Error(r.error);
  return { url: r.url, name, type: file.type || '' };
}
const dropFile = url => {
  if (!url) return;
  if (url.startsWith('drive:')) return gfetch(`${DAPI}/${url.slice(6)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }).catch(() => { });
  if (isLocal) fetch('/api/upload?url=' + encodeURIComponent(url), { method: 'DELETE' }).catch(() => { });
};
const fsrc = f => f.url && f.url.startsWith('drive:') ? `data-drive="${esc(f.url.slice(6))}"` : `src="${esc(f.url)}"`;
const fhref = f => f.url && f.url.startsWith('drive:') ? `data-drive="${esc(f.url.slice(6))}"` : `href="${esc(f.url)}"`;
function fileView(f, small) {
  const k = fileKind(f);
  const dr = f.url && f.url.startsWith('drive:');
  if (k === 'img') return `<a class="wimg" ${dr ? '' : `href="${esc(f.url)}"`} target="_blank" rel="noopener"><img ${fsrc(f)} alt="${esc(f.name)}" loading="lazy"></a>`;
  if (k === 'video') return `<video class="wvid" ${fsrc(f)} controls preload="metadata"></video>`;
  return `<a class="mini" ${fhref(f)} target="_blank" rel="noopener"><i class="ti ti-file" style="font-size:12px"></i> ${esc(f.name)}</a>`;
}
// Блокноти з розділами: «Робочі моменти» і «Блог» працюють однаково
const NB = {
  work: { secs: 'workSecs', items: 'work', title: 'Робочі моменти', sub: 'Розділи з нотатками, посиланнями, скріншотами й відео', c: '--s-money', hint: '«Клієнти», «Інструкції», «Скріншоти помилок»', secPh: 'Клієнти, Інструкції, Скріншоти…', textPh: 'Текст, інструкція, домовленості…' },
  blog: { secs: 'blogSecs', items: 'blog', title: 'Блог', sub: 'Розділи з ідеями постів, чернетками, посиланнями, фото й відео', c: '--s-books', hint: '«Ідеї постів», «Чернетки», «Натхнення»', secPh: 'Ідеї постів, Чернетки, Опубліковано…', textPh: 'Текст поста, тези, ідея…' },
};
const nbState = k => { V.nb = V.nb || {}; return V.nb[k] = V.nb[k] || { sec: 'all', q: '' }; };
function nbList(k) {
  const c = NB[k], st = nbState(k), q = st.q.trim().toLowerCase();
  const l = S[c.items].filter(w => (st.sec === 'all' || w.sec === st.sec) && (!q || `${w.title} ${w.text} ${(w.links || []).join(' ')}`.toLowerCase().includes(q)))
    .sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.created || '').localeCompare(a.created || ''));
  if (!l.length) return empty(S[c.secs].length ? (q ? 'Нічого не знайшла' : 'Тут ще немає записів') : `Спершу створи розділ, наприклад ${c.hint}`);
  return l.map(w => { const sec = find(c.secs, w.sec); return `<article class="item work" style="--sec:var(${c.c})">
    <div class="kv" style="align-items:flex-start"><div class="it click" data-act="nb-edit" data-nb="${k}" data-id="${w.id}">${w.pin ? `<i class="ti ti-pin" style="color:var(${c.c})"></i> ` : ''}${esc(w.title || 'Без назви')}</div><button class="icon" data-act="nb-edit" data-nb="${k}" data-id="${w.id}" aria-label="Змінити"><i class="ti ti-pencil"></i></button></div>
    ${w.text ? `<p class="in">${linkify(w.text)}</p>` : ''}
    ${(w.links || []).length ? `<div class="chips" style="margin-top:8px">${w.links.map(u => `<a class="mini" href="${esc(u)}" target="_blank" rel="noopener"><i class="ti ti-external-link" style="font-size:12px"></i> ${esc(hostOf(u))}</a>`).join('')}</div>` : ''}
    ${(w.files || []).length ? `<div class="wfiles">${w.files.map(f => fileView(f)).join('')}</div>` : ''}
    <div class="im">${st.sec === 'all' && sec ? `<span>${esc(sec.name)}</span>` : ''}<span>${w.created ? fmtD(w.created.slice(0, 10)) : ''}</span></div></article>`; }).join('');
}
function nbView(k) {
  const c = NB[k], st = nbState(k), secs = S[c.secs], items = S[c.items], cnt = id => items.filter(w => w.sec === id).length;
  if (st.sec !== 'all' && !find(c.secs, st.sec)) st.sec = 'all';
  const chips = [['all', 'Усі', items.length], ...secs.map(x => [x.id, x.name, cnt(x.id)])];
  return head(c.title, c.sub, `<button class="btn" data-act="nbsec-add" data-nb="${k}"><i class="ti ti-folder-plus"></i><span>Розділ</span></button>${secs.length ? `<button class="btn primary" data-act="nb-add" data-nb="${k}"><i class="ti ti-plus"></i><span>Запис</span></button>` : ''}`) +
    `<div class="toolbar"><div class="chips">${chips.map(([id, l, n]) => `<button class="fchip ${st.sec === id ? 'on' : ''}" data-act="nbsec" data-nb="${k}" data-k="${id}">${esc(l)} <span class="faint">${n}</span></button>`).join('')}</div>
     <div class="chips"><input type="search" class="nbq" data-nb="${k}" placeholder="Пошук" value="${esc(st.q)}" style="width:180px;height:34px"></div></div>
     ${st.sec !== 'all' ? `<p style="margin-bottom:10px"><button class="mini" data-act="nbsec-edit" data-nb="${k}" data-id="${st.sec}">Перейменувати або видалити розділ</button></p>` : ''}
     <div class="masonry" id="nbList-${k}">${nbList(k)}</div>`;
}
const vWork = () => nbView('work'), vBlog = () => nbView('blog');
// Блок файлів у формі запису: кнопка, перетягування, вставка скріншота Ctrl+V
function workFilesUI(m, files, added, label = 'Скріншоти, зображення, відео, файли', accept = '') {
  const box = document.createElement('div'); box.className = 'fld';
  box.innerHTML = `<span>${label}</span><div class="wdrop" tabindex="0"><i class="ti ti-photo-plus"></i> Перетягни сюди, встав <b>Ctrl+V</b> або <label class="mini" style="cursor:pointer">обери файли<input type="file" multiple hidden ${accept ? `accept="${accept}"` : ''}></label></div><div class="wfiles edit"></div>`;
  m.querySelector('.err').before(box);
  const list = box.querySelector('.wfiles'), drop = box.querySelector('.wdrop');
  const draw = () => { list.innerHTML = files.map((f, i) => `<div class="wf">${fileView(f, true)}<button type="button" class="icon wx" data-i="${i}" aria-label="Прибрати"><i class="ti ti-x"></i></button></div>`).join(''); hydrateDrive(list); };
  const add = async fl => {
    for (const f of [...fl]) {
      drop.classList.add('busy');
      try { const u = await uploadFile(f); files.push(u); added.push(u.url); draw(); } catch (e) { toast(e.message === 'NODRIVE' ? 'Щоб додавати файли, підключи Google Диск у Налаштуваннях' : e.message === 'NET' ? 'Сервер дашборду не відповідає. Перезапусти node server.js' : /AUTH/.test(e.message) ? 'Підтвердь вхід у Google і спробуй ще раз' : 'Не вдалося зберегти файл'); }
      drop.classList.remove('busy');
    }
  };
  list.addEventListener('click', e => { const b = e.target.closest('.wx'); if (!b) return; e.preventDefault(); e.stopPropagation(); files.splice(Number(b.dataset.i), 1); draw(); });
  box.querySelector('input[type=file]').addEventListener('change', e => { add(e.target.files); e.target.value = ''; });
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); add(e.dataTransfer.files); });
  m.addEventListener('paste', e => { const fl = [...(e.clipboardData?.files || [])]; if (fl.length) { e.preventDefault(); add(fl); } });
  draw();
}
/* ---------- Хочу спробувати ---------- */
const TRY_ST = { plan: 'Ще не почала', doing: 'Роблю', done: 'Зроблено' };
const tryProg = x => { const s = x.steps || []; return [s.filter(z => z.done).length, s.length]; };
function tryRow(x) {
  const [d, n] = tryProg(x), notes = (x.log || []).length;
  const meta = [x.kind === 'long' ? 'довга справа' : '', x.status === 'doing' ? 'роблю' : '', n ? `${d} з ${n} ${plural(n, ['кроку', 'кроків', 'кроків'])}` : '', notes ? `${notes} ${plural(notes, ['нотатка', 'нотатки', 'нотаток'])}` : '', x.status === 'done' && x.doneOn ? `зроблено ${fmtD(x.doneOn)}` : ''].filter(Boolean).join(' · ');
  return `<div class="row"><button class="chk" data-act="try-toggle" data-id="${x.id}" aria-label="Зроблено"><i class="ti ${x.status === 'done' ? 'ti-square-check' : 'ti-square'}"></i></button><div class="rm click" data-act="try-open" data-id="${x.id}"><div class="rt ${x.status === 'done' ? 'strike' : ''}">${esc(x.title)}</div>${meta ? `<div class="rs">${meta}</div>` : ''}${n && x.status !== 'done' ? `<div style="margin-top:6px">${bar(d / n * 100)}</div>` : ''}</div><button class="icon" data-act="try-open" data-id="${x.id}" aria-label="Відкрити"><i class="ti ti-chevron-right"></i></button></div>`;
}
function vTries() {
  const open = V.tryOpen && find('tries', V.tryOpen);
  if (open) return tryDetail(open);
  V.tryOpen = '';
  const f = V.tryTab || 'active', cnt = k => S.tries.filter(x => k === 'active' ? x.status !== 'done' : x.status === k).length;
  const T = [['active', 'Активні', cnt('active')], ['doing', 'Роблю', cnt('doing')], ['plan', 'Ще не почала', cnt('plan')], ['done', 'Зроблено', cnt('done')]];
  const l = S.tries.filter(x => f === 'active' ? x.status !== 'done' : x.status === f)
    .sort((a, b) => (a.status === 'doing' ? 0 : 1) - (b.status === 'doing' ? 0 : 1) || (b.doneOn || b.created || '').localeCompare(a.doneOn || a.created || ''));
  return head('Хочу спробувати', 'Те, що хочеться зробити: від разового до довгого, як вивчення історії модного дому', addBtn('tryItem', 'Додати'))
    + `<div class="toolbar">${tabs(f, 'try-tab', T)}</div>`
    + card('--s-ideas', 'ti-sparkles', 'Список', `<form class="quick" data-form="quick-try"><input type="text" name="t" placeholder="Що хочу спробувати…" autocomplete="off"><button class="icon" aria-label="Додати"><i class="ti ti-plus"></i></button></form>`
      + (l.map(tryRow).join('') || empty(f === 'done' ? 'Тут з\'являться справи, які ти вже зробила' : 'Додай, що хочеш спробувати: «Вести щоденник прочитаних книг», «Вивчити історію модного дому»…')));
}
function tryDetail(x) {
  const [d, n] = tryProg(x);
  const st = Object.entries(TRY_ST).map(([k, l]) => `<button class="${x.status === k ? 'on' : ''}" data-act="try-status" data-id="${x.id}" data-k="${k}">${l}</button>`).join('');
  const steps = (x.steps || []).map((s, i) => `<div class="row"><button class="chk" data-act="try-step" data-id="${x.id}" data-i="${i}" aria-label="Крок виконано"><i class="ti ${s.done ? 'ti-square-check' : 'ti-square'}"></i></button><div class="rm"><div class="rt ${s.done ? 'strike' : ''}">${esc(s.t)}</div></div><button class="icon" data-act="try-step-del" data-id="${x.id}" data-i="${i}" aria-label="Прибрати крок"><i class="ti ti-x"></i></button></div>`).join('');
  const log = [...(x.log || [])].sort((a, b) => b.at.localeCompare(a.at)).map(e => `<div class="tlog"><div class="kv"><span>${fmtD(e.at.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' })}</span><button class="icon" data-act="try-note-edit" data-id="${x.id}" data-n="${e.id}" aria-label="Змінити нотатку"><i class="ti ti-pencil"></i></button></div><p>${linkify(e.text)}</p></div>`).join('');
  return head(esc(x.title), x.kind === 'long' ? 'Довга справа' : 'Разова справа',
    `<button class="btn" data-act="try-back"><i class="ti ti-arrow-left"></i><span>До списку</span></button><button class="btn" data-act="try-send" data-id="${x.id}"><i class="ti ti-send"></i><span>Відправити в…</span></button><button class="btn" data-act="try-edit" data-id="${x.id}"><i class="ti ti-pencil"></i><span>Змінити</span></button>`)
    + `<div class="toolbar"><div class="seg tabs">${st}</div></div><div class="stack">
    ${x.about ? card('--s-ideas', 'ti-target', 'Задум', `<p style="font-size:14px;line-height:1.6">${linkify(x.about)}</p>`) : ''}
    ${card('--s-tasks', 'ti-list-check', 'Кроки', (n ? `${bar(d / n * 100)}<p class="faint" style="font-size:12.5px;margin:6px 0 4px">${d} з ${n}</p>` : '') + steps
      + `<form class="quick" data-form="try-step-add" data-id="${x.id}"><input type="text" name="t" placeholder="Новий крок, напр. «Подивитися документалку»" autocomplete="off"><button class="icon" aria-label="Додати крок"><i class="ti ti-plus"></i></button></form>`)}
    ${card('--s-books', 'ti-notes', 'Нотатки', `<form class="tnote" data-form="try-note-add" data-id="${x.id}"><label class="fld"><span>Нова нотатка</span><textarea name="t" placeholder="Що дізналась, що сподобалось, посилання…" style="min-height:80px"></textarea></label><button class="btn sm primary"><i class="ti ti-plus"></i>Додати нотатку</button></form>`
      + (log || empty('Записуй сюди, що вже подивилась чи дізналась. Кожна нотатка зберігається з датою.')))}
    </div>`;
}
// Текст справи для відправлення в блог, ідеї тощо
function tryText(x) {
  const parts = [];
  if (x.about) parts.push(x.about);
  if ((x.steps || []).length) parts.push('Кроки:\n' + x.steps.map(s => `${s.done ? '✓' : '•'} ${s.t}`).join('\n'));
  if ((x.log || []).length) parts.push('Нотатки:\n' + [...x.log].sort((a, b) => a.at.localeCompare(b.at)).map(e => `${fmtD(e.at.slice(0, 10), { day: 'numeric', month: 'long' })}: ${e.text}`).join('\n\n'));
  return parts.join('\n\n');
}
function trySend(x) {
  const sh = $('#sheet'), items = [['blog', 'Блог', 'ti-writing', '--s-books'], ['work', 'Робочі моменти', 'ti-briefcase', '--s-money'], ['idea', 'Ідеї', 'ti-bulb', '--s-ideas'], ['task', 'Справа на дату', 'ti-checkbox', '--s-tasks']];
  sh.innerHTML = `<div class="sh"><div class="mhead"><h2>Відправити «${esc(x.title)}» в…</h2><button class="icon" data-act="close-sheet" aria-label="Закрити"><i class="ti ti-x"></i></button></div><p class="muted" style="font-size:13px;margin-bottom:10px">Відкриється форма з текстом цієї справи (задум, кроки, нотатки). Можна підправити перед збереженням.</p><div class="sgrid">${items.map(([k, l, i, s]) => `<button class="sbtn" style="--sec:var(${s})" data-act="try-send-to" data-k="${k}" data-id="${x.id}"><i class="ti ${i}"></i>${l}</button>`).join('')}</div></div>`;
  sh.showModal();
}
function trySendTo(x, k) {
  $('#sheet').close();
  const text = tryText(x);
  if (k === 'blog' || k === 'work') {
    const c = NB[k];
    if (!S[c.secs].length) S[c.secs].push({ id: uid(), name: k === 'blog' ? 'Чернетки' : 'Різне' });
    FORMS.work({ title: x.title, text, sec: S[c.secs][0].id }, k);
  } else if (k === 'idea') FORMS.idea({ title: x.title, note: text });
  else FORMS.task({ title: x.title });
}
/* ---------- Мій YouTube ---------- */
const VID_ST = { idea: 'Ідея', work: 'В роботі', done: 'Вийшло' };
const VID_STEPS = 'Сценарій\nОзвучка\nМонтаж\nОбкладинка\nНазва, опис, теги\nПублікація';
const chanOf = x => find('myChans', x.ch);
const chanSteps = c => String((c && c.steps) || VID_STEPS).split('\n').map(t => t.trim()).filter(Boolean);
function vidRow(x, showCh) {
  const [d, n] = tryProg(x), c = chanOf(x), late = x.status !== 'done' && x.date && x.date < today();
  const meta = [showCh && c ? esc(c.title) : '', x.date ? `<span style="${late ? 'color:var(--s-danger)' : ''}">${x.status === 'done' ? 'вийшло' : 'вихід'} ${fmtD(x.date)}</span>` : '', x.status === 'work' ? 'в роботі' : '', n && x.status !== 'done' ? `${d} з ${n} ${plural(n, ['кроку', 'кроків', 'кроків'])}` : ''].filter(Boolean).join(' · ');
  return `<div class="row"><button class="chk" data-act="vid-toggle" data-id="${x.id}" aria-label="Вийшло"><i class="ti ${x.status === 'done' ? 'ti-square-check' : 'ti-square'}"></i></button><div class="rm click" data-act="vid-open" data-id="${x.id}"><div class="rt ${x.status === 'done' ? 'strike' : ''}">${esc(x.title)}</div>${meta ? `<div class="rs">${meta}</div>` : ''}${n && x.status === 'work' ? `<div style="margin-top:6px">${bar(d / n * 100)}</div>` : ''}</div>${x.status === 'done' ? linkBtn(x.link, 'Відео') : ''}<button class="icon" data-act="vid-open" data-id="${x.id}" aria-label="Відкрити"><i class="ti ti-chevron-right"></i></button></div>`;
}
function vMyTube() {
  const open = V.vidOpen && find('vids', V.vidOpen);
  if (open) return vidDetail(open);
  V.vidOpen = '';
  const chs = S.myChans;
  if (V.ytCh && V.ytCh !== 'all' && !find('myChans', V.ytCh)) V.ytCh = 'all';
  const ch = chs.length === 1 ? chs[0].id : (V.ytCh || 'all'), f = V.vidTab || 'plan';
  const acts = `<button class="btn" data-act="add" data-k="myChan"><i class="ti ti-plus"></i><span>Канал</span></button>${chs.length ? addBtn('vid', 'Відео') : ''}`;
  const H = head('Мій YouTube', 'Мої канали, контент-план і що вже зроблено', acts);
  if (!chs.length) return H + card('--s-money', 'ti-brand-youtube', 'Канали', empty('Спершу додай канали, які ведеш. Потім до кожного можна складати контент-план: відео, дати виходу, кроки (сценарій, озвучка, монтаж…) і відмічати, що вже зроблено.') + `<button class="btn primary" data-act="add" data-k="myChan"><i class="ti ti-plus"></i><span>Додати канал</span></button>`);
  const shown = ch === 'all' ? chs : [find('myChans', ch)];
  const inView = S.vids.filter(x => shown.some(c => c.id === x.ch));
  const chTabs = chs.length > 1 ? tabs(ch, 'yt-ch', [['all', 'Усі канали'], ...chs.map(c => [c.id, esc(c.title), S.vids.filter(x => x.ch === c.id && x.status !== 'done').length || undefined])]) : '';
  const T = [['plan', 'У плані', inView.filter(x => x.status !== 'done').length], ['done', 'Вийшло', inView.filter(x => x.status === 'done').length], ['all', 'Усі', inView.length]];
  const mName = k => k ? fmtD(k + '-01', { month: 'long', year: 'numeric' }).replace(/ р\.$/, '') : 'Без дати';
  const block = c => {
    const v = S.vids.filter(x => x.ch === c.id), p = v.filter(x => x.status !== 'done'), nx = p.filter(x => x.date).sort((a, b) => a.date.localeCompare(b.date))[0];
    let l = v.filter(x => f === 'all' || (f === 'done' ? x.status === 'done' : x.status !== 'done'));
    l = f === 'done' ? l.sort((a, b) => (b.date || b.doneOn || '').localeCompare(a.date || a.doneOn || '')) : l.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || (a.created || '').localeCompare(b.created || ''));
    const groups = []; l.forEach(x => { const k = x.date ? x.date.slice(0, 7) : ''; let g = groups.find(z => z.k === k); if (!g) groups.push(g = { k, l: [] }); g.l.push(x); });
    const list = groups.map(g => (groups.length > 1 || g.k ? `<p class="faint" style="font-size:12px;text-transform:uppercase;letter-spacing:.04em;margin:12px 0 2px">${mName(g.k)}</p>` : '') + g.l.map(x => vidRow(x, false)).join('')).join('');
    const sub = [c.topic ? esc(c.topic) : '', `${p.length} у плані`, `${v.length - p.length} вийшло`, nx ? `наступне: ${fmtD(nx.date)}` : ''].filter(Boolean).join(' · ');
    const extra = `${linkBtn(c.link, 'Канал')}<button class="icon" data-act="mych-edit" data-id="${c.id}" aria-label="Змінити канал"><i class="ti ti-pencil"></i></button>`;
    const quick = f !== 'done' ? `<form class="quick" data-form="quick-vid" data-ch="${c.id}"><input type="text" name="t" placeholder="Нове відео для «${esc(c.title)}»…" autocomplete="off"><button class="icon" aria-label="Додати відео"><i class="ti ti-plus"></i></button></form>` : '';
    return card('--s-money', 'ti-brand-youtube', esc(c.title), `<p class="faint" style="font-size:12.5px;margin:-2px 0 8px">${sub}</p>`
      + (ch !== 'all' && c.note ? `<p style="font-size:13.5px;line-height:1.55;margin-bottom:8px">${linkify(c.note)}</p>` : '')
      + quick + (list || empty(f === 'done' ? 'Тут з\'являться відео, які вже вийшли' : 'Контент-план порожній. Впиши назву відео вище, а дату й кроки задаси, відкривши його.')), extra);
  };
  return H + `<div class="toolbar">${chTabs}${tabs(f, 'vid-tab', T)}</div><div class="stack">${shown.map(block).join('')}</div>`;
}
function vidDetail(x) {
  const [d, n] = tryProg(x), c = chanOf(x);
  const st = Object.entries(VID_ST).map(([k, l]) => `<button class="${x.status === k ? 'on' : ''}" data-act="vid-status" data-id="${x.id}" data-k="${k}">${l}</button>`).join('');
  const steps = (x.steps || []).map((s, i) => `<div class="row"><button class="chk" data-act="vid-step" data-id="${x.id}" data-i="${i}" aria-label="Крок виконано"><i class="ti ${s.done ? 'ti-square-check' : 'ti-square'}"></i></button><div class="rm"><div class="rt ${s.done ? 'strike' : ''}">${esc(s.t)}</div></div><button class="icon" data-act="vid-step-del" data-id="${x.id}" data-i="${i}" aria-label="Прибрати крок"><i class="ti ti-x"></i></button></div>`).join('');
  const log = [...(x.log || [])].sort((a, b) => b.at.localeCompare(a.at)).map(e => `<div class="tlog"><div class="kv"><span>${fmtD(e.at.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' })}</span><button class="icon" data-act="vid-note-edit" data-id="${x.id}" data-n="${e.id}" aria-label="Змінити нотатку"><i class="ti ti-pencil"></i></button></div><p>${linkify(e.text)}</p></div>`).join('');
  const sub = [c ? esc(c.title) : '', x.date ? `${x.status === 'done' ? 'вийшло' : 'вихід'} ${fmtD(x.date, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'дату виходу ще не задано'].filter(Boolean).join(' · ');
  return head(esc(x.title), sub,
    `<button class="btn" data-act="vid-back"><i class="ti ti-arrow-left"></i><span>До плану</span></button>${x.link ? `<a class="btn" href="${esc(x.link)}" target="_blank" rel="noopener"><i class="ti ti-brand-youtube"></i><span>Відео</span></a>` : ''}<button class="btn" data-act="vid-edit" data-id="${x.id}"><i class="ti ti-pencil"></i><span>Змінити</span></button>`)
    + `<div class="toolbar"><div class="seg tabs">${st}</div></div><div class="stack">
    ${x.about ? card('--s-ideas', 'ti-bulb', 'Про що відео', `<p style="font-size:14px;line-height:1.6">${linkify(x.about)}</p>`) : ''}
    ${card('--s-tasks', 'ti-list-check', 'Що зробити', (n ? `${bar(d / n * 100)}<p class="faint" style="font-size:12.5px;margin:6px 0 4px">${d} з ${n}</p>` : '') + steps
      + `<form class="quick" data-form="vid-step-add" data-id="${x.id}"><input type="text" name="t" placeholder="Ще крок, напр. «Знайти музику»" autocomplete="off"><button class="icon" aria-label="Додати крок"><i class="ti ti-plus"></i></button></form>`)}
    ${card('--s-books', 'ti-notes', 'Нотатки', `<form class="tnote" data-form="vid-note-add" data-id="${x.id}"><label class="fld"><span>Нова нотатка</span><textarea name="t" placeholder="Ідеї для сценарію, джерела, посилання…" style="min-height:80px"></textarea></label><button class="btn sm primary"><i class="ti ti-plus"></i>Додати нотатку</button></form>`
      + (log || empty('Сюди можна записувати ідеї, джерела й думки до цього відео. Кожна нотатка зберігається з датою.')))}
    </div>`;
}
function newVid(ch, v = {}) {
  return { id: uid(), ch, title: '', date: '', status: 'idea', about: '', link: '', steps: chanSteps(find('myChans', ch)).map(t => ({ id: uid(), t, done: false })), log: [], created: today(), ...v };
}

function vIdeas() {
  const colls = S.settings.ideaColls, cnt = c => S.ideas.filter(x => x.coll === c).length;
  const side = [['all', 'Усі', S.ideas.length], ['star', '★ Улюблені', S.ideas.filter(x => x.star).length], ...colls.map(c => [c, c, cnt(c)]), ['none', 'Без колекції', S.ideas.filter(x => !x.coll).length]];
  return head('Ідеї', 'Будь-що цікаве: подорожі, блог, статті, плани', addBtn('idea', 'Ідея')) +
    `<form class="quick big-q" data-form="quick-idea"><input type="text" name="t" placeholder="Швидко записати ідею і натиснути Enter" autocomplete="off"><button class="icon" aria-label="Додати"><i class="ti ti-plus"></i></button></form>
     <div class="toolbar" style="margin-top:14px"><div class="chips">${side.map(([k, l, n]) => `<button class="fchip ${V.ideaColl === k ? 'on' : ''}" data-act="idea-coll" data-k="${esc(k)}">${esc(l)} <span class="faint">${n}</span></button>`).join('')}<button class="fchip" data-act="coll-add">+ колекція</button></div>
     <div class="chips"><input type="search" id="ideaQ" placeholder="Пошук" value="${esc(V.ideaQ)}" style="width:180px;height:34px"><select id="ideaSort" style="width:150px;height:34px"><option value="new" ${V.ideaSort === 'new' ? 'selected' : ''}>Спершу нові</option><option value="old" ${V.ideaSort === 'old' ? 'selected' : ''}>Спершу старі</option><option value="az" ${V.ideaSort === 'az' ? 'selected' : ''}>За назвою</option></select></div></div>
     ${V.ideaColl !== 'all' && V.ideaColl !== 'star' && V.ideaColl !== 'none' ? `<p style="margin-bottom:10px"><button class="mini" data-act="coll-edit" data-k="${esc(V.ideaColl)}">Перейменувати або видалити колекцію</button></p>` : ''}
     <div class="masonry" id="ideaList">${ideaList()}</div>`;
}

/* =========================================================
   ЩОДЕННИК (з PIN-кодом)
   ========================================================= */
const pinHash = p => { let h = 5381; for (const ch of 'mydash:' + p) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0; return h.toString(36); };
function vDiary() {
  if (!S.settings.pinHash) return head('Щоденник') + `<section class="card lock">${'<i class="ti ti-lock" style="font-size:34px"></i>'}<h2>Придумай PIN-код</h2><p class="muted">Він знадобиться щоразу, коли відкриваєш щоденник. 4–8 цифр.</p><form data-form="pin-set" class="pinf"><input type="password" name="p1" inputmode="numeric" placeholder="PIN" autocomplete="new-password"><input type="password" name="p2" inputmode="numeric" placeholder="Ще раз" autocomplete="new-password"><button class="btn primary">Зберегти</button></form><p class="err" hidden></p></section>`;
  if (!V.diaryOpen) return head('Щоденник') + `<section class="card lock"><i class="ti ti-lock" style="font-size:34px"></i><h2>Щоденник закрито</h2><form data-form="pin-open" class="pinf"><input type="password" name="p" inputmode="numeric" placeholder="PIN" autocomplete="current-password" autofocus><button class="btn primary">Відкрити</button></form><p class="err" hidden></p></section>`;
  const list = [...S.diary].sort((a, b) => (b.date + b.created).localeCompare(a.date + a.created));
  return head('Щоденник', 'Тільки для тебе', `<button class="btn" data-act="diary-lock"><i class="ti ti-lock"></i><span>Закрити</span></button>${addBtn('diary', 'Новий запис')}`) +
    `<div class="stack">${list.map(e => `<article class="card diary click" data-act="diary-edit" data-id="${e.id}"><div class="kv"><b>${cap(fmtD(e.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</b>${e.mood ? `<span class="faint">${esc(e.mood)}</span>` : ''}</div>${e.title ? `<h3 style="margin-top:6px">${esc(e.title)}</h3>` : ''}<p class="dtext">${esc(e.text)}</p></article>`).join('') || `<section class="card">${empty('Тут поки порожньо. Напиши перший запис.')}</section>`}</div>`;
}

/* =========================================================
   БЛОГ, ПРЕМ'ЄРИ
   ========================================================= */
function vPremieres() {
  const ms = V.pMonth, me = monthEnd(ms), t = today();
  const list = S.premieres.filter(p => p.date >= ms && p.date <= me).sort((a, b) => a.date.localeCompare(b.date));
  const isNew = p => p.added && diffDays(p.added, t) <= 7;
  const rows = list.map(p => `<div class="row click" data-act="premiere-edit" data-id="${p.id}"><div class="evd" style="--c:var(--s-money)"><b>${pd(p.date).getDate()}</b><span>${fmtD(p.date, { month: 'short' })}</span></div><div class="rm"><div class="rt">${esc(p.title)} ${isNew(p) ? chip('нове', 'var(--ok)') : ''} ${p.kind === 'event' ? chip('захід', 'var(--s-films)') : ''}</div><div class="rs">${(p.cinemas || []).map(esc).join(', ')}${p.note ? ` · ${esc(p.note)}` : ''}</div></div>${linkBtn(p.link)}</div>`).join('');
  const cin = S.settings.cinemas;
  const cinCard = card('--s-money', 'ti-building', 'Мої кінотеатри', cin.map((c, i) => `<div class="row click" data-act="cinema-edit" data-i="${i}"><div class="rm"><div class="rt">${esc(c.name)}</div><div class="rs">${esc(c.city || '')}</div></div>${linkBtn(c.url, 'Сайт')}</div>`).join('') || empty('Додай кінотеатри, за якими стежиш'), `<button class="mini" data-act="cinema-edit" data-i="-1">+ кінотеатр</button>`);
  const how = EXT.ok
    ? card('--s-money', 'ti-robot', 'Оновлення з кінотеатрів', `<p class="muted" style="font-size:13.5px">Натисни «Оновити з кінотеатрів», і я прочитаю афіші Люм'єра і Movieland. Однакові фільми з різних кінотеатрів зливаються в один рядок, нові отримують позначку «нове».${S.settings.cinemaSync ? ` Востаннє: ${fmtL(S.settings.cinemaSync)}.` : ''}</p>${SYNC.cinErr ? `<p class="err" style="margin-top:6px">${esc(SYNC.cinErr)}</p>` : ''}`)
    : extHint();
  return head("Прем'єри місяця", 'Фільми й заходи у твоїх кінотеатрах', `${EXT.ok ? `<button class="btn" data-act="sync-cinemas" ${SYNC.cin ? 'disabled' : ''}><i class="ti ti-refresh ${SYNC.cin ? 'spin' : ''}"></i><span>${SYNC.cin ? 'Оновлюю…' : 'Оновити з кінотеатрів'}</span></button>` : ''}${addBtn('premiere', 'Фільм або захід')}`) +
    `<div class="toolbar">${pager('p-shift', monthLabel(ms))}</div><div class="grid g2"><div>${card('--s-money', 'ti-ticket', `Усього: ${list.length}`, rows || empty('На цей місяць ще нічого не додано'))}</div><div class="stack">${cinCard}${how}</div></div>`;
}

/* =========================================================
   КІНОНОВИНИ І ТРЕЙЛЕРИ (збирає kino/collect.mjs за розкладом на GitHub)
   ========================================================= */
const KINO_URL = 'https://raw.githubusercontent.com/strytskavictoriia-netizen/my-dashboard/kino-data/';
const KINO = { news: null, trailers: null, premieres: null, err: {}, at: {} };
const KINO_CATS = [['top', 'Головне'], ['actors', 'Актори'], ['writers', 'Сценаристи й режисери'], ['industry', 'Індустрія'], ['korea', 'Корея'], ['ua', 'Україна'], ['watch', 'Що дивитися'], ['talk', 'Обговорення']];
const KINO_REG = [['all', 'Усі'], ['us', 'Голлівуд і світ'], ['kr', 'Корея'], ['ua', 'Україна']];
const REDDIT = ['movies', 'television', 'KDRAMA', 'TrueFilm', 'boxoffice', 'Letterboxd'];
const httpUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
async function kinoLoad(k, force) {
  if (KINO.at[k] && !force && Date.now() - KINO.at[k] < 15 * 6e4) return;
  KINO.at[k] = Date.now(); KINO.err[k] = false;
  const f = k + '.json';
  try {
    let r = isLocal ? await fetch('kino-data/' + f, { cache: 'no-cache' }).catch(() => null) : null;
    if (!r || !r.ok) r = await fetch(KINO_URL + f, { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    const d = await r.json(); if (!Array.isArray(d.items)) throw new Error('BAD');
    if (k === 'news') d.items = d.items.filter(x => x.q !== 2); // ще не перевірено, чи це про кіно
    KINO[k] = d;
  } catch (e) { KINO.err[k] = true; }
  const busy = $('#main iframe') || (k === 'premieres' && V.kinoTab === 'over' && !KINO.premieres); // не перериваємо трейлер, який зараз грає
  if (V.view === 'kino' && (V.kinoTab === (k === 'premieres' ? 'prem' : k) || V.kinoTab === 'over') && !busy) render();
}
const agoU = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 60 ? `${m} хв тому` : m < 1440 ? `${Math.round(m / 60)} год тому` : `${Math.round(m / 1440)} дн тому`; };
const kinoWait = k => { if (!KINO[k] && !KINO.err[k]) setTimeout(() => kinoLoad(k), 0); else if (KINO[k]) setTimeout(() => kinoLoad(k), 0); return card('--s-books', k === 'news' ? 'ti-news' : k === 'premieres' ? 'ti-calendar-star' : 'ti-movie', { news: 'Кіноновини', trailers: 'Трейлери', premieres: "Прем'єри" }[k], KINO.err[k] ? empty('Не вдалося завантажити. Перевір інтернет і спробуй ще раз.') + `<button class="btn sm" data-act="kino-reload" data-k="${k}"><i class="ti ti-refresh"></i>Спробувати ще раз</button>` : empty('Завантажую…')); };
const kinoBar = (k, chips) => `<div class="toolbar"><div class="chips">${chips}</div><button class="mini" data-act="kino-reload" data-k="${k}"><i class="ti ti-refresh" style="font-size:12px"></i> оновлено ${agoU(KINO[k].updated)}</button></div>`;
const inIdeas = u => S.ideas.some(x => (x.note || '').includes(u));
const ideaBtn = u => { const on = inIdeas(u); return `<button class="mini" data-act="kino-idea" data-u="${esc(u)}" ${on ? 'disabled' : ''}><i class="ti ${on ? 'ti-check' : 'ti-bulb'}" style="font-size:12px"></i> ${on ? 'в ідеях' : 'ідея для відео'}</button>`; };
const KLANG = { en: 'англійською', ko: 'корейською', es: 'іспанською', de: 'німецькою', fr: 'французькою', it: 'італійською', pl: 'польською', ja: 'японською' };
const newsRow = x => `<div class="row knews"><div class="rm"><a class="rt" href="${esc(httpUrl(x.u))}" target="_blank" rel="noopener" title="${esc(x.ut ? x.t : '')}">${esc(x.ut || x.t)}</a>${x.ux || (x.l === 'uk' && x.x) ? `<p class="kx">${esc(x.ux || x.x)}</p>` : ''}<div class="rs">${x.l !== 'uk' && !x.ut ? '<b>ще не перекладено</b> · ' : ''}<a href="${esc(httpUrl(x.u))}" target="_blank" rel="noopener">${x.ut ? 'оригінал ' + (KLANG[x.l] || '') + ': ' : ''}${esc(x.s)}</a> · ${agoU(x.d)}${x.k ? ` · ${x.k} ${plural(x.k, ['коментар', 'коментарі', 'коментарів'])}` : ''}${(x.also || []).length ? ' · також: ' + x.also.map(a => `<a href="${esc(httpUrl(a.u))}" target="_blank" rel="noopener">${esc(a.s)}</a>`).join(', ') : ''}</div><div class="kacts">${ideaBtn(x.u)}</div></div></div>`;
const redditCard = () => card('--s-books', 'ti-brand-reddit', 'Найкраще за добу на Reddit', `<div class="chips">${REDDIT.map(r => `<a class="fchip" href="https://www.reddit.com/r/${r}/top/?t=day" target="_blank" rel="noopener">r/${r}</a>`).join('')}</div>`);
function vKinoNews() {
  if (!KINO.news) return kinoWait('news');
  setTimeout(() => kinoLoad('news'), 0);
  const all = KINO.news.items, c = V.kinoCat, list = c === 'top' ? all.slice(0, 20) : all.filter(x => x.c === c);
  const reddit = c === 'talk' ? redditCard() : '';
  return kinoBar('news', KINO_CATS.map(([k, l]) => `<button class="fchip ${c === k ? 'on' : ''}" data-act="kino-cat" data-k="${k}">${l}</button>`).join('')) + `<div class="stack">${reddit}${card('--s-books', 'ti-news', KINO_CATS.find(([k]) => k === c)[1], list.map(newsRow).join('') || empty('Тут поки нічого нового'))}</div>`;
}
const trlItem = x => {
  const link = 'https://www.youtube.com/watch?v=' + x.id, on = S.films.some(f => f.link === link);
  return `<article class="card trl" style="--sec:var(--s-books)"><button class="trl-v" data-act="tr-play" data-id="${x.id}" aria-label="Дивитися трейлер: ${esc(x.name)}"><img src="https://i.ytimg.com/vi/${x.id}/hqdefault.jpg" alt="" loading="lazy"><i class="ti ti-player-play-filled"></i></button><div class="rt">${esc(x.nu || x.name)}</div>${x.nu ? `<div class="rs">${esc(x.name)}</div>` : ''}<div class="rs">${esc(x.ch)} · ${agoU(x.d)}${/teaser|тизер|티저/i.test(x.t) ? ' · тизер' : ''}</div><div class="kacts"><button class="mini" data-act="tr-want" data-id="${x.id}" ${on ? 'disabled' : ''}><i class="ti ${on ? 'ti-check' : 'ti-bookmark'}" style="font-size:12px"></i> ${on ? 'у списку' : 'хочу подивитись'}</button>${ideaBtn(link)}${linkBtn(link, 'YouTube')}</div></article>`;
};
function vTrailers() {
  if (!KINO.trailers) return kinoWait('trailers');
  setTimeout(() => kinoLoad('trailers'), 0);
  const g = V.trReg, list = KINO.trailers.items.filter(x => /^[\w-]{11}$/.test(x.id) && (g === 'all' || x.g === g));
  return kinoBar('trailers', KINO_REG.map(([k, l]) => `<button class="fchip ${g === k ? 'on' : ''}" data-act="tr-reg" data-k="${k}">${l}</button>`).join('')) + `<div class="grid">${list.map(trlItem).join('') || empty('Нових трейлерів поки немає')}</div>`;
}
/* Прем'єри на рік уперед */
const PY_KIND = [['all', 'Усе'], ['film', 'Фільми'], ['series', 'Серіали'], ['anim', 'Мультфільми й аніме'], ['ua', 'В українських кіно']];
const PY_REG = { us: 'США', kr: 'Корея', jp: 'Японія', ua: 'Україна', eu: 'Європа' };
const pyTitle = x => (x.uk || x.t) + (x.se && !/season|сезон|\d+(st|nd|rd|th)/i.test(x.uk || x.t) ? `, сезон ${x.se}` : '');
const pyId = x => x.t + '|' + (x.se || 1);
const pyHave = x => { const n = norm(pyTitle(x)); return (x.k === 'series' ? S.series : [...S.films, ...S.series]).some(f => norm(f.title) === n); };
const pyWhere = x => { const online = /netflix|hbo|apple|prime video|hulu|disney\+|paramount\+|peacock|shudder|mubi/i.test(x.p || ''); return x.th && !online ? 'у кіно' + (x.p ? ' · ' + x.p : '') : x.p || (x.k === 'anim' ? 'платформу ще не названо' : ''); };
// Сторінка прем'єри; якщо її ще ніде немає, відкриваємо пошук за назвою
const pyUrl = x => httpUrl(x.u) || 'https://www.google.com/search?q=' + encodeURIComponent(`"${x.t}" ${x.d.slice(0, 4)} ${x.k === 'series' ? 'series' : x.k === 'anim' ? 'animation' : 'film'}`);
const pyRow = (x, short) => {
  const full = x.d.length === 10, on = pyHave(x), kind = x.k === 'series' ? 'серіал' : x.k === 'anim' ? (x.g === 'jp' ? 'аніме' : 'мультфільм') : 'фільм';
  const sub = [x.uk && norm(x.uk) !== norm(x.t) ? x.t : x.n && x.n !== x.t ? x.n : '', kind, pyWhere(x), PY_REG[x.g]].filter(Boolean).map(esc).join(' · ');
  return `<div class="row pyr"><div class="pyd">${full ? `<b>${Number(x.d.slice(8))}</b>${pd(x.d).toLocaleDateString('uk-UA', { month: 'short' })}` : '<b>?</b>дата згодом'}</div><a class="pyp" href="${esc(pyUrl(x))}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><i class="ti ${x.k === 'series' ? 'ti-device-tv' : 'ti-movie'}"></i>${httpUrl(x.img) ? `<img src="${esc(httpUrl(x.img))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</a><div class="rm"><a class="rt" href="${esc(pyUrl(x))}" target="_blank" rel="noopener">${esc(pyTitle(x))}</a><div class="rs">${sub}</div>${!short && (x.ux || x.x) ? `<p class="kx">${esc(x.ux || x.x)}</p>` : ''}${x.dua ? `<div class="rs pyua"><i class="ti ti-ticket" style="font-size:13px"></i> в Україні з ${fmtL(x.dua)}</div>` : ''}${short ? '' : `<div class="kacts"><button class="mini" data-act="py-want" data-id="${esc(pyId(x))}" ${on ? 'disabled' : ''}><i class="ti ${on ? 'ti-check' : 'ti-bookmark'}" style="font-size:12px"></i> ${on ? 'у списку' : 'хочу подивитись'}</button>${linkBtn('https://www.youtube.com/results?search_query=' + encodeURIComponent(x.t + ' trailer'), 'Трейлер')}</div>`}</div></div>`;
};
// дата, за якою показуємо: в «українських кіно» це дата українського прокату
const pyDate = x => V.pyKind === 'ua' ? x.dua : x.d;
function vYearPrem() {
  if (!KINO.premieres) return kinoWait('premieres');
  setTimeout(() => kinoLoad('premieres'), 0);
  const t = today(), k = V.pyKind, all = KINO.premieres.items.filter(x => (V.pyAll || x.top) && (k === 'all' || (k === 'ua' ? x.dua : x.k === k)) && (pyDate(x).length === 7 ? pyDate(x) >= t.slice(0, 7) : pyDate(x) >= t));
  const months = [...new Set(all.map(x => pyDate(x).slice(0, 7)))].sort(), m = months.includes(V.pyMonth) ? V.pyMonth : months[0];
  const list = all.filter(x => pyDate(x).slice(0, 7) === m).map(x => k === 'ua' ? { ...x, d: x.dua } : x).sort((a, b) => a.d.padEnd(10, '-99').localeCompare(b.d.padEnd(10, '-99')));
  const mName = s => cap(pd(s + '-01').toLocaleDateString('uk-UA', { month: 'long' })) + (s.slice(0, 4) === t.slice(0, 4) ? '' : ' ' + s.slice(0, 4));
  const mChip = s => months.some(o => o !== s && o.slice(5) === s.slice(5)) ? mName(s) : mName(s).split(' ')[0];
  return kinoBar('premieres', PY_KIND.map(([v, l]) => `<button class="fchip ${k === v ? 'on' : ''}" data-act="py-kind" data-k="${v}">${l}</button>`).join('')) +
    `<div class="toolbar"><div class="chips">${months.map(s => `<button class="fchip ${s === m ? 'on' : ''}" data-act="py-month" data-k="${s}">${mChip(s)} <span class="faint">${all.filter(x => pyDate(x).slice(0, 7) === s).length}</span></button>`).join('')}</div>${tabs(V.pyAll ? 'all' : 'top', 'py-all', [['top', 'Головні'], ['all', 'Усі']])}</div>` +
    (m ? card('--s-books', 'ti-calendar-star', mName(m), list.map(x => pyRow(x)).join('')) : card('--s-books', 'ti-calendar-star', "Прем'єри", empty('За цим фільтром нічого не оголошено'))) +
    `<p class="faint" style="font-size:12.5px;margin-top:10px">Дати ще можуть змінюватися, список оновлюється щодня. Джерела: Вікіпедія, TVmaze, AniList, Multiplex.</p>`;
}
// Огляд: свіжі трейлери, головні новини, обговорення і свій список на одному екрані
function vKinoOver() {
  const more = (k, l) => `<button class="mini" data-act="kino-tab" data-k="${k}">${l} →</button>`;
  const tl = KINO.trailers ? KINO.trailers.items.filter(x => /^[\w-]{11}$/.test(x.id)).slice(0, 6) : null;
  if (KINO.trailers) setTimeout(() => kinoLoad('trailers'), 0);
  if (KINO.news) setTimeout(() => kinoLoad('news'), 0);
  const want = S.films.filter(f => !f.watched).slice(-6).reverse();
  const trl = tl ? `<div class="sec-h"><h2>Нові трейлери</h2>${more('trailers', 'усі ' + KINO.trailers.items.length)}</div><div class="grid">${tl.map(trlItem).join('') || empty('Нових трейлерів поки немає')}</div>` : kinoWait('trailers');
  const news = KINO.news ? card('--s-books', 'ti-news', 'Головні новини', KINO.news.items.slice(0, 8).map(newsRow).join(''), more('news', 'усі')) : kinoWait('news');
  const talk = KINO.news ? card('--s-books', 'ti-messages', 'Обговорюють', KINO.news.items.filter(x => x.c === 'talk').slice(0, 4).map(newsRow).join('') || empty('Поки тихо')) : '';
  if (KINO.premieres) setTimeout(() => kinoLoad('premieres'), 0);
  const pt = today(), soon = KINO.premieres ? card('--s-books', 'ti-calendar-star', "Найближчі прем'єри", KINO.premieres.items.filter(x => x.top && x.d.length === 10 && x.d >= pt).slice(0, 6).map(x => pyRow(x, true)).join('') || empty('Поки порожньо'), more('prem', 'на рік')) : kinoWait('premieres');
  const mine = card('--s-books', 'ti-bookmark', 'Хочу подивитись', want.map(f => `<div class="row"><div class="rm click" data-act="film-edit" data-id="${f.id}"><div class="rt">${esc(f.title)}</div></div>${linkBtn(f.link, 'Трейлер')}</div>`).join('') || empty('Познач трейлер кнопкою «хочу подивитись», і він з\'явиться тут'), more('films', 'усі'));
  return `<div class="stack kover"><div>${trl}</div><div class="grid g2"><div>${news}</div><div class="stack">${soon}${mine}${talk}${redditCard()}</div></div></div>`;
}
const btnDone = (el, t) => { if (el) { el.disabled = true; el.innerHTML = `<i class="ti ti-check" style="font-size:12px"></i> ${t}`; } };

/* =========================================================
   КІНО, СЕРІАЛИ, КНИГИ
   ========================================================= */
function seriesProgress(s) { let w = 0, t = 0; (s.seasons || []).forEach(se => { t += se.eps.length; w += se.eps.filter(Boolean).length; }); return [w, t]; }
function vMedia(kino) {
  const tab = kino ? V.kinoTab : V.mediaTab;
  const T = kino ? [['over', 'Огляд'], ['news', 'Новини'], ['trailers', 'Трейлери'], ['prem', "Прем'єри на рік"], ['films', 'Фільми', S.films.length], ['series', 'Серіали', S.series.length]]
    : [['books', 'Книги', S.books.length], ['watch', 'Подивитись', S.watch.filter(w => !w.watched).length], ['channels', 'YouTube-канали', S.channels.length]];
  let body = '';
  if (tab === 'over') body = vKinoOver();
  else if (tab === 'news') body = vKinoNews();
  else if (tab === 'trailers') body = vTrailers();
  else if (tab === 'prem') body = vYearPrem();
  else if (tab === 'films') {
    const l = [...S.films].sort((a, b) => a.watched - b.watched || a.title.localeCompare(b.title, 'uk'));
    body = card('--s-books', 'ti-movie', 'Фільми', l.map(f => `<div class="row"><button class="chk" data-act="film-toggle" data-id="${f.id}" aria-label="Переглянуто"><i class="ti ${f.watched ? 'ti-square-check' : 'ti-square'}"></i></button><div class="rm click" data-act="film-edit" data-id="${f.id}"><div class="rt ${f.watched ? 'strike' : ''}">${esc(f.title)}</div>${f.about || f.impression ? `<div class="rs">${esc(f.about || '')}${f.impression ? `${f.about ? ' · ' : ''}<i>Враження:</i> ${esc(f.impression.slice(0, 120))}` : ''}</div>` : ''}</div>${linkBtn(f.link, 'Трейлер')}</div>`).join('') || empty('Додай фільми, які хочеш подивитися'), `<button class="mini" data-act="add" data-k="film">+ фільм</button>`);
  } else if (tab === 'watch') {
    const l = [...S.watch].sort((a, b) => a.watched - b.watched || (b.added || '').localeCompare(a.added || ''));
    const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
    const sub = w => [w.source || host(w.link), w.about].filter(Boolean).map(esc).concat(w.impression ? [`<i>Враження:</i> ${esc(w.impression.slice(0, 120))}`] : []).join(' · ');
    body = card('--s-books', 'ti-player-play', 'Подивитись', l.map(w => `<div class="row"><button class="chk" data-act="watch-toggle" data-id="${w.id}" aria-label="Подивилася"><i class="ti ${w.watched ? 'ti-square-check' : 'ti-square'}"></i></button><div class="rm click" data-act="watch-edit" data-id="${w.id}"><div class="rt ${w.watched ? 'strike' : ''}">${esc(w.title)}</div>${sub(w) ? `<div class="rs">${sub(w)}</div>` : ''}</div>${linkBtn(w.link, 'Дивитись')}</div>`).join('') || empty('Додавай відео з YouTube, TED чи інших сайтів з посиланням'), `<button class="mini" data-act="add" data-k="watchItem">+ відео</button>`);
  } else if (tab === 'channels') {
    // Спершу ті, що ще не дивилася, далі улюблені, решта
    const l = [...S.channels].sort((a, b) => (a.seen - b.seen) || (b.fav - a.fav) || a.title.localeCompare(b.title, 'uk'));
    const sub = c => [c.topic, c.about].filter(Boolean).map(esc).concat(c.impression ? [`<i>Враження:</i> ${esc(c.impression.slice(0, 120))}`] : []).join(' · ');
    body = card('--s-books', 'ti-brand-youtube', 'YouTube-канали', l.map(c => `<div class="row"><button class="chk" data-act="yt-toggle" data-id="${c.id}" aria-label="Подивилася канал"><i class="ti ${c.seen ? 'ti-square-check' : 'ti-square'}"></i></button><div class="rm click" data-act="yt-edit" data-id="${c.id}"><div class="rt">${c.fav ? '<i class="ti ti-star-filled" style="color:var(--s-subs);font-size:13px"></i> ' : ''}${esc(c.title)}${c.seen ? ' <span class="chip">дивилася</span>' : ''}</div>${sub(c) ? `<div class="rs">${sub(c)}</div>` : ''}</div>${linkBtn(c.link, 'Канал')}</div>`).join('') || empty('Додавай YouTube-канали, які цікаво подивитися: назва і посилання на канал'), `<button class="mini" data-act="add" data-k="ytChannel">+ канал</button>`);
  } else if (tab === 'books') {
    const ST = [['want', 'Хочу прочитати'], ['reading', 'Читаю'], ['done', 'Прочитала']];
    body = `<div class="cols">${ST.map(([k, l]) => { const list = S.books.filter(b => b.status === k); return `<div><div class="col-h">${l}<span class="n">${list.length}</span></div>${list.map(b => `<article class="item" style="--sec:var(--s-books)" data-act="book-edit" data-id="${b.id}"><div class="it">${esc(b.title)}</div>${b.author ? `<p class="in">${esc(b.author)}</p>` : ''}${b.impression ? `<p class="in"><i>Враження:</i> ${esc(b.impression.slice(0, 140))}</p>` : ''}<div class="im">${k !== 'done' ? `<button class="mini" data-act="book-next" data-id="${b.id}">${k === 'want' ? 'Почати' : 'Прочитала'} →</button>` : ''}</div></article>`).join('') || empty('Порожньо')}</div>`; }).join('')}</div>`;
  } else {
    body = `<div class="stack">${S.series.map(s => { const [w, t] = seriesProgress(s); return `<section class="card" style="--sec:var(--s-books)"><div class="ct"><span class="ic"><i class="ti ti-device-tv"></i></span><span>${esc(s.title)}</span><span class="ct-x">${w} з ${t} серій<button class="icon" data-act="series-edit" data-id="${s.id}" aria-label="Змінити серіал"><i class="ti ti-pencil"></i></button></span></div>${bar(t ? w / t * 100 : 0)}${s.about ? `<p class="muted" style="font-size:13.5px">${esc(s.about)}</p>` : ''}
      ${(s.seasons || []).map((se, si) => { const ww = se.eps.filter(Boolean).length; return `<div class="season"><div class="kv"><b>Сезон ${si + 1}</b><span>${ww}/${se.eps.length} <button class="mini" data-act="season-all" data-id="${s.id}" data-i="${si}">${ww === se.eps.length ? 'зняти всі' : 'весь сезон'}</button> <button class="mini" data-act="season-edit" data-id="${s.id}" data-i="${si}">серій: ${se.eps.length}</button></span></div><div class="files">${se.eps.map((e, ei) => `<button class="file ep ${e ? 'd' : ''}" data-act="ep-toggle" data-id="${s.id}" data-i="${si}" data-j="${ei}">${ei + 1}</button>`).join('')}</div></div>`; }).join('')}
      ${s.impression ? `<p class="in" style="margin-top:8px"><i>Враження:</i> ${esc(s.impression)}</p>` : ''}
      <div class="acc-acts"><button class="btn sm" data-act="season-add" data-id="${s.id}"><i class="ti ti-plus"></i>Сезон</button></div></section>`; }).join('') || `<section class="card">${empty('Додай серіал, потім сезони з кількістю серій. Викреслюй серії, які подивилася.')}</section>`}</div>`;
  }
  const k = { films: 'film', series: 'series', books: 'book', watch: 'watchItem', channels: 'ytChannel' }[tab], l = { films: 'Фільм', series: 'Серіал', books: 'Книга', watch: 'Відео', channels: 'Канал' }[tab];
  return head(kino ? 'Кіно' : 'Книги та відео', '', k ? addBtn(k, l) : '') + `<div class="toolbar">${tabs(tab, kino ? 'kino-tab' : 'media-tab', T)}</div>` + body;
}

/* =========================================================
   НАЛАШТУВАННЯ
   ========================================================= */
function themePicker() {
  return `<div class="themes">${THEMES.map(([k, l, d]) => `<button class="theme-tile ${S.settings.theme === k ? 'on' : ''}" data-theme="${k}" data-act="set-theme" data-k="${k}"><div class="tp"><div class="tp-side"></div><div class="tp-body"><div class="tp-card" style="--sec:var(--s-tasks)"><i></i><b></b><b class="s"></b></div><div class="tp-card" style="--sec:var(--s-money)"><i></i><b></b><b class="s"></b></div><div class="tp-card" style="--sec:var(--s-ideas)"><i></i><b></b><b class="s"></b></div><div class="tp-card" style="--sec:var(--s-learn)"><i></i><b></b><b class="s"></b></div></div></div><div class="tl"><b>${l}</b><span>${d}</span></div></button>`).join('')}</div>`;
}
function vSettings() {
  return head('Налаштування') + `<div class="stack">${syncCard()}${card('--s-home', 'ti-palette', 'Стиль', themePicker())}
    ${card('--s-subs', 'ti-lock', 'PIN щоденника', S.settings.pinHash ? '<button class="btn sm" data-act="pin-change">Змінити PIN</button>' : '<p class="muted">PIN ще не задано. Його попросить щоденник при першому відкритті.</p>')}
    ${card('--s-tasks', 'ti-database', 'Мої дані', `<p class="muted" style="font-size:13.5px;margin-bottom:12px">Дані зберігаються на цьому пристрої${GS.on ? ' і на твоєму Google Диску' : ''}. Копію у файл можна зробити будь-коли.</p><div class="chips"><button class="btn sm" data-act="export"><i class="ti ti-download"></i>Зберегти копію</button><button class="btn sm" data-act="import"><i class="ti ti-upload"></i>Відновити з копії</button><button class="btn sm danger" data-act="reset"><i class="ti ti-trash"></i>Очистити все</button></div><input type="file" id="importFile" accept="application/json,.json" hidden>`)}</div>`;
}

/* =========================================================
   ФОРМИ
   ========================================================= */
let MODAL = null;
function field(f, val) {
  const v = val ?? '';
  if (f.t === 'select') return `<label class="fld ${f.cls || ''}"><span>${f.l}</span><select name="${f.k}">${f.o.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  if (f.t === 'textarea') return `<label class="fld ${f.cls || ''}"><span>${f.l}</span><textarea name="${f.k}" placeholder="${esc(f.ph || '')}" style="${f.h ? `min-height:${f.h}px` : ''}">${esc(v)}</textarea></label>`;
  if (f.t === 'check') return `<label class="fld chkf ${f.cls || ''}"><input type="checkbox" name="${f.k}" ${v ? 'checked' : ''}><span>${f.l}</span></label>`;
  if (f.t === 'note') return `<p class="faint ${f.cls || ''}" style="font-size:12.5px">${f.l}</p>`;
  if (f.t === 'number') return `<label class="fld ${f.cls || ''}"><span>${f.l}</span><input type="text" inputmode="decimal" name="${f.k}" value="${esc(v)}" placeholder="${esc(f.ph || '')}" autocomplete="off"></label>`;
  if (f.t === 'password') return `<label class="fld"><span>${f.l}</span><input type="password" inputmode="numeric" name="${f.k}" autocomplete="off"></label>`;
  return `<label class="fld ${f.cls || ''}"><span>${f.l}</span><input type="${f.t || 'text'}" name="${f.k}" value="${esc(v)}" placeholder="${esc(f.ph || '')}" autocomplete="off"></label>`;
}
const flatFields = fields => fields.flatMap(f => f.t === 'row' ? f.f : [f]);
function openForm(cfg) {
  const m = $('#modal'), vals = cfg.values || {};
  const r = fs => fs.map(f => f.t === 'row' ? `<div class="frow ${f.cls || ''}">${f.f.map(x => field(x, vals[x.k])).join('')}</div>` : field(f, vals[f.k])).join('');
  m.innerHTML = `<form class="mform ${cfg.wide ? 'wide' : ''}" data-form="modal" novalidate><div class="mhead"><h2>${esc(cfg.title)}</h2><button type="button" class="icon" data-act="close-modal" aria-label="Закрити"><i class="ti ti-x"></i></button></div>
    ${r(cfg.fields)}<p class="err" hidden></p>
    <div class="mfoot">${cfg.del ? '<button type="button" class="btn sm danger" data-act="modal-del"><i class="ti ti-trash"></i>Видалити</button>' : ''}${cfg.extraBtn || ''}<span style="flex:1"></span><button type="button" class="btn" data-act="close-modal">Скасувати</button><button class="btn primary">${cfg.saveLabel || 'Зберегти'}</button></div></form>`;
  m.classList.toggle('wide', !!cfg.wide);
  MODAL = cfg;
  if ($('#sheet').open) $('#sheet').close();
  m.showModal(); cfg.after?.(m); addMics(m); hydrateDrive(m);
  setTimeout(() => m.querySelector('input[type=text],textarea')?.focus(), 30);
}
function submitModal(form) {
  const cfg = MODAL, out = {}, err = form.querySelector('.err');
  const fail = (t, el) => { err.textContent = t; err.hidden = false; el?.focus(); };
  for (const f of flatFields(cfg.fields)) {
    if (f.t === 'note') continue;
    const el = form.elements[f.k];
    if (f.t === 'check') { out[f.k] = el.checked; continue; }
    let v = el.value.trim();
    if (f.req && !v) return fail(`Заповни поле «${f.l}»`, el);
    if (f.t === 'number') {
      if (v === '') v = f.def ?? 0;
      else { v = parseFloat(v.replace(/\s/g, '').replace(',', '.')); if (isNaN(v)) return fail(`У полі «${f.l}» має бути число`, el); }
      if (f.min !== undefined && v < f.min) return fail(`«${f.l}»: не менше ${f.min}`, el);
    }
    out[f.k] = v;
  }
  const ve = cfg.validate?.(out); if (ve) return fail(ve);
  cfg.save(out); save(); $('#modal').close(); render();
}
function upsert(coll, x, v, defaults = {}) {
  if (x && x.id && find(coll, x.id)) { Object.assign(find(coll, x.id), v); return find(coll, x.id); }
  const n = { id: uid(), ...defaults, ...v }; S[coll].push(n); return n;
}
const delFn = (coll, x) => x && x.id ? () => remove(coll, x.id) : null;
const fileNames = files => [...files].map(f => f.name).filter(n => !n.startsWith('.')).map(n => n.replace(/\.[^.]+$/, '')).sort((a, b) => a.localeCompare(b, 'uk', { numeric: true }));
const splitList = t => String(t || '').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);

const FORMS = {
  task: (x = {}) => openForm({
    title: x.id ? 'Справа' : 'Нова справа',
    fields: [{ k: 'title', l: 'Що зробити', req: 1 }, { t: 'row', f: [{ k: 'date', l: 'Дата', t: 'date' }, { k: 'daily', l: 'Щоденна справа', t: 'check' }] }, { k: 'prio', l: 'Важлива', t: 'check' }],
    values: { date: today(), ...x },
    after: m => { const c = m.querySelector('[name=daily]'), d = m.querySelector('[name=date]'), tog = () => d.closest('.fld').classList.toggle('hide', c.checked); c.addEventListener('change', tog); tog(); },
    validate: v => !v.daily && !v.date ? 'Постав дату або познач як щоденну' : '',
    save: v => upsert('tasks', x, v, { done: false, created: today() }), del: delFn('tasks', x),
  }),
  event: (x = {}) => openForm({
    title: x.id ? 'Подія' : 'Нова подія',
    fields: [{ k: 'title', l: 'Що за подія', req: 1 }, { t: 'row', f: [{ k: 'date', l: 'Дата', t: 'date', req: 1 }, { k: 'time', l: 'Час', t: 'time' }] }, { k: 'place', l: 'Місце', ph: 'Адреса, онлайн, назва каналу…' }, { k: 'link', l: 'Посилання', ph: 'https://…' }, { k: 'maybe', l: 'Можливо піду (ще не вирішила)', t: 'check' }, { k: 'note', l: 'Опис / нотатка', t: 'textarea', h: 140 }],
    extraBtn: '<button type="button" class="btn sm" data-act="event-readlink"><i class="ti ti-link"></i>Прочитати посилання</button>',
    values: { date: V.mDay || today(), ...x }, save: v => upsert('events', x, v), del: delFn('events', x),
  }),
  bday: (x = {}) => openForm({
    title: x.id ? 'День народження' : 'Новий день народження',
    fields: [{ k: 'name', l: 'Чий', req: 1, ph: "Ім'я" }, { t: 'row', f: [{ k: 'date', l: 'Дата', t: 'date', req: 1 }, { k: 'noYear', l: 'Рік невідомий', t: 'check' }] }, { k: 'note', l: 'Нотатка', ph: 'Ідеї подарунка…' }],
    values: { date: x.md ? `${x.year || 2000}-${x.md}` : (V.mDay || today()), noYear: x.id ? !x.year : false, ...x },
    save: v => upsert('birthdays', x, { name: v.name, note: v.note, md: v.date.slice(5), year: v.noYear ? null : Number(v.date.slice(0, 4)) }), del: delFn('birthdays', x),
  }),
  sub: (x = {}) => openForm({
    title: x.id ? 'Підписка' : 'Нова підписка',
    fields: [{ k: 'name', l: 'Сервіс', req: 1, ph: 'Adobe, Claude…' }, { t: 'row', f: [{ k: 'price', l: 'Ціна', t: 'number', req: 1, min: 0 }, { k: 'currency', l: 'Валюта', t: 'select', o: CURS }] },
      { t: 'row', f: [{ k: 'start', l: 'Дата оплати (будь-яка, з неї рахується день)', t: 'date', req: 1 }, { k: 'period', l: 'Як часто', t: 'select', o: [['month', 'Щомісяця'], ['year', 'Щороку']] }] },
      { t: 'row', f: [{ k: 'end', l: 'Діє до (якщо відомо)', t: 'date' }, { k: 'card', l: 'Картка', ph: 'Приват, Mono…' }] }],
    values: { currency: 'USD', period: 'month', start: today(), ...x }, save: v => upsert('subs', x, v), del: delFn('subs', x),
  }),
  tx: (x = {}, type = x.type || 'expense') => {
    if (type === 'transfer') return FORMS.transfer(x);
    if ((type === 'invest' || type === 'divest') && x.bond && find('bonds', x.bond)) return FORMS.bond(find('bonds', x.bond));
    const inc = type === 'income', free = accSorted().find(a => accGroup(a) === 'free');
    openForm({
      title: x.id ? (inc ? 'Дохід' : 'Витрата') : (inc ? 'Новий дохід' : 'Нова витрата'),
      fields: [{ t: 'row', f: [{ k: 'amount', l: 'Сума (у валюті рахунку)', t: 'number', req: 1, min: 0 }, { k: 'date', l: 'Дата', t: 'date', req: 1 }] },
        { k: 'account', l: inc ? 'Куди надійшли гроші' : 'З якого рахунку', t: 'select', o: accOpts('Без рахунку') },
        { k: 'category', l: 'Категорія', t: 'select', o: [...new Set([...catList(inc), ...(x.category ? [x.category] : [])])].map(c => [c, c]).concat([['__new', '+ Нова категорія…']]) },
        { k: 'newCat', l: 'Назва нової категорії', cls: 'nc', ph: 'Побутові витрати…' }, { k: 'note', l: 'Нотатка' }],
      values: { date: V.bMonth === today().slice(0, 7) ? today() : V.bMonth + '-01', category: catList(inc)[0], account: free?.id || '', ...x },
      after: m => { const sel = m.querySelector('[name=category]'), tog = () => { m.querySelector('.nc').classList.toggle('hide', sel.value !== '__new'); if (sel.value === '__new') m.querySelector('[name=newCat]').focus(); }; sel.addEventListener('change', tog); tog(); },
      validate: v => v.category === '__new' && !v.newCat ? 'Впиши назву нової категорії' : '',
      save: v => {
        if (v.category === '__new') { const l = catList(inc), ex = l.find(c => c.toLowerCase() === v.newCat.toLowerCase()); v.category = ex || v.newCat; if (!ex) l.push(v.newCat); }
        delete v.newCat; saveTx(x, { ...v, type });
      }, del: x.id ? () => deleteTx(x.id) : null,
    });
  },
  transfer: (x = {}) => {
    const fr = accSorted().filter(a => accGroup(a) === 'free');
    openForm({
      title: x.id ? 'Переказ' : 'Переказ між рахунками',
      fields: [{ t: 'row', f: [{ k: 'account', l: 'Звідки', t: 'select', o: accOpts() }, { k: 'to', l: 'Куди', t: 'select', o: accOpts() }] },
        { t: 'row', f: [{ k: 'amount', l: 'Сума', t: 'number', req: 1, min: 0 }, { k: 'date', l: 'Дата', t: 'date', req: 1 }] },
        { k: 'amount2', l: 'Скільки зарахувалось (якщо валюти різні)', t: 'number', min: 0 }, { k: 'note', l: 'Нотатка' }],
      values: { date: today(), account: fr[0]?.id, to: (fr[1] || fr[0])?.id, ...x, amount2: x.amount2 && accCur(x.to) !== accCur(x.account) ? x.amount2 : '' },
      validate: v => S.accounts.length < 2 ? 'Спершу додай хоча б два рахунки' : v.account === v.to ? 'Обери два різні рахунки' : accCur(v.account) !== accCur(v.to) && !v.amount2 ? 'Валюти різні: впиши, скільки зарахувалось' : '',
      save: v => { if (accCur(v.account) === accCur(v.to)) v.amount2 = v.amount; saveTx(x, { ...v, type: 'transfer', category: 'Переказ' }); },
      del: x.id ? () => deleteTx(x.id) : null,
    });
  },
  bond: (x = {}) => {
    const fr = accSorted().filter(a => accGroup(a) !== 'debt'), buy = x.id ? bondTx(x).find(t => t.type === 'invest') : null;
    openForm({
      title: x.id ? 'Облігації' : 'Нова покупка облігацій', wide: true,
      fields: [{ t: 'row', f: [{ k: 'name', l: 'Назва', req: 1, ph: 'ОВДП 1 рік, військові…' }, { k: 'isin', l: 'Код (ISIN), за бажанням', ph: 'UA4000…' }] },
        { t: 'row', f: [{ k: 'broker', l: 'Де купила', t: 'select', o: BROKERS.map(b => [b, b]) }, { k: 'currency', l: 'Валюта', t: 'select', o: CURS }] },
        { t: 'row', f: [{ k: 'qty', l: 'Кількість, шт', t: 'number', req: 1, min: 1 }, { k: 'price', l: 'Ціна 1 облігації при купівлі', t: 'number', req: 1, min: 0 }] },
        { t: 'row', f: [{ k: 'nominal', l: 'Номінал 1 облігації', t: 'number', def: 1000, min: 0 }, { k: 'buyDate', l: 'Дата купівлі', t: 'date', req: 1 }] },
        { t: 'row', f: [{ k: 'rate', l: 'Купон, % річних', t: 'number', min: 0 }, { k: 'perYear', l: 'Як часто купон', t: 'select', o: PER_YEAR }] },
        { t: 'row', f: [{ k: 'maturity', l: 'Дата погашення', t: 'date', req: 1 }, { k: 'firstCoupon', l: 'Найближчий купон (якщо знаєш)', t: 'date' }] },
        { k: 'couponPer', l: 'Купон на 1 облігацію (якщо знаєш точну суму)', t: 'number', min: 0 },
        { t: 'note', l: 'Якщо дату купона не вказати, я порахую графік від дати погашення назад: в ОВДП останній купон приходить разом із погашенням.' },
        { k: 'account', l: 'З якого рахунку заплатила', t: 'select', o: [['', 'Не списувати з рахунку'], ...fr.map(a => [a.id, `${a.name} (${SYM[a.currency]})`])] },
        { k: 'note', l: 'Нотатка' }],
      values: { broker: 'Приват24', currency: 'UAH', nominal: 1000, perYear: '2', buyDate: today(), account: buy ? buy.account : (x.id ? '' : fr[0]?.id || ''), ...x, perYear: String(x.perYear ?? '2'), couponPer: x.couponPer || '', firstCoupon: x.firstCoupon || '' },
      validate: v => v.maturity <= v.buyDate ? 'Дата погашення має бути пізніше за дату купівлі' : v.account && accCur(v.account) !== v.currency ? 'Валюта рахунку не збігається з валютою облігацій' : '',
      save: v => {
        v.perYear = Number(v.perYear);
        const acc = v.account; delete v.account;
        const b = upsert('bonds', x, v);
        const ex = bondTx(b).find(t => t.type === 'invest');
        if (!acc) { if (ex) deleteTx(ex.id); return; }
        saveTx(ex || null, { type: 'invest', account: acc, amount: bondCost(b), date: b.buyDate, category: 'Купівля облігацій', note: b.name, bond: b.id });
      },
      del: x.id ? () => { bondTx(x).filter(t => t.type === 'invest').forEach(t => deleteTx(t.id)); remove('bonds', x.id); } : null,
    });
  },
  work: (x = {}, k = 'work') => {
    const c = NB[k], st = nbState(k), files = [...(x.files || [])], added = [], before = (x.files || []).map(f => f.url); let saved = false;
    openForm({
      title: x.id ? 'Запис' : 'Новий запис', wide: true,
      fields: [{ t: 'row', f: [{ k: 'title', l: 'Назва', ph: 'Коротко, про що це' }, { k: 'sec', l: 'Розділ', t: 'select', o: S[c.secs].map(x => [x.id, x.name]) }] },
        { k: 'text', l: 'Запис', t: 'textarea', h: 140, ph: c.textPh },
        { k: 'links', l: 'Посилання (кожне з нового рядка)', t: 'textarea', h: 60, ph: 'https://…' },
        { k: 'pin', l: 'Закріпити вгорі', t: 'check' }],
      values: { sec: st.sec !== 'all' ? st.sec : S[c.secs][0]?.id, ...x, links: (x.links || []).join('\n') },
      after: m => { workFilesUI(m, files, added); m.addEventListener('close', () => { if (!saved) added.forEach(dropFile); }, { once: true }); },
      validate: v => !v.title && !v.text && !v.links && !files.length ? 'Додай хоч щось: назву, текст, посилання чи файл' : '',
      save: v => {
        saved = true;
        v.links = v.links.split(/\s+/).map(u => u.trim()).filter(u => /^https?:\/\//.test(u));
        before.filter(u => !files.some(f => f.url === u)).forEach(dropFile);
        upsert(c.items, x, { ...v, files }, { created: new Date().toISOString() });
      },
      del: x.id ? () => { saved = true; (x.files || []).forEach(f => dropFile(f.url)); remove(c.items, x.id); } : null,
    });
  },
  blogItem: x => FORMS.work(x, 'blog'),
  wishes: (x = {}) => { const files = [...(x.files || [])], added = [], before = files.map(f => f.url); let saved = false; openForm({
    title: x.id ? 'Бажання' : 'Нове бажання', wide: true,
    after: m => { workFilesUI(m, files, added, 'Фото (як воно виглядає)', 'image/*'); m.addEventListener('close', () => { if (!saved) added.forEach(dropFile); }, { once: true }); },
    fields: [{ k: 'title', l: 'Що хочу', req: 1, ph: 'Навушники, Львів на вихідні, курс кераміки…' },
      { t: 'row', f: [{ k: 'kind', l: 'Тип', t: 'select', o: WISH_KIND.map(([k, l]) => [k, l]) }, { k: 'when', l: 'Коли (за бажанням)', ph: 'влітку, до дня народження…' }] },
      { t: 'row', f: [{ k: 'price', l: 'Орієнтовна ціна', t: 'number', min: 0 }, { k: 'currency', l: 'Валюта', t: 'select', o: CURS }] },
      { k: 'link', l: 'Посилання', ph: 'https://…' }, { k: 'note', l: 'Нотатка', t: 'textarea' }, { k: 'done', l: 'Здійснилось', t: 'check' }],
    values: { kind: V.wishKind !== 'all' ? V.wishKind : 'buy', currency: 'UAH', ...x, price: x.price || '' },
    save: v => { saved = true; before.filter(u => !files.some(f => f.url === u)).forEach(dropFile); upsert('wishes', x, { ...v, files }, { created: new Date().toISOString() }); },
    del: x.id ? () => { saved = true; (x.files || []).forEach(f => dropFile(f.url)); remove('wishes', x.id); } : null,
  }); },
  shop: (x = {}) => openForm({
    title: 'Покупка',
    fields: [{ t: 'row', f: [{ k: 'title', l: 'Що купити', req: 1 }, { k: 'qty', l: 'Скільки', ph: '2 л, x10…' }] }, { k: 'cat', l: 'Категорія', t: 'select', o: S.shopCats.map(c => [c.id, c.name]) }, { k: 'note', l: 'Нотатка', ph: 'Марка, де купити…' }, { k: 'done', l: 'Куплено', t: 'check' }],
    values: x, save: v => upsert('shop', x, v, { created: new Date().toISOString() }), del: delFn('shop', x),
  }),
  shopcat: (x = {}) => openForm({
    title: x.id ? 'Категорія покупок' : 'Нова категорія',
    fields: [{ k: 'name', l: 'Назва', req: 1, ph: 'Аптека, Для Боні, Канцелярія…' }].concat(x.id ? [{ t: 'note', l: 'Якщо видалити категорію, покупки з неї теж зникнуть.' }] : []),
    values: x, save: v => upsert('shopCats', x, v),
    del: x.id ? () => { S.shop = S.shop.filter(i => i.cat !== x.id); remove('shopCats', x.id); } : null,
  }),
  wsec: (x = {}, k = 'work') => { const c = NB[k], st = nbState(k); openForm({
    title: x.id ? 'Розділ' : 'Новий розділ',
    fields: [{ k: 'name', l: 'Назва розділу', req: 1, ph: c.secPh }],
    values: x, save: v => { const r = upsert(c.secs, x, v); st.sec = r.id; },
    del: x.id ? () => { if (S[c.items].some(w => w.sec === x.id)) { toast('У розділі є записи: спершу перенеси або видали їх'); throw new Error('busy'); } remove(c.secs, x.id); st.sec = 'all'; } : null,
  }); },
  account: (x = {}) => openForm({
    title: x.id ? 'Рахунок' : 'Новий рахунок або банка',
    fields: [{ k: 'name', l: 'Назва', req: 1, ph: 'Особиста картка, Банка «Оренда»…' },
      { t: 'row', f: [{ k: 'kind', l: 'Тип', t: 'select', o: ACC_ORDER.map(k => [k, ACC_KIND[k].l]) }, { k: 'bank', l: 'Банк', t: 'select', o: [['', '—'], ...BANKS.map(b => [b, b])] }] },
      { t: 'row', f: [{ k: 'balance', l: 'Зараз на рахунку', t: 'number' }, { k: 'currency', l: 'Валюта', t: 'select', o: CURS }] },
      { k: 'note', l: 'Нотатка', ph: 'Для чого ця банка' },
      { t: 'note', cls: 'cr', l: 'Для кредиту «Зараз на рахунку» означає, скільки ще винна.' },
      { t: 'row', cls: 'cr', f: [{ k: 'limit', l: 'Сума кредиту / ліміт', t: 'number', min: 0 }, { k: 'monthlyPay', l: 'Щомісячний платіж', t: 'number', min: 0 }] },
      { t: 'row', cls: 'cr', f: [{ k: 'payDay', l: 'Число платежу (1–31)', t: 'number', min: 0 }, { t: 'note', l: '' }] }],
    values: { kind: 'card', currency: 'UAH', balance: 0, ...x },
    after: m => { const s = m.querySelector('[name=kind]'), tog = () => m.querySelectorAll('.cr').forEach(e => e.classList.toggle('hide', s.value !== 'credit')); s.addEventListener('change', tog); tog(); },
    validate: v => v.payDay > 31 ? 'Число платежу: від 1 до 31' : '',
    save: v => { v.payDay = Math.round(v.payDay || 0); upsert('accounts', x, v); }, del: delFn('accounts', x),
  }),
  stream: (x = {}) => openForm({
    title: x.id ? 'Напрям заробітку' : 'Новий напрям',
    fields: [{ k: 'name', l: 'Назва', req: 1, ph: 'Стоки, POD, фріланс…' }, { k: 'kind', l: 'Тип', t: 'select', o: [['stock', 'Стоки (з лічильником завантажень)'], ['pod', 'POD'], ['other', 'Інше']] }, { k: 'note', l: 'Що це і як працює', t: 'textarea' }],
    values: { kind: 'other', ...x }, save: v => { const n = upsert('streams', x, v); V.incTab = n.id; },
    del: x.id ? () => { const pids = streamPlats(x.id).map(p => p.id); S.platforms = S.platforms.filter(p => p.stream !== x.id); S.withdrawals = S.withdrawals.filter(w => !pids.includes(w.platform)); S.sales = S.sales.filter(w => !pids.includes(w.platform)); S.sideIdeas = S.sideIdeas.filter(i => i.stream !== x.id); S.materials = S.materials.filter(i => i.stream !== x.id); remove('streams', x.id); } : null,
  }),
  platform: (x = {}) => openForm({
    title: x.id ? 'Платформа' : 'Нова платформа',
    fields: [{ k: 'name', l: 'Назва', req: 1 }, { k: 'link', l: 'Посилання на акаунт', ph: 'https://…' }, { k: 'currency', l: 'Валюта', t: 'select', o: CURS }],
    values: { currency: 'USD', ...x }, save: v => upsert('platforms', x, v, { stream: x.stream || V.incTab, balance: 0, earned: 0, stats: { uploaded: 0, accepted: 0, rejected: 0, pending: 0 }, updated: '' }),
    del: x.id ? () => { remove('platforms', x.id); S.withdrawals = S.withdrawals.filter(w => w.platform !== x.id); S.sales = S.sales.filter(w => w.platform !== x.id); } : null,
  }),
  platUpdate: p => {
    const st = find('streams', p.stream), stock = st?.kind === 'stock';
    openForm({
      title: `${p.name}: цифри на сьогодні`,
      fields: [{ t: 'row', f: [{ k: 'balance', l: 'На балансі', t: 'number', min: 0 }, { k: 'earned', l: 'Зароблено загалом', t: 'number', min: 0 }] },
        ...(stock ? [{ t: 'row', f: [{ k: 'uploaded', l: 'Завантажено загалом', t: 'number', min: 0 }, { k: 'pending', l: 'На перевірці', t: 'number', min: 0 }] }, { t: 'row', f: [{ k: 'accepted', l: 'Прийнято', t: 'number', min: 0 }, { k: 'rejected', l: 'Відхилено', t: 'number', min: 0 }] }] : [])],
      values: { balance: p.balance, earned: p.earned, ...p.stats },
      save: v => { p.balance = v.balance; p.earned = v.earned; if (stock) p.stats = { uploaded: Math.round(v.uploaded), accepted: Math.round(v.accepted), rejected: Math.round(v.rejected), pending: Math.round(v.pending) }; p.updated = today(); },
    });
  },
  withdrawal: (x = {}) => openForm({
    title: x.id ? 'Виведення' : 'Нове виведення',
    fields: [{ t: 'row', f: [{ k: 'amount', l: 'Сума', t: 'number', req: 1, min: 0 }, { k: 'currency', l: 'Валюта', t: 'select', o: CURS }] }, { k: 'date', l: 'Дата', t: 'date', req: 1 }, { k: 'note', l: 'Нотатка', ph: 'PayPal, Payoneer…' }],
    values: { date: today(), currency: find('platforms', x.platform)?.currency || 'USD', ...x }, save: v => upsert('withdrawals', x, v, { platform: x.platform }), del: delFn('withdrawals', x),
  }),
  sale: (x = {}) => openForm({
    title: x.id ? 'Продаж' : 'Новий продаж',
    fields: [{ k: 'item', l: 'Що продано', req: 1, ph: 'Назва або номер роботи' }, { k: 'link', l: 'Посилання на товар', ph: 'https://…' },
      { t: 'row', f: [{ k: 'platform', l: 'Платформа', t: 'select', o: S.platforms.filter(p => !x.stream || p.stream === x.stream).map(p => [p.id, p.name]) }, { k: 'date', l: 'Дата', t: 'date', req: 1 }] },
      { t: 'row', f: [{ k: 'qty', l: 'Кількість', t: 'number', min: 1, def: 1 }, { k: 'amount', l: 'Мій дохід', t: 'number', min: 0 }] }, { k: 'currency', l: 'Валюта', t: 'select', o: CURS }, { k: 'note', l: 'Нотатка' }],
    values: { date: today(), qty: 1, currency: 'USD', platform: x.platform || streamPlats(x.stream || V.incTab)[0]?.id, ...x },
    save: v => { v.qty = Math.round(v.qty) || 1; upsert('sales', x, v); }, del: delFn('sales', x),
  }),
  sidea: (x = {}) => openForm({ title: 'Ідея для контенту', fields: [{ k: 'title', l: 'Ідея', req: 1 }, { k: 'note', l: 'Подробиці', t: 'textarea' }, { k: 'done', l: 'Вже зроблено', t: 'check' }], values: x, save: v => upsert('sideIdeas', x, v), del: delFn('sideIdeas', x) }),
  material: (x = {}) => openForm({
    title: x.id ? 'Матеріал' : 'Новий матеріал', wide: true,
    fields: [{ k: 'name', l: 'Назва матеріалу', req: 1, ph: 'Зимові ілюстрації' },
      { k: 'list', l: 'Номери або назви файлів (через кому, пробіл чи з нового рядка)', t: 'textarea', h: 120, ph: '001, 002, 003…' },
      { t: 'note', l: '<button type="button" class="btn sm" data-act="pick-folder"><i class="ti ti-folder-search"></i>Обрати папку на комп\'ютері</button> <span id="folderInfo"></span> Я прочитаю лише назви файлів, самі файли нікуди не надсилаються.' }],
    values: { ...x, list: x.files ? x.files.map(f => f.n).join(', ') : '' },
    validate: v => splitList(v.list.replace(/\s{2,}/g, ' ')).length ? '' : 'Додай хоча б один номер файлу',
    save: v => {
      const names = v.list.includes(',') || v.list.includes('\n') ? splitList(v.list) : v.list.split(/\s+/).filter(Boolean);
      const old = new Map((x.files || []).map(f => [f.n, f.d]));
      upsert('materials', x, { name: v.name, files: [...new Set(names)].map(n => ({ n, d: !!old.get(n) })), folder: MODAL._folder || x.folder || '' }, { stream: x.stream || V.incTab });
    },
    del: delFn('materials', x),
  }),
  resource: (x = {}) => openForm({ title: 'Ресурс для розвитку', fields: [{ k: 'title', l: 'Що це', req: 1 }, { k: 'link', l: 'Посилання' }, { k: 'note', l: 'Що там можна спробувати', t: 'textarea' }, { k: 'tried', l: 'Вже пробувала', t: 'check' }], values: x, save: v => upsert('resources', x, v), del: delFn('resources', x) }),
  course: (x = {}) => openForm({
    title: x.id ? 'Курс' : 'Новий курс',
    fields: [{ k: 'title', l: 'Назва', req: 1 }, { k: 'link', l: 'Посилання', ph: 'https://…' }, { t: 'row', f: [{ k: 'platform', l: 'Де', ph: 'Skillshare, Prometheus…' }, { k: 'deadline', l: 'Доступ діє до', t: 'date' }] }, { k: 'note', l: 'Нотатка' }, { k: 'done', l: 'Пройдено', t: 'check' }],
    values: x, save: v => upsert('courses', x, v), del: delFn('courses', x),
  }),
  wish: (x = {}) => openForm({ title: x.id ? 'Хочу пройти' : 'Додати до «Хочу пройти»', fields: [{ k: 'title', l: 'Що це', req: 1 }, { k: 'link', l: 'Посилання' }, { k: 'note', l: 'Чому цікаво', t: 'textarea' }], values: x, save: v => upsert('wishlist', x, v), del: delFn('wishlist', x) }),
  tryItem: (x = {}) => openForm({
    title: x.id ? 'Змінити' : 'Хочу спробувати', wide: true,
    fields: [{ k: 'title', l: 'Що хочу спробувати', req: 1, ph: 'Вивчити історію модного дому' },
      { t: 'row', f: [{ k: 'kind', l: 'Тип', t: 'select', o: [['once', 'Разова: зробила і все'], ['long', 'Довга: триває якийсь час']] }, { k: 'status', l: 'Стан', t: 'select', o: Object.entries(TRY_ST) }] },
      { k: 'about', l: 'Задум (за бажанням)', t: 'textarea', h: 100, ph: 'Навіщо, з чого почати, що хочу в результаті…' },
      { k: 'stepsText', l: x.id ? 'Додати кроки (кожен з нового рядка)' : 'Кроки (кожен з нового рядка, за бажанням)', t: 'textarea', h: 80, ph: 'Прочитати біографію засновника\nПодивитися документалку' }],
    values: { kind: 'once', status: 'plan', ...x, stepsText: '' },
    save: v => {
      const add = v.stepsText.split('\n').map(t => t.trim()).filter(Boolean).map(t => ({ id: uid(), t, done: false })); delete v.stepsText;
      if (v.status === 'done' && x.status !== 'done') v.doneOn = today();
      if (add.length && v.kind === 'once' && !x.id) v.kind = 'long';
      const it = upsert('tries', x, v, { steps: [], log: [], created: today() }); it.steps = [...(it.steps || []), ...add];
    },
    del: x.id ? () => { remove('tries', x.id); V.tryOpen = ''; } : null,
  }),
  myChan: (x = {}) => openForm({
    title: x.id ? 'Мій канал' : 'Новий канал', wide: true,
    fields: [{ k: 'title', l: 'Назва каналу', req: 1 }, { k: 'link', l: 'Посилання', ph: 'https://youtube.com/@…' }, { k: 'topic', l: 'Тема', ph: 'Мода, космос, Японія…' },
      { k: 'steps', l: 'Кроки для кожного нового відео (кожен з нового рядка)', t: 'textarea', h: 130 },
      { k: 'note', l: 'Нотатки про канал (за бажанням)', t: 'textarea', h: 80, ph: 'Графік виходу, стиль, ідеї…' }],
    values: { steps: VID_STEPS, ...x },
    save: v => { upsert('myChans', x, v); },
    del: x.id ? () => { S.vids = S.vids.filter(z => z.ch !== x.id); remove('myChans', x.id); V.ytCh = 'all'; } : null,
  }),
  vid: (x = {}) => openForm({
    title: x.id ? 'Відео' : 'Нове відео', wide: true,
    fields: [{ k: 'title', l: 'Назва / тема відео', req: 1 },
      { t: 'row', f: [{ k: 'ch', l: 'Канал', t: 'select', o: S.myChans.map(c => [c.id, c.title]) }, { k: 'date', l: 'Дата виходу', t: 'date' }] },
      { t: 'row', f: [{ k: 'status', l: 'Стан', t: 'select', o: Object.entries(VID_ST) }, { k: 'link', l: 'Посилання на відео', ph: 'Коли вийде' }] },
      { k: 'about', l: 'Про що відео (за бажанням)', t: 'textarea', h: 90 }],
    values: { ch: x.ch || (V.ytCh && V.ytCh !== 'all' ? V.ytCh : S.myChans[0]?.id), status: 'idea', ...x },
    save: v => {
      if (v.status === 'done' && x.status !== 'done') v.doneOn = today();
      if (x.id) upsert('vids', x, v); else S.vids.push(newVid(v.ch, v));
    },
    del: x.id ? () => { remove('vids', x.id); V.vidOpen = ''; } : null,
  }),
  tryNote: (x, e = {}) => openForm({
    title: e.id ? 'Нотатка' : 'Нова нотатка', wide: true,
    fields: [{ k: 'text', l: 'Нотатка', t: 'textarea', h: 180, req: 1 }], values: e,
    save: v => { if (e.id) Object.assign(e, v); else x.log.push({ id: uid(), at: new Date().toISOString(), ...v }); },
    del: e.id ? () => { x.log = x.log.filter(z => z.id !== e.id); } : null,
  }),
  idea: (x = {}) => openForm({
    title: x.id ? 'Ідея' : 'Нова ідея', wide: true,
    fields: [{ k: 'title', l: 'Ідея', req: 1 }, { k: 'note', l: 'Подробиці', t: 'textarea', h: 140 },
      { t: 'row', f: [{ k: 'coll', l: 'Колекція', t: 'select', o: [['', 'Без колекції'], ...S.settings.ideaColls.map(c => [c, c])] }, { k: 'newColl', l: 'або нова колекція', ph: 'Назва' }] },
      { t: 'row', f: [{ k: 'tags', l: 'Мітки (через кому)', ph: 'літо, Італія' }, { k: 'star', l: 'Улюблена', t: 'check' }] }],
    values: { coll: !['all', 'star', 'none'].includes(V.ideaColl) ? V.ideaColl : '', ...x, tags: (x.tags || []).join(', ') },
    save: v => { if (v.newColl) { if (!S.settings.ideaColls.includes(v.newColl)) S.settings.ideaColls.push(v.newColl); v.coll = v.newColl; } delete v.newColl; v.tags = splitList(v.tags).map(t => t.replace(/^#/, '')); upsert('ideas', x, v, { created: today() }); },
    del: delFn('ideas', x),
  }),
  diary: (x = {}) => openForm({
    title: x.id ? 'Запис' : 'Новий запис', wide: true,
    fields: [{ t: 'row', f: [{ k: 'date', l: 'Дата', t: 'date', req: 1 }, { k: 'mood', l: 'Настрій (за бажанням)', ph: 'спокійно, тривожно, щасливо…' }] }, { k: 'title', l: 'Заголовок (за бажанням)' }, { k: 'text', l: 'Що на думці', t: 'textarea', h: 260, req: 1 }],
    values: { date: today(), ...x }, save: v => upsert('diary', x, v, { created: new Date().toISOString() }), del: delFn('diary', x),
  }),
  premiere: (x = {}) => openForm({
    title: x.id ? "Прем'єра" : 'Фільм або захід у кінотеатрі',
    fields: [{ k: 'title', l: 'Назва', req: 1 }, { t: 'row', f: [{ k: 'date', l: 'Дата виходу', t: 'date', req: 1 }, { k: 'kind', l: 'Що це', t: 'select', o: [['film', 'Фільм'], ['event', 'Захід у кінотеатрі']] }] },
      { k: 'cinemas', l: 'Кінотеатри (через кому)', ph: S.settings.cinemas.map(c => c.name).join(', ') || 'Multiplex, Планета Кіно' }, { k: 'link', l: 'Посилання' }, { k: 'note', l: 'Нотатка' }],
    values: { date: today(), kind: 'film', ...x, cinemas: (x.cinemas || []).join(', ') },
    save: v => {
      v.cinemas = splitList(v.cinemas);
      const dup = S.premieres.find(p => p.id !== x.id && norm(p.title) === norm(v.title));
      if (dup && !x.id) { dup.cinemas = [...new Set([...(dup.cinemas || []), ...v.cinemas])]; if (v.date < dup.date) dup.date = v.date; toast('Цей фільм уже є: додала кінотеатр до нього'); return; }
      upsert('premieres', x, v, { added: today() });
    },
    del: delFn('premieres', x),
  }),
  film: (x = {}) => openForm({ title: x.id ? 'Фільм' : 'Новий фільм', fields: [{ k: 'title', l: 'Назва', req: 1 }, { k: 'about', l: 'Що це', ph: 'Жанр, хто порадив, де дивитися…' }, { k: 'watched', l: 'Переглянуто', t: 'check' }, { k: 'impression', l: 'Враження (за бажанням)', t: 'textarea' }], values: x, save: v => upsert('films', x, v), del: delFn('films', x) }),
  ytChannel: (x = {}) => openForm({ title: x.id ? 'YouTube-канал' : 'Новий YouTube-канал', fields: [{ k: 'link', l: 'Посилання на канал', ph: 'https://youtube.com/@назва' }, { k: 'title', l: 'Назва каналу', ph: 'Підставиться з посилання, якщо залишити порожньою' }, { k: 'topic', l: 'Тема', ph: 'Подорожі, дизайн, історія…' }, { k: 'about', l: 'Чому цікавий / хто порадив' }, { t: 'row', f: [{ k: 'seen', l: 'Вже дивилася', t: 'check' }, { k: 'fav', l: 'Улюблений', t: 'check' }] }, { k: 'impression', l: 'Враження (за бажанням)', t: 'textarea' }], values: x,
    validate: v => { if (!v.title) { const m = (v.link || '').match(/youtube\.com\/(?:@|c\/|user\/)([^/?#]+)/i); if (m) v.title = decodeURIComponent(m[1]); } return v.title ? '' : 'Вкажи назву або посилання на канал'; },
    save: v => upsert('channels', x, x.id ? v : { added: today(), ...v }), del: delFn('channels', x) }),
  watchItem: (x = {}) => openForm({ title: x.id ? 'Подивитись' : 'Нове відео', fields: [{ k: 'title', l: 'Назва', req: 1 }, { k: 'link', l: 'Посилання', ph: 'https://youtube.com/…' }, { k: 'source', l: 'Де (за бажанням)', ph: 'YouTube, TED…' }, { k: 'about', l: 'Про що / хто порадив' }, { k: 'watched', l: 'Подивилася', t: 'check' }, { k: 'impression', l: 'Враження (за бажанням)', t: 'textarea' }], values: x, save: v => upsert('watch', x, x.id ? v : { added: today(), ...v }), del: delFn('watch', x) }),
  book: (x = {}) => openForm({ title: x.id ? 'Книга' : 'Нова книга', fields: [{ k: 'title', l: 'Назва', req: 1 }, { k: 'author', l: 'Автор' }, { k: 'status', l: 'Статус', t: 'select', o: [['want', 'Хочу прочитати'], ['reading', 'Читаю'], ['done', 'Прочитала']] }, { k: 'impression', l: 'Враження (за бажанням)', t: 'textarea' }], values: { status: 'want', ...x }, save: v => upsert('books', x, v), del: delFn('books', x) }),
  series: (x = {}) => openForm({
    title: x.id ? 'Серіал' : 'Новий серіал',
    fields: [{ k: 'title', l: 'Назва', req: 1 }, { k: 'about', l: 'Що це' }, ...(x.id ? [] : [{ t: 'row', f: [{ k: 's', l: 'Скільки сезонів', t: 'number', min: 0, def: 1 }, { k: 'e', l: 'Серій у сезоні', t: 'number', min: 0, def: 8 }] }, { t: 'note', l: 'Кількість серій у кожному сезоні можна буде змінити окремо.' }]), { k: 'impression', l: 'Враження (за бажанням)', t: 'textarea' }],
    values: { s: 1, e: 8, ...x },
    save: v => { const seasons = x.id ? undefined : Array.from({ length: Math.round(v.s) }, () => ({ eps: Array(Math.round(v.e)).fill(false) })); delete v.s; delete v.e; upsert('series', x, seasons ? { ...v, seasons } : v); },
    del: delFn('series', x),
  }),
};
const ADD = {
  task: d => FORMS.task(d.d ? { date: d.d } : {}), wishes: () => FORMS.wishes(), tryItem: () => FORMS.tryItem(), myChan: () => FORMS.myChan(), vid: () => FORMS.vid(),  bond: () => FORMS.bond(), event: d => FORMS.event(d.d ? { date: d.d } : {}), bday: d => FORMS.bday(d.d ? { md: d.d.slice(5), year: Number(d.d.slice(0, 4)) } : {}), sub: () => FORMS.sub(),
  expense: () => FORMS.tx({}, 'expense'), income: () => FORMS.tx({}, 'income'), transfer: () => FORMS.transfer(), account: () => FORMS.account(),
  stream: () => FORMS.stream(), platform: d => FORMS.platform({ stream: d.s || V.incTab }), withdrawal: d => FORMS.withdrawal({ platform: d.p }),
  sale: d => FORMS.sale({ platform: d.p, stream: d.s || (d.p ? find('platforms', d.p)?.stream : V.incTab) }), material: d => FORMS.material({ stream: d.s || V.incTab }), resource: () => FORMS.resource(),
  course: () => FORMS.course(), wish: () => FORMS.wish(), idea: () => FORMS.idea(), diary: () => { if (!V.diaryOpen) { go('diary'); return; } FORMS.diary(); },
  premiere: () => FORMS.premiere(), film: () => FORMS.film(), watchItem: () => FORMS.watchItem(), ytChannel: () => FORMS.ytChannel(), series: () => FORMS.series(), book: () => FORMS.book(), menu: () => openSheet('add'),
};

/* ---------- Шторки ---------- */
function openSheet(kind) {
  const sh = $('#sheet');
  if (kind === 'add') {
    const items = [['task', 'Справа', 'ti-checkbox', '--s-tasks'], ['event', 'Подія', 'ti-calendar-event', '--s-films'], ['bday', 'День народження', 'ti-cake', '--s-subs'], ['sub', 'Підписка', 'ti-credit-card', '--s-money'],
      ['expense', 'Витрата', 'ti-receipt', '--s-money'], ['income', 'Дохід', 'ti-coin', '--s-money'], ['transfer', 'Переказ', 'ti-arrows-exchange', '--s-money'], ['idea', 'Ідея', 'ti-bulb', '--s-ideas'],
      ['course', 'Курс', 'ti-school', '--s-tasks'], ['film', 'Фільм', 'ti-movie', '--s-books'], ['series', 'Серіал', 'ti-device-tv', '--s-books'], ['book', 'Книга', 'ti-book', '--s-books'], ['watchItem', 'Відео', 'ti-player-play', '--s-books'], ['ytChannel', 'YouTube-канал', 'ti-brand-youtube', '--s-books']];
    sh.innerHTML = `<div class="sh"><div class="mhead"><h2>Додати</h2><button class="icon" data-act="close-sheet" aria-label="Закрити"><i class="ti ti-x"></i></button></div><div class="sgrid">${items.map(([k, l, i, s]) => `<button class="sbtn" style="--sec:var(${s})" data-act="add" data-k="${k}"><i class="ti ${i}"></i>${l}</button>`).join('')}</div></div>`;
  } else sh.innerHTML = `<div class="sh"><div class="mhead"><h2>Розділи</h2><button class="icon" data-act="close-sheet" aria-label="Закрити"><i class="ti ti-x"></i></button></div><div class="slist">${navHTML()}</div></div>`;
  sh.showModal();
}

/* =========================================================
   ДІЇ
   ========================================================= */
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 2800); }
function go(v) { if (v === 'tries') V.tryOpen = ''; if (v === 'mytube') V.vidOpen = ''; if (location.hash !== '#' + v) location.hash = v; else render(); }
function applyTheme() { document.documentElement.dataset.theme = S.settings.theme; const mc = document.querySelector('meta[name=theme-color]'); if (mc) mc.content = THEME_COLOR[S.settings.theme] || '#111215'; }
const editors = { 'task-edit': 'tasks:task', 'event-edit': 'events:event', 'bday-edit': 'birthdays:bday', 'sub-edit': 'subs:sub', 'tx-edit': 'tx:tx', 'acc-edit': 'accounts:account', 'stream-edit': 'streams:stream', 'plat-edit': 'platforms:platform', 'w-edit': 'withdrawals:withdrawal', 'sale-edit': 'sales:sale', 'sidea-edit': 'sideIdeas:sidea', 'mat-edit': 'materials:material', 'res-edit': 'resources:resource', 'course-edit': 'courses:course', 'wish-edit': 'wishlist:wish', 'idea-edit': 'ideas:idea', 'diary-edit': 'diary:diary', 'premiere-edit': 'premieres:premiere', 'film-edit': 'films:film', 'wishes-edit': 'wishes:wishes', 'shop-edit': 'shop:shop', 'shopcat-edit': 'shopCats:shopcat', 'bond-edit': 'bonds:bond', 'watch-edit': 'watch:watchItem', 'yt-edit': 'channels:ytChannel', 'book-edit': 'books:book', 'series-edit': 'series:series' };
const ACT = {
  go: d => { $('#sheet').open && $('#sheet').close(); go(d.v); },
  add: d => ADD[d.k](d),
  'close-modal': () => $('#modal').close(), 'close-sheet': () => $('#sheet').close(), 'open-menu': () => openSheet('menu'),
  'modal-del': () => { if (MODAL?.del && confirm('Видалити назавжди?')) { MODAL.del(); save(); $('#modal').close(); render(); toast('Видалено'); } },
  'task-toggle': d => { const x = find('tasks', d.id); if (x.daily) x.doneOn = x.doneOn === today() ? '' : today(); else x.done = !x.done; save(); render(); },
  'task-today': d => { find('tasks', d.id).date = today(); save(); render(); },
  'm-tab': d => { V.mTab = d.k; render(); }, 'm-day': d => { V.mDay = d.d; render(); },
  'm-shift': d => { V.mMonth = addMonths(V.mMonth, Number(d.n)); render(); }, 'm-today': () => { V.mMonth = monthStart(today()); V.mDay = today(); render(); },
  'events-clean': () => { if (confirm('Прибрати всі минулі події?')) { S.events = S.events.filter(e => e.date >= today()); save(); render(); } },
  'coupon-get': d => {
    const [id, date] = d.id.split('|'), b = find('bonds', id); if (!b) return;
    const ac = accSorted().filter(a => a.currency === b.currency && accGroup(a) !== 'debt');
    openForm({
      title: `Купон: ${b.name}`,
      fields: [{ t: 'row', f: [{ k: 'amount', l: 'Скільки прийшло', t: 'number', req: 1, min: 0 }, { k: 'date', l: 'Дата', t: 'date', req: 1 }] }, { k: 'account', l: 'На який рахунок', t: 'select', o: [['', 'Без рахунку'], ...ac.map(a => [a.id, a.name])] }],
      values: { amount: couponAmt(b), date: date <= today() ? date : today(), account: ac.find(a => accGroup(a) === 'free')?.id || '' },
      save: v => { saveTx(null, { ...v, type: 'income', category: 'Купони облігацій', note: b.name, bond: b.id, coupon: date, currency: b.currency }); },
    });
  },
  'bond-close': d => {
    const b = find('bonds', d.id); if (!b) return;
    const ex = bondTx(b).find(t => t.type === 'divest'), ac = accSorted().filter(a => a.currency === b.currency && accGroup(a) !== 'debt');
    openForm({
      title: `Погашення або продаж: ${b.name}`,
      fields: [{ t: 'row', f: [{ k: 'amount', l: 'Скільки повернулось (без купона)', t: 'number', req: 1, min: 0 }, { k: 'date', l: 'Дата', t: 'date', req: 1 }] }, { k: 'account', l: 'На який рахунок', t: 'select', o: [['', 'Без рахунку'], ...ac.map(a => [a.id, a.name])] },
        { t: 'note', l: 'Купон, що прийшов у день погашення, відміть окремо кнопкою «Купон прийшов».' }],
      values: ex ? { amount: ex.amount, date: ex.date, account: ex.account } : { amount: bondBack(b), date: b.maturity <= today() ? b.maturity : today(), account: ac.find(a => accGroup(a) === 'free')?.id || '' },
      save: v => { saveTx(ex || null, { ...v, type: 'divest', category: 'Погашення облігацій', note: b.name, bond: b.id, currency: b.currency }); },
      del: ex ? () => deleteTx(ex.id) : null,
    });
  },
  'event-readlink': async (d, el) => {
    const f = $('#modal form'), url = f.elements.link.value.trim();
    if (!/^https?:\/\//.test(url)) { toast('Спершу встав посилання в поле «Посилання»'); f.elements.link.focus(); return; }
    const btn = f.querySelector('[data-act="event-readlink"]'); btn.disabled = true; btn.innerHTML = '<i class="ti ti-loader-2 spin"></i>Читаю…';
    const r = await readEventLink(url);
    btn.disabled = false; btn.innerHTML = '<i class="ti ti-link"></i>Прочитати посилання';
    if (r.error) { toast(linkErr(r.error)); return; }
    const put = (k, v) => { const e = f.elements[k]; if (v && e && (!e.value.trim() || (k === 'date' && !MODAL.values?.id))) e.value = v; };
    ['title', 'date', 'time', 'place', 'note'].forEach(k => put(k, r[k]));
    toast(r.date ? 'Заповнила, перевір і збережи' : 'Заповнила, але дату не знайшла');
  },
  'event-paste': () => openForm({
    title: 'Подія з посилання або тексту', wide: true, saveLabel: 'Далі',
    fields: [{ k: 'text', l: 'Встав посилання (Telegram, YouTube, сайт події) або текст допису', t: 'textarea', h: 180, req: 1 }],
    save: v => {
      const url = (v.text.match(/https?:\/\/\S+/) || [])[0];
      setTimeout(async () => {
        let ev = null;
        if (url) { toast('Читаю посилання…'); const r = await readEventLink(url.replace(/[),.]+$/, ''), v.text); if (r.error) toast(linkErr(r.error)); else ev = r; }
        if (!ev) { const p = parseEventText(v.text); ev = { ...p, maybe: true, note: v.text.slice(0, 1500) }; }
        FORMS.event(ev); if (!ev.date) toast('Дату не знайшла, постав її вручну');
      }, 0);
    },
  }),
  'credit-pay': d => { const a = find('accounts', d.id), from = accSorted().find(x => accGroup(x) === 'free'); if (!from) { toast('Спершу додай картку, з якої платиш'); return; } FORMS.transfer({ account: from.id, to: a.id, amount: a.monthlyPay || '', note: 'Платіж по кредиту' }); },
  'acc-op': d => d.k === 'transfer' ? FORMS.transfer({ account: d.id }) : FORMS.tx({ account: d.id }, d.k),
  'b-acc': d => { V.bAcc = d.k; render(); },
  'b-shift': d => { V.bMonth = addMonths(V.bMonth + '-01', Number(d.n)).slice(0, 7); render(); },
  'inc-tab': d => { V.incTab = d.k; V.openW = null; render(); },
  'plat-update': d => FORMS.platUpdate(find('platforms', d.id)),
  'sync-plat': d => syncPlatform(find('platforms', d.id)),
  'sync-stream': async d => {
    const P = streamPlats(d.id).filter(srcOf); let ok = 0;
    await Promise.all(P.map(async p => { if (await syncPlatform(p, true)) ok++; }));
    toast(ok === P.length ? 'Усі платформи оновлено' : `Оновлено ${ok} з ${P.length}. Подивись підказки на картках.`);
  },
  'sync-cinemas': async () => {
    if (!S.settings.cinemas.length) { toast('Спершу додай кінотеатри'); return; }
    SYNC.cin = true; SYNC.cinErr = ''; render();
    const r = await extCall({ cmd: 'cinemas', cinemas: S.settings.cinemas, today: today() });
    SYNC.cin = false;
    if (r.ok) { const n = mergePremieres(r.data.items); S.settings.cinemaSync = today(); SYNC.cinErr = r.data.errors.join(' '); save(); toast(n ? `Нових фільмів: ${n}` : 'Нового нічого немає'); }
    else SYNC.cinErr = errText(r.error, 'кінотеатри');
    render();
  },
  'w-toggle': d => { V.openW = V.openW === d.id ? null : d.id; render(); },
  'f-toggle': d => { V.openF = V.openF === d.id ? null : d.id; render(); },
  'sidea-toggle': d => { const x = find('sideIdeas', d.id); x.done = !x.done; save(); render(); },
  'file-toggle': d => { const m = find('materials', d.id), f = m.files[Number(d.i)]; f.d = !f.d; save(); render(); },
  'mat-next': d => { const m = find('materials', d.id); let n = Number(d.n); m.files.forEach(f => { if (!f.d && n > 0) { f.d = true; n--; } }); save(); render(); toast('Викреслено. Якщо помилилась, натисни на файл ще раз.'); },
  'pick-folder': () => { const inp = document.createElement('input'); inp.type = 'file'; inp.webkitdirectory = true; inp.multiple = true; inp.onchange = () => { const names = fileNames(inp.files); const ta = $('#modal [name=list]'); if (!names.length) { toast('У папці не знайшлося файлів'); return; } ta.value = names.join(', '); const folder = inp.files[0]?.webkitRelativePath.split('/')[0] || ''; MODAL._folder = folder; const nm = $('#modal [name=name]'); if (!nm.value) nm.value = folder; $('#folderInfo').textContent = `Знайдено файлів: ${names.length}.`; }; inp.click(); },
  'mat-folder': d => { const m = find('materials', d.id); const inp = document.createElement('input'); inp.type = 'file'; inp.webkitdirectory = true; inp.multiple = true; inp.onchange = () => { const names = fileNames(inp.files), have = new Set(m.files.map(f => f.n)); const add = names.filter(n => !have.has(n)); add.forEach(n => m.files.push({ n, d: false })); save(); render(); toast(add.length ? `Додано нових файлів: ${add.length}` : 'Нових файлів немає'); }; inp.click(); },
  'learn-tab': d => { V.learnTab = d.k; render(); },
  'course-done': d => { find('courses', d.id).done = true; save(); render(); toast('Курс у пройдених'); },
  'wish-start': d => { const w = find('wishlist', d.id); FORMS.course({ title: w.title, link: w.link, note: w.note }); MODAL.save = (orig => v => { orig(v); remove('wishlist', w.id); })(MODAL.save); },
  'idea-coll': d => { V.ideaColl = d.k; render(); },
  'yt-ch': d => { V.ytCh = d.k; render(); },
  'vid-tab': d => { V.vidTab = d.k; render(); },
  'vid-open': d => { V.vidOpen = d.id; render(); window.scrollTo(0, 0); },
  'vid-back': () => { V.vidOpen = ''; render(); window.scrollTo(0, 0); },
  'vid-toggle': d => { const x = find('vids', d.id); if (x.status === 'done') x.status = 'work'; else { x.status = 'done'; x.doneOn = today(); if (!x.date) x.date = today(); } save(); render(); },
  'vid-status': d => { const x = find('vids', d.id); if (d.k === 'done' && x.status !== 'done') { x.doneOn = today(); if (!x.date) x.date = today(); } x.status = d.k; save(); render(); },
  'vid-step': d => { const x = find('vids', d.id), st = x.steps[+d.i]; st.done = !st.done; if (st.done && x.status === 'idea') x.status = 'work'; save(); render(); },
  'vid-step-del': d => { const x = find('vids', d.id); x.steps.splice(+d.i, 1); save(); render(); },
  'vid-edit': d => FORMS.vid(find('vids', d.id)),
  'vid-note-edit': d => { const x = find('vids', d.id); FORMS.tryNote(x, x.log.find(e => e.id === d.n)); },
  'mych-edit': d => FORMS.myChan(find('myChans', d.id)),
  'try-open': d => { V.tryOpen = d.id; render(); window.scrollTo(0, 0); },
  'try-back': () => { V.tryOpen = ''; render(); window.scrollTo(0, 0); },
  'try-tab': d => { V.tryTab = d.k; render(); },
  'try-toggle': d => { const x = find('tries', d.id); if (x.status === 'done') x.status = (x.log || []).length || tryProg(x)[0] ? 'doing' : 'plan'; else { x.status = 'done'; x.doneOn = today(); } save(); render(); },
  'try-status': d => { const x = find('tries', d.id); if (d.k === 'done' && x.status !== 'done') x.doneOn = today(); x.status = d.k; save(); render(); },
  'try-step': d => { const x = find('tries', d.id), st = x.steps[+d.i]; st.done = !st.done; if (st.done && x.status === 'plan') x.status = 'doing'; save(); render(); },
  'try-step-del': d => { const x = find('tries', d.id); x.steps.splice(+d.i, 1); save(); render(); },
  'try-edit': d => FORMS.tryItem(find('tries', d.id)),
  'try-note-edit': d => { const x = find('tries', d.id); FORMS.tryNote(x, x.log.find(e => e.id === d.n)); },
  'try-send': d => trySend(find('tries', d.id)),
  'try-send-to': d => trySendTo(find('tries', d.id), d.k),
  nbsec: d => { nbState(d.nb).sec = d.k; render(); },
  'nb-add': d => FORMS.work({}, d.nb),
  'nb-edit': d => { const x = find(NB[d.nb].items, d.id); if (x) FORMS.work(x, d.nb); },
  'nbsec-add': d => FORMS.wsec({}, d.nb),
  'nbsec-edit': d => { const x = find(NB[d.nb].secs, d.id); if (x) FORMS.wsec(x, d.nb); },
  'wish-kind': d => { V.wishKind = d.k; render(); },
  'wish-done': d => { const w = find('wishes', d.id); w.done = !w.done; save(); render(); if (w.done) toast('Ура! Бажання здійснилось'); },
  'shopcat-add': () => FORMS.shopcat(),
  gsync: () => syncNow(true),
  'gsync-off': () => { if (!confirm('Відключити синхронізацію на цьому пристрої? Дані тут і на Диску залишаться.')) return; try { if (GS.token && window.google) google.accounts.oauth2.revoke(GS.token, () => { }); } catch (e) { } for (const k of Object.keys(GS)) delete GS[k]; gsSave(); try { localStorage.removeItem(BASE_KEY); } catch (e) { } setSync('off'); render(); },
  'cats-edit': () => openForm({
    title: 'Категорії бюджету',
    fields: [{ k: 'exp', l: 'Витрати (кожна з нового рядка)', t: 'textarea', h: 220 }, { k: 'inc', l: 'Доходи (кожна з нового рядка)', t: 'textarea', h: 140 },
      { t: 'note', l: 'Можна дописати, перейменувати, видалити рядок або змінити порядок. Старі записи збережуть свою категорію.' }],
    values: { exp: S.settings.expCats.join('\n'), inc: S.settings.incCats.join('\n') },
    validate: v => !v.exp.trim() || !v.inc.trim() ? 'Залиш хоча б одну категорію в кожному списку' : '',
    save: v => { const lst = t => [...new Set(t.split('\n').map(x => x.trim()).filter(Boolean))]; S.settings.expCats = lst(v.exp); S.settings.incCats = lst(v.inc); },
  }),
  'shop-toggle': d => { const x = find('shop', d.id); x.done = !x.done; save(); render(); },
  'shop-clear': d => { S.shop = S.shop.filter(x => !(x.cat === d.id && x.done)); save(); render(); },
  'idea-star': d => { const x = find('ideas', d.id); x.star = !x.star; save(); $('#ideaList').innerHTML = ideaList(); },
  'coll-add': () => openForm({ title: 'Нова колекція', fields: [{ k: 'name', l: 'Назва', req: 1, ph: 'Подорожі, Подарунки…' }], validate: v => S.settings.ideaColls.includes(v.name) ? 'Така колекція вже є' : '', save: v => { S.settings.ideaColls.push(v.name); V.ideaColl = v.name; } }),
  'coll-edit': d => openForm({
    title: 'Колекція', fields: [{ k: 'name', l: 'Назва', req: 1 }, { t: 'note', l: 'Якщо видалити колекцію, ідеї з неї залишаться без колекції.' }], values: { name: d.k },
    save: v => { const i = S.settings.ideaColls.indexOf(d.k); S.settings.ideaColls[i] = v.name; S.ideas.forEach(x => { if (x.coll === d.k) x.coll = v.name; }); V.ideaColl = v.name; },
    del: () => { S.settings.ideaColls = S.settings.ideaColls.filter(c => c !== d.k); S.ideas.forEach(x => { if (x.coll === d.k) x.coll = ''; }); V.ideaColl = 'all'; },
  }),
  'diary-lock': () => { V.diaryOpen = false; render(); },
  'pin-change': () => openForm({ title: 'Змінити PIN', fields: [{ k: 'old', l: 'Поточний PIN', t: 'password' }, { k: 'p1', l: 'Новий PIN', t: 'password' }, { k: 'p2', l: 'Новий PIN ще раз', t: 'password' }], validate: v => pinHash(v.old) !== S.settings.pinHash ? 'Поточний PIN неправильний' : !/^\d{4,8}$/.test(v.p1) ? 'PIN: від 4 до 8 цифр' : v.p1 !== v.p2 ? 'PIN-коди не збігаються' : '', save: v => { S.settings.pinHash = pinHash(v.p1); toast('PIN змінено'); } }),
  'p-shift': d => { V.pMonth = addMonths(V.pMonth, Number(d.n)); render(); },
  'cinema-edit': d => { const i = Number(d.i), c = S.settings.cinemas[i] || {}; openForm({ title: i < 0 ? 'Новий кінотеатр' : 'Кінотеатр', fields: [{ k: 'name', l: 'Назва', req: 1 }, { k: 'city', l: 'Місто' }, { k: 'url', l: 'Посилання на розклад або афішу', ph: 'https://…' }], values: c, save: v => { if (i < 0) S.settings.cinemas.push(v); else S.settings.cinemas[i] = v; }, del: i < 0 ? null : () => S.settings.cinemas.splice(i, 1) }); },
  'media-tab': d => { V.mediaTab = d.k; render(); },
  'kino-tab': d => { V.kinoTab = d.k; render(); window.scrollTo(0, 0); },
  'kino-cat': d => { V.kinoCat = d.k; render(); },
  'tr-reg': d => { V.trReg = d.k; render(); },
  'kino-reload': d => { kinoLoad(d.k, true).then(() => toast(KINO.err[d.k] ? 'Не вдалося оновити' : 'Оновлено')); },
  'tr-play': (d, el) => { if (!/^[\w-]{11}$/.test(d.id)) return; const f = document.createElement('iframe'); f.className = 'trl-v'; f.src = `https://www.youtube-nocookie.com/embed/${d.id}?autoplay=1&rel=0`; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = 'Трейлер'; document.querySelectorAll('iframe.trl-v').forEach(o => { if (o._btn) o.replaceWith(o._btn); }); f._btn = el; el.replaceWith(f); },
  'tr-want': (d, el) => { const x = KINO.trailers?.items.find(t => t.id === d.id); if (!x) return; const link = 'https://www.youtube.com/watch?v=' + x.id; if (!S.films.some(f => f.link === link)) { S.films.push({ id: uid(), title: x.nu || x.name, about: `Трейлер: ${x.ch}`, link, watched: false, impression: '' }); save(); } btnDone(el, 'у списку'); toast('Додано у «Фільми»'); },
  'py-kind': d => { V.pyKind = d.k; render(); },
  'py-month': d => { V.pyMonth = d.k; render(); },
  'py-all': d => { V.pyAll = d.k === 'all'; render(); },
  'py-want': (d, el) => {
    const x = KINO.premieres?.items.find(p => pyId(p) === d.id); if (!x) return;
    if (!pyHave(x)) {
      const about = ["Прем'єра " + (x.d.length === 10 ? fmtD(x.d, { day: 'numeric', month: 'long', year: 'numeric' }) : monthLabel(x.d + '-01')), pyWhere(x)].filter(Boolean).join(' · ');
      if (x.k === 'series') S.series.push({ id: uid(), title: pyTitle(x), about, seasons: [], impression: '' }); else S.films.push({ id: uid(), title: pyTitle(x), about, link: '', watched: false, impression: '' });
      save();
    }
    btnDone(el, 'у списку'); toast(x.k === 'series' ? 'Додано в «Серіали»' : 'Додано у «Фільми»');
  },
  'kino-idea': (d, el) => {
    const n = KINO.news?.items.find(x => x.u === d.u), t = KINO.trailers?.items.find(x => 'https://www.youtube.com/watch?v=' + x.id === d.u), title = n ? n.ut || n.t : t ? 'Трейлер: ' + (t.nu || t.name) : ''; if (!title) return;
    if (!inIdeas(d.u)) { S.ideas.push({ id: uid(), title, note: d.u, coll: S.settings.ideaColls.includes('Блог') ? 'Блог' : '', tags: ['кіно'], star: false, created: today() }); save(); }
    btnDone(el, 'в ідеях'); toast('Записано в «Ідеї»');
  },
  'yt-toggle': d => { const c = find('channels', d.id); c.seen = !c.seen; save(); render(); },
  'watch-toggle': d => { const w = find('watch', d.id); w.watched = !w.watched; save(); render(); if (w.watched) FORMS.watchItem(w); },
  'film-toggle': d => { const f = find('films', d.id); f.watched = !f.watched; save(); render(); if (f.watched) FORMS.film(f); },
  'book-next': d => { const b = find('books', d.id); b.status = b.status === 'want' ? 'reading' : 'done'; save(); render(); if (b.status === 'done') FORMS.book(b); },
  'ep-toggle': d => { const s = find('series', d.id), se = s.seasons[Number(d.i)]; se.eps[Number(d.j)] = !se.eps[Number(d.j)]; save(); render(); },
  'season-all': d => { const se = find('series', d.id).seasons[Number(d.i)], all = se.eps.every(Boolean); se.eps = se.eps.map(() => !all); save(); render(); },
  'season-add': d => openForm({ title: 'Новий сезон', fields: [{ k: 'e', l: 'Скільки серій', t: 'number', req: 1, min: 1 }], values: { e: 8 }, save: v => { find('series', d.id).seasons.push({ eps: Array(Math.round(v.e)).fill(false) }); } }),
  'season-edit': d => { const s = find('series', d.id), i = Number(d.i), se = s.seasons[i]; openForm({ title: `Сезон ${i + 1}`, fields: [{ k: 'e', l: 'Скільки серій', t: 'number', req: 1, min: 1 }], values: { e: se.eps.length }, save: v => { const n = Math.round(v.e); se.eps = Array.from({ length: n }, (_, k) => !!se.eps[k]); }, del: () => s.seasons.splice(i, 1) }); },
  'set-theme': d => { S.settings.theme = d.k; applyTheme(); save(); render(); },
  export: () => { const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `my-dashboard-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); },
  import: () => $('#importFile').click(),
  reset: () => { if (!confirm('Видалити ВСІ дані? Це не можна скасувати. Спершу краще зберегти копію.')) return; const th = S.settings.theme; S = blank(); S.settings.theme = th; save(); render(); },
};
Object.entries(editors).forEach(([act, spec]) => { const [coll, form] = spec.split(':'); if (!ACT[act]) ACT[act] = d => { const x = find(coll, d.id); if (x) FORMS[form](x); }; });

const SUBMIT = {
  'quick-try': f => { const t = f.elements.t.value.trim(); if (!t) return; S.tries.push({ id: uid(), title: t, kind: 'once', status: V.tryTab === 'doing' ? 'doing' : 'plan', about: '', steps: [], log: [], created: today() }); save(); render(); $('form[data-form="quick-try"] input')?.focus(); },
  'quick-vid': f => { const t = f.elements.t.value.trim(); if (!t) return; S.vids.push(newVid(f.dataset.ch, { title: t })); save(); render(); $('form[data-form="quick-vid"] input')?.focus(); },
  'vid-step-add': f => { const t = f.elements.t.value.trim(), x = find('vids', f.dataset.id); if (!t || !x) return; x.steps.push({ id: uid(), t, done: false }); save(); render(); $('form[data-form="vid-step-add"] input')?.focus(); },
  'vid-note-add': f => { const t = f.elements.t.value.trim(), x = find('vids', f.dataset.id); if (!t || !x) return; x.log.push({ id: uid(), at: new Date().toISOString(), text: t }); if (x.status === 'idea') x.status = 'work'; save(); render(); },
  'try-step-add': f => { const t = f.elements.t.value.trim(), x = find('tries', f.dataset.id); if (!t || !x) return; x.steps.push({ id: uid(), t, done: false }); if (x.kind === 'once') x.kind = 'long'; save(); render(); $('form[data-form="try-step-add"] input')?.focus(); },
  'try-note-add': f => { const t = f.elements.t.value.trim(), x = find('tries', f.dataset.id); if (!t || !x) return; x.log.push({ id: uid(), at: new Date().toISOString(), text: t }); if (x.status === 'plan') x.status = 'doing'; save(); render(); },
  'shop-add': f => {
    const t = f.elements.t.value.trim(); if (!t) return;
    const cat = f.dataset.cat; S.shop.push({ id: uid(), cat, ...splitQty(t), done: false, created: new Date().toISOString() }); save(); render();
    $(`form[data-cat="${cat}"] input`)?.focus();
  },
  modal: f => submitModal(f),
  'quick-task': f => { const t = f.elements.t.value.trim(); if (!t) return; const daily = f.elements.daily.checked; S.tasks.push({ id: uid(), title: t, date: daily ? '' : today(), daily, done: false, created: today() }); save(); render(); $('form[data-form="quick-task"] input[name=t]')?.focus(); },
  'quick-idea': f => { const t = f.elements.t.value.trim(); if (!t) return; S.ideas.push({ id: uid(), title: t, note: '', coll: !['all', 'star', 'none'].includes(V.ideaColl) ? V.ideaColl : '', tags: [], star: V.ideaColl === 'star', created: today() }); save(); render(); $('form[data-form="quick-idea"] input')?.focus(); toast('Записано'); },
  'quick-sidea': f => { const t = f.elements.t.value.trim(); if (!t) return; S.sideIdeas.push({ id: uid(), stream: f.dataset.s, title: t, note: '', done: false }); save(); render(); $(`form[data-form="quick-sidea"] input`)?.focus(); },
  'pin-set': f => { const a = f.elements.p1.value, b = f.elements.p2.value, e = f.parentElement.querySelector('.err'); if (!/^\d{4,8}$/.test(a)) { e.textContent = 'PIN: від 4 до 8 цифр'; e.hidden = false; return; } if (a !== b) { e.textContent = 'PIN-коди не збігаються'; e.hidden = false; return; } S.settings.pinHash = pinHash(a); V.diaryOpen = true; save(); render(); },
  'pin-open': f => { const e = f.parentElement.querySelector('.err'); if (pinHash(f.elements.p.value) === S.settings.pinHash) { V.diaryOpen = true; render(); } else { e.textContent = 'Неправильний PIN'; e.hidden = false; f.elements.p.value = ''; f.elements.p.focus(); } },
};

/* =========================================================
   РЕНДЕР
   ========================================================= */
function navHTML() {
  const a = V.view;
  return `<button class="nav-i ${a === 'home' ? 'on' : ''}" data-act="go" data-v="home"><i class="ti ti-home"></i>Головна</button>` +
    SECTIONS.map(n => `<button class="nav-i ${a === n.v ? 'on' : ''}" style="--sec:var(${n.s})" data-act="go" data-v="${n.v}"><i class="ti ${n.i}"></i>${n.l}</button>`).join('') +
    `<div class="nav-sep"></div><button class="nav-i ${a === 'settings' ? 'on' : ''}" data-act="go" data-v="settings"><i class="ti ti-settings"></i>Налаштування</button>`;
}
const VIEWS = { home: vHome, month: vMonth, budget: vBudget, income: vIncome, learn: vLearn, ideas: vIdeas, work: vWork, wishes: vWishes, shop: vShop, tries: vTries, mytube: vMyTube, diary: vDiary, blog: vBlog, premieres: vPremieres, media: () => vMedia(false), kino: () => vMedia(true), settings: vSettings };
function render() {
  const v = V.view;
  $('#main').innerHTML = (VIEWS[v] || vHome)();
  $('#side').innerHTML = `<div class="brand"><span class="brand-dot"><i class="ti ti-layout-dashboard"></i></span>Мій простір</div>` + navHTML();
  const b = [['home', 'Головна', 'ti-home'], ['month', 'Місяць', 'ti-calendar-month'], ['+', '', 'ti-plus'], ['budget', 'Бюджет', 'ti-wallet'], ['more', 'Ще', 'ti-menu-2']];
  $('#bnav').innerHTML = b.map(([k, l, i]) => k === '+' ? `<button class="plus" data-act="add" data-k="menu" aria-label="Додати"><i class="ti ${i}"></i></button>` : k === 'more' ? `<button class="${!['home', 'month', 'budget'].includes(v) ? 'on' : ''}" data-act="open-menu"><i class="ti ${i}"></i>${l}</button>` : `<button class="${v === k ? 'on' : ''}" data-act="go" data-v="${k}"><i class="ti ${i}"></i>${l}</button>`).join('');
  if (v === 'diary' && !V.diaryOpen) setTimeout(() => $('.pinf input')?.focus(), 30);
  addMics($('#main')); hydrateDrive($('#main'));
}
/* ---------- Голосове введення (Chrome, українська) ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let REC = null;
const capFirst = t => t ? t[0].toUpperCase() + t.slice(1) : t;
const joinText = (a, b) => !b ? a : a.trim() ? `${a.replace(/\s+$/, '')}${/[.!?]$/.test(a.trim()) ? ' ' + capFirst(b) : ' ' + b}` : capFirst(b);
function micEl(target) {
  const b = document.createElement('span');
  b.className = 'mic'; b.setAttribute('role', 'button'); b.tabIndex = 0; b.title = 'Надиктувати голосом'; b.innerHTML = '<i class="ti ti-microphone"></i>';
  b._target = target; return b;
}
function addMics(root) {
  if (!SR || !root) return;
  root.querySelectorAll('label.fld').forEach(l => {
    const el = l.querySelector('input[type=text]:not([inputmode]), textarea');
    if (el && !l.querySelector('.mic')) l.querySelector(':scope > span')?.append(micEl(el));
  });
  root.querySelectorAll('form.quick').forEach(f => {
    const el = f.querySelector('input[type=text]');
    if (el && !f.querySelector('.mic')) el.after(micEl(el));
  });
}
function stopMic() { if (REC) { REC.stop(); } }
function startMic(btn) {
  if (REC) { const same = REC._btn === btn; REC.onend = null; REC.stop(); REC._btn?.classList.remove('on'); REC = null; if (same) return; }
  const el = btn._target, shop = el.closest('form[data-form="shop-add"]'), cat = shop?.dataset.cat;
  const r = new SR(); r.lang = 'uk-UA'; r.continuous = true; r.interimResults = true;
  let fin = el.value;
  r._btn = btn; btn.classList.add('on'); REC = r;
  r.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript.trim(); if (!t) continue;
      if (!e.results[i].isFinal) { interim += (interim ? ' ' : '') + t; continue; }
      if (shop) { // покупки: кожна фраза після паузи (або через кому) = окрема покупка
        t.split(/\s*,\s*/).filter(Boolean).forEach(x => S.shop.push({ id: uid(), cat, ...splitQty(capFirst(x)), done: false, created: new Date().toISOString() }));
        save(); render();
        const nb = $(`form[data-cat="${cat}"] .mic`); if (nb) { nb.classList.add('on'); r._btn = nb; }
      } else fin = joinText(fin, t);
    }
    if (!shop) { el.value = joinText(fin, interim); el.dispatchEvent(new Event('input', { bubbles: true })); }
    else { const inp = $(`form[data-cat="${cat}"] input`); if (inp) inp.value = interim; }
  };
  r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('Дозволь Chrome доступ до мікрофона (значок у адресному рядку)'); else if (e.error === 'network') toast('Для диктування потрібен інтернет'); };
  r.onend = () => { r._btn?.classList.remove('on'); if (REC === r) REC = null; if (!shop) el.focus(); };
  try { r.start(); } catch (e) { btn.classList.remove('on'); REC = null; }
}
document.addEventListener('click', e => { const b = e.target.closest('.mic'); if (!b) return; e.preventDefault(); e.stopPropagation(); startMic(b); }, true);
document.addEventListener('keydown', e => { const b = e.target.closest?.('.mic'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); startMic(b); } });
$('#modal').addEventListener('close', stopMic);


document.addEventListener('click', e => {
  if (e.target.closest('a[href]')) return;
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  e.preventDefault(); e.stopPropagation(); fn(el.dataset, el);
});
document.addEventListener('submit', e => { const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault(); SUBMIT[f.dataset.form]?.(f); });
document.addEventListener('input', e => {
  if (e.target.closest('#modal')) { const er = $('#modal .err'); if (er) er.hidden = true; }
  if (e.target.id === 'ideaQ') { V.ideaQ = e.target.value; $('#ideaList').innerHTML = ideaList(); }
  if (e.target.classList.contains('nbq')) { const k = e.target.dataset.nb; nbState(k).q = e.target.value; $('#nbList-' + k).innerHTML = nbList(k); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'ideaSort') { V.ideaSort = e.target.value; $('#ideaList').innerHTML = ideaList(); return; }
  if (e.target.id !== 'importFile' || !e.target.files[0]) return;
  const rd = new FileReader();
  rd.onload = () => { try { const d = JSON.parse(rd.result); if (!d.settings || !Array.isArray(d.tasks)) throw 0; S = migrate(d); IDS = idSet(S); save(); applyTheme(); render(); toast('Дані відновлено'); } catch (err) { toast('Цей файл не схожий на копію дешборду'); } };
  rd.readAsText(e.target.files[0]);
});
['modal', 'sheet'].forEach(id => $('#' + id).addEventListener('click', e => { if (e.target.id === id) e.target.close(); }));
window.addEventListener('hashchange', () => { const nv = location.hash.slice(1) || 'home'; if (V.view === 'diary' && nv !== 'diary') V.diaryOpen = false; if (nv !== 'tries') V.tryOpen = ''; if (nv !== 'mytube') V.vidOpen = ''; V.view = nv; render(); window.scrollTo(0, 0); });
window.addEventListener('focus', () => { if (V._day !== today()) { V._day = today(); render(); } });


/* =========================================================
   СИНХРОНІЗАЦІЯ З GOOGLE ДИСКОМ
   Дані: файл «mydash-data.json» у папці «Мій простір» на Диску.
   Файли (фото, відео): підпапка «Файли». Доступ лише до того, що створив сам дашборд.
   ========================================================= */
const GCLIENT = '381128419266-obehnpdm4rcv1a8r6vr4s1ojv0sopk05.apps.googleusercontent.com';
const GSCOPE = 'https://www.googleapis.com/auth/drive.file';
const SYNC_KEY = 'mydash.sync', BASE_KEY = 'mydash.base';
const DAPI = 'https://www.googleapis.com/drive/v3/files', UAPI = 'https://www.googleapis.com/upload/drive/v3/files';
const GS = (() => { try { return JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; } catch (e) { return {}; } })();
const gsSave = () => { try { localStorage.setItem(SYNC_KEY, JSON.stringify(GS)); } catch (e) { } };
const GSTATE = { st: GS.on ? 'idle' : 'off', err: '', busy: false, again: false, t: 0 };

let gisP = null;
const loadGIS = () => gisP || (gisP = new Promise((res, rej) => {
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = res; s.onerror = () => { gisP = null; rej(new Error('NET')); }; document.head.append(s);
}));
const tokenOk = () => GS.token && GS.exp > Date.now() + 60000;
async function gAuth(interactive) {
  if (tokenOk()) return GS.token;
  if (!interactive) throw new Error('AUTH');
  await loadGIS();
  return new Promise((res, rej) => {
    const tc = google.accounts.oauth2.initTokenClient({
      client_id: GCLIENT, scope: GSCOPE, prompt: GS.on ? '' : 'consent',
      callback: r => { if (r.error) return rej(new Error('AUTH')); GS.token = r.access_token; GS.exp = Date.now() + (r.expires_in || 3600) * 1000; GS.on = true; gsSave(); res(GS.token); },
      error_callback: () => rej(new Error('AUTH_POPUP')),
    });
    tc.requestAccessToken();
  });
}
async function gfetch(url, opt = {}, interactive = false) {
  const t = await gAuth(interactive);
  const r = await fetch(url, { ...opt, headers: { ...(opt.headers || {}), Authorization: 'Bearer ' + t } });
  if (r.status === 401) { GS.token = ''; gsSave(); throw new Error('AUTH'); }
  if (!r.ok) throw new Error('HTTP_' + r.status);
  return r;
}
async function gFind(name, parent, folder) {
  const q = `name='${name.replace(/'/g, "\\'")}' and trashed=false` + (parent ? ` and '${parent}' in parents` : '') + (folder ? " and mimeType='application/vnd.google-apps.folder'" : '');
  const r = await (await gfetch(`${DAPI}?q=${encodeURIComponent(q)}&fields=files(id)&spaces=drive`)).json();
  return r.files && r.files[0];
}
async function gFolder(name, parent) {
  const f = await gFind(name, parent, true); if (f) return f.id;
  const body = { name, mimeType: 'application/vnd.google-apps.folder' }; if (parent) body.parents = [parent];
  return (await (await gfetch(DAPI + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json()).id;
}
async function gEnsure() {
  if (!GS.folder) { GS.folder = await gFolder('Мій простір'); gsSave(); }
  if (!GS.filesFolder) { GS.filesFolder = await gFolder('Файли', GS.folder); gsSave(); }
}
async function gUpload(blob, meta, id) {
  const fd = new FormData();
  fd.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
  fd.append('file', blob);
  return (await gfetch(`${UAPI}${id ? '/' + id : ''}?uploadType=multipart&fields=id`, { method: id ? 'PATCH' : 'POST', body: fd })).json();
}

/* ---------- Злиття: база (останній спільний стан) + цей пристрій + Диск ---------- */
const J = x => JSON.stringify(x);
const hasIds = a => Array.isArray(a) && a.every(x => x && typeof x === 'object' && x.id);
// Запис зникає лише тоді, коли його справді видалили (є позначка в gone).
// Якщо запису просто немає в одній з копій (стара копія, збій браузера) — він лишається.
function mergeArr(b, l, r, k = '', gone = {}) {
  const bm = new Map((hasIds(b) ? b : []).map(x => [x.id, x])), lm = new Map(l.map(x => [x.id, x])), rm = new Map(r.map(x => [x.id, x]));
  const out = [];
  for (const id of [...lm.keys(), ...[...rm.keys()].filter(id => !lm.has(id))]) {
    if (gone[k + ':' + id]) continue;
    const bi = bm.get(id), li = lm.get(id), ri = rm.get(id);
    if (li && ri) out.push(J(li) !== J(bi) ? li : ri);
    else out.push(li || ri);
  }
  return out;
}
function mergeObj(b, l, r) {
  const o = {};
  for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) { const v = J(l[k]) !== J(b[k]) ? l[k] : r[k]; if (v !== undefined) o[k] = v; }
  return o;
}
function merge3(B, L, R) {
  B = B || {}; const out = {};
  const gone = { ...(R.gone || {}), ...(L.gone || {}) };
  for (const k of new Set([...Object.keys(L), ...Object.keys(R)])) {
    const b = B[k], l = L[k], r = R[k];
    if (k === 'gone') out[k] = gone;
    else if (hasIds(l) && hasIds(r)) out[k] = mergeArr(b, l, r, k, gone);
    else if (k === 'settings' && l && r) out[k] = mergeObj(b || {}, l, r);
    else { const v = J(l) !== J(b) ? (l === undefined ? r : l) : (r === undefined ? l : r); if (v !== undefined) out[k] = v; }
  }
  return out;
}
const USER_COLLS = ['tasks', 'events', 'birthdays', 'subs', 'accounts', 'tx', 'ideas', 'diary', 'courses', 'wishlist', 'work', 'blog', 'wishes', 'shop', 'bonds', 'films', 'series', 'books', 'watch', 'channels', 'tries', 'myChans', 'vids', 'sales', 'withdrawals'];
const pristine = s => USER_COLLS.every(k => !(s[k] || []).length);

async function syncNow(interactive = false) {
  if (!GS.on && !interactive) return;
  if (GSTATE.busy) { GSTATE.again = true; return; }
  GSTATE.busy = true; setSync('sync');
  try {
    await gAuth(interactive); await gEnsure();
    const snap = J(S);
    let remote = null;
    // Щоразу шукаємо файл даних заново: якщо їх випадково стало кілька, беремо найсвіжіший і доливаємо в нього решту
    const dq = encodeURIComponent(`name='mydash-data.json' and trashed=false and '${GS.folder}' in parents`);
    const dfiles = (await (await gfetch(`${DAPI}?q=${dq}&fields=files(id,modifiedTime)&orderBy=modifiedTime desc&spaces=drive`, { cache: 'no-store' })).json()).files || [];
    GS.dataId = dfiles[0] ? dfiles[0].id : ''; gsSave();
    const extras = dfiles.slice(1).map(f => f.id);
    if (GS.dataId) remote = await (await gfetch(`${DAPI}/${GS.dataId}?alt=media`, { cache: 'no-store' })).json();
    for (const id of extras) { const x = await (await gfetch(`${DAPI}/${id}?alt=media`, { cache: 'no-store' })).json(); remote = merge3({}, remote, x); }
    let base = null; try { base = JSON.parse(localStorage.getItem(BASE_KEY) || 'null'); } catch (e) { }
    let merged;
    if (!remote) merged = JSON.parse(snap);
    else if (!base) {
      if (pristine(S) || confirm('На Google Диску вже є дані «Мій простір». Замінити ними те, що є на цьому пристрої?\n\n«Скасувати» — нічого не змінювати і не синхронізувати.')) merged = migrate(remote);
      else throw new Error('CANCEL');
    } else merged = migrate(merge3(base, JSON.parse(snap), remote));
    const uploaded = J(merged);
    if (!remote || extras.length || uploaded !== J(remote)) {
      const r = await gUpload(new Blob([uploaded], { type: 'application/json' }), GS.dataId ? {} : { name: 'mydash-data.json', parents: [GS.folder], mimeType: 'application/json' }, GS.dataId);
      GS.dataId = r.id;
    }
    for (const id of extras) await gfetch(`${DAPI}/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }).catch(() => { });
    // якщо за час синхронізації тут щось змінили — додаємо це зверху і дошлемо наступним кругом
    if (J(S) !== snap) { merged = migrate(merge3(JSON.parse(snap), S, merged)); GSTATE.again = true; }
    const txt = J(merged), changed = J(S) !== txt;
    S = merged; IDS = idSet(S);
    try { localStorage.setItem(KEY, txt); localStorage.setItem(BASE_KEY, uploaded); } catch (e) { }
    GS.last = Date.now(); gsSave();
    setSync('ok');
    if (changed && !$('#modal').open) { applyTheme(); render(); }
  } catch (e) {
    const m = e.message || '';
    setSync(m === 'AUTH' || m === 'AUTH_POPUP' ? 'auth' : m === 'CANCEL' ? 'idle' : 'err', m);
    if (interactive && m === 'AUTH_POPUP') toast('Вікно входу Google закрилось. Спробуй ще раз');
    if (interactive && /HTTP_|NET|Failed/.test(m)) toast('Не вдалося синхронізувати. Перевір інтернет');
  } finally {
    GSTATE.busy = false; setSync(GSTATE.st, GSTATE.err);
    if (GSTATE.again) { GSTATE.again = false; syncSoon(1500); }
  }
}
function syncSoon(ms = 4000) { if (!GS.on) return; clearTimeout(GSTATE.t); GSTATE.t = setTimeout(() => syncNow(false), ms); }
function setSync(st, err = '') { GSTATE.st = st; GSTATE.err = err; drawSyncChip(); if (V.view === 'settings' && !$('#modal').open) { const c = $('#syncCard'); if (c) c.outerHTML = syncCard(); } }
function drawSyncChip() {
  let el = $('#syncChip'); if (!el) { el = document.createElement('button'); el.id = 'syncChip'; el.className = 'sync-chip'; el.dataset.act = 'gsync'; document.body.append(el); }
  const map = { auth: ['ti-cloud-lock', 'Синхронізувати'], err: ['ti-cloud-x', 'Помилка синхронізації'], sync: ['ti-loader-2 spin', 'Синхронізую…'] };
  const v = GS.on && map[GSTATE.st];
  el.hidden = !v; if (v) { el.innerHTML = `<i class="ti ${v[0]}"></i><span>${v[1]}</span>`; el.classList.toggle('quiet', GSTATE.st === 'sync'); }
}
function syncCard() {
  const when = GS.last ? new Date(GS.last).toLocaleString('uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'ще не було';
  const body = !GS.on
    ? `<p class="muted" style="font-size:13.5px;margin-bottom:12px">Підключи свій Google Диск, щоб дані й файли були однакові на комп'ютері й телефоні. Дашборд бачитиме лише власну папку «Мій простір» на Диску, а не інші твої файли.</p><button class="btn primary" data-act="gsync"><i class="ti ti-brand-google-drive"></i>Підключити Google Диск</button>`
    : `<div class="kv"><span>Остання синхронізація</span><b>${when}</b></div>
       ${GSTATE.st === 'auth' ? '<p class="muted" style="font-size:13px;margin-top:6px">Google просить підтвердити вхід (так буває раз на годину). Натисни «Синхронізувати зараз».</p>' : ''}
       ${GSTATE.st === 'err' ? `<p style="font-size:13px;margin-top:6px;color:var(--danger)">Остання спроба не вдалася${GSTATE.err ? ` (${esc(GSTATE.err)})` : ''}. Перевір інтернет і спробуй ще раз.</p>` : ''}
       <div class="chips" style="margin-top:12px"><button class="btn sm primary" data-act="gsync" ${GSTATE.busy ? 'disabled' : ''}><i class="ti ti-refresh ${GSTATE.busy ? 'spin' : ''}"></i>Синхронізувати зараз</button>${GS.folder ? `<a class="btn sm" href="https://drive.google.com/drive/folders/${esc(GS.folder)}" target="_blank" rel="noopener"><i class="ti ti-folder"></i>Папка на Диску</a>` : ''}<button class="btn sm" data-act="gsync-off">Відключити</button></div>`;
  return `<div id="syncCard">${card('--s-learn', 'ti-cloud', 'Синхронізація з Google Диском', body)}</div>`;
}

/* ---------- Файли на Диску ---------- */
// Великі фото зменшуємо до 2000 px (JPEG 85%): на екрані так само, а місця в десятки разів менше
async function shrinkImage(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 400e3) return file;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.size < 1.5e6) return file;
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
    return b && b.size < file.size ? new File([b], (file.name || 'photo').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch (e) { return file; }
}
const DRIVE_URLS = new Map();
function driveURL(id) {
  if (DRIVE_URLS.has(id)) return DRIVE_URLS.get(id);
  const p = (async () => {
    const key = location.origin + '/__drive/' + id;
    let res = null, c = null;
    try { c = await caches.open('mydash-files'); res = await c.match(key); } catch (e) { }
    if (!res) { const r = await gfetch(`${DAPI}/${id}?alt=media`); if (c) { try { await c.put(key, r.clone()); } catch (e) { } } res = r; }
    return URL.createObjectURL(await res.blob());
  })();
  p.catch(() => DRIVE_URLS.delete(id));
  DRIVE_URLS.set(id, p); return p;
}
function hydrateDrive(root) {
  if (!root) return;
  root.querySelectorAll('[data-drive]:not([data-ok])').forEach(el => {
    el.dataset.ok = '1';
    driveURL(el.dataset.drive).then(u => { if (el.tagName === 'A') el.href = u; else el.src = u; const a = el.closest('a.wimg'); if (a) a.href = u; })
      .catch(() => { el.removeAttribute('data-ok'); el.classList.add('nofile'); });
  });
}

V.view = location.hash.slice(1) || 'home'; V._day = today();
// Розширення могло привітатися раніше, ніж завантажився дешборд, тож питаємо саме
extCall({ cmd: 'ping' }, 3000).then(r => { if (r.ok) { EXT.version = r.version; EXT.ok = true; render(); } });
applyTheme(); save(); render();
drawSyncChip();
if (GS.on) { loadGIS().catch(() => { }); if (tokenOk()) syncNow(false); else setSync('auth'); }
document.addEventListener('click', () => { if (GS.on && !tokenOk() && !GSTATE.busy && window.google) syncNow(true); }, true);
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !GS.on) return; if (tokenOk()) syncNow(false); else setSync('auth'); });
setInterval(() => { if (GS.on && tokenOk() && document.visibilityState === 'visible') syncNow(false); }, 5 * 60 * 1000);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
