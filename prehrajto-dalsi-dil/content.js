/*
 * Přehraj.to – Další díl
 * Na stránce videa přidá vpravo dole tlačítka „Předchozí díl“ a „Další díl“,
 * u filmů „Předchozí díl filmu“ a „Další film“ (díly vícedílného filmu) a „Odkaz na video“.
 * Která tlačítka jsou vidět a automatické přehrávání se nastavuje v menu rozšíření.
 *
 * Další díl:     E+1 -> E+2 (chybějící díl) -> další série E01 -> E02 -> vyhledávání s hláškou „není“
 * Předchozí díl: E-1 -> E-2 -> (u 1. dílu) poslední díl předchozí série -> hláška „není“
 * Další film:    stejný název s číslem o 1 vyšším (Shrek -> Shrek 2) -> vyhledávání s hláškou „není“
 * Předchozí díl filmu: stejný název s číslem o 1 nižším (Shrek 2 -> Shrek) -> hláška „není“
 * Autoplay:      po skončení dílu odpočet 5 s, pak Další díl a na nové stránce se video samo spustí
 *                a když se koukalo na celé obrazovce, přehrávač se na ni vrátí (viz enterPseudoFs)
 *
 * Hledání běží na pozadí přes fetch. Když Přehraj.to na pozadí nevrátí platnou
 * stránku výsledků (ochrana proti robotům, výpadek), rozšíření přejde na skutečnou
 * stránku vyhledávání a pokračuje tam. Kvůli chybě tedy nikdy neohlásí „není“.
 */
