/*
 * Rozpoznání názvu seriálu, série a dílu z názvu videa na Přehraj.to.
 * Čisté funkce bez přístupu k DOM, aby šly otestovat i mimo prohlížeč.
 */
(function (root) {
  'use strict';

  // Vzory pro označení dílu. Pořadí je důležité: první vzor, který sedí, vyhrává.
  // Každý vzor vrací { season, episode, index, length } nebo null.
  const PATTERNS = [
    // S01E02, s1e2, S01.E02, S01 E02, S01_E02, S01EP02, S01E01E02, S01E01-E02, S01E01-02
    {
      re: /(?:^|[^a-z0-9])s(\d{1,2})[ ._-]*ep?(\d{1,3})((?:[ ._-]*(?:-|e|ep)[ ._-]*\d{1,3})*)(?![0-9])/i,
      map: (m) => ({ season: +m[1], episode: lastEpisode(+m[2], m[3]) })
    },
    // 01x02, 1x2, 3x21 (nesmí být součástí rozlišení typu 1920x1080)
    {
      re: /(?:^|[^a-z0-9])(\d{1,2})x(\d{1,3})(?![0-9a-z])/i,
      map: (m) => ({ season: +m[1], episode: +m[2] })
    },
    // Season 1 Episode 2 / Series 1 Ep 2
    {
      re: /(?:^|[^a-z0-9])(?:season|series)[ ._-]*(\d{1,2})[ ._,-]*(?:episode|ep)[ ._-]*(\d{1,3})(?![0-9])/i,
      map: (m) => ({ season: +m[1], episode: +m[2] })
    },
    // 1. série 2. díl / 1.serie 2.dil / 1 série 2 díl / 1. řada 2. epizoda
    {
      re: /(?:^|[^a-z0-9])(\d{1,2})[ ._-]*(?:serie|série|séria|seria|rada|řada)[ ._,-]*(\d{1,3})[ ._-]*(?:dil|díl|diel|epizoda|cast|časť|část)(?![a-z])/i,
      map: (m) => ({ season: +m[1], episode: +m[2] })
    },
    // série 1 díl 2 / serie 1 dil 2
    {
      re: /(?:^|[^a-z0-9])(?:serie|série|séria|seria|rada|řada)[ ._-]*(\d{1,2})[ ._,-]*(?:dil|díl|diel|epizoda|cast|časť|část)[ ._-]*(\d{1,3})(?![0-9])/i,
      map: (m) => ({ season: +m[1], episode: +m[2] })
    }
  ];

  function lastEpisode(first, rest) {
    // U vícedílných souborů (S01E01E02, S01E01-E02) bereme poslední díl.
    if (!rest) return first;
    const nums = rest.match(/\d{1,3}/g);
    if (!nums) return first;
    const last = +nums[nums.length - 1];
    return last > first && last - first <= 3 ? last : first;
  }

  // Odstraní diakritiku, převede na malá písmena a nahradí oddělovače mezerou.
  function normalize(text) {
    return String(text || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  // Klíč pro porovnání názvů seriálu: bez diakritiky, bez roku a bez "the".
  function seriesKey(name) {
    const n = normalize(name);
    const withoutYear = n
      .split(' ')
      .filter((w) => w && !/^(19|20)\d\d$/.test(w))
      .join(' ');
    return withoutYear || n; // např. seriál "1883" nechceme zahodit
  }

  // Vyčistí název seriálu pro vyhledávání (ponechá diakritiku).
  function cleanSeriesName(raw) {
    return String(raw || '')
      .replace(/\.(mkv|mp4|avi|m4v|wmv|mov)$/i, '')
      .replace(/[\[\]{}()_.\-–—:|+]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^(.+?)\s(19|20)\d\d$/, '$1');
  }

  /**
   * Rozebere název videa.
   * Vrací { series, seriesKey, season, episode, rest } nebo null, když nejde o díl seriálu.
   */
  function parseTitle(title) {
    const text = String(title || '').replace(/\s+/g, ' ');
    let best = null;
    for (const p of PATTERNS) {
      const m = p.re.exec(text);
      if (!m) continue;
      // Začátek samotného kódu (přeskočí případný oddělovač zachycený na začátku).
      const lead = m[0].length - m[0].replace(/^[^a-z0-9]/i, '').length;
      const index = m.index + lead;
      if (!best || index < best.index) {
        const v = p.map(m);
        best = { ...v, index, end: m.index + m[0].length };
      }
    }
    if (!best) return null;
    if (!(best.season >= 0) || !(best.episode >= 1)) return null;

    const series = cleanSeriesName(text.slice(0, best.index));
    const key = seriesKey(series);
    if (!key) return null;

    return {
      series,
      seriesKey: key,
      season: best.season,
      episode: best.episode,
      rest: text.slice(best.end)
    };
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  // Dotazy pro vyhledávání daného dílu v různých zápisech.
  function buildQueries(series, season, episode) {
    const name = series.toLowerCase();
    return [
      `${name} s${pad(season)}e${pad(episode)}`,
      `${name} ${pad(season)}x${pad(episode)}`
    ];
  }

  // Jazyk videa podle názvu: 'cz', 'sk', 'en' nebo null.
  function detectLang(title) {
    const n = ' ' + normalize(title) + ' ';
    if (/ (cz|czdab|czdabing|cesky|cestina|cztit|cz tit) /.test(n) || /cz ?dab/.test(n)) return 'cz';
    if (/ (sk|skdab|slovensky|slovencina|cast) /.test(n) || /sk ?dab/.test(n)) return 'sk';
    if (/ (eng|en|english) /.test(n)) return 'en';
    return null;
  }

  function tokens(text) {
    return new Set(
      normalize(text)
        .split(' ')
        .filter((w) => w.length >= 2 && !/^\d+$/.test(w))
    );
  }

  /**
   * Ze seznamu výsledků vyhledávání ({ title, href }) vybere nejlepší video
   * daného seriálu, série a dílu. Preferuje stejný jazyk a podobný název
   * (stejné dabing/uploader) jako aktuální video. Vrací položku nebo null.
   */
  function pickBest(results, current, season, episode) {
    const curTokens = tokens(current.rest);
    const curLang = detectLang(current.series + ' ' + current.rest);
    let best = null;
    results.forEach((r, i) => {
      const p = parseTitle(r.title);
      if (!p || p.season !== season || p.episode !== episode) return;
      if (p.seriesKey !== current.seriesKey) return;
      let score = 0;
      for (const t of tokens(p.rest)) if (curTokens.has(t)) score += 1;
      const lang = detectLang(r.title);
      if (curLang && lang === curLang) score += 5;
      else if (curLang && lang && lang !== curLang) score -= 10;
      score -= i * 0.01; // při shodě vyhrává pořadí z vyhledávání
      if (!best || score > best.score) best = { ...r, score };
    });
    return best;
  }

  /**
   * Nejvyšší číslo dílu dané série stejného seriálu ve výsledcích, nebo 0.
   */
  function maxEpisode(results, current, season) {
    let max = 0;
    for (const r of results) {
      const p = parseTitle(r.title);
      if (p && p.season === season && p.seriesKey === current.seriesKey && p.episode > max) max = p.episode;
    }
    return max;
  }

  // Dotaz na celou sérii (pro nalezení posledního dílu předchozí série).
  function seasonQuery(series, season) {
    return `${series.toLowerCase()} s${pad(season)}`;
  }

  // --- Filmy o více dílech (Shrek 2, Duna: Část druhá, Rocky III) --------

  // Slova, kterými začíná „technická“ část názvu (jazyk, kvalita, rok…).
  const FILM_NOISE = new Set([
    'cz', 'sk', 'en', 'eng', 'czech', 'cesky', 'slovensky', 'english', 'czdab', 'skdab', 'czdabing', 'skdabing',
    'dabing', 'dab', 'dabbing', 'titulky', 'tit', 'cztit', 'sktit', 'entit', 'subs', 'sub', 'hd', 'fullhd', 'fhd',
    'uhd', 'hdr', 'sdr', 'bluray', 'blu', 'brrip', 'bdrip', 'webrip', 'web', 'webdl', 'dvdrip', 'dvd', 'hdtv',
    'hdrip', 'x264', 'x265', 'h264', 'h265', 'hevc', 'avc', 'aac', 'ac3', 'dts', 'remux', 'mkv', 'mp4', 'avi'
  ]);
  const PART_WORDS = new Set(['cast', 'dil', 'diel', 'part', 'pt', 'kapitola', 'chapter', 'vol', 'volume']);
  const ORDINALS = {
    prvni: 1, prvy: 1, prva: 1, prve: 1, first: 1, one: 1,
    druha: 2, druhy: 2, druhe: 2, second: 2, two: 2,
    treti: 3, tretia: 3, tretie: 3, third: 3, three: 3,
    ctvrta: 4, ctvrty: 4, ctvrte: 4, stvrta: 4, stvrty: 4, fourth: 4, four: 4,
    pata: 5, paty: 5, pate: 5, fifth: 5, five: 5
  };
  // Samostatně jen jednoznačné římské číslice (I, V a X jsou i běžná slova/písmena).
  const ROMAN_STRICT = { II: 2, III: 3, IV: 4, VI: 6, VII: 7, VIII: 8, IX: 9 };
  const ROMAN_AFTER_WORD = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };

  function smallNumber(tok) {
    if (!/^\d{1,2}$/.test(tok)) return 0;
    const n = +tok;
    return n >= 1 && n <= 29 ? n : 0;
  }

  // Číslo za slovem „část/díl/part“: 2, II, druhá, two.
  function partNumber(tok) {
    const n = normalize(tok);
    return smallNumber(n) || ROMAN_AFTER_WORD[n] || ORDINALS[n] || 0;
  }

  /**
   * Rozebere název filmu a najde číslo dílu filmu.
   * Vrací { series, seriesKey, number, implicit, marker, roman, rest } nebo null
   * (díl seriálu nebo prázdný název). Film bez čísla je 1. díl (implicit: true).
   */
  function parseMovie(title) {
    const raw = String(title || '').replace(/\s+/g, ' ').trim();
    if (!raw || parseTitle(raw)) return null;
    const text = raw
      .replace(/\.(mkv|mp4|avi|m4v|wmv|mov)$/i, '')
      .replace(/(^|[^0-9])[257]\.[01](?![0-9])/g, '$1 ') // zvuk 5.1, 7.1, 2.0
      .replace(/\b[xh]\.?26[45]\b/gi, ' ');
    const toks = text.split(/[\s._\-–—:|+,;\/\\\[\](){}!?#*"„“”]+/).filter((t) => normalize(t));
    if (!toks.length) return null;

    // Konec názvu = první technické slovo (rok, rozlišení, jazyk…), ne však na začátku.
    let cut = toks.length;
    for (let i = 1; i < toks.length; i++) {
      const n = normalize(toks[i]).replace(/ /g, '');
      if (/^(19|20)\d\d$/.test(n) || /^\d{3,4}[pi]$/.test(n) || /^[248]k$/.test(n) || FILM_NOISE.has(n)) {
        cut = i;
        break;
      }
    }
    const name = toks.slice(0, cut);

    let start = -1, end = -1, number = 0, marker = null, roman = false;
    for (let i = 1; i < name.length && start < 0; i++) {
      const t = name[i];
      const n = normalize(t);
      const next = name[i + 1];
      if (PART_WORDS.has(n) && next && partNumber(next)) {
        // „část 2“, „Part II“, „díl druhý“
        start = i; end = i + 2; number = partNumber(next); marker = t;
        roman = !!ROMAN_AFTER_WORD[normalize(next)] && !smallNumber(next);
      } else if ((smallNumber(t) || ORDINALS[n]) && next && PART_WORDS.has(normalize(next))) {
        // „2. díl“, „druhá část“
        start = i; end = i + 2; number = smallNumber(t) || ORDINALS[n]; marker = next;
      } else if (smallNumber(t)) {
        start = i; end = i + 1; number = smallNumber(t);
      } else if (ROMAN_STRICT[t]) {
        start = i; end = i + 1; number = ROMAN_STRICT[t]; roman = true;
      }
    }

    const implicit = start < 0;
    const base = implicit ? name : name.slice(0, start);
    const series = base.join(' ').trim();
    const key = seriesKey(series).replace(/^the /, '');
    if (!key) return null;
    return {
      series,
      seriesKey: key,
      number: implicit ? 1 : number,
      implicit,
      marker,
      roman,
      rest: toks.slice(implicit ? cut : end).join(' ')
    };
  }

  const ROMAN_OUT = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

  // Dotazy pro vyhledání n-tého dílu filmu.
  function buildFilmQueries(movie, n) {
    const name = movie.series.toLowerCase();
    const q = [`${name} ${n}`];
    // 1. díl bývá bez čísla („Shrek“), hledáme proto nejdřív samotný název.
    if (n === 1) q.unshift(name);
    if (movie.marker) q.push(`${name} ${movie.marker.toLowerCase()} ${n}`);
    if (movie.roman && ROMAN_OUT[n]) q.push(`${name} ${ROMAN_OUT[n].toLowerCase()}`);
    return q;
  }

  /**
   * Ze seznamu výsledků vybere n-tý díl stejného filmu (stejný název bez čísla),
   * nejlépe ve stejném jazyce a od stejného uploadera. Vrací položku nebo null.
   */
  function pickBestFilm(results, current, n) {
    const curTokens = tokens(current.rest);
    const curLang = detectLang(current.series + ' ' + current.rest);
    let best = null;
    results.forEach((r, i) => {
      const p = parseMovie(r.title);
      if (!p || p.number !== n || p.seriesKey !== current.seriesKey) return;
      let score = 0;
      for (const t of tokens(p.rest)) if (curTokens.has(t)) score += 1;
      const lang = detectLang(r.title);
      if (curLang && lang === curLang) score += 5;
      else if (curLang && lang && lang !== curLang) score -= 10;
      score -= i * 0.01;
      if (!best || score > best.score) best = { ...r, score };
    });
    return best;
  }

  const api = {
    parseTitle, maxEpisode, seasonQuery, buildQueries, pickBest, normalize, seriesKey, detectLang, pad,
    parseMovie, buildFilmQueries, pickBestFilm
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PrehrajtoParser = api;
})(typeof self !== 'undefined' ? self : this);
