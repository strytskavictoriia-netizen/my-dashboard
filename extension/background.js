// Мій простір: оновлення даних.
// Читає сторінки твоїх акаунтів так само, як ти їх відкриваєш у Chrome (з твоїм входом).
// Нічого не натискає, не змінює і нікуди, крім твого дешборду, не відправляє.

const JSON_H = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };

async function getJSON(url, headers = JSON_H) {
  const r = await fetch(url, { credentials: 'include', headers });
  if (r.status === 401 || r.status === 403) throw new Error('LOGIN');
  const t = await r.text();
  try { return JSON.parse(t); } catch (e) { throw new Error(/<html/i.test(t) ? 'LOGIN' : 'BAD_DATA'); }
}
async function getText(url) {
  const r = await fetch(url, { credentials: 'include' });
  if (r.status === 401 || r.status === 403) throw new Error('LOGIN');
  if (!r.ok) throw new Error('HTTP_' + r.status);
  return { text: await r.text(), url: r.url };
}
const strip = h => h.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, '\n').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"')
  .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n');
// «1,108» → 1108, «1,44» → 1.44, «US$5.75» → 5.75
const numOf = s => {
  if (s == null || s === '') return null;
  const n = Number(String(s).replace(/[^\d.,-]/g, '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return isNaN(n) ? null : n;
};
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function parseDate(s) {
  s = String(s || '').trim();
  let m = s.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{2,4})/);
  if (m && MON[m[2].toLowerCase()]) { let y = Number(m[3]); if (y < 100) y += 2000; return `${y}-${String(MON[m[2].toLowerCase()]).padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
  const d = new Date(s); return isNaN(d) ? '' : d.toISOString().slice(0, 10);
}
const allTables = html => [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map(m => tableRows(m[0]));
function tableRows(html) {
  const tb = html.match(/<table[\s\S]*?<\/table>/i); if (!tb) return [];
  return [...tb[0].matchAll(/<tr[\s\S]*?<\/tr>/gi)].map(m => {
    const cells = [...m[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c => c[1]);
    return { cells: cells.map(c => strip(c).replace(/\n/g, ' ').trim()), links: cells.map(c => (c.match(/href="([^"]+)"/) || [])[1] || '') };
  });
}

/* ---------- Стоки ---------- */
async function adobe() {
  const b = 'https://contributor.stock.adobe.com/ru', pv = () => '?pv=' + Date.now();
  const p = await getJSON(b + '/portfolio' + pv());
  if (!p.contentMeta) throw new Error('LOGIN');
  const [rev, rej, nw, tot] = await Promise.all([
    getJSON(b + '/uploads/review' + pv()), getJSON(b + '/uploads/rejected' + pv()),
    getJSON(b + '/uploads' + pv()).catch(() => null), getJSON(b + '/user/statistics/overview?time_range=total').catch(() => null),
  ]);
  const accepted = p.contentMeta.contentTotal || 0, pending = rev.contentMeta?.contentTotal || 0, rejected = rej.contentMeta?.contentTotal || 0;
  return {
    currency: 'USD', balance: p.sales?.earnings?.available?.amount ?? null,
    earned: tot?.sales?.earnings?.total?.amount ?? null, salesCount: tot?.sales?.downloads?.total?.number ?? null,
    stats: { accepted, pending, rejected, uploaded: accepted + pending + rejected, notSent: nw?.contentMeta?.contentTotal ?? null },
  };
}
async function dreamstime(link) {
  const { text } = await getText('https://ru.dreamstime.com/account');
  const t = strip(text), f = re => { const m = t.match(re); return m ? numOf(m[1]) : null; };
  const stats = {
    notSent: f(/Незавершенн\S* файл\S*\s*\n\s*([\d,]+)/i), pending: f(/Ожидающ\S* файл\S*\s*\n\s*([\d,]+)/i),
    rejected: f(/Отклоненн\S* файл\S*\s*\n\s*([\d,]+)/i), accepted: f(/Файлы в Интернете\s*\n\s*([\d,]+)/i),
  };
  if (stats.accepted == null) throw new Error('LOGIN');
  stats.uploaded = (stats.accepted || 0) + (stats.pending || 0) + (stats.rejected || 0);
  const res = { currency: 'USD', stats, balance: f(/Текущий доход\s*\n\s*\$?\s*([\d.,]+)/i) };
  if (link && /_info/.test(link)) {
    try { const pt = strip((await getText(link)).text); const m = pt.match(/Всего продаж:\s*\n?\s*([\d,]+)/i); if (m) res.salesCount = numOf(m[1]); } catch (e) { }
  }
  return res;
}
async function shutterstock() {
  const { text } = await getText('https://submit.shutterstock.com/ru/portfolio/published/photo?sortOrder=newest');
  const m = text.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('LOGIN');
  const sc = JSON.parse(m[1])?.props?.pageProps?.summaryCount;
  if (!sc) throw new Error('LOGIN');
  const sum = k => Object.values(sc.summary || {}).reduce((a, x) => a + (x?.[k] || 0), 0);
  const h = await getJSON('https://submit.shutterstock.com/api/next/v2/earnings/header', { Accept: 'application/json' }).catch(() => null);
  const accepted = sum('marketplace'), pending = sum('pending'), rejected = sum('rejected');
  return { currency: 'USD', balance: h ? numOf(h.unpaid?.total) : null, stats: { accepted, pending, rejected, notSent: sum('notSubmitted'), uploaded: accepted + pending + rejected } };
}
async function magnific() {
  const g = p => getJSON('https://contributor.magnific.com/xhr' + p);
  const [pub, rej, rev, ps, rank, vpub, vrej] = await Promise.all([
    g('/resource/published/total'), g('/item/total-items-rejected'), g('/item/total-items-revision'), g('/item/total-items-pending-send'),
    g('/get-user-ranking-stats').catch(() => null), g('/video/totals-published').catch(() => null), g('/video/totals-rejected').catch(() => null),
  ]);
  if (!pub?.success) throw new Error('LOGIN');
  const vr = Array.isArray(vrej?.data) ? (vrej.data.find(x => x.categoryName === 'all')?.total || 0) : 0;
  const accepted = (pub.data?.total || 0) + (vpub?.data?.total || 0), rejected = (rej.data?.total || 0) + vr, pending = rev.data?.total || 0;
  let balance = null;
  try {
    const np = await getJSON('https://taxcenter.magnific.com/api/invoices/notPaid', { Accept: 'application/json' });
    if (Array.isArray(np.data)) balance = np.data.reduce((a, x) => a + (numOf(x.amount ?? x.total ?? x.netAmount ?? x.import ?? 0) || 0), 0);
  } catch (e) { }
  return { currency: 'EUR', balance, salesCount: rank?.data?.stats?.downloads ?? null, stats: { accepted, rejected, pending, notSent: ps.data?.total || 0, uploaded: accepted + rejected + pending } };
}
async function redbubble() {
  const { text, url } = await getText('https://www.redbubble.com/account/sales/by_sale');
  if (/login|signin|\/auth/i.test(url)) throw new Error('LOGIN');
  const rows = tableRows(text);
  if (!rows.length || !/Order Date/i.test(rows[0].cells.join(' '))) throw new Error('LOGIN');
  const abs = h => !h ? '' : h.startsWith('http') ? h : 'https://www.redbubble.com' + h;
  const sales = rows.slice(1).filter(r => r.cells.length >= 12 && r.cells[0]).map(r => ({
    date: parseDate(r.cells[0]), item: `${r.cells[2]} — ${r.cells[4]}`, link: abs(r.links[2]), order: r.cells[3],
    status: r.cells[8], qty: Number(r.cells[9]) || 1, amount: numOf(r.cells[11]), currency: 'USD',
  }));
  let withdrawals = [];
  try {
    const ph = await getText('https://www.redbubble.com/account/payment_history');
    withdrawals = tableRows(ph.text).slice(1).filter(r => r.cells.length >= 3 && r.cells[0]).map(r => ({ date: parseDate(r.cells[0]), note: r.cells[1], amount: numOf(r.cells[2]), currency: /€/.test(r.cells[2]) ? 'EUR' : 'USD' }));
  } catch (e) { }
  // Місячні збори Redbubble: сторінка Earnings details, окремо за кожен місяць
  const r2 = x => Math.round(x * 100) / 100;
  const unpaidOrders = new Set(sales.filter(s => /to be paid|unpaid/i.test(s.status)).map(s => s.order));
  const months = [];
  try {
    const first = (await getText('https://www.redbubble.com/account/earnings_details')).text;
    const sel = (first.match(/<select[^>]*name="feerun_id"[\s\S]*?<\/select>/i) || [''])[0];
    const runs = [...sel.matchAll(/<option[^>]*value="(\d+)"[^>]*>\s*([^<]+?)\s*</gi)].map(m => {
      const [y, mon] = m[2].split('-'); return { id: m[1], month: `${y}-${String(MON[(mon || '').toLowerCase().slice(0, 3)] || 0).padStart(2, '0')}` };
    });
    // Проходимо всі місяці (по 5 одночасно), щоб порахувати заробіток за весь час
    const readRun = async run => {
      const html = run === runs[0] ? first : (await getText(`https://www.redbubble.com/account/earnings_details?feerun_id=${run.id}`)).text;
      const tables = allTables(html); if (!tables.length) return null;
      const orders = tables[0].slice(1).map(r => r.cells[3]).filter(Boolean);
      const sum = {}; tables[tables.length - 1].forEach(r => { if (r.cells.length >= 2) sum[r.cells[0].toLowerCase()] = numOf(r.cells[r.cells.length - 1]); });
      const net = sum['earnings after fees']; if (net == null) return null;
      return { month: run.month, gross: sum['total artist margin'] ?? null, platformFee: sum['platform fee'] ?? 0, excessFee: sum['excess markup fees'] ?? 0, fees: sum['total fees**'] ?? sum['total fees'] ?? 0, net, unpaid: orders.some(o => unpaidOrders.has(o)) };
    };
    for (let i = 0; i < runs.length; i += 5) {
      const part = await Promise.all(runs.slice(i, i + 5).map(r => readRun(r).catch(() => null)));
      part.forEach(m => m && months.push(m));
    }
  } catch (e) { }
  const grossUnpaid = r2(sales.filter(s => unpaidOrders.has(s.order)).reduce((a, s) => a + (s.amount || 0), 0));
  if (!months.length) return { currency: 'USD', balance: grossUnpaid, sales, withdrawals };
  return {
    currency: 'USD', sales, withdrawals, months, grossUnpaid,
    balance: r2(months.filter(m => m.unpaid).reduce((a, m) => a + m.net, 0)),
    earned: r2(months.reduce((a, m) => a + m.net, 0)),
  };
}
const SOURCES = { adobe, dreamstime, shutterstock, magnific, redbubble };

