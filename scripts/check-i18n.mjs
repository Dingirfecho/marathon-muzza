// Checks that every language has the same texts as Spanish, and lists the ones left the same as in Spanish.
// Run: node scripts/check-i18n.mjs
const read = async (l) => (await import(`../apps/web/js/i18n/${l}.js`)).default;
const paths = (o, p = '') => (typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => paths(v, `${p}.${k}`)) : [[p, o]]);
const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join('');
const optional = (k) => /^\.look\.beings\.\w+\.[12]$/.test(k); // some languages use one word for the three versions
const ref = new Map(paths(await read('es')));
let bad = 0;
for (const l of ['en', 'pt', 'fr', 'el', 'hi']) {
  const mine = new Map(paths(await read(l)));
  const missing = [...ref.keys()].filter((k) => !mine.has(k) && !optional(k)), extra = [...mine.keys()].filter((k) => !ref.has(k) && !optional(k)), differ = [...mine].filter(([k, v]) => ref.has(k) && holes(v) !== holes(ref.get(k))).map(([k]) => k);
  if (missing.length || extra.length || differ.length) { bad++; console.log(l, { missing, extra, differ }); }
  console.log(`${l}, same as Spanish: ${[...mine].filter(([k, v]) => ref.get(k) === v).map(([, v]) => v).join(' | ') || 'none'}`);
}
console.log(bad ? 'Languages differ.' : `OK: ${ref.size} texts in 6 languages.`);
process.exit(bad ? 1 : 0);
