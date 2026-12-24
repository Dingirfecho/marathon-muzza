// Checks that every language has the same texts as Spanish. Run: node scripts/check-i18n.mjs
const read = async (l) => (await import(`../apps/web/js/i18n/${l}.js`)).default;
const paths = (o, p = '') => (typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => paths(v, `${p}.${k}`)) : [`${p} ${(o.match(/\{\w+\}/g) || []).sort().join('')}`]);
const ref = new Set(paths(await read('es')));
let bad = 0;
for (const l of ['en', 'pt', 'fr', 'el', 'hi']) {
  const mine = new Set(paths(await read(l))), missing = [...ref].filter((k) => !mine.has(k)), extra = [...mine].filter((k) => !ref.has(k));
  if (missing.length || extra.length) { bad++; console.log(l, { missing, extra }); }
}
console.log(bad ? 'Languages differ.' : `OK: ${ref.size} texts in 6 languages.`);
process.exit(bad ? 1 : 0);
