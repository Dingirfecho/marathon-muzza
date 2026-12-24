// The windows: planning the marathon, the list of pizzerias, language and credits.
import { LANGS, t } from './i18n.js';
import { $, button, el } from './dom.js';

const panel = $('panel');
function show(title, ...body) {
  $('p-title').textContent = title;
  $('p-body').replaceChildren(...body.filter(Boolean));
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
$('p-close').onclick = () => panel.close();
let pressed = null;
panel.addEventListener('pointerdown', (e) => { pressed = e.target; });
panel.addEventListener('click', (e) => { if (e.target === panel && pressed === panel) panel.close(); });

export const fill = (text, data) => text.replace(/\{(\w+)\}/g, (_, k) => data[k]);
const number = (n, digits) => new Intl.NumberFormat(t.code === 'es' ? 'es-AR' : t.code, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
/** 480 m, 1,5 km */
export const far = (m) => (m < 950 ? `${number(Math.max(0, Math.round(m / 10) * 10), 0)} m` : `${number(m / 1000, 1)} km`);
const time = (m) => { const min = Math.round(m / 5000 * 60 / 5) * 5, h = Math.floor(min / 60); return h ? `${h} h ${min % 60 ? `${min % 60} min` : ''}`.trim() : `${min} min`; };

export function where(p) {
  const bits = [p.address, fill(t.ui.since, { y: p.year })];
  if (p.emblem) bits.push(t.ui.emblem);
  return bits.join(' · ');
}
export const mapsLink = (p) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name.replace(/ \(.*/, '')}, ${p.address}, Buenos Aires`)}`;

export function showPlaces(game) {
  const row = (p) => {
    const b = button('', () => { panel.close(); game.jump(p); });
    b.append(el('b', p.name), el('span', `${p.off > 45 ? fill(t.ui.off, { d: far(p.off) }) : p.address}`), el('i', far(game.plan.start === 'bajo' ? p.bajo : p.chacarita)));
    if (game.eaten.has(p.id)) b.classList.add('eaten');
    const li = el('li'); li.append(b); return li;
  };
  const sorted = [...game.pizzerias].sort((a, b) => (game.plan.start === 'bajo' ? a.bajo - b.bajo : a.chacarita - b.chacarita));
  const list = (items) => { const u = el('ul', '', 'list shops'); u.append(...items.map(row)); return u; };
  show(t.ui.places, starts(game, () => showPlaces(game)), el('h3', t.ui.onAvenue), list(sorted.filter((p) => p.off <= 45)), el('h3', t.ui.nearby), list(sorted.filter((p) => p.off > 45)), el('p', fill(t.ui.eaten, { n: game.eaten.size, m: game.pizzerias.length }), 'note'));
}

function starts(game, redraw) {
  const f = el('fieldset', '', 'field'), c = el('div', '', 'chips');
  f.append(el('legend', t.ui.start), c);
  for (const id of ['bajo', 'chacarita']) {
    const l = el('label'), i = el('input'); i.type = 'radio'; i.name = 'start'; i.checked = game.plan.start === id;
    i.onchange = () => { game.setPlan({ start: id }); redraw(); $('p-body').querySelector('input:checked')?.focus(); };
    l.append(i, el('span', t.ui[id])); c.append(l);
  }
  return f;
}

export function showPlan(game) {
  const { plan } = game, body = el('div', '', 'plan'), side = el('div', '', 'result');
  const boxes = new Map(), pick = (ids) => { game.setPlan({ stops: ids }); for (const [id, i] of boxes) i.checked = plan.stops.includes(id); result(); };
  const sets = el('div', '', 'chips sets'), all = game.pizzerias;
  for (const [k, f] of [['all', () => true], ['classics', (p) => p.off <= 45], ['emblems', (p) => p.emblem], ['none', () => false]]) sets.append(button(t.ui[k], () => pick(all.filter(f).map((p) => p.id)), 'act'));
  const list = el('div', '', 'checks');
  for (const p of [...all].sort((a, b) => a.bajo - b.bajo)) {
    const l = el('label', '', 'check'), i = el('input'); i.type = 'checkbox'; i.checked = plan.stops.includes(p.id);
    i.onchange = () => { game.setPlan({ stops: i.checked ? [...plan.stops, p.id] : plan.stops.filter((q) => q !== p.id) }); result(); };
    boxes.set(p.id, i);
    const words = el('span', p.name);
    if (p.off > 45) words.append(el('small', `+${far(p.off)}`));
    l.append(i, words); list.append(l);
  }
  const whole = el('label', '', 'check'), w = el('input'); w.type = 'checkbox'; w.checked = plan.whole;
  w.onchange = () => { game.setPlan({ whole: w.checked }); result(); };
  whole.append(w, el('span', t.ui.whole));
  const left = el('div'), sum = button('', () => side.scrollIntoView({ behavior: 'smooth' }), 'sum'); // on a phone the total stays in sight
  left.append(starts(game, () => showPlan(game)), whole, el('h3', t.ui.stops), sets, list, sum);

  function result() {
    const r = game.route();
    sum.replaceChildren(el('span', t.ui.total), el('b', r.stops.length ? far(r.long) : '–'));
    if (!r.stops.length) { side.replaceChildren(el('p', t.ui.pick, 'note')); return; }
    const total = el('p', '', 'total'); total.append(el('span', t.ui.total), el('b', far(r.long)));
    const ol = el('ol', '', 'legs');
    const li = (name, m) => { const q = el('li'); q.append(el('span', name), el('i', far(m))); ol.append(q); };
    li(t.ui[plan.start], 0);
    r.stops.forEach((s) => li(s.p.name, s.at));
    if (plan.whole) li(t.ui[plan.start === 'bajo' ? 'chacarita' : 'bajo'], r.long);
    const row = el('div', '', 'row'), copy = button(t.ui.copy, async () => { try { await navigator.clipboard.writeText(game.link()); copy.textContent = t.ui.copied; } catch { prompt(t.ui.copy, game.link()); } }, 'act');
    row.append(button(t.ui.run, () => { panel.close(); game.run(); }, 'act main'), copy);
    const links = el('p', '', 'stages');
    game.stages(r).forEach((href, i) => { const a = el('a', fill(t.ui.stage, { n: i + 1 })); a.href = href; a.target = '_blank'; a.rel = 'noopener'; links.append(a, ' '); });
    side.replaceChildren(total, el('p', `${fill(t.ui.count, { n: r.stops.length })} · ${fill(t.ui.walk, { t: time(r.long) })}`, 'note'), row, el('h3', t.ui.order), ol, links);
  }
  result();
  body.append(left, side);
  show(t.ui.plan, body);
}

export function showMore(game) {
  const ul = el('ul', '', 'list');
  for (const [k, go] of [['language', () => showLanguages(game)], ['about', showAbout]]) { const li = el('li'); li.append(button(t.ui[k], go)); ul.append(li); }
  show(t.ui.more, ul);
}
function showLanguages(game) {
  const ul = el('ul', '', 'list');
  for (const l of LANGS) { const li = el('li'), b = button(l.label, async () => { await game.setLang(l.code); panel.close(); }); b.lang = l.code; if (l.code === t.code) b.setAttribute('aria-current', 'true'); li.append(b); ul.append(li); }
  show(t.ui.language, ul);
}
function showAbout() { show(t.ui.about, ...t.about.map((x) => el('p', x))); }
