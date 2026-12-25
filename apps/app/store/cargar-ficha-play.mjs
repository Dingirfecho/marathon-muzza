// Carga en Google Play los textos, el contacto y las imágenes de la ficha, y deja
// la última versión de Prueba interna como borrador en Producción. No envía nada a revisión.
// Lo corre el workflow "Cargar ficha de Google Play", con la cuenta de servicio del repositorio.
import { sign } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const { PLAY, APP_ID } = process.env;
const here = new URL('.', import.meta.url);
const texts = JSON.parse(readFileSync(new URL('textos.json', here)));
const account = JSON.parse(PLAY.trim().startsWith('{') ? PLAY : Buffer.from(PLAY, 'base64').toString());
const LOCALES = { 'es-419': 'es', 'en-US': 'en', 'pt-BR': 'pt', 'fr-FR': 'fr', 'el-GR': 'el', 'hi-IN': 'hi' };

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
const { id } = await api('POST', `${app}/edits`, {});
const edit = `${app}/edits/${id}`;

if (!process.env.SOLO_VERSION) for (const [language, l] of Object.entries(LOCALES)) {
  const t = texts[l];
  await api('PUT', `${edit}/listings/${language}`, { language, title: t.nombre, shortDescription: t.breve, fullDescription: t.descripcion });
  const shots = (device) => readdirSync(new URL('screenshots/', here)).filter((f) => f.startsWith(`${device}-${l === 'es' ? 'es' : 'en'}-`)).sort().map((f) => `screenshots/${f}`);
  const images = { icon: ['icono-512.png'], featureGraphic: ['grafico-destacado.jpg'], phoneScreenshots: shots('play'), sevenInchScreenshots: shots('ipad'), tenInchScreenshots: shots('ipad') };
  for (const [kind, files] of Object.entries(images)) {
    await api('DELETE', `${edit}/listings/${language}/${kind}`);
    for (const f of files) await api('POST', `/upload${edit}/listings/${language}/${kind}?uploadType=media`, readFileSync(new URL(f, here)), f.endsWith('png') ? 'image/png' : 'image/jpeg');
  }
  console.log(`Ficha: ${language}`);
}
const { tracks = [] } = await api('GET', `${edit}/tracks`);
for (const t of tracks) console.log(`Pista ${t.track}: ${(t.releases || []).map((r) => `${(r.versionCodes || []).join('+')} ${r.status}`).join(', ') || 'vacía'}`);
const releases = (name) => tracks.find((t) => t.track === name)?.releases || [];
const code = Math.max(0, ...releases('internal').flatMap((r) => r.versionCodes || []).map(Number));
if (code && !releases('production').length) {
  const releaseNotes = [['es-419', 'Primera versión: caminá Corrientes, conocé 19 pizzerías y armá tu maratón.'], ['en-US', 'First version: walk Corrientes Avenue, get to know 19 pizzerias and plan your marathon.']].map(([language, text]) => ({ language, text }));
  await api('PUT', `${edit}/tracks/production`, { track: 'production', releases: [{ name: `1.0.0 (${code})`, versionCodes: [String(code)], status: 'draft', releaseNotes }] });
  console.log(`Producción: ${code} en borrador`);
}
await api('PUT', `${edit}/details`, { defaultLanguage: 'es-419', contactEmail: 'fedeandino@ai-q.fit', contactWebsite: 'https://maratonmuzza.ai-q.fit' });
await api('POST', `${edit}:commit`);
console.log('Guardada.');