/* ---------- Кінотеатри ---------- */
const LUMIERE_ID = 'c4977310-6023-4cf9-94e8-ed4a873251d8';
async function lumiere(c, today) {
  const api = 'https://api.movieland.com.ua/api/v1';
  const f = encodeURIComponent(JSON.stringify({ isDraft: false, premiereDateFrom: today, cinemaId: LUMIERE_ID }));
  const soon = await fetch(`${api}/movies?filters=${f}&limit=100`).then(r => r.json());
  const now = await fetch(`${api}/management/cinema/${LUMIERE_ID}/schedule?dateFrom=${today}`).then(r => r.json()).catch(() => ({}));
  const map = (m, link) => ({ title: m.title, orig: m.originalTitle || '', date: String(m.premiereDate || '').slice(0, 10), cinema: c.name, link });
  return [...(soon.data || []).map(m => map(m, 'https://kinolumiere.com/coming-soon')), ...(now.movies || []).map(m => map(m, 'https://kinolumiere.com/schedule'))];
}
async function movieland(c) {
  const a = await fetch('https://movielandif-8547f21c1200.herokuapp.com/movies').then(r => r.json());
  return (Array.isArray(a) ? a : []).map(m => ({ title: m.name, orig: m.nameOriginal || '', date: m.releaseDate || '', cinema: c.name, link: 'https://www.movieland.com.ua/' }));
}
async function cinemas(list, today) {
  const items = [], errors = [];
  for (const c of list || []) {
    try {
      const host = new URL(c.url).host.replace(/^www\./, '');
      if (host === 'kinolumiere.com') items.push(...await lumiere(c, today));
      else if (host === 'movieland.com.ua') items.push(...await movieland(c));
      else errors.push(`${c.name}: цей сайт поки не підтримується`);
    } catch (e) { errors.push(`${c.name}: не вдалося прочитати афішу`); }
  }
  return { items, errors };
}

/* ---------- Обробка команд від дешборду ---------- */
chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (sender.id !== chrome.runtime.id) return false;
  (async () => {
    if (msg.cmd === 'ping') return { ok: true, version: chrome.runtime.getManifest().version };
    if (msg.cmd === 'platform') {
      const fn = SOURCES[msg.src]; if (!fn) return { ok: false, error: 'UNSUPPORTED' };
      try { return { ok: true, data: await fn(msg.link) }; } catch (e) { return { ok: false, error: e.message || 'ERROR' }; }
    }
    if (msg.cmd === 'cinemas') return { ok: true, data: await cinemas(msg.cinemas, msg.today) };
    return { ok: false, error: 'UNKNOWN' };
  })().then(send, e => send({ ok: false, error: String(e && e.message || e) }));
  return true;
});
