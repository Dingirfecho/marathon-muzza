// Small helpers shared by the windows and the map.
export const $ = (id) => document.getElementById(id);
export const store = {
  get(k) { try { return localStorage.getItem(`muzza.${k}`); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`muzza.${k}`, v); } catch { /* private mode */ } },
};
export const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
export const button = (text, go, cls) => { const b = el('button', text, cls); b.type = 'button'; b.onclick = go; return b; };

const ICONS = {
  left: '<path d="M8 5a7 7 0 1 1-2.5 9"/><path d="M8.5 1.5V8.5H2" />', right: '<path d="M16 5a7 7 0 1 0 2.5 9"/><path d="M15.5 1.5V8.5H22"/>',
  in: '<path d="M12 5v14M5 12h14"/>', out: '<path d="M5 12h14"/>', tilt: '<path d="M3 9l9-5 9 5-9 5zM3 14l9 5 9-5"/>',
  night: '<path d="M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z" fill="currentColor"/>',
  day: '<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700"/>',
  soundOff: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  soundOn: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>', prev: '<path d="M14.5 5 8 12l6.5 7"/>', next: '<path d="M9.5 5 16 12l-6.5 7"/>',
  me: '<path d="M12 21s-6.500-6.300-6.500-11a6.500 6.500 0 0 1 13 0c0 4.700-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.300" fill="currentColor"/>',
  near: '<circle cx="12" cy="12" r="6.500"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c0-4.500 3.300-7 7.500-7s7.500 2.500 7.500 7"/>',
  chat: '<path d="M3.500 20.500l1.300-4.200A8.800 8.800 0 1 1 8 19.400z"/><path d="M9 7.800c-.9.9-.8 2.500 1 4.700s3.700 3 4.900 2.300l.6-1.300-2-1.200-1 .8c-.9-.4-1.700-1.300-2-2.100l.7-1-.9-2.200z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', skip: '<path d="M5 5v14l9-7zM18 5v14" fill="currentColor"/>',
};
export const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
