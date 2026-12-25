// Muestra cómo está la app en App Store Connect. No cambia nada.
import { createPrivateKey, sign } from 'node:crypto';

const { P8, KEY_ID, ISSUER_ID, APP_ID } = process.env;
const pem = P8.includes('BEGIN PRIVATE KEY') ? P8 : Buffer.from(P8, 'base64').toString();
const key = createPrivateKey(pem.trim());
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'ES256', kid: KEY_ID.trim(), typ: 'JWT' })}.${b64({ iss: ISSUER_ID.trim(), iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
  return `${body}.${sign('sha256', Buffer.from(body), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function api(method, path, data, included) {
  const r = await fetch(`https://api.appstoreconnect.apple.com${path}`, {
    method,
    headers: { authorization: `Bearer ${token()}`, 'content-type': 'application/json' },
    body: data && JSON.stringify({ data, included }),
  });
  const out = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path.split('?')[0]}: ${r.status} ${[...(out.errors || []), ...(out.errors || []).flatMap((e) => Object.values(e.meta?.associatedErrors || {}).flat())].map((e) => `${e.code}: ${e.detail}`).join(' | ')}`);
  return out.data;
}
const link = (type, id) => ({ data: { type, id } });

const [app] = await api('GET', `/v1/apps?filter[bundleId]=${APP_ID}`);
if (!app) throw new Error(`No hay ninguna app con el identificador ${APP_ID} en App Store Connect.`);
console.log(`App: ${app.attributes.name}`);

const [current] = await api('GET', `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=1`);
if (!current) throw new Error('La app no tiene ninguna versión de iOS.');
console.log(`Versión ${current.attributes.versionString}: ${current.attributes.appStoreState}`);
for (const r of await api('GET', `/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS`)) {
  const items = await api('GET', `/v1/reviewSubmissions/${r.id}/items`);
  console.log(`Envío ${r.attributes.submittedDate}: ${r.attributes.state} (${items.map((i) => i.attributes.state).join(', ')})`);
}
