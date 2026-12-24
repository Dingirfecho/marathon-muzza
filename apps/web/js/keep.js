// Taking a marathon away: a picture to share, a GPX track, and a copy of everything.
import { t } from './i18n.js';
import { store } from './dom.js';
import { portrait } from './studio.js';
import { cleanLook } from './creator.js';
import { far, fill, time } from './windows.js';
import { toWorld } from './near.js';

// A preview on claude.ai saves files through its own bridge; anywhere else the browser does it.
export const hosted = !!self.claude?.use;
const native = self.muzzaNative; // the phone app, which opens the share sheet
const bridge = hosted ? Promise.resolve(self.claude.use('downloads')).catch(() => null) : null;
export async function saveFile(filename, data) {
  if (native) { await native.saveFile(filename, data); return; }
  const downloads = await bridge;
  if (downloads) { await downloads.save({ filename, data }); return; }
  if (hosted) throw new Error('no downloads here');
  const a = document.createElement('a'), url = URL.createObjectURL(data);
  a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const place = (x, z) => { const { lat, lon } = toWorld(x, z); return `lat="${lat.toFixed(6)}" lon="${lon.toFixed(6)}"`; };
const xml = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export function gpx(game, name) {
  const r = game.route(), seen = game.trail().filter(([x, z], i, all) => !i || x !== all[i - 1][0] || z !== all[i - 1][1]);
  const text = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Maraton de la Muzza" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>${xml(name)}</name></metadata>\n${r.stops.map(({ p }) => `<wpt ${place(p.x, p.z)}><name>${xml(p.name)}</name><desc>${xml(p.address)}</desc></wpt>`).join('\n')}\n<trk><name>${xml(name)}</name><trkseg>\n${seen.map(([x, z]) => `<trkpt ${place(x, z)}/>`).join('\n')}\n</trkseg></trk>\n</gpx>\n`;
  return new Blob([text], { type: 'application/gpx+xml' });
}

export const backup = (game) => new Blob([JSON.stringify({ app: 'muzza', version: 1, plan: game.plan, saved: game.saved, eaten: [...game.eaten], look: game.look }, null, 1)], { type: 'application/json' });
/** Brings a copy back. Returns false if the file is not one of ours. */
export function restore(game, d) {
  if (d?.app !== 'muzza') return false;
  const known = (list) => [...new Set(Array.isArray(list) ? list.filter((id) => game.pizzerias.some((p) => p.id === id)) : [])];
  const plan = (p) => ({ name: typeof p?.name === 'string' ? p.name.slice(0, 40) : '', start: p?.start === 'chacarita' ? 'chacarita' : 'bajo', whole: p?.whole !== false, stops: known(p?.stops) });
  game.setSaved((Array.isArray(d.saved) ? d.saved : []).slice(0, 200).map((s) => ({ ...plan(s), long: Number.isFinite(s?.long) ? s.long : 0 })).filter((s) => s.name && s.stops.length));
  game.setEaten(known(d.eaten));
  game.dress(cleanLook(d.look));
  store.set('met', '1');
  game.setPlan(plan(d.plan));
  return true;
}

/** A picture with the map, the stops and the total. */
export async function poster(game, name) {
  const W = 1080, r = game.route(), two = r.stops.length > 10, rows = two ? Math.ceil(r.stops.length / 2) : r.stops.length, H = Math.max(1350, 900 + rows * 62), c = document.createElement('canvas'), g = c.getContext('2d'), u = t.ui;
  c.width = W; c.height = H;
  const font = (px, bold) => `${bold ? 700 : 400} ${px}px Alegreya, "Tiro Devanagari Hindi", Georgia, serif`;
  const text = (s, x, y, px, color, { bold = false, align = 'left', room = 0 } = {}) => { g.textAlign = align; g.fillStyle = color; g.font = font(px, bold); while (room && g.measureText(s).width > room && px > 16) g.font = font(--px, bold); g.fillText(s, x, y); return g.measureText(s).width; };
  await Promise.all([400, 700].map((w) => document.fonts.load(`${w} 40px Alegreya`, name + u.total + r.stops.map((s) => s.p.name).join('')))); await document.fonts.load('40px "Tiro Devanagari Hindi"', name + u.total);
  g.fillStyle = '#e6d6b3'; g.fillRect(0, 0, W, H); g.fillStyle = '#174f3f'; g.fillRect(0, 0, W, 250);
  text(name, 56, 118, 76, '#fff3d6', { bold: true, room: 740 });
  text([game.look.name, u.subtitle].filter(Boolean).join(' · '), 56, 182, 34, '#e9d9ae', { room: 740 });
  // the walker, looking out of the band
  const me = document.createElement('canvas'); me.width = 460; me.height = 600; portrait(me, game.look, true); g.drawImage(me, W - 262, 12, 230, 300);
  // the map: streets, the avenue and the walk, always with the river side on the right
  const trail = game.trail(), S = game.streets(), pts = [...trail, ...r.stops.map(({ p }) => [p.x, p.z])], xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const box = { x: 56, y: 320, w: W - 112, h: 330 }, k = Math.min((box.w - 70) / Math.max(20, x1 - x0), (box.h - 70) / Math.max(20, z1 - z0)), at = (x, z) => [box.x + box.w / 2 + (x - (x0 + x1) / 2) * k, box.y + box.h / 2 + (z - (z0 + z1) / 2) * k];
  g.fillStyle = '#f3e8cb'; g.fillRect(box.x, box.y, box.w, box.h);
  g.save(); g.beginPath(); g.rect(box.x, box.y, box.w, box.h); g.clip(); g.lineCap = g.lineJoin = 'round';
  const stroke = (line, w, color) => { g.beginPath(); line.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](...at(x, z))); g.lineWidth = w; g.strokeStyle = color; g.stroke(); };
  for (const e of S.edges) stroke(e.line, Math.max(1, e.half * k * 1.1), '#cdb98e');
  stroke(trail, 9, '#a3262a');
  r.stops.forEach(({ p }, i) => { const [x, y] = at(p.x, p.z); g.beginPath(); g.arc(x, y, 15, 0, 7); g.fillStyle = '#e9b73f'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#33241f'; g.stroke(); text(String(i + 1), x, y + 6.5, 19, '#33241f', { bold: true, align: 'center' }); });
  g.restore(); g.lineWidth = 3; g.strokeStyle = '#33241f'; g.strokeRect(box.x, box.y, box.w, box.h);
  const wide = text(far(r.long), 56, 750, 88, '#a3262a', { bold: true });
  text(fill(u.count, { n: r.stops.length }), 56 + wide + 34, 712, 34, '#33241f', { bold: true, room: W - 146 - wide });
  text(fill(u.walk, { t: time(r.long) }), 56 + wide + 34, 752, 30, '#6a5343', { room: W - 146 - wide });
  r.stops.forEach(({ p, at: m }, i) => {
    const x = two && i >= rows ? 556 : 56, y = 836 + (two ? i % rows : i) * 62, w = two ? 468 : 968;
    g.beginPath(); g.arc(x + 18, y - 10, 18, 0, 7); g.fillStyle = '#a3262a'; g.fill(); text(String(i + 1), x + 18, y - 3, 21, '#fff3d6', { bold: true, align: 'center' });
    text(p.name, x + 50, y, 33, '#33241f', { bold: true, room: w - 175 }); text(far(m), x + w, y, 28, '#6a5343', { align: 'right' });
  });
  g.fillStyle = '#174f3f'; g.fillRect(0, H - 74, W, 74); text(`${u.title} · ${t.guide.title}`, W / 2, H - 27, 30, '#fff3d6', { align: 'center', room: W - 100 });
  return new Promise((ok, no) => { c.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'); });
}