(function () {
  'use strict';

  const P = window.PrehrajtoParser;
  const TASK_KEY = 'prehrajto-dalsi-dil-task';
  const NOTICE_KEY = 'prehrajto-dalsi-dil-notice';
  const AUTOPLAY_KEY = 'prehrajto-dalsi-dil-autoplay';
  const WINFS_KEY = 'prehrajto-dalsi-dil-window-fs'; // okno je na celé obrazovce kvůli nám
  const TASK_MAX_AGE = 3 * 60 * 1000;
  const COUNTDOWN_SECONDS = 5;
  const MIN_EPISODE_SECONDS = 120; // kratší videa (reklamy) autoplay nespouští
  // Výchozí nastavení (stejné jako v popup.js).
  const DEFAULTS = { showPrev: true, showNext: true, showFilm: true, showFilmPrev: false, showLink: true, autoplay: false, keepFullscreen: true };
  const code = (s, e) => `S${P.pad(s)}E${P.pad(e)}`;
  const log = (...a) => console.log('[Další díl]', ...a);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  let ui = null; // tlačítka (jen na stránce videa)
  let current = null; // rozpoznaný aktuální díl seriálu
  let movie = null; // rozpoznaný film (když video není díl seriálu)
  let settings = { ...DEFAULTS };
  let countdown = null; // běžící odpočet automatického přehrání
  let pseudoFs = false; // přehrávač roztažený přes celou obrazovku rozšířením

  showPendingNotice();

  // Rozpracované hledání, které přešlo na stránku vyhledávání.
  const pendingTask = loadTask();
  if (pendingTask && location.pathname.startsWith('/hledej/')) {
    resumeOnSearchPage(pendingTask);
    return;
  }
  if (pendingTask) clearTask();

  const title = getVideoTitle();
  if (!title) {
    // Nejsme na stránce videa (např. návrat zpět z celé obrazovky): vrátíme okno.
    releaseWindowFs();
    return;
  }
  current = P.parseTitle(title); // null = video není díl seriálu (např. film)
  if (!current) movie = P.parseMovie(title);

  loadSettings().then((s) => {
    settings = s;
    initVideoPage();
  });

  function initVideoPage() {
    ui = createButtons(current ? 'episode' : movie ? 'film' : 'none');
    document.body.appendChild(ui.box);
    setLabels();
    applySettings();
    watchSettings();
    // Na celé obrazovce tlačítka schováme, aby nepřekážela.
    const onFs = () => {
      const fs = document.fullscreenElement || document.webkitFullscreenElement;
      ui.box.classList.toggle('pdd-hidden', !!fs);
      // Odchod ze skutečné celé obrazovky (Esc) ukončí i tu naši.
      if (!fs && pseudoFs) exitPseudoFs();
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);

    if (current) {
      // Událost „ended“ nebublá, ale zachytávací posluchač na dokumentu ji uvidí.
      document.addEventListener('ended', onVideoEnded, true);
    }
    // Sem nás poslalo automatické přehrávání z předchozího dílu: spustíme video
    // a když se koukalo na celé obrazovce, vrátíme ji.
    const ap = consumeAutoplay();
    if (ap && ap.fs && settings.autoplay && settings.keepFullscreen) enterPseudoFs();
    else releaseWindowFs();
    if (ap && settings.autoplay) autoPlay();
  }

  // --- Nastavení (menu rozšíření) -----------------------------------------

  function hasStorage() {
    try {
      return typeof chrome !== 'undefined' && !!(chrome.storage && chrome.storage.sync);
    } catch (_) {
      return false;
    }
  }

  function loadSettings() {
    return new Promise((resolve) => {
      if (!hasStorage()) return resolve({ ...DEFAULTS });
      try {
        chrome.storage.sync.get(DEFAULTS, (v) => {
          if (chrome.runtime && chrome.runtime.lastError) return resolve({ ...DEFAULTS });
          resolve({ ...DEFAULTS, ...v });
        });
      } catch (_) {
        resolve({ ...DEFAULTS });
      }
    });
  }

  // Změny z menu se projeví hned, bez obnovení stránky.
  function watchSettings() {
    if (!hasStorage() || !chrome.storage.onChanged) return;
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      for (const k of Object.keys(changes)) {
        if (!(k in DEFAULTS)) continue;
        const v = changes[k].newValue;
        settings[k] = typeof v === 'boolean' ? v : DEFAULTS[k];
      }
      applySettings();
      if (!settings.autoplay) cancelCountdown();
    });
  }

  function applySettings() {
    if (!ui) return;
    const show = { prev: settings.showPrev, next: settings.showNext, film: settings.showFilm, filmPrev: settings.showFilmPrev, link: settings.showLink };
    for (const k of Object.keys(show)) if (ui[k]) ui[k].classList.toggle('pdd-off', !show[k]);
    if (ui.row) ui.row.classList.toggle('pdd-off', !ui.row.querySelector('.pdd-btn:not(.pdd-off)'));
    ui.box.classList.toggle('pdd-off', !ui.box.querySelector('.pdd-btn:not(.pdd-off)'));
  }

  // --- Automatické přehrání dalšího dílu --------------------------------

  function onVideoEnded(e) {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement)) return;
    if (!settings.autoplay || !ui || ui.busy || countdown) return;
    // Reklamy a krátká videa ignorujeme.
    if (!(isFinite(v.duration) && v.duration >= MIN_EPISODE_SECONDS)) return;
    startCountdown(v);
  }

  function startCountdown(video) {
    const { season: S, episode: E } = current;
    const box = document.createElement('div');
    box.id = 'prehrajto-dalsi-dil-countdown';
    box.className = 'pdd-toast pdd-countdown';
    const text = document.createElement('div');
    box.appendChild(text);
    const buttons = document.createElement('div');
    buttons.className = 'pdd-countdown-buttons';
    box.appendChild(buttons);
    const mkBtn = (label, cls, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pdd-cd-btn ' + cls;
      b.textContent = label;
      b.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        fn();
      });
      buttons.appendChild(b);
    };
    let left = COUNTDOWN_SECONDS;
    const render = () => (text.textContent = `Další díl (${code(S, E + 1)}) se spustí za ${left} s`);
    const go = () => {
      cancelCountdown();
      const fs = !!(document.fullscreenElement || document.webkitFullscreenElement) || pseudoFs;
      try {
        sessionStorage.setItem(AUTOPLAY_KEY, JSON.stringify({ time: Date.now(), fs: fs && settings.keepFullscreen }));
      } catch (_) {}
      start('next');
    };
    mkBtn('Přehrát hned', 'pdd-cd-go', go);
    mkBtn('Zrušit', 'pdd-cd-cancel', cancelCountdown);
    render();
    overlayParent().appendChild(box);
    // Když uživatel video znovu pustí (posune zpět), odpočet zrušíme.
    const onPlay = () => cancelCountdown();
    video.addEventListener('play', onPlay);
    const timer = setInterval(() => {
      left--;
      if (left <= 0) go();
      else render();
    }, 1000);
    countdown = { box, timer, video, onPlay };
  }

  function cancelCountdown() {
    if (!countdown) return;
    clearInterval(countdown.timer);
    countdown.video.removeEventListener('play', countdown.onPlay);
    countdown.box.remove();
    countdown = null;
  }

  // Na celé obrazovce je vidět jen prvek přehrávače: hlášku vložíme do něj
  // (do samotného <video> vložit nejde, tam zůstane na stránce).
  function overlayParent() {
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    return fs && fs.tagName !== 'VIDEO' ? fs : document.body;
  }

  function readAutoplay() {
    let data = null;
    try {
      data = JSON.parse(sessionStorage.getItem(AUTOPLAY_KEY) || 'null');
      sessionStorage.removeItem(AUTOPLAY_KEY);
    } catch (_) {}
    return data;
  }

  // Na stránce dalšího dílu: vrátí údaje z předchozího dílu ({ time, fs }) nebo null.
  function consumeAutoplay() {
    const data = readAutoplay();
    return data && Date.now() - data.time < TASK_MAX_AGE ? data : null;
  }

  // Automatický přechod se nepovedl: zrušíme ho (a vrátíme okno z celé obrazovky).
  function clearAutoplay() {
    readAutoplay();
    releaseWindowFs();
  }

  // --- Celá obrazovka po automatickém přechodu ----------------------------
  // Chrome nedovolí stránce zapnout celou obrazovku bez kliknutí. Proto:
  // 1) rozšíření přepne celé okno Chromu na celou obrazovku (background.js),
  // 2) přehrávač se roztáhne přes celé okno (třída pdd-fs-player).
  // Výsledek vypadá jako celá obrazovka; Esc ji ukončí a vrátí okno do původního stavu.

  // Vrátí okno z celé obrazovky, jen když ji v této kartě zapnulo rozšíření.
  // (Žádná zpráva navíc při běžném prohlížení.)
  function releaseWindowFs() {
    let mine = false;
    try {
      mine = !!sessionStorage.getItem(WINFS_KEY);
      sessionStorage.removeItem(WINFS_KEY);
    } catch (_) {}
    if (mine) windowFullscreen(false);
  }

  function windowFullscreen(on) {
    try {
      chrome.runtime.sendMessage({ type: 'pdd-window-fullscreen', on }, () => void chrome.runtime.lastError);
    } catch (_) {}
  }

  function playerContainer() {
    const v = findVideo();
    return document.querySelector('#content_video') || (v && v.closest('.video-js')) || v;
  }

  function enterPseudoFs() {
    const player = playerContainer();
    if (!player) return;
    pseudoFs = true;
    player.classList.add('pdd-fs-player');
    document.documentElement.classList.add('pdd-pseudo-fs');
    try {
      sessionStorage.setItem(WINFS_KEY, '1');
    } catch (_) {}
    windowFullscreen(true);
    document.addEventListener('keydown', onPseudoKey, true);
    window.addEventListener('pagehide', onPseudoLeave);
    const hint = document.createElement('div');
    hint.id = 'prehrajto-dalsi-dil-fs-hint';
    hint.className = 'pdd-toast';
    hint.textContent = 'Celá obrazovka vrácena. Ukončíte ji klávesou Esc.';
    document.body.appendChild(hint);
    setTimeout(() => hint.remove(), 4000);
  }

  // Odchod ze stránky jinak než automatickým přechodem (zpět, odkaz, zavření karty):
  // okno vrátíme hned, ať nezůstane na celé obrazovce.
  function onPseudoLeave() {
    let autoplayNext = false;
    try {
      autoplayNext = !!sessionStorage.getItem(AUTOPLAY_KEY);
    } catch (_) {}
    if (pseudoFs && !autoplayNext) releaseWindowFs();
  }

  function onPseudoKey(e) {
    if (e.key === 'Escape' && !document.fullscreenElement) exitPseudoFs();
  }

  function exitPseudoFs() {
    if (!pseudoFs) return;
    pseudoFs = false;
    document.querySelectorAll('.pdd-fs-player').forEach((el) => el.classList.remove('pdd-fs-player'));
    document.documentElement.classList.remove('pdd-pseudo-fs');
    document.removeEventListener('keydown', onPseudoKey, true);
    window.removeEventListener('pagehide', onPseudoLeave);
    const hint = document.getElementById('prehrajto-dalsi-dil-fs-hint');
    if (hint) hint.remove();
    releaseWindowFs();
  }

  function findVideo() {
    return (
      document.querySelector('#content_video_html5_api') ||
      document.querySelector('#content_video video') ||
      document.querySelector('video')
    );
  }

  async function waitForVideo(timeout) {
    const until = Date.now() + timeout;
    let v = null;
    while (Date.now() < until) {
      v = findVideo();
      if (v && (v.currentSrc || v.getAttribute('src') || v.querySelector('source[src]'))) return v;
      await sleep(300);
    }
    return v; // i bez zdroje to zkusíme
  }

  // Zkusí spustit video. Vrací 'ok' nebo název chyby.
  async function tryPlay(v) {
    let err = null;
    try {
      await v.play();
    } catch (e) {
      err = (e && e.name) || 'Error';
    }
    await sleep(700);
    if (!v.paused) return 'ok';
    return err || 'paused';
  }

  async function autoPlay() {
    const v = await waitForVideo(20000);
    if (!v) return log('Automatické spuštění: přehrávač nenalezen');
    if (!v.paused) return;
    let r = 'paused';
    for (let i = 0; i < 3; i++) {
      r = await tryPlay(v);
      if (r === 'ok' || r === 'NotAllowedError') break;
      await sleep(1000);
    }
    if (r === 'ok') return log('Automaticky spuštěno');
    if (r === 'NotAllowedError') {
      // Chrome nepovolil přehrávání se zvukem bez kliknutí: pustíme ztlumeně.
      v.muted = true;
      if ((await tryPlay(v)) === 'ok') {
        showUnmute(v);
        return log('Automaticky spuštěno ztlumeně');
      }
      v.muted = false;
    }
    // Záloha: velké tlačítko přehrávače.
    const big = document.querySelector('.vjs-big-play-button');
    if (big) big.click();
    log('Automatické spuštění se nepovedlo:', r);
  }

  function showUnmute(v) {
    const box = document.createElement('div');
    box.id = 'prehrajto-dalsi-dil-unmute';
    box.className = 'pdd-toast pdd-countdown';
    const text = document.createElement('div');
    text.textContent = 'Chrome povolil spustit další díl jen bez zvuku.';
    box.appendChild(text);
    const buttons = document.createElement('div');
    buttons.className = 'pdd-countdown-buttons';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pdd-cd-btn pdd-cd-go';
    b.textContent = '🔊 Zapnout zvuk';
    buttons.appendChild(b);
    box.appendChild(buttons);
    const done = () => {
      v.removeEventListener('volumechange', onVol);
      box.remove();
    };
    const onVol = () => {
      if (!v.muted) done();
    };
    b.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      v.muted = false;
      done();
    });
    v.addEventListener('volumechange', onVol);
    overlayParent().appendChild(box);
  }

  // --- Plán hledání -----------------------------------------------------

  function epStep(series, season, episode) {
    return { type: 'ep', season, episode, queries: P.buildQueries(series, season, episode), qi: 0 };
  }

  function makeTask(dir) {
    if (dir === 'film' || dir === 'filmPrev') {
      const n = dir === 'film' ? movie.number + 1 : movie.number - 1;
      return {
        dir,
        cur: {
          series: movie.series,
          seriesKey: movie.seriesKey,
          rest: movie.rest,
          number: movie.number,
          marker: movie.marker,
          roman: movie.roman
        },
        queue: n >= 1 ? [{ type: 'film', number: n, queries: P.buildFilmQueries(movie, n), qi: 0 }] : [],
        tried: [],
        created: Date.now()
      };
    }
    const { series, season: S, episode: E } = current;
    const queue = [];
    if (dir === 'next') {
      queue.push(epStep(series, S, E + 1), epStep(series, S, E + 2), epStep(series, S + 1, 1), epStep(series, S + 1, 2));
    } else {
      if (E - 1 >= 1) queue.push(epStep(series, S, E - 1));
      if (E - 2 >= 1) queue.push(epStep(series, S, E - 2));
      if (E === 1 && S >= 2) queue.push({ type: 'scan', season: S - 1, query: P.seasonQuery(series, S - 1) });
    }
    return {
      dir,
      cur: { series, seriesKey: current.seriesKey, rest: current.rest, season: S, episode: E },
      queue,
      tried: [],
      created: Date.now()
    };
  }

  // --- Spuštění z tlačítka ----------------------------------------------

  async function start(dir) {
    if (ui.busy) return;
    ui.busy = true;
    try {
      await run(makeTask(dir));
    } catch (err) {
      console.error('[Další díl]', err);
      clearAutoplay();
      ui.busy = false;
      setLabels();
      ui[dir].querySelector('.pdd-main').textContent = 'Chyba, zkuste znovu';
    }
  }

  /**
   * Projde frontu kroků. Výsledky získá fetchem; když fetch nevrátí platnou
   * stránku, uloží stav a přejde na skutečnou stránku vyhledávání.
   * firstItems = výsledky ze skutečné stránky vyhledávání pro první krok.
   */
  async function run(t, firstItems) {
    let pending = firstItems;
    while (t.queue.length) {
      const step = t.queue[0];
      const q = step.queries ? step.queries[step.qi] : step.query;
      progress(t, step);

      let items;
      if (pending) {
        items = pending;
        pending = null;
      } else {
        const res = await fetchResults(q);
        if (!res.ok) {
          log('Na pozadí nepřišla platná stránka výsledků, přecházím na vyhledávání:', q);
          saveTask(t);
          navigate(searchUrl(q));
          return;
        }
        items = res.items;
      }
      t.tried.push(`${q} (${items.length})`);
      if (handleResults(t, step, items)) return;
    }
    finish(t);
  }

  // Zpracuje výsledky aktuálního kroku. Vrací true, když se přešlo na video.
  function handleResults(t, step, items) {
    const cur = t.cur;
    if (step.type === 'ep' || step.type === 'film') {
      const best =
        step.type === 'ep'
          ? P.pickBest(items, cur, step.season, step.episode)
          : P.pickBestFilm(items, cur, step.number);
      if (best) {
        clearTask();
        log('Nalezeno', stepTarget(step), best.title);
        navigate(best.href);
        return true;
      }
      step.qi++;
      if (step.qi >= step.queries.length) t.queue.shift();
      return false;
    }
    // scan: najdi poslední díl série; zkus nejdřív díl za ním (kdyby ve výpisu chyběl)
    t.queue.shift();
    const max = P.maxEpisode(items, cur, step.season);
    log('Nejvyšší nalezený díl série', step.season, '=', max);
    if (max > 0) t.queue.unshift(epStep(cur.series, step.season, max + 1), epStep(cur.series, step.season, max));
    return false;
  }

  function finish(t) {
    clearTask();
    clearAutoplay();
    const c = t.cur;
    if (t.dir === 'film') {
      const n = c.number + 1;
      setNotice(`${n}. díl filmu „${c.series}“ na Přehraj.to není (nebo je pojmenovaný jinak).`, t);
      navigate(searchUrl(P.buildFilmQueries(c, n)[0]));
      return;
    }
    if (t.dir === 'filmPrev') {
      // Stejně jako předchozí díl seriálu: jen hláška, zůstáváme na stránce.
      setNotice(
        c.number <= 1
          ? `„${c.series}“ je první díl filmu, předchozí neexistuje.`
          : `${c.number - 1}. díl filmu „${c.series}“ na Přehraj.to není (nebo je pojmenovaný jinak).`,
        t
      );
      removeStatus();
      showPendingNotice();
      if (ui) {
        ui.busy = false;
        setLabels();
      }
      return;
    }
    if (t.dir === 'next') {
      setNotice(
        `Další díl seriálu „${c.series}“ na Přehraj.to není. ` +
          `Hledáno: ${code(c.season, c.episode + 1)}, ${code(c.season, c.episode + 2)}, ` +
          `${code(c.season + 1, 1)} a ${code(c.season + 1, 2)}.`,
        t
      );
      navigate(searchUrl(P.buildQueries(c.series, c.season, c.episode + 1)[0]));
      return;
    }
    setNotice(
      c.season === 1 && c.episode === 1
        ? `„${c.series}“ ${code(1, 1)} je první díl, předchozí neexistuje.`
        : `Předchozí díl seriálu „${c.series}“ na Přehraj.to není.`,
      t
    );
    removeStatus();
    showPendingNotice();
    if (ui) {
      ui.busy = false;
      setLabels();
    }
  }

  // --- Pokračování na stránce vyhledávání -------------------------------

  function resumeOnSearchPage(t) {
    if (Date.now() - t.created > TASK_MAX_AGE) return clearTask();
    showStatus(t);
    if (!isValidListing(document) && !readItems(document).length) {
      // Ani skutečná stránka nevrátila výsledky (např. ověření, výpadek): nehlásíme „není“.
      clearTask();
      clearAutoplay();
      removeStatus();
      setNotice('Přehraj.to teď nevrátilo výsledky vyhledávání. Zkuste to prosím za chvíli znovu.', t);
      showPendingNotice();
      return;
    }
    // Skutečná stránka je spolehlivá: prázdný výpis znamená, že díl opravdu není.
    run(t, readItems(document)).catch((err) => {
      console.error('[Další díl]', err);
      clearTask();
      clearAutoplay();
      removeStatus();
    });
  }

  // --- Vyhledávání ------------------------------------------------------

  async function fetchResults(query) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(searchUrl(query), { credentials: 'include', cache: 'no-store' });
        if (res.ok) {
          const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
          const items = readItems(doc);
          if (items.length || isValidListing(doc)) return { ok: true, items };
        }
      } catch (e) {
        log('Chyba při hledání', query, e);
      }
      if (attempt === 0) await sleep(1200);
    }
    return { ok: false, items: [] };
  }

  // Platná stránka výsledků má výpis i lištu filtrů (i když nic nenašla).
  function isValidListing(doc) {
    return !!(
      doc.querySelector('#snippet-videoListing-videoListingWrapper') &&
      doc.querySelector('#snippet-videoListing-filterBar, .video-listing__filters-bar')
    );
  }

  function readItems(doc) {
    const items = [];
    const seen = new Set();
    doc.querySelectorAll('a.video--link').forEach((a) => {
      const href = a.getAttribute('href');
      const t = a.getAttribute('title') || (a.querySelector('h3') || {}).textContent || '';
      if (!href || !t.trim()) return;
      const abs = new URL(href, location.origin).href;
      if (seen.has(abs)) return;
      seen.add(abs);
      items.push({ href: abs, title: t.trim() });
    });
    return items;
  }

  function searchUrl(query) {
    return `${location.origin}/hledej/${encodeURIComponent(query)}`;
  }

  function navigate(href) {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    location.href = href;
  }

  // --- Uložený stav -----------------------------------------------------

  function saveTask(t) {
    sessionStorage.setItem(TASK_KEY, JSON.stringify(t));
  }
  function loadTask() {
    try {
      return JSON.parse(sessionStorage.getItem(TASK_KEY) || 'null');
    } catch (_) {
      return null;
    }
  }
  function clearTask() {
    sessionStorage.removeItem(TASK_KEY);
  }
  function setNotice(text, t) {
    const detail = t && t.tried.length ? 'Zkoušené dotazy (počet výsledků): ' + t.tried.join(', ') : '';
    sessionStorage.setItem(NOTICE_KEY, JSON.stringify({ text, detail, time: Date.now() }));
  }

  // --- Stránka a tlačítka -----------------------------------------------

  function getVideoTitle() {
    if (!document.querySelector('#video-detail-section, #content_video')) return null;
    const h1 = document.querySelector('#video-detail-section h1, h1.title');
    let t = h1 ? (h1.querySelector('span') || h1).textContent : '';
    if (!t) t = document.title.replace(/\s*-\s*online ke zhlédnutí.*$/i, '');
    return t.trim() || null;
  }

  function createButtons(kind) {
    const box = document.createElement('div');
    box.id = 'prehrajto-dalsi-dil-box';
    const state = { box, busy: false };
    const mk = (parent, cls, html, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pdd-btn ' + cls;
      b.innerHTML = html;
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      });
      parent.appendChild(b);
      return b;
    };
    if (kind === 'episode' || kind === 'film') {
      const row = document.createElement('div');
      row.className = 'pdd-row';
      box.appendChild(row);
      state.row = row;
      if (kind === 'episode') {
        state.prev = mk(row, 'pdd-prev', '<span class="pdd-arrow">◀</span><span class="pdd-main"></span><span class="pdd-sub"></span>', () => start('prev'));
        state.next = mk(row, 'pdd-next', '<span class="pdd-main"></span><span class="pdd-sub"></span><span class="pdd-arrow">▶</span>', () => start('next'));
      } else {
        state.filmPrev = mk(row, 'pdd-prev pdd-film-prev', '<span class="pdd-arrow">◀</span><span class="pdd-main"></span><span class="pdd-sub"></span>', () => start('filmPrev'));
        state.film = mk(row, 'pdd-next pdd-film', '<span class="pdd-main"></span><span class="pdd-sub"></span><span class="pdd-arrow">▶</span>', () => start('film'));
      }
    }
    state.link = mk(box, 'pdd-link', '<span class="pdd-main">Odkaz na video</span><span class="pdd-arrow">↗</span>', openVideoLink);
    state.link.title = 'Otevře přímý odkaz na video tohoto dílu v nové kartě';
    return state;
  }

  // Přímý odkaz na soubor videa (src prvku <video id="content_video_html5_api">).
  function getVideoSrc() {
    const ok = (u) => u && /^https?:/i.test(u) ? u : null;
    const v = document.querySelector('#content_video_html5_api') || document.querySelector('#content_video video, video');
    if (v) {
      const s = ok(v.currentSrc) || ok(v.getAttribute('src')) || ok((v.querySelector('source[src]') || {}).src);
      if (s) return new URL(s, location.href).href;
    }
    // Záloha: adresa ze skriptu stránky (přehrávač ještě nemusí být připravený).
    for (const sc of document.querySelectorAll('script:not([src])')) {
      const m = sc.textContent.match(/videos\.push\(\{\s*src:\s*"([^"]+)"/) || sc.textContent.match(/\bfile:\s*"(https?:[^"]+)"/);
      if (m) {
        try {
          return JSON.parse('"' + m[1] + '"');
        } catch (_) {
          return m[1];
        }
      }
    }
    return null;
  }

  function openVideoLink() {
    const src = getVideoSrc();
    const main = ui.link.querySelector('.pdd-main');
    if (!src) {
      main.textContent = 'Odkaz zatím není, spusťte video';
      setTimeout(() => (main.textContent = 'Odkaz na video'), 3000);
      return;
    }
    window.open(src, '_blank', 'noopener');
  }

  function setLabels() {
    if (ui.film) {
      ui.film.querySelector('.pdd-main').textContent = 'Další film';
      ui.film.querySelector('.pdd-sub').textContent = `${movie.number + 1}. díl`;
      ui.film.title = `${movie.series}: ${movie.number + 1}. díl filmu`;
    }
    if (ui.filmPrev) {
      const p = movie.number - 1;
      ui.filmPrev.querySelector('.pdd-main').textContent = 'Předchozí díl filmu';
      ui.filmPrev.querySelector('.pdd-sub').textContent = p >= 1 ? `${p}. díl` : '';
      ui.filmPrev.title = p >= 1 ? `${movie.series}: ${p}. díl filmu` : `${movie.series}: toto je první díl`;
    }
    if (!current) return;
    const { season: S, episode: E } = current;
    ui.prev.querySelector('.pdd-main').textContent = 'Předchozí díl';
    ui.prev.querySelector('.pdd-sub').textContent = E > 1 ? code(S, E - 1) : S > 1 ? `konec série ${S - 1}` : '';
    ui.prev.title = `${current.series}: předchozí díl`;
    ui.next.querySelector('.pdd-main').textContent = 'Další díl';
    ui.next.querySelector('.pdd-sub').textContent = code(S, E + 1);
    ui.next.title = `${current.series}: další díl`;
  }

  function stepTarget(step) {
    if (step.type === 'ep') return code(step.season, step.episode);
    if (step.type === 'film') return `${step.number}. díl`;
    return `série ${step.season}`;
  }

  function dirLabel(dir) {
    return dir === 'film' ? 'další film' : dir === 'filmPrev' ? 'předchozí díl filmu' : dir === 'next' ? 'další díl' : 'předchozí díl';
  }

  function progress(t, step) {
    const target = stepTarget(step);
    if (ui) {
      const b = ui[t.dir];
      b.querySelector('.pdd-main').textContent = 'Hledám…';
      b.querySelector('.pdd-sub').textContent = target;
    }
    const st = document.getElementById('prehrajto-dalsi-dil-status');
    if (st) st.textContent = `Hledám ${dirLabel(t.dir)}: ${target}…`;
  }

  function showStatus(t) {
    const box = document.createElement('div');
    box.id = 'prehrajto-dalsi-dil-status';
    box.className = 'pdd-toast';
    box.textContent = `Hledám ${dirLabel(t.dir)}…`;
    document.body.appendChild(box);
  }

  function removeStatus() {
    const st = document.getElementById('prehrajto-dalsi-dil-status');
    if (st) st.remove();
  }

  function showPendingNotice() {
    let data;
    try {
      data = JSON.parse(sessionStorage.getItem(NOTICE_KEY) || 'null');
    } catch (_) {
      data = null;
    }
    if (!data) return;
    sessionStorage.removeItem(NOTICE_KEY);
    if (Date.now() - data.time > 60000) return;
    const old = document.getElementById('prehrajto-dalsi-dil-notice');
    if (old) old.remove();
    const box = document.createElement('div');
    box.id = 'prehrajto-dalsi-dil-notice';
    box.className = 'pdd-toast';
    box.textContent = data.text;
    if (data.detail) {
      const d = document.createElement('div');
      d.className = 'pdd-detail';
      d.textContent = data.detail;
      box.appendChild(d);
    }
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'pdd-close';
    close.textContent = '×';
    close.addEventListener('click', () => box.remove());
    box.appendChild(close);
    document.body.appendChild(box);
  }
})();
