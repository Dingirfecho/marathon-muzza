// Carga las declaraciones de App Store Connect y envía la versión a revisión. Se publica sola al aprobarse.
// Solo con el sí de Fede: lo corre a mano el workflow "Enviar a revisión de Apple".
// La privacidad de la app no se puede cargar por aquí: se publica en la web de App Store Connect.
import { createDecipheriv, createHash, createPrivateKey, createPublicKey, diffieHellman, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const notes = readFileSync(new URL('notas-revision.txt', import.meta.url), 'utf8').trim();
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
if (process.env.SOLO_NOTAS || !['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'].includes(current.attributes.appStoreState)) {
  console.log(`Estado: ${current.attributes.appStoreState}. No se envía nada.`);
  const detail = await api('GET', `/v1/appStoreVersions/${current.id}/appStoreReviewDetail`);
  await api('PATCH', `/v1/appStoreReviewDetails/${detail.id}`, { type: 'appStoreReviewDetails', id: detail.id, attributes: { notes } });
  console.log('Notas para la revisión: actualizadas');
  process.exit();
}

// Mapa de OpenStreetMap, tipografías y bibliotecas con licencia libre: contenido de terceros, con derecho a usarlo.
await api('PATCH', `/v1/apps/${app.id}`, { type: 'apps', id: app.id, attributes: { contentRightsDeclaration: 'USES_THIRD_PARTY_CONTENT' } });
await api('PATCH', `/v1/appStoreVersions/${current.id}`, { type: 'appStoreVersions', id: current.id, attributes: { copyright: '2026 Federico Andino', releaseType: 'AFTER_APPROVAL' } });

// Edad: nada de lo que pregunta Apple está en la app.
const infos = await api('GET', `/v1/apps/${app.id}/appInfos`);
const info = infos.find((i) => i.attributes.appStoreState !== 'READY_FOR_SALE') || infos[0];
const age = await api('GET', `/v1/appInfos/${info.id}/ageRatingDeclaration`);
const NO = ['advertising', 'ageAssurance', 'gambling', 'healthOrWellnessTopics', 'datingAndRelationships', 'sharedLocation', 'socialMedia', 'socialMediaAgeRestricted', 'lootBox', 'messagingAndChat', 'parentalControls', 'unrestrictedWebAccess', 'userGeneratedContent'];
const answers = Object.keys(age.attributes).filter((k) => !/kidsAgeBand|gracRating|override|Url|seventeenPlus/i.test(k));
console.log(`Edad: ${answers.join(', ')}`);
await api('PATCH', `/v1/ageRatingDeclarations/${age.id}`, { type: 'ageRatingDeclarations', id: age.id, attributes: Object.fromEntries(answers.map((k) => [k, NO.includes(k) ? false : 'NONE'])) });

// El repositorio es público, así que el contacto llega cifrado (CONTACTO) para la clave de la API, o lo carga Fede en la web.
const review = await api('GET', `/v1/appStoreVersions/${current.id}/appStoreReviewDetail`).catch(() => null);
if (process.env.CONTACTO) {
  const { epk, iv, tag, data } = JSON.parse(Buffer.from(process.env.CONTACTO, 'base64'));
  const shared = diffieHellman({ privateKey: key, publicKey: createPublicKey({ key: Buffer.from(epk, 'base64'), format: 'der', type: 'spki' }) });
  const d = createDecipheriv('aes-256-gcm', createHash('sha256').update(shared).digest(), Buffer.from(iv, 'base64')).setAuthTag(Buffer.from(tag, 'base64'));
  const attributes = JSON.parse(Buffer.concat([d.update(Buffer.from(data, 'base64')), d.final()]));
  if (review) await api('PATCH', `/v1/appStoreReviewDetails/${review.id}`, { type: 'appStoreReviewDetails', id: review.id, attributes });
  else await api('POST', '/v1/appStoreReviewDetails', { type: 'appStoreReviewDetails', attributes, relationships: { appStoreVersion: link('appStoreVersions', current.id) } });
}
const contact = await api('GET', `/v1/appStoreVersions/${current.id}/appStoreReviewDetail`).catch(() => null);
const c = contact?.attributes || {};
const missing = Object.entries({ nombre: c.contactFirstName, apellido: c.contactLastName, teléfono: c.contactPhone, mail: c.contactEmail }).filter(([, v]) => !v).map(([k]) => k);
if (missing.length) {
  console.log(`Clave pública para cifrar el contacto: ${createPublicKey(key).export({ format: 'der', type: 'spki' }).toString('base64')}`);
  console.log(`::error::Falta en Información para la revisión: ${missing.join(', ')}`);
  process.exit(1);
}
await api('PATCH', `/v1/appStoreReviewDetails/${contact.id}`, { type: 'appStoreReviewDetails', id: contact.id, attributes: { demoAccountRequired: false, notes } });

const open = await api('GET', `/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW`);
const submission = open[0] || await api('POST', '/v1/reviewSubmissions', { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: link('apps', app.id) } });
const items = await api('GET', `/v1/reviewSubmissions/${submission.id}/items`);
if (!items.length) await api('POST', '/v1/reviewSubmissionItems', { type: 'reviewSubmissionItems', relationships: { reviewSubmission: link('reviewSubmissions', submission.id), appStoreVersion: link('appStoreVersions', current.id) } });
const sent = await api('PATCH', `/v1/reviewSubmissions/${submission.id}`, { type: 'reviewSubmissions', id: submission.id, attributes: { submitted: true } });
console.log(`Enviada: ${sent.attributes.state}`);
