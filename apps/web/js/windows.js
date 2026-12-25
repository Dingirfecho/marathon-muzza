// The windows: planning the marathon, the list of pizzerias, language and credits.
import { LANGS, t } from './i18n.js';
import { $, button, el, store } from './dom.js';
import { showCreator } from './creator.js';
import { GUIDE, MAIL, PRIVACY, SIGNUP, SITE, stores, whatsapp } from './guide.js';
import { locationButton, placeOf } from './near.js';
import { portrait } from './studio.js';
import { backup, gpx, hosted, poster, restore, saveFile } from './keep.js';
import * as audio from './audio.js';

const panel = $('panel'), native = self.muzzaNative;
const policy = () => { const p = el('p', '', 'note'), a = el('a', t.ui.privacy); Object.assign(a, { href: `${PRIVACY}?${t.code}`, target: '_blank', rel: 'noopener' }); p.append(a); return p; };
let onClose = null;
panel.addEventListener('close', () => { const f = onClose; onClose = null; f?.(); });
export const whenClosed = (f) => { onClose = f; };
export const close = () => panel.close();
export function show(title, ...body) {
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
const number = (n, digits, unit) => new Intl.NumberFormat(t.code === 'es' ? 'es-AR' : t.code, { style: 'unit', unit, unitDisplay: 'short', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
/** 480 m, 1,5 km, with the units of the language */
export const far = (m) => (m < 950 ? number(Math.max(0, Math.round(m / 10) * 10), 0, 'meter') : number(m / 1000, 1, 'kilometer'));
export const kilometres = (n) => number(n, 0, 'kilometer');
export const time = (m) => { const min = Math.round(m / 5000 * 60 / 5) * 5, h = Math.floor(min / 60); return [h && number(h, 0, 'hour'), (min % 60 || !h) && number(min % 60, 0, 'minute')].filter(Boolean).join(' '); };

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
    const row = el('div', '', 'row'), copy = button(native ? t.ui.share : t.ui.copy, async () => { if (native) { native.shareLink(t.ui.title, game.link()).catch(() => prompt(t.ui.copy, game.link())); return; } try { await navigator.clipboard.writeText(game.link()); copy.textContent = t.ui.copied; } catch { prompt(t.ui.copy, game.link()); } }, 'act');
    row.append(button(t.ui.run, () => { panel.close(); game.run(); }, 'act main'));
    if (!hosted) row.append(copy); // inside a preview the address of the page is not one that can be shared
    const links = el('p', '', 'stages');
    game.stages(r).forEach((href, i) => { const a = el('a', fill(t.ui.stage, { n: i + 1 })); a.href = href; a.target = '_blank'; a.rel = 'noopener'; links.append(a, ' '); });
    side.replaceChildren(total, el('p', `${fill(t.ui.count, { n: r.stops.length })} · ${fill(t.ui.walk, { t: time(r.long) })}`, 'note'), row, el('h3', t.ui.order), ol, links);
  }
  result();
  body.append(left, side);
  show(t.ui.plan, body, keeping(game));
}

/** Saved marathons, and files to take away. */
function keeping(game) {
  const u = t.ui, box = el('section', '', 'keep'), name = el('input'), label = el('label', u.planName, 'name'), said = el('p', '', 'note'), list = el('ul', '', 'list saved');
  Object.assign(name, { type: 'text', id: 'plan-name', maxLength: 40, autocomplete: 'off', placeholder: u.myPlan, value: game.plan.name || '' });
  label.htmlFor = name.id; said.setAttribute('role', 'status');
  name.oninput = () => game.nameIt(name.value.trim());
  const title = () => name.value.trim() || u.myPlan, file = (ext) => `${title().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'muzza'}.${ext}`;
  const offer = (text, ext, make, needsStops) => button(text, async () => {
    said.textContent = '';
    if (needsStops && !game.route().stops.length) { said.textContent = u.pick; return; }
    try { await saveFile(file(ext), await make()); } catch (e) { if (e?.code !== 'declined' && e?.name !== 'AbortError') said.textContent = u.failed; }
  }, 'act');
  const fill_ = () => list.replaceChildren(...game.saved.map((s) => {
    const li = el('li'), open = button('', () => { game.setPlan({ name: s.name, start: s.start, whole: s.whole, stops: [...s.stops] }); showPlan(game); }), del = button(u.del, () => { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = u.sure; return; } game.setSaved(game.saved.filter((o) => o !== s)); fill_(); }, 'del');
    open.append(el('b', s.name), el('span', `${far(s.long)} · ${fill(u.count, { n: s.stops.length })}`)); open.setAttribute('aria-label', `${u.load}: ${s.name}`);
    li.append(open, del); return li;
  }));
  const save = button(u.save, () => {
    const r = game.route();
    if (!r.stops.length) { said.textContent = u.pick; return; }
    const { start, whole, stops } = game.plan;
    game.setSaved([{ name: title(), start, whole, stops: [...stops], long: r.long }, ...game.saved.filter((s) => s.name !== title())]);
    said.textContent = u.savedOk; fill_();
  }, 'act main');
  const pick = el('input'); Object.assign(pick, { type: 'file', accept: '.json,application/json', hidden: true });
  pick.onchange = async () => { const f = pick.files[0]; pick.value = ''; if (!f) return; let ok = false; try { ok = restore(game, JSON.parse(await f.text())); } catch { /* not one of ours */ } if (ok) showPlan(game); $('p-body').querySelector('.keep [role=status]').textContent = ok ? u.restored : u.badFile; };
  const row = el('div', '', 'row'), files = el('div', '', 'row');
  row.append(name, save);
  files.append(offer(u.image, 'png', () => poster(game, title()), true), ...(hosted ? [] : [offer(u.gpx, 'gpx', () => gpx(game, title()), true)]), offer(u.backup, 'json', () => backup(game)), button(u.restore, () => pick.click(), 'act'), pick);
  fill_();
  box.append(el('h3', u.keep), label, row, list, files, said, el('p', u.keepNote, 'note'));
  return box;
}

