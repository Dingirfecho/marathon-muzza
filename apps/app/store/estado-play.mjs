// Muestra cómo está la app en Google Play. No cambia nada.
import { sign } from 'node:crypto';

const { PLAY, APP_ID } = process.env;
const account = JSON.parse(PLAY.trim().startsWith('{') ? PLAY : Buffer.from(PLAY, 'base64').toString());
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const claim = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: account.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
const { access_token } = await (await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${claim}.${sign('sha256', Buffer.from(claim), account.private_key).toString('base64url')}` }),
})).json();
if (!access_token) throw new Error('Google no aceptó la cuenta de servicio (GOOGLE_PLAY_STORE).');

async function api(method, path, body, type = 'application/json') {
  const r = await fetch(`https://androidpublisher.googleapis.com${path}`, {
    method, headers: { authorization: `Bearer ${access_token}`, 'content-type': type },
    body: Buffer.isBuffer(body) ? body : body && JSON.stringify(body),
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path.split('/').slice(-2).join('/')}: ${r.status} ${out.error?.message || ''}`);
  return out;
}
const app = `/androidpublisher/v3/applications/${APP_ID}`;
const show = async (name, run) => { try { console.log(`${name}: ${await run()}`); } catch (e) { console.log(`${name}: no se pudo leer (${e.message})`); } };
const { id } = await api('POST', `${app}/edits`, {});
const edit = `${app}/edits/${id}`;
for (const track of ['internal', 'production']) {
  await show(`Pista ${track}`, async () => JSON.stringify((await api('GET', `${edit}/tracks/${track}`)).releases?.map(({ releaseNotes, ...r }) => r) || 'vacía'));
  await show(`Revisión ${track}`, async () => JSON.stringify(await api('GET', `${app}/tracks/${track}/releases`)));
}
await show('Países de producción', async () => { const c = await api('GET', `${edit}/countryAvailability/production`); return `${c.countries?.length || 0}${c.restOfWorld ? ' y el resto del mundo' : ''}${c.countries?.some((x) => x.countryCode === 'CN') ? ', con China' : ''}`; });
await show('Idiomas', async () => (await api('GET', `${edit}/listings`)).listings.map((l) => l.language).join(', '));
await api('DELETE', `${edit}`);
