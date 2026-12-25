// Carga en App Store Connect los textos, la categoría, las capturas, el precio (gratis), los países
// (todos menos China) y el último build. No envía nada a revisión ni completa declaraciones.
// Se puede correr otra vez: actualiza los textos y reemplaza las capturas.
// Lo corre el workflow "Cargar ficha de Apple", con las claves del repositorio.
import { createHash, createPrivateKey, sign } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const { P8, KEY_ID, ISSUER_ID, APP_ID } = process.env;
const here = new URL('.', import.meta.url);
const texts = JSON.parse(readFileSync(new URL('textos.json', here)));
const version = JSON.parse(readFileSync(new URL('../package.json', here))).version;
const site = 'https://maratonmuzza.ai-q.fit';
const LOCALES = { 'es-MX': 'es', 'es-ES': 'es', 'en-US': 'en', 'pt-BR': 'pt', 'fr-FR': 'fr', el: 'el', hi: 'hi' };
const SCREENS = { APP_IPHONE_67: 'iphone', APP_IPAD_PRO_3GEN_129: 'ipad' };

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
if (current.attributes.appStoreState !== 'PREPARE_FOR_SUBMISSION') throw new Error(`La versión está en ${current.attributes.appStoreState}: no se toca.`);
await api('PATCH', `/v1/appStoreVersions/${current.id}`, { type: 'appStoreVersions', id: current.id, attributes: { versionString: version } });

const infos = await api('GET', `/v1/apps/${app.id}/appInfos`);
const info = infos.find((i) => i.attributes.appStoreState === 'PREPARE_FOR_SUBMISSION') || infos[0];
await api('PATCH', `/v1/appInfos/${info.id}`, {
  type: 'appInfos', id: info.id,
  relationships: { primaryCategory: link('appCategories', 'FOOD_AND_DRINK'), secondaryCategory: link('appCategories', 'TRAVEL') },
});

/** Creates the text of a language or updates the one that is there. */
async function put(type, list, locale, parent, attributes) {
  const old = list.find((l) => l.attributes.locale === locale);
  return old
    ? api('PATCH', `/v1/${type}/${old.id}`, { type, id: old.id, attributes })
    : api('POST', `/v1/${type}`, { type, attributes: { locale, ...attributes }, relationships: parent });
}
let failed = 0;
const step = async (name, run) => { try { console.log(`${name}: ${await run()}`); } catch (e) { failed++; console.log(`::error::${name}: ${e.message}`); } };

await step('Build', async () => {
  const [build] = await api('GET', `/v1/builds?filter[app]=${app.id}&filter[preReleaseVersion.version]=${version}&sort=-uploadedDate&limit=1`);
  if (!build) return 'todavía no hay ninguno';
  const { version: number, processingState } = build.attributes;
  if (processingState === 'VALID') await api('PATCH', `/v1/appStoreVersions/${current.id}/relationships/build`, { type: 'builds', id: build.id });
  return `${number} ${processingState}`;
});
await step('Precio', async () => {
  const [free] = (await api('GET', `/v1/apps/${app.id}/appPricePoints?filter[territory]=USA&limit=200`)).filter((p) => Number(p.attributes.customerPrice) === 0);
  await api('POST', '/v1/appPriceSchedules', {
    type: 'appPriceSchedules',
    relationships: { app: link('apps', app.id), baseTerritory: link('territories', 'USA'), manualPrices: { data: [{ type: 'appPrices', id: '${price}' }] } },
  }, [{ type: 'appPrices', id: '${price}', attributes: { startDate: null }, relationships: { appPricePoint: link('appPricePoints', free.id) } }]);
  return 'gratis';
});
await step('Países', async () => {
  const has = await api('GET', `/v1/apps/${app.id}/appAvailabilityV2`).catch(() => null);
  if (has) return 'ya estaban elegidos';
  const all = await api('GET', '/v1/territories?limit=200'); // Apple los pide todos, también el que queda afuera
  const ids = all.map((t) => `\${${t.id}}`);
  await api('POST', '/v2/appAvailabilities', {
    type: 'appAvailabilities', attributes: { availableInNewTerritories: true },
    relationships: { app: link('apps', app.id), territoryAvailabilities: { data: ids.map((id) => ({ type: 'territoryAvailabilities', id })) } },
  }, all.map((t, i) => ({ type: 'territoryAvailabilities', id: ids[i], attributes: { available: t.id !== 'CHN' }, relationships: { territory: link('territories', t.id) } })));
  return `${all.length - 1}, sin China`;
});

const names = await api('GET', `/v1/appInfos/${info.id}/appInfoLocalizations?limit=50`);
for (const [locale, l] of Object.entries(LOCALES)) {
  const t = texts[l];
  try {
    await put('appInfoLocalizations', names, locale, { appInfo: link('appInfos', info.id) },
      { name: t.nombre, subtitle: t.subtitulo, privacyPolicyUrl: `${site}/apps/web/privacy.html?${l}` });
    // Creating a language above may create its version text too, so the list is read again each time.
    const listing = await api('GET', `/v1/appStoreVersions/${current.id}/appStoreVersionLocalizations?limit=50`);
    const words = await put('appStoreVersionLocalizations', listing, locale, { appStoreVersion: link('appStoreVersions', current.id) },
      { description: t.descripcion, keywords: t.palabras, promotionalText: t.promocional, supportUrl: site, marketingUrl: site });
    console.log(`Textos: ${locale}`);
    if (!process.env.SOLO_TEXTOS) await screenshots(words.id, locale, l === 'es' ? 'es' : 'en');
  } catch (e) { failed++; console.log(`::error::${locale}: ${e.message}`); }
}

async function screenshots(words, locale, l) {
  const sets = await api('GET', `/v1/appStoreVersionLocalizations/${words}/appScreenshotSets?limit=50`);
  for (const [screenshotDisplayType, device] of Object.entries(SCREENS)) {
    const old = sets.find((s) => s.attributes.screenshotDisplayType === screenshotDisplayType);
    if (old) await api('DELETE', `/v1/appScreenshotSets/${old.id}`);
    const set = await api('POST', '/v1/appScreenshotSets', {
      type: 'appScreenshotSets', attributes: { screenshotDisplayType },
      relationships: { appStoreVersionLocalization: link('appStoreVersionLocalizations', words) },
    });
    const files = readdirSync(new URL('screenshots/', here)).filter((f) => f.startsWith(`${device}-${l}-`)).sort();
    for (const fileName of files) {
      const file = readFileSync(new URL(`screenshots/${fileName}`, here));
      const shot = await api('POST', '/v1/appScreenshots', {
        type: 'appScreenshots', attributes: { fileName, fileSize: file.length },
        relationships: { appScreenshotSet: link('appScreenshotSets', set.id) },
      });
      for (const o of shot.attributes.uploadOperations) {
        const r = await fetch(o.url, { method: o.method, headers: Object.fromEntries(o.requestHeaders.map((h) => [h.name, h.value])), body: file.subarray(o.offset, o.offset + o.length) });
        if (!r.ok) throw new Error(`No se pudo subir ${fileName}: ${r.status}`);
      }
      await api('PATCH', `/v1/appScreenshots/${shot.id}`, { type: 'appScreenshots', id: shot.id, attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(file).digest('hex') } });
    }
    console.log(`Capturas: ${locale} ${device} ${files.length}`);
  }
}
if (failed) process.exit(1);