/** Fede says hello and tells why this map exists. */
export function showWelcome(game) {
  const g = t.guide, box = el('div', '', 'hello'), c = el('canvas'), words = el('div'), row = el('div', '', 'row'), langs = el('div', '', 'chips langs');
  c.width = 380; c.height = 500; c.setAttribute('aria-hidden', 'true');
  for (const l of LANGS) { const b = button(l.label, async () => { await game.setLang(l.code); showWelcome(game); }, 'act'); b.lang = l.code; b.setAttribute('aria-pressed', String(l.code === t.code)); langs.append(b); }
  row.append(button(g.start, close, 'act main'), button(g.make, () => showCreator(game), 'act'), button(t.near.button, () => showNear(game), 'act'), button(t.join.title, () => showJoin(game), 'act'), whatsapp(), ...stores());
  words.append(el('p', g.hello, 'big'), el('p', g.why), el('p', g.how), row);
  box.append(c, words);
  store.set('met', '1');
  show(g.title, langs, box);
  portrait(c, GUIDE, true);
}

/** The list for the next marathon: name and mail go to Fede's list without leaving the map. */
export function showJoin(game) {
  const j = t.join, form = el('form', '', 'join'), said = el('p'), field = (id, label, more) => { const l = el('label', label, 'name'), i = el('input'); Object.assign(i, { id, required: true, ...more }); l.htmlFor = id; form.append(l, i); return i; };
  form.noValidate = true; said.setAttribute('role', 'status');
  const name = field('join-name', j.name, { type: 'text', maxLength: 80, autocomplete: 'name', value: game.look.name || '' }), mail = field('join-mail', j.mail, { type: 'email', maxLength: 120, autocomplete: 'email', inputMode: 'email' });
  const trap = el('input'); Object.assign(trap, { type: 'text', tabIndex: -1, autocomplete: 'off', hidden: true }); // only robots fill this in
  const send = el('button', j.send, 'act main'); send.type = 'submit';
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (send.disabled) return;
    const n = name.value.trim(), m = mail.value.trim(), wrong = !/[\p{L}\p{N}]/u.test(n) ? name : !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(m) || !mail.checkValidity() ? mail : null;
    for (const i of [name, mail]) i.setAttribute('aria-invalid', String(i === wrong));
    if (wrong) { said.textContent = j.missing; wrong.focus(); return; }
    if (hosted) { said.textContent = fill(t.preview, { a: SITE }); return; }
    send.disabled = true; said.textContent = j.sending;
    let ok = false;
    try { const r = await fetch(SIGNUP, { method: 'POST', body: new URLSearchParams({ nombre: n, mail: m, idioma: t.code, web: trap.value }), signal: AbortSignal.timeout(20000) }); ok = r.ok && (await r.json()).ok === true; } catch { /* told below */ }
    send.disabled = false;
    if (!ok) { said.textContent = j.failed; return; }
    form.replaceChildren(said); said.className = 'big'; said.textContent = '';
    requestAnimationFrame(() => { said.textContent = fill(j.done, { n }); });
    form.append(button(t.ui.close, close, 'act main'));
  };
  form.append(trap, send, said, el('p', fill(j.privacy, { a: MAIL }), 'note'), policy());
  show(j.title, el('p', j.intro), form);
}

