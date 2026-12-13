// Spuštění: node tests/film-parser.test.js
const P = require(require('path').join(__dirname, '..', 'prehrajto-dalsi-dil', 'parser.js'));
const cases = [
  ['Shrek 2 (2004) CZ dabing 1080p', 'shrek', 2],
  ['Shrek.2.2004.1080p.BluRay.x264', 'shrek', 2],
  ['Shrek (2001) CZ', 'shrek', 1],
  ['Shrek CZ dabing', 'shrek', 1],
  ['Harry Potter a Relikvie smrti - část 1 (2010) CZ', 'harry potter a relikvie smrti', 1],
  ['Harry Potter a Relikvie smrti část 2 CZ dabing', 'harry potter a relikvie smrti', 2],
  ['Duna: Část druhá (2024) CZ dabing', 'duna', 2],
  ['Duna (2021) CZ', 'duna', 1],
  ['Rocky II (1979) CZ', 'rocky', 2],
  ['Rocky III', 'rocky', 3],
  ['Rocky 4 CZ dab', 'rocky', 4],
  ['Rychle a zběsile 8 CZ', 'rychle a zbesile', 8],
  ['Toy Story 3: Příběh hraček (2010) CZ', 'toy story', 3],
  ['2012 (2009) CZ dabing', '2012', 1],
  ['300 CZ', '300', 1],
  ['Avengers Endgame 2019 5.1 CZ 1080p', 'avengers endgame', 1],
  ['Kill Bill 2 CZ 5.1', 'kill bill', 2],
  ['Kill Bill Vol. 2 CZ', 'kill bill', 2],
  ['The Matrix 2 2003', 'matrix', 2],
  ['Ocean\'s 12 cz', 'ocean s', 12],
  ['Pán prstenů 2. díl Dvě věže', 'pan prstenu', 2],
  ['Láska v Paříži CZ', 'laska v parizi', 1],
  ['Hobit: Neočekávaná cesta 1080p', 'hobit neocekavana cesta', 1],
  ['Vetřelec 2 - Aliens.mkv', 'vetrelec', 2],
];
let fail = 0;
for (const [t, key, n] of cases) {
  const p = P.parseMovie(t);
  const ok = p && p.seriesKey === key && p.number === n;
  if (!ok) fail++;
  console.log(ok ? 'OK  ' : 'FAIL', t, '=>', p && JSON.stringify({ k: p.seriesKey, n: p.number, s: p.series, m: p.marker, r: p.rest }));
}
// Díly seriálu nejsou filmy
for (const t of ['Mentalista S01E01 Pilot CZdab', 'Simpsonovi 3x05', 'Dr. House 1. série 2. díl']) {
  const p = P.parseMovie(t);
  if (p) fail++;
  console.log(p ? 'FAIL' : 'OK  ', 'serial', t);
}
// Dotazy a výběr
const cur = P.parseMovie('Shrek (2001) CZ dabing');
console.log(P.buildFilmQueries(cur, 2));
const h = P.parseMovie('Harry Potter a Relikvie smrti část 1 CZ');
console.log(P.buildFilmQueries(h, 2));
console.log(P.buildFilmQueries(P.parseMovie('Rocky II CZ'), 3));
const res = [
  { title: 'Shrek 3 CZ', href: 'a' },
  { title: 'Shrek 2 EN', href: 'b' },
  { title: 'Shrek 2 (2004) CZ dabing', href: 'c' },
  { title: 'Shrek Forever After 2 CZ', href: 'd' },
  { title: 'Shrek S02E01', href: 'e' },
];
const b = P.pickBestFilm(res, cur, 2);
console.log('best', b && b.href);
if (!b || b.href !== 'c') fail++;
const b2 = P.pickBestFilm([{ title: 'Harry Potter a Relikvie smrti 2 CZ', href: 'x' }], h, 2);
if (!b2) fail++;
console.log('hp', b2 && b2.href);
console.log(fail ? `FAILED ${fail}` : 'ALL OK');
process.exit(fail ? 1 : 0);
