// Fede, who receives people and tells why the map exists. Change GUIDE to change how he looks.
import { t } from './i18n.js';
import { el } from './dom.js';

export const GUIDE = { form: 'm', skin: 1, eyes: 0, hair: 'short', hairColor: 6, hairTone: '#77757a', beardTone: '#c2bfbc', browTone: '#352c2c', tousled: true, beard: 'short', robe: 'blazer', color: 9, trim: 0, pattern: 'plain', legs: 'fitted', low: 9, shoes: 'platform', shoe: 9, build: 1, tall: 2, holds: 'slice', mala: false };
export const MAIL = 'fedeandino@ai-q.fit';
// Where the sign-ups go: a flow in Fede's n8n that keeps name, mail and language in a table and a Google Sheet.
export const SIGNUP = 'https://fedeandino.app.n8n.cloud/webhook/maraton-muzza-inscripcion';
export const SITE = 'maratonmuzza.ai-q.fit';
export const PRIVACY = `https://${SITE}/apps/web/privacy.html`;
export const WHATSAPP = 'https://wa.me/5491128575753';
export function whatsapp() {
  const a = el('a', t.ui.whatsapp, 'whats');
  a.href = `${WHATSAPP}?text=${encodeURIComponent(t.ui.whatsHello)}`; a.target = '_blank'; a.rel = 'noopener';
  return a;
}
/** The link to the app; nothing inside the app itself. When Apple approves, its link goes here too. */
export function stores() {
  if (self.muzzaNative) return [];
  const a = el('a', t.ui.play, 'play');
  a.href = 'https://play.google.com/store/apps/details?id=fit.aiq.maratonmuzza'; a.target = '_blank'; a.rel = 'noopener';
  return [a];
}