/** The pizzerias within a walk of 1 km of the person. */
export async function showNear(game, fresh = false) {
  const n = t.near, box = el('div', '', 'near'), said = el('p', n.looking);
  said.setAttribute('role', 'status'); box.append(said);
  show(n.title, box);
  const google = el('a', n.google, 'act'); Object.assign(google, { href: 'https://www.google.com/maps/search/?api=1&query=pizzer%C3%ADa', target: '_blank', rel: 'noopener' });
  const row = el('div', '', 'row'), again = button(n.again, () => showNear(game, true), 'act');
  let found, known;
  try {
    const own = (fresh || !game.located()) && await locationButton();
    if (own) {
      said.textContent = n.tap; box.append(own.element);
      known = placeOf(await own.position); // stays waiting until the person presses it
      own.element.remove(); said.textContent = n.looking;
    }
    if (!box.isConnected) return;
    found = await game.near(fresh, known);
  } catch (e) {
    if (!box.isConnected) return;
    box.replaceChildren(said);
    said.textContent = hosted ? fill(t.preview, { a: SITE }) : n[e.message] || n.failed;
    row.append(again, google); box.append(row, el('p', n.privacy, 'note'));
    return;
  }
  if (!box.isConnected) return; // closed, or another window took its place
  const { here, list, closest } = found, ul = el('ul', '', 'list shops');
  said.textContent = list.length > 1 ? fill(n.found, { n: list.length }) : list.length ? n.one : n.none;
  for (const { p, d } of list.length ? list : [closest]) { const li = el('li'), b = button('', () => { panel.close(); game.jump(p); }); b.append(el('b', p.name), el('span', p.address), el('i', far(d))); li.append(b); ul.append(li); }
  if (here.away <= 1000) row.append(button(n.show, () => { panel.close(); game.showArea(); }, 'act main'));
  if (list.length) row.append(button(n.plan, () => { game.setPlan({ stops: list.map(({ p }) => p.id), whole: false }); showPlan(game); }, 'act'));
  row.append(again, google);
  box.append(ul, row, el('p', `${fill(n.margin, { d: far(Math.max(10, here.margin)) })} ${n.privacy}`, 'note'));
}

function showMusic(game) {
  const c = el('div', '', 'chips');
  for (const k of [...audio.TUNES, 'silence']) {
    const l = el('label'), i = el('input'); i.type = 'radio'; i.name = 'tune'; i.checked = audio.muted() ? k === 'silence' : k === audio.tune();
    i.onchange = () => { if (k === 'silence') audio.mute(true); else audio.play(k); game.write(); };
    l.append(i, el('span', t.tunes[k] || t.ui.silence)); c.append(l);
  }
  show(t.ui.music, c);
}

export function showMore(game) {
  const ul = el('ul', '', 'list');
  for (const [k, go] of [['join', () => showJoin(game)], ['near', () => showNear(game)], ['again', () => showWelcome(game)], ['character', () => showCreator(game)], ['music', () => showMusic(game)], ['language', () => showLanguages(game)], ['about', showAbout]]) { const li = el('li'); li.append(button(k === 'join' || k === 'near' ? t[k].title : t.ui[k] || t.guide[k], go)); ul.append(li); }
  const out = el('div', '', 'row');
  out.append(whatsapp(), ...stores());
  show(t.ui.more, ul, out);
}
export function showLanguages(game) {
  const ul = el('ul', '', 'list');
  for (const l of LANGS) { const li = el('li'), b = button(l.label, async () => { await game.setLang(l.code); panel.close(); }); b.lang = l.code; if (l.code === t.code) b.setAttribute('aria-current', 'true'); li.append(b); ul.append(li); }
  show(t.ui.language, ul);
}
function showAbout() {
  const dl = el('dl', '', 'words');
  for (const [w, x] of t.words) dl.append(el('dt', w), el('dd', x));
  show(t.ui.about, ...t.about.map((x) => el('p', x)), el('h3', t.ui.words), dl, policy());
}
