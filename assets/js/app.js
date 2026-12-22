/* =====================================================================
   Marcel Struszczak — interakcje (wszystkie podstrony).
   Bez zależności (Lenis opcjonalnie, tylko myszka). Każdy moduł działa
   osobno — błąd w jednym nie wyłącza reszty strony.
   ===================================================================== */
(() => {
  'use strict';

  /* ---------- ustawienia ---------- */
  // Formularz wysyła przez Web3Forms na marcel.graphicsite@gmail.com (bez aktywacji).
  // Klucz jest publiczny z założenia (Web3Forms tak działa). Ustaw FORM_ENDPOINT = '' aby używać tylko programu pocztowego.
  const FORM_ENDPOINT = 'https://api.web3forms.com/submit';
  const FORM_KEY = '4d55248c-bcb2-4fa6-bcdf-f1ceda8942ff';
  const EMAIL = 'marcel.graphicsite@gmail.com';

  /* ---------- helpers ---------- */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const PAGE = root.dataset.page || 'index';
  // „ogranicz ruch” w systemie: wyłącza tylko duży ruch (paralaksa, przewijanie w bok, pasek z hasłami) — łagodne animacje zostają
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* tryb prywatny */ } }
  };
  const sess = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ok */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* ok */ } }
  };
  const mod = (name, fn) => { try { fn(); } catch (e) { if (window.console) console.warn('[' + name + ']', e); } };
  const scrollFns = [], resizeFns = [], langHooks = [], hashHandlers = [], liteHooks = [];
  const VER = ((document.currentScript && document.currentScript.src.match(/[?&]v=(\w+)/)) || [])[1] || '';
  // tryb lekki: słabszy sprzęt dostaje tańsze efekty — animacje zostają, znika to, co obciąża GPU
  const isLite = () => root.classList.contains('lite');
  const setLite = () => {
    if (isLite()) return;
    root.classList.add('lite');
    try { sessionStorage.setItem('ms-lite', '1'); } catch (e) { /* ok */ }
    liteHooks.forEach(f => { try { f(); } catch (e) { /* ok */ } });
  };
  let ticking = false;
  const runScroll = () => { ticking = false; scrollFns.forEach(f => { try { f(); } catch (e) { /* ok */ } }); };
  const requestScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(runScroll); } };
  const ARRIVING = root.classList.contains('is-arriving');
  const INTRO = root.classList.contains('is-intro'); // pierwsze wejście na stronę główną: logo, potem kurtyna
  let lenis = null;
  let gateOpen = false, openGate;
  const gate = new Promise(r => { openGate = () => { gateOpen = true; r(); }; }); // start animacji wejścia (po kurtynie)
  const menuCtl = { open: false, set() {} };

  /* ---------- karta graficzna: bez sprzętowej akceleracji (albo z programowym sterownikiem) = od razu tryb lekki ---------- */
  // Wtedy rozmycia, ziarno i ciągłe tło liczy procesor i strona się tnie — sprawdzamy raz na sesję, zanim cokolwiek ruszy.
  mod('gpu', () => {
    if (isLite() || sess.get('ms-gpu')) return;
    let soft = false;
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl', { failIfMajorPerformanceCaveat: true }) || c.getContext('experimental-webgl', { failIfMajorPerformanceCaveat: true });
      if (!gl) soft = true;
      else {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const r = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
        if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(r)) soft = true;
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      }
    } catch (e) { soft = false; }
    if (soft) setLite(); else sess.set('ms-gpu', '1');
  });

  /* ---------- mapa podstron (kolejność = kierunek przejścia) ---------- */
  const ORDER = { index: 0, prace: 1, uslugi: 2, cennik: 3, 'o-mnie': 4, kontakt: 5, 'luxe-salon': 6, 'vesper-barber': 6, 'zar-burger': 6, poradnik: 6, 'ile-kosztuje-strona-internetowa': 6.5, 'strona-internetowa-czy-facebook': 6.5, 'jak-zdobyc-opinie-google': 6.5, 'polityka-prywatnosci': 7, 'strony-internetowe-sieradz': 2.5, 'prowadzenie-social-media': 2.5, 'karty-nfc-opinie-google': 2.5, 'strona-internetowa-dla-restauracji': 6.5, 'strona-internetowa-dla-salonu-urody': 6.5, 'jak-zalozyc-wizytowke-google': 6.5, 'landing-page-czy-strona-wizytowka': 6.5, 'czy-twoja-firma-jest-widoczna-w-google': 6.5 };
  const NUMS = { index: '00', prace: '01', uslugi: '02', cennik: '03', 'o-mnie': '04', kontakt: '05', 'luxe-salon': '↗', 'vesper-barber': '↗', 'zar-burger': '↗', poradnik: '06', 'ile-kosztuje-strona-internetowa': '06', 'strona-internetowa-czy-facebook': '06', 'jak-zdobyc-opinie-google': '06', 'polityka-prywatnosci': '07', 'strony-internetowe-sieradz': '02', 'prowadzenie-social-media': '02', 'karty-nfc-opinie-google': '02', 'strona-internetowa-dla-restauracji': '06', 'strona-internetowa-dla-salonu-urody': '06', 'jak-zalozyc-wizytowke-google': '06', 'landing-page-czy-strona-wizytowka': '06', 'czy-twoja-firma-jest-widoczna-w-google': '06' };
  const CONCEPTS = { d94: '94 Detailing', luxe: 'Luxe Salon', vesper: 'Vesper Barber', zar: 'ŻAR Burger' };
  const keyOf = url => {
    const f = url.pathname.split('/').pop();
    if (!f) return 'index';
    const m = f.match(/^([\w-]+)(?:\.html?)?$/i);
    return m ? m[1].toLowerCase() : null;
  };

  /* ---------- i18n ---------- */
  const EN = window.__EN || {};
  const T = window.__T || { pl: {}, en: {} };
  const initLang = (() => {
    let q = null;
    try { q = new URLSearchParams(location.search).get('lang'); } catch (e) { /* ok */ }
    return (q === 'en' || q === 'pl') ? q : (store.get('ms-lang') === 'en' ? 'en' : 'pl');
  })();
  let LANG = initLang;
  const t = () => T[LANG] || T.pl;
  const PL = {};
  $$('[data-i18n]').forEach(el => { const k = el.dataset.i18n; if (!(k in PL)) PL[k] = el.innerHTML; });
  const PL_ATTR = new Map();
  $$('[data-i18n-attr]').forEach(el => {
    const m = {};
    el.dataset.i18nAttr.split(';').forEach(p => { const a = p.split(':')[0]; m[a] = el.getAttribute(a); });
    PL_ATTR.set(el, m);
  });
  const group = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, LANG === 'en' ? ',' : ' ');

  /* ---------- nagłówki: podział na słowa (wjeżdżają po kolei) ---------- */
  function splitWords(el) {
    let i = 0;
    const walk = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const wi = document.createElement('span'); wi.className = 'wi';
            wi.style.setProperty('--i', i++); wi.textContent = p;
            w.appendChild(wi); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
  }
  $$('[data-split]').forEach(el => { splitWords(el); el.dataset.lang = 'pl'; });

  function applyLang(l) {
    LANG = l === 'en' ? 'en' : 'pl';
    root.lang = LANG;
    $$('[data-i18n]').forEach(el => {
      const v = LANG === 'en' ? EN[el.dataset.i18n] : PL[el.dataset.i18n];
      if (v == null) return;
      if (el.hasAttribute('data-split')) {
        if (el.dataset.lang !== LANG) { el.innerHTML = v; splitWords(el); el.dataset.lang = LANG; }
      } else if (el.innerHTML !== v) el.innerHTML = v;
    });
    PL_ATTR.forEach((m, el) => {
      el.dataset.i18nAttr.split(';').forEach(p => {
        const [a, k] = p.split(':');
        const v = LANG === 'en' ? EN[k] : m[a];
        if (v != null) el.setAttribute(a, v);
      });
    });
    $$('[data-num]').forEach(el => { el.textContent = group(+el.dataset.num); });
    const L = t();
    if (L.titles && L.titles[PAGE]) document.title = L.titles[PAGE];
    const md = $('meta[name="description"]');
    if (md && L.descs && L.descs[PAGE]) md.setAttribute('content', L.descs[PAGE]);
    $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    $$('.lang').forEach(g => g.classList.toggle('is-en', LANG === 'en'));
    root.classList.toggle('lang-en', LANG === 'en');
    langHooks.forEach(f => { try { f(); } catch (e) { /* ok */ } });
  }

  /* ---------- toast ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  const toast = msg => {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('in');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('in'), 2600);
  };

  /* ---------- przewijanie ---------- */
  function scrollToY(y, instant) {
    if (lenis) { lenis.scrollTo(y, instant ? { immediate: true } : { duration: 1.2 }); return; }
    if (instant || RM) {
      const prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, y);
      root.style.scrollBehavior = prev;
    } else window.scrollTo({ top: y, behavior: 'smooth' });
  }
  function scrollToEl(el, instant) {
    if (!el) return;
    scrollToY(Math.max(0, el.getBoundingClientRect().top + scrollY - 76), instant);
  }
  function handleHash(hash) {
    const id = decodeURIComponent((hash || '').slice(1));
    if (!id) return;
    for (const h of hashHandlers) if (h(id)) return;
    scrollToEl(document.getElementById(id));
  }

  /* ---------- reveal ---------- */
  mod('reveal', () => {
    const els = $$('.reveal, [data-split], .foot__word');
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0, rootMargin: '0px 0px -8% 0px' });
    gate.then(() => els.forEach(el => io.observe(el)));
  });
  window.__msReady = true;

  /* =====================================================================
     PRZEJŚCIA MIĘDZY PODSTRONAMI
     Kurtyna wjeżdża z etykietą strony docelowej (numer, nazwa, hasło),
     a nowa strona startuje zasłonięta tą samą etykietą i ją odsłania.
     Kierunek zależy od kolejności podstron: dalej = z dołu, wstecz = z góry.
     ===================================================================== */
  // Kurtyna jedzie na transform (GPU) — płynnie także na słabych telefonach.
  // Napis stoi w miejscu i ma stały rozmiar; podpis rysuje się jak pasek ładowania
  // (postęp liczony od chwili kliknięcia, więc na nowej stronie rysuje się dalej bez skoku).
  let leaving = false;
  const LEAVE_MS = 680;
  function goTo(href, key) {
    if (leaving) return;
    const curtain = $('#curtain');
    if (!curtain) { location.href = href; return; }
    leaving = true;
    const L = (t().pages || {})[key] || { t: key, s: '' };
    const cT = $('.curtain__t', curtain);
    $('.curtain__n', curtain).textContent = `(${NUMS[key] || '—'})`;
    cT.textContent = L.t;
    cT.classList.toggle('is-long', String(L.t).length > 9);
    $('.curtain__s', curtain).textContent = L.s;
    const oTo = key in ORDER ? ORDER[key] : 9, oFrom = PAGE in ORDER ? ORDER[PAGE] : 0;
    const dir = oTo < oFrom ? 'back' : 'fwd';
    root.classList.remove('is-arriving', 'is-revealing');
    root.setAttribute('data-dir', dir);
    // kontekst: podkreślenie w menu od razu przeskakuje na cel
    $$('[data-nav]').forEach(l => l.classList.toggle('is-active', l.dataset.nav === key));
    if (menuCtl.open) menuCtl.set(false);
    if (lenis) lenis.stop();
    const cur = $('#cursor');
    if (cur) { cur.classList.remove('view', 'big'); cur.classList.add('dark', 'lock'); }
    const t0 = Date.now();
    void curtain.offsetWidth;
    root.classList.add('is-leaving');
    if (window.__msSig) window.__msSig.start(t0);
    sess.set('ms-nav', JSON.stringify({ to: key, from: PAGE, dir, t: t0 }));
    setTimeout(() => { location.href = href; }, LEAVE_MS);
  }

  mod('links', () => {
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      const raw = a.getAttribute('href') || '';
      if (/^(mailto:|tel:|javascript:)/i.test(raw) || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
      let url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin) return;
      const key = keyOf(url);
      if (url.pathname === location.pathname || (key && key === PAGE)) {
        e.preventDefault();
        if (menuCtl.open) menuCtl.set(false);
        if (url.hash && url.hash.length > 1) {
          if (location.hash !== url.hash) { try { history.pushState(null, '', url.hash); } catch (err) { /* ok */ } }
          handleHash(url.hash);
        } else scrollToY(0);
        return;
      }
      if (!key || !(key in ORDER)) return;
      e.preventDefault();
      goTo(url.href, key);
    });
    addEventListener('popstate', () => handleHash(location.hash));
  });

  /* ---------- wejście na stronę zza kurtyny ---------- */
  // podpis dorysowuje się do końca, dopiero potem kurtyna odsłania stronę
  let revealed = false;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    root.classList.add('is-revealing');
    setTimeout(openGate, 200);
    setTimeout(() => { root.classList.remove('is-arriving', 'is-revealing'); root.removeAttribute('data-dir'); }, 880);
  };
  const finishThenReveal = () => {
    const sig = window.__msSig;
    if (sig) sig.finish(reveal); else reveal();
    setTimeout(reveal, 1500); // bezpiecznik
  };
  mod('arrive', () => {
    if (!ARRIVING) { if (!INTRO) openGate(); return; } // przy wejściu bramę otwiera kurtyna (moduł cinema)
    const fonts = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, wait(600)]) : wait(0);
    fonts.then(finishThenReveal, finishThenReveal);
  });

  /* ---------- powrót przyciskiem „wstecz” (bfcache) ---------- */
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    leaving = false;
    sess.del('ms-nav');
    const c = $('#curtain');
    if (menuCtl.open) menuCtl.set(false);
    $$('[data-nav]').forEach(l => l.classList.toggle('is-active', l.dataset.nav === PAGE));
    if (c && root.classList.contains('is-leaving')) {
      root.classList.remove('is-leaving');
      root.classList.add('is-arriving');
      root.setAttribute('data-dir', 'back');
      revealed = false;
      finishThenReveal();
    }
    const cu = $('#cursor');
    if (cu) cu.classList.remove('lock', 'dark');
    if (lenis) lenis.start();
  });

  /* ---------- wstępne pobieranie podstron (przejście startuje od razu) ---------- */
  mod('prefetch', () => {
    const done = new Set([location.pathname]);
    const pf = a => {
      let url;
      try { url = new URL(a.href, location.href); } catch (e) { return; }
      if (url.origin !== location.origin) return;
      const key = keyOf(url);
      if (!key || !(key in ORDER) || done.has(url.pathname)) return;
      done.add(url.pathname);
      const l = document.createElement('link');
      l.rel = 'prefetch'; l.href = url.pathname;
      document.head.appendChild(l);
    };
    const on = e => { const a = e.target.closest && e.target.closest('a[href]'); if (a) pf(a); };
    document.addEventListener('pointerover', on, { passive: true });
    document.addEventListener('touchstart', on, { passive: true });
    document.addEventListener('focusin', on);
    const idle = window.requestIdleCallback || (f => setTimeout(f, 1800));
    idle(() => { const n = $('a.next'); if (n) pf(n); });
  });

  /* ---------- świeża wersja podstrony (tuż po aktualizacji strony) ---------- */
  // GitHub Pages pozwala przeglądarce trzymać podstronę w pamięci do 10 minut, a wstępne pobieranie
  // (wyżej) bierze ją jeszcze wcześniej. Tuż po aktualizacji część podstron mogłaby więc pokazać starą
  // wersję (np. stare menu), a część nową. W tle pytamy serwer o datę podstrony: jeśli jest nowsza
  // niż ta, którą widać, odświeżamy raz (znacznik w sessionStorage — bez ryzyka pętli).
  mod('fresh', () => {
    if (!window.fetch || !/^https?:$/.test(location.protocol)) return;
    const seen = Date.parse(document.lastModified);
    if (!seen) return;
    const check = () => fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then(r => {
      const lm = Date.parse(r.headers.get('last-modified') || '');
      if (!r.ok || !lm || lm - seen < 2000) return;
      const key = 'ms-fresh' + location.pathname, v = String(lm);
      if (sess.get(key) === v) return;
      sess.set(key, v);
      if (sess.get(key) === v) location.reload();
    }).catch(() => { /* offline — zostaje to, co jest */ });
    (window.requestIdleCallback || (f => setTimeout(f, 1200)))(check, { timeout: 3000 });
  });

  /* ---------- wejście na stronę (pierwsza wizyta w sesji na stronie głównej) ---------- */
  // Kurtyna stoi zamknięta, a logo pisze się piórem — od ogonka „M”, litera po literze, tak jak pisze się je ręką
  // (SVG w index.html i animacja CSS cinPen; trasę pióra liczą _zrodla/intro_pioro.py i zbuduj_intro.py).
  // Tu tylko czekamy, aż pióro skończy i strona się wczyta (najdłużej ~5,5 s od wejścia; jeśli dłużej — napis
  // spokojnie „oddycha”). Potem logo gaśnie w miejscu i kurtyna rozsuwa się jak dawniej. Klik albo klawisz przyspiesza.
  mod('cinema', () => {
    const c = $('#cinema');
    if (!c) return;
    if (root.classList.contains('no-cinema') || !INTRO) {
      root.classList.remove('is-intro', 'no-scroll');
      if (root.classList.contains('no-cinema')) c.remove(); else setTimeout(() => c.remove(), RM ? 0 : 1700);
      return;
    }
    const since = () => (window.performance && performance.now ? performance.now() : 0);
    const MAX = 5500, HOLD = 300; // HOLD: chwila na całe napisane logo, zanim zgaśnie
    const anims = () => (c.getAnimations ? c.getAnimations({ subtree: true }) : []);
    let gone = false, breathe = 0, hurry;
    const hurried = new Promise(r => { hurry = r; });
    const skip = () => { anims().forEach(a => { try { a.playbackRate = 5; } catch (e) { /* stara przeglądarka */ } }); hurry(); };
    const open = () => {
      if (gone) return;
      gone = true;
      clearTimeout(breathe);
      c.classList.add('go');
      root.classList.remove('no-scroll');
      setTimeout(() => { root.classList.remove('is-intro'); openGate(); }, 300); // razem z ruszeniem kurtyny
      setTimeout(() => { const tc = $('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', '#f4f3ef'); }, 850); // pasek przeglądarki znów kremowy, gdy kurtyna w połowie
      setTimeout(() => c.remove(), 1600);
      c.removeEventListener('click', skip);
      removeEventListener('keydown', skip);
    };
    setTimeout(open, MAX + 3000); // bezpiecznik: strona nigdy nie zostaje zasłonięta (nawet gdyby coś niżej się wysypało)
    c.addEventListener('click', skip);
    addEventListener('keydown', skip);
    // pióro rusza, gdy procesor jest wolny (po starcie skryptów) — inaczej na słabym telefonie pierwsze pociągnięcia by się cięły
    (window.requestIdleCallback || (f => setTimeout(f, 50)))(() => c.classList.add('pen'), { timeout: 350 });
    // koniec pisania = koniec wszystkich pociągnięć pióra (cinPen); bez Web Animations API — czas z data-koniec SVG
    const fill = anims().filter(a => a.animationName === 'cinPen');
    const svg = $('.cin__svg', c), end = (svg && parseFloat(svg.getAttribute('data-koniec'))) || 2.5;
    const filled = fill.length ? Promise.all(fill.map(a => a.finished.catch(() => {}))) : wait(Math.max(0, end * 1000 + 200 - since()));
    const done = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    const page = Promise.race([Promise.all([done, fonts]), wait(Math.max(0, MAX - since())), hurried]);
    filled.then(() => {
      breathe = setTimeout(() => c.classList.add('is-wait'), 600);
      return Promise.all([Promise.race([wait(HOLD), hurried.then(() => wait(60))]), page]);
    }).then(open, open);
  });

  /* ---------- żywe tło: miękkie światło na papierze (canvas w małej rozdzielczości) ---------- */
  mod('bg', () => {
    const cv = $('.bg__cv');
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d', { alpha: false });
    const SC = 0.12;
    const P = {
      index: [[0.14, 0.10], [0.84, 0.34], [0.38, 0.92]],
      prace: [[0.78, 0.14], [0.18, 0.62], [0.70, 0.96]],
      uslugi: [[0.30, 0.88], [0.72, 0.12], [0.06, 0.30]],
      cennik: [[0.88, 0.78], [0.26, 0.20], [0.60, 0.44]],
      'o-mnie': [[0.08, 0.60], [0.62, 0.84], [0.90, 0.08]],
      kontakt: [[0.62, 0.06], [0.10, 0.24], [0.84, 0.86]]
    };
    const B = [
      { r: 0.80, c: '222,217,203', a: 0.85, f: [0.000071, 0.000053], ph: [0.0, 1.7], amp: [0.08, 0.07] },
      { r: 0.64, c: '255,255,252', a: 0.95, f: [0.000047, 0.000061], ph: [2.1, 0.4], amp: [0.09, 0.08] },
      { r: 0.58, c: '210,207,196', a: 0.58, f: [0.000059, 0.000043], ph: [4.2, 2.9], amp: [0.10, 0.06] }
    ];
    const from = P[root.dataset.bg] || P[PAGE] || P.index;
    const to = P[PAGE] || P.index;
    root.dataset.bg = PAGE;
    let blendStart = 0, W = 0, H = 0, vt = Date.now(), lastReal = 0;
    const size = () => {
      const w = Math.max(48, Math.round(innerWidth * SC)), h = Math.max(48, Math.round(innerHeight * SC));
      if (w === W && h === H) return;
      W = w; H = h; cv.width = W; cv.height = H;
    };
    size();
    let lx = -1, ly = -1, tlx = -1, tly = -1, la = 0;
    if (FINE && !RM) {
      addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        tlx = e.clientX; tly = e.clientY;
        if (lx < 0) { lx = tlx; ly = tly; }
      }, { passive: true });
    }
    const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const draw = now => {
      // „czas tła” płynie tylko, gdy rysujemy — po pauzie nie ma przeskoku
      vt += lastReal ? Math.min(66, now - lastReal) : 0;
      lastReal = now;
      const time = vt;
      if (!blendStart && gateOpen) blendStart = now;
      const k = from === to ? 1 : (blendStart ? ease(clamp((now - blendStart) / 2400, 0, 1)) : 0);
      ctx.fillStyle = '#f4f3ef';
      ctx.fillRect(0, 0, W, H);
      const M = Math.max(W, H);
      const doc = document.documentElement;
      const prog = clamp(scrollY / Math.max(1, doc.scrollHeight - innerHeight), 0, 1);
      B.forEach((b, i) => {
        const bx = lerp(from[i][0], to[i][0], k), by = lerp(from[i][1], to[i][1], k);
        const dx = RM ? 0 : Math.sin(time * b.f[0] + b.ph[0]) * b.amp[0];
        const dy = RM ? 0 : Math.cos(time * b.f[1] + b.ph[1]) * b.amp[1];
        const x = (bx + dx) * W, y = (by + dy - prog * 0.22 * (i === 1 ? -1 : 1)) * H;
        const r = b.r * M * (1 + (RM ? 0 : Math.sin(time * b.f[0] * 1.3 + i) * 0.06));
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${b.c},${b.a})`);
        g.addColorStop(1, `rgba(${b.c},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      });
      if (tlx >= 0) {
        lx = lerp(lx, tlx, 0.09); ly = lerp(ly, tly, 0.09); la = Math.min(0.5, la + 0.02);
        const x = lx * SC, y = ly * SC, r = M * 0.34;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255,255,255,${la.toFixed(3)})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    };
    resizeFns.push(() => { size(); draw(performance.now()); });
    if (RM) { draw(performance.now()); return; }
    // Komputer: stały, powolny ruch (30 kl./s). Telefon i słabszy sprzęt: rysuje tylko, gdy coś
    // się dzieje (wejście na stronę, przewijanie) — tło dalej żyje, a procesor i bateria odpoczywają.
    let last = 0, raf = 0, until = 0;
    const continuous = () => FINE && !isLite();
    const loop = now => {
      raf = 0;
      if (document.hidden || leaving) return;
      if (now - last >= (continuous() ? 33 : 50)) { last = now; draw(now); }
      if (continuous() || now < until) raf = requestAnimationFrame(loop);
    };
    const kick = ms => {
      until = Math.max(until, performance.now() + (ms || 0));
      if (!raf) raf = requestAnimationFrame(loop);
    };
    draw(performance.now());
    kick(0);
    scrollFns.push(() => { if (!isLite()) kick(260); }); // tryb lekki: tło nie przelicza się przy każdym przewinięciu
    gate.then(() => kick(2700));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(0); });
    addEventListener('pageshow', e => { if (e.persisted) kick(2700); });
    liteHooks.push(() => kick(0));
  });

  /* ---------- nawigacja ---------- */
  mod('nav', () => {
    const nav = $('#nav');
    if (!nav) return;
    let prevY = scrollY, down = 0, up = 0;
    scrollFns.push(() => {
      const y = scrollY, dy = y - prevY;
      prevY = y;
      nav.classList.toggle('is-scrolled', y > 20);
      if (dy > 0) { down += dy; up = 0; } else if (dy < 0) { up -= dy; down = 0; }
      if (menuCtl.open) { nav.classList.remove('is-hidden'); return; }
      if (y > 560 && down > 70) nav.classList.add('is-hidden');
      if (up > 26 || y < 560) nav.classList.remove('is-hidden');
    });
    nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));
  });

  /* ---------- menu mobilne ---------- */
  mod('menu', () => {
    const btn = $('#menuBtn'), m = $('#mmenu');
    if (!btn || !m) return;
    const label = () => { btn.textContent = menuCtl.open ? t().menuClose : t().menu; };
    menuCtl.set = v => {
      menuCtl.open = v;
      m.classList.toggle('is-open', v);
      if (v) m.removeAttribute('inert'); else m.setAttribute('inert', '');
      btn.setAttribute('aria-expanded', String(v));
      root.classList.toggle('no-scroll', v);
      if (lenis) { if (v) lenis.stop(); else if (!leaving) lenis.start(); }
      label();
    };
    btn.addEventListener('click', () => menuCtl.set(!menuCtl.open));
    addEventListener('keydown', e => { if (e.key === 'Escape' && menuCtl.open) { menuCtl.set(false); btn.focus(); } });
    const wide = matchMedia('(min-width: 1024px)');
    const onWide = e => { if (e.matches && menuCtl.open) menuCtl.set(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);
    langHooks.push(label);
  });

  /* ---------- pasek postępu ---------- */
  mod('progress', () => {
    const bar = $('#progress');
    if (!bar) return;
    let docH = 0;
    const measure = () => { docH = root.scrollHeight; };
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
    scrollFns.push(() => {
      if (!docH || !('ResizeObserver' in window)) measure();
      const h = docH - innerHeight;
      bar.style.transform = `scaleX(${h > 0 ? clamp(scrollY / h, 0, 1).toFixed(4) : 0})`;
    });
  });

  /* ---------- start: przypięte intro (nazwisko stoi, napisy w tle jadą) ---------- */
  mod('pin', () => {
    const pin = $('#pin');
    if (!pin) return;
    const ghosts = $$('.ghost-row', pin), blobs = $$('.blob', pin);
    let last = -1;
    // napisy w tle: przesunięcie od przewijania (xs, % szerokości wiersza) + dryf w bezruchu (ds, px)
    const xs = ghosts.map((g, i) => (i % 2 ? -34 : 0)), ds = ghosts.map(() => 0);
    const paint = () => ghosts.forEach((g, i) => {
      g.style.transform = `translate3d(${xs[i].toFixed(3)}%,0,0)` + (ds[i] ? ` translate3d(${ds[i].toFixed(1)}px,0,0)` : '');
    });
    // 0 = sekcja dopiero wchodzi od dołu ekranu, 1 = właśnie wyszła górą
    const upd = () => {
      if (RM) return;
      const r = pin.getBoundingClientRect(), p = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
      if (Math.abs(p - last) < 0.0005) return;
      last = p;
      ghosts.forEach((g, i) => { xs[i] = i % 2 === 0 ? -p * 34 : (p - 1) * 34; });
      paint();
      blobs.forEach((b, i) => {
        const d = i % 2 === 0 ? 1 : -1;
        b.style.transform = `translate3d(${(d * p * 60).toFixed(1)}px,${(d * p * -42).toFixed(1)}px,0) scale(${(1 + p * 0.35).toFixed(3)})`;
      });
    };
    scrollFns.push(upd);
    upd();

    // bezruch: po 10 s bez przewijania, myszki, dotyku i klawiatury napisy w tle same jadą dalej, tak jak przy
    // przewijaniu (co drugi w lewo, co drugi w prawo); dowolny ruch łagodnie je zatrzymuje. Tylko gdy widać początek
    // strony i karta jest na wierzchu; bez „ogranicz ruch” i w trybie lekkim nic nie jedzie.
    if (RM || !ghosts.length) return;
    const IDLE = 10000, SPEED = 0.032; // ms bezruchu; prędkość w szerokościach ekranu na sekundę
    let lastAct = performance.now(), timer = 0, drifting = false, v = 0, raf = 0, prev = 0, vis = false, per = [];
    const period = g => { // szerokość jednego „Marcel Struszczak · ” — o tyle napis może przeskoczyć bez śladu
      const t = g.firstChild, txt = t && t.nodeType === 3 ? t.textContent : '', k = txt.indexOf(txt.slice(0, 6), 1);
      if (k < 1) return 0;
      const r = document.createRange();
      r.setStart(t, 0); r.setEnd(t, k);
      return r.getBoundingClientRect().width;
    };
    const step = now => {
      const dt = Math.min(64, now - (prev || now)) / 1000;
      prev = now;
      v += ((drifting ? 1 : 0) - v) * Math.min(1, dt * (drifting ? 0.8 : 3)); // łagodny rozbieg i hamowanie
      const px = v * SPEED * innerWidth * dt;
      ghosts.forEach((g, i) => {
        ds[i] += i % 2 ? px : -px;
        if (per[i] > 0) ds[i] -= per[i] * Math.ceil(ds[i] / per[i]); // zostaje w (−okres, 0]: tekst zawsze pokrywa ekran
      });
      paint();
      if (drifting || v > 0.003) raf = requestAnimationFrame(step); else { raf = 0; prev = 0; v = 0; }
    };
    const arm = () => { clearTimeout(timer); timer = setTimeout(check, Math.max(250, IDLE - (performance.now() - lastAct))); };
    const check = () => {
      if (performance.now() - lastAct < IDLE) return arm();
      if (!vis || document.hidden || isLite()) { lastAct = performance.now(); return arm(); }
      per = ghosts.map(period);
      drifting = true;
      if (!raf) raf = requestAnimationFrame(step);
    };
    const poke = () => { lastAct = performance.now(); if (drifting) { drifting = false; arm(); } };
    ['scroll', 'wheel', 'pointermove', 'pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, poke, { passive: true }));
    document.addEventListener('visibilitychange', poke);
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (!vis) poke(); }).observe($('.pin-stage', pin) || pin);
    arm();
  });

  /* ---------- start: litery nazwiska chudną pod kursorem (tylko myszka; krój zmienny 400–700) ---------- */
  mod('nameWeight', () => {
    const word = $('.pin-word'), stage = word && word.closest('.pin-stage');
    if (!word || !stage || !FINE || RM) return;
    const letters = [];
    Array.from(word.childNodes).forEach(n => {
      if (n.nodeType !== 3) return;
      const f = document.createDocumentFragment();
      Array.from(n.textContent).forEach(ch => {
        const sp = document.createElement('span');
        sp.className = 'pl'; sp.textContent = ch;
        f.appendChild(sp); letters.push(sp);
      });
      n.replaceWith(f);
    });
    const BASE = 700, THIN = 400;
    const cur = letters.map(() => BASE);
    let mx = -1e4, my = -1e4, raf = 0;
    const tick = () => {
      raf = 0;
      // odczyt pozycji przed zapisem (układ policzony w poprzedniej klatce — bez wymuszania)
      const pos = letters.map(l => { const r = l.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      const R = Math.max(140, innerWidth * 0.16);
      let moving = false;
      letters.forEach((l, i) => {
        const d = Math.hypot(pos[i][0] - mx, pos[i][1] - my);
        const k = isLite() ? 0 : Math.max(0, 1 - d / R);
        const target = BASE - (BASE - THIN) * k * k * (3 - 2 * k);
        cur[i] += (target - cur[i]) * 0.16;
        if (Math.abs(target - cur[i]) > 0.6) moving = true; else cur[i] = target;
      });
      letters.forEach((l, i) => { l.style.fontWeight = Math.round(cur[i]); });
      if (moving) raf = requestAnimationFrame(tick);
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
    stage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX; my = e.clientY; go(); }, { passive: true });
    stage.addEventListener('pointerleave', () => { mx = my = -1e4; go(); });
  });

  /* ---------- start: telefon obok okna przewija stronę klienta razem z Twoim przewijaniem ---------- */
  mod('start', () => {
    const dev = $('#startDev'), img = $('#startTel');
    if (!dev || !img || RM) return;
    let last = -1;
    scrollFns.push(() => {
      if (innerWidth < 640) return;
      const p = clamp(scrollY / Math.max(1, innerHeight * 1.05), 0, 1);
      if (Math.abs(p - last) < 0.001) return;
      last = p;
      img.style.transform = `translate3d(0,${(-p * 41).toFixed(2)}%,0)`;
    });
  });

  /* ---------- start: rotujące słowo w nagłówku ---------- */
  mod('rotator', () => {
    const el = $('[data-rotator]');
    if (!el) return;
    let nodes = [], idx = 0, timer = null, visible = true, started = false;
    const build = words => {
      el.innerHTML = '';
      nodes = (words || ['pracuje,']).map((w, i) => {
        const s = document.createElement('span');
        s.className = 'rot__w' + (i === 0 ? ' is-on' : '');
        s.textContent = w;
        el.appendChild(s);
        return s;
      });
      idx = 0;
    };
    const next = () => {
      const c = nodes[idx];
      idx = (idx + 1) % nodes.length;
      const n = nodes[idx];
      c.classList.remove('is-on'); c.classList.add('is-out');
      n.classList.add('no-t'); n.classList.remove('is-out'); void n.offsetWidth;
      n.classList.remove('no-t'); n.classList.add('is-on');
      setTimeout(() => { c.classList.add('no-t'); c.classList.remove('is-out'); void c.offsetWidth; c.classList.remove('no-t'); }, 1050);
    };
    const start = () => { if (!started || timer || !visible || document.hidden || nodes.length < 2) return; timer = setInterval(next, 2600); };
    const stop = () => { clearInterval(timer); timer = null; };
    build(t().rot);
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); else stop(); }).observe(el);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    gate.then(() => setTimeout(() => { started = true; start(); }, 1600));
    langHooks.push(() => { stop(); build(t().rot); start(); });
  });

  /* ---------- belka z hasłami (reaguje na prędkość scrolla) ---------- */
  mod('marquee', () => {
    const band = $('.band'), track = $('[data-marquee]');
    if (!band || !track) return;
    const item = track.firstElementChild;
    let x = 0, w = 0, dir = 1, boost = 0, run = false, last = 0, prevY = scrollY;
    const fill = () => {
      $$('.band__item', track).forEach((n, i) => { if (i) n.remove(); });
      w = item.getBoundingClientRect().width;
      let g = 0;
      while (track.scrollWidth < innerWidth * 2 + w && g++ < 8) track.appendChild(item.cloneNode(true));
    };
    const loop = now => {
      if (!run) return;
      const dt = Math.min(64, now - (last || now));
      last = now;
      boost *= 0.92;
      x -= (0.045 + boost) * dt * dir;
      if (w) { if (x <= -w) x += w; if (x > 0) x -= w; }
      track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      requestAnimationFrame(loop);
    };
    fill();
    scrollFns.push(() => {
      const dy = scrollY - prevY;
      prevY = scrollY;
      if (Math.abs(dy) > 0.5) { dir = dy > 0 ? 1 : -1; boost = clamp(boost + Math.abs(dy) * 0.0022, 0, 0.9); }
    });
    resizeFns.push(fill);
    langHooks.push(fill);
    if (document.fonts) document.fonts.ready.then(fill);
    if (!RM && 'IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !run) { run = true; last = 0; requestAnimationFrame(loop); } else if (!e.isIntersecting) run = false;
      }).observe(band);
    }
  });

  /* ---------- wybrane projekty: poziomy scroll ---------- */
  mod('hs', () => {
    const hs = $('#hs'), track = $('#hsTrack');
    if (!hs || !track) return;
    const count = $('#hsCount'), bar = $('#hsBar'), cards = $$('.pc', track);
    let pin = false, dist = 0;
    const setUI = p => {
      const i = clamp(Math.round(p * (cards.length - 1)), 0, cards.length - 1);
      if (count) count.textContent = `0${i + 1} / 0${cards.length}`;
      if (bar) bar.style.setProperty('--p', (0.25 + p * 0.75).toFixed(3));
    };
    const update = () => {
      if (!pin) return;
      const r = hs.getBoundingClientRect();
      const total = hs.offsetHeight - innerHeight;
      const p = total > 0 ? clamp(-r.top / total, 0, 1) : 0;
      track.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)`;
      setUI(p);
    };
    const setup = () => {
      pin = innerWidth >= 1024 && !RM;
      hs.classList.toggle('hs--pin', pin);
      track.style.transform = '';
      if (pin) {
        const lastCard = cards[cards.length - 1];
        const gut = parseFloat(getComputedStyle(track).paddingRight) || 24;
        dist = Math.max(0, lastCard.offsetLeft + lastCard.offsetWidth + gut - root.clientWidth);
        hs.style.height = (dist + innerHeight) + 'px';
      } else hs.style.height = '';
      update();
    };
    track.addEventListener('scroll', () => {
      if (pin) return;
      const max = track.scrollWidth - track.clientWidth;
      setUI(max > 0 ? track.scrollLeft / max : 0);
    }, { passive: true });
    scrollFns.push(update);
    resizeFns.push(setup);
    setup();
    if (document.fonts) document.fonts.ready.then(setup);
    addEventListener('load', setup);
    // obracające się światło na karcie CTA pracuje tylko, gdy karta jest na ekranie
    const cta = $('.pc--cta', track);
    if (cta && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => cta.classList.toggle('is-vis', e.isIntersecting)).observe(cta);
  });

  /* ---------- karta CTA (prace): obracające się światło tylko, gdy karta jest na ekranie ---------- */
  mod('ctaSpin', () => {
    const cards = $$('.cta-card');
    if (!cards.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-vis', e.isIntersecting)));
    cards.forEach(c => io.observe(c));
  });

  /* ---------- ilustracje usług: animują się tylko, gdy są widoczne ---------- */
  mod('play', () => {
    const els = $$('[data-play]');
    if (!els.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('play', e.isIntersecting)), { threshold: 0.2 });
    gate.then(() => els.forEach(el => io.observe(el)));
  });

  /* ---------- proces: linia rysuje się przy scrollu ---------- */
  mod('steps', () => {
    const wrap = $('#steps');
    if (!wrap) return;
    const line = $('.steps__line', wrap), steps = $$('.step', wrap);
    const dots = steps.map(s => $('.step__dot', s));
    scrollFns.push(() => {
      const r = line.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      const horiz = r.width > r.height;
      const len = Math.max(1, horiz ? r.width : r.height);
      const p = horiz ? clamp((innerHeight * 0.85 - r.top) / (innerHeight * 0.45), 0, 1) : clamp((innerHeight * 0.72 - r.top) / len, 0, 1);
      // najpierw wszystkie odczyty, potem zapisy (bez wymuszania przeliczeń w każdej klatce)
      const pos = dots.map(d => { const b = d.getBoundingClientRect(); return horiz ? b.left + b.width / 2 - r.left : b.top + b.height / 2 - r.top; });
      wrap.style.setProperty('--p', p.toFixed(4));
      steps.forEach((s, i) => s.classList.toggle('is-on', p * len >= pos[i] - 1));
    });
  });

  /* ---------- liczniki ---------- */
  mod('counters', () => {
    const els = $$('[data-count]');
    if (!els.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, to = +el.dataset.count;
      if (to === 0) { el.textContent = to; return; }
      const t0 = performance.now(), dur = 1500;
      const tick = now => {
        const k = clamp((now - t0) / dur, 0, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4)));
        if (k < 1) requestAnimationFrame(tick);
      };
      el.textContent = '0';
      requestAnimationFrame(tick);
    }), { threshold: 0.6 });
    gate.then(() => els.forEach(el => io.observe(el)));
  });

  /* ---------- „następna strona”: słowo wypełnia się atramentem przy dojeżdżaniu do końca ---------- */
  mod('nextFill', () => {
    const w = $('.next__word'), a = w && w.closest('.next');
    if (!w || !a) return;
    let last = -1;
    w.style.setProperty('--nf', '0');
    scrollFns.push(() => {
      const r = a.getBoundingClientRect();
      if (r.top > innerHeight || r.bottom < 0) return;
      const p = clamp((innerHeight - r.top) / (innerHeight * 0.55), 0, 1);
      if (Math.abs(p - last) < 0.004) return;
      last = p;
      w.style.setProperty('--nf', p.toFixed(3));
    });
  });

  /* ---------- o mnie: przesuwający się napis w tle ---------- */
  mod('ghost', () => {
    const g = $('[data-ghost]');
    if (!g || RM) return;
    const sec = g.parentElement;
    scrollFns.push(() => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = (innerHeight - r.top) / (innerHeight + r.height);
      g.style.transform = `translate3d(${(-p * 18).toFixed(2)}%,0,0)`;
    });
  });

  /* ---------- podpis rysuje się jak długopisem ---------- */
  mod('sig', () => {
    $$('svg.sig').forEach(svg => {
      const paths = $$('path', svg);
      if (!paths.length) return;
      const lens = paths.map(p => { try { return p.getTotalLength(); } catch (e) { return 0; } });
      const total = lens.reduce((a, b) => a + b, 0) || 1;
      const onCard = !!svg.closest('.bcard');
      const DUR = onCard ? 1.9 : 2.6;
      let acc = 0;
      paths.forEach((p, i) => {
        const d = Math.max(0.035, lens[i] / total * DUR);
        p.style.setProperty('--len', (lens[i] + 1).toFixed(1));
        p.style.setProperty('--dur', d.toFixed(3) + 's');
        p.style.setProperty('--dl', acc.toFixed(3) + 's');
        acc += d * 0.9;
      });
      svg.classList.add('is-ready');
      if (onCard) return;
      if (!('IntersectionObserver' in window)) { svg.classList.add('is-drawn'); return; }
      const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { io.disconnect(); setTimeout(() => svg.classList.add('is-drawn'), 380); }
      }, { threshold: 0.35 });
      gate.then(() => io.observe(svg));
    });
  });

  /* ---------- cennik: zakładki z przesuwaną kreską ---------- */
  let selectTab = () => {};
  mod('tabs', () => {
    const list = $('.tabs[role="tablist"]');
    if (!list) return;
    const tabs = $$('[role="tab"]', list), ind = $('.tabs__ind', list);
    if (ind) list.classList.add('has-ind');
    const place = () => {
      const c = tabs.find(x => x.getAttribute('aria-selected') === 'true');
      if (!c || !ind) return;
      ind.style.width = c.offsetWidth + 'px';
      ind.style.transform = `translateX(${c.offsetLeft}px)`;
    };
    selectTab = (key, focus) => {
      if (!tabs.some(x => x.dataset.tab === key)) return;
      tabs.forEach(tb => {
        const on = tb.dataset.tab === key;
        tb.setAttribute('aria-selected', String(on));
        tb.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(tb.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
        if (on && focus) tb.focus();
        if (on && list.scrollWidth > list.clientWidth) {
          const left = Math.max(0, tb.offsetLeft - 24);
          try { list.scrollTo({ left, behavior: RM ? 'auto' : 'smooth' }); } catch (e) { list.scrollLeft = left; }
        }
      });
      place();
    };
    tabs.forEach((tb, i) => {
      tb.addEventListener('click', () => {
        selectTab(tb.dataset.tab);
        try { history.replaceState(null, '', '#' + tb.dataset.tab); } catch (e) { /* ok */ }
      });
      tb.addEventListener('keydown', e => {
        let j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); selectTab(tabs[j].dataset.tab, true); }
      });
    });
    hashHandlers.push(id => {
      if (!tabs.some(x => x.dataset.tab === id)) return false;
      selectTab(id);
      scrollToEl($('#pakiety'));
      return true;
    });
    const h = decodeURIComponent(location.hash.slice(1));
    if (h && tabs.some(x => x.dataset.tab === h)) {
      selectTab(h);
      requestAnimationFrame(() => scrollToEl($('#pakiety'), true));
    }
    place();
    resizeFns.push(place);
    langHooks.push(() => requestAnimationFrame(place));
    if (document.fonts) document.fonts.ready.then(place);
  });

  /* ---------- zapytanie o wycenę: zbiera potrzeby i czas realizacji (bez kwot) ---------- */
  let lastSummary = '', calcRender = () => {}, S = { on: {} };
  mod('calc', () => {
    const calcEl = $('#calc');
    if (!calcEl) return;
    const days = k => { const c = $(`[data-pkg="${k}"]`); return (c && c.dataset.days) || ''; };
    S = { on: { www: true, social: false, nfc: false }, subpages: 0, cards: 1, stickers: 0 };
    const val = name => { const i = $(`input[name="${name}"]:checked`, calcEl); return i ? i.value : null; };
    const chk = name => $(`input[name="${name}"]`, calcEl).checked;
    $$('.cg', calcEl).forEach(g => {
      const key = g.dataset.group, sw = $('.sw', g);
      $('[data-toggle]', g).addEventListener('click', () => {
        S.on[key] = !S.on[key];
        g.classList.toggle('is-on', S.on[key]);
        sw.setAttribute('aria-checked', String(S.on[key]));
        calcRender();
      });
    });
    $$('[data-stepper]', calcEl).forEach(st => {
      const key = st.dataset.stepper, out = $('output', st);
      const [minus, plus] = $$('button', st);
      const sync = () => { out.textContent = S[key]; minus.disabled = S[key] <= 0; plus.disabled = S[key] >= 20; };
      st.addEventListener('click', e => {
        const b = e.target.closest('[data-step]');
        if (!b) return;
        S[key] = clamp(S[key] + +b.dataset.step, 0, 20); sync(); calcRender();
      });
      sync();
    });
    calcEl.addEventListener('change', () => calcRender());
    calcRender = () => {
      const L = t().calc, lines = [];
      let time = '—';
      if (S.on.www) {
        const pk = val('pkg'), d = days(pk);
        if (d) {
          const [a, b] = d.split('-').map(Number);
          time = chk('express') ? `${Math.ceil(a / 2)}–${Math.ceil(b / 2)} ${L.days}` : `${a}–${b} ${L.days}`;
        } else time = L.tbd;
        lines.push([L.names[pk], time]);
        if (S.subpages) lines.push([L.subpages, `× ${S.subpages}`]);
        if (chk('lang')) lines.push([L.lang, '']);
        if (chk('graphics')) lines.push([L.graphics, '']);
        if (chk('express')) lines.push([L.express, '']);
        if (chk('hosting')) lines.push([L.host, '']);
      }
      if (S.on.social) {
        const sp = val('spkg'), pl = val('plat');
        lines.push([`${L.social} ${sp === 'pro' ? 'Pro' : 'Start'}`, pl === 'fb' ? 'Facebook' : 'Facebook + Instagram']);
      }
      if (S.on.nfc) {
        if (S.cards) lines.push([L.card, `× ${S.cards}`]);
        if (S.stickers) lines.push([L.sticker, `× ${S.stickers}`]);
      }
      $('#sumTime').textContent = time;
      $('#sumLines').innerHTML = lines.length
        ? lines.map(([a, b]) => `<li><span>${a}</span><b>${b || '✓'}</b></li>`).join('')
        : `<li><span>${L.empty}</span></li>`;
      lastSummary = lines.length ? `${L.mailIntro}\n${lines.map(([a, b]) => `• ${a}${b ? ': ' + b : ''}`).join('\n')}` : '';
    };
    langHooks.push(() => calcRender());
  });

  /* ---------- widełki dla orientacji: kwoty dopiero po kliknięciu ---------- */
  // Strona nie publikuje cennika: kwot nie ma w HTML, więc wyszukiwarki i asystenci AI ich nie cytują.
  // Klient widzi widełki po jednym kliknięciu (teksty: i18n.js, window.__T.pl.ori / en.ori).
  mod('ori', () => {
    const btn = $('#oriShow'), list = $('#oriList');
    if (!btn || !list) return;
    let open = false;
    const render = () => { list.innerHTML = (t().ori || []).map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join(''); };
    btn.addEventListener('click', () => {
      open = true;
      render();
      list.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      btn.hidden = true;
      list.focus({ preventScroll: true });
    });
    langHooks.push(() => { if (open) render(); });
  });

  /* ---------- wybór pakietu → gotowa wiadomość w formularzu (między podstronami) ---------- */
  mod('prefill', () => {
    const save = (text, needs, label) => sess.set('ms-prefill', JSON.stringify({ text, needs, label }));
    document.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-pick]');
      if (!b) return;
      const k = b.dataset.pick, P2 = t().pick, PL2 = t().pickLabel;
      if (k === 'social-start' || k === 'social-pro') {
        const pk = k === 'social-pro' ? 'Pro' : 'Start';
        save(P2.social(pk), ['social'], PL2.social(pk));
      } else if (k.indexOf('nfc') === 0) save(P2[k], ['nfc'], PL2[k]);
      else if (k.indexOf('concept-') === 0) { const n = CONCEPTS[k.slice(8)] || ''; save(P2.concept(n), ['www'], PL2.concept(n)); }
      else if (P2[k]) save(P2[k], ['www'], PL2[k]);
    }, true);
    const send = $('#sumSend');
    if (send) send.addEventListener('click', () => {
      calcRender();
      if (lastSummary) save(lastSummary, Object.keys(S.on).filter(k => S.on[k]), t().pickLabel.calc);
    }, true);

    const form = $('#leadForm'), msg = $('#f-msg');
    if (!form || !msg) return;
    let d = null;
    try { d = JSON.parse(sess.get('ms-prefill') || 'null'); } catch (e) { d = null; }
    if (!d) {
      let q = null;
      try { q = new URLSearchParams(location.search).get('projekt'); } catch (e) { /* ok */ }
      if (q && CONCEPTS[q]) d = { text: t().pick.concept(CONCEPTS[q]), needs: ['www'], label: t().pickLabel.concept(CONCEPTS[q]) };
    }
    if (!d || !d.text) return;
    sess.del('ms-prefill');
    msg.value = d.text;
    $$('input[name="need"]', form).forEach(c => { if ((d.needs || []).indexOf(c.value) > -1) c.checked = true; });
    const note = $('#prefill');
    if (note) {
      $('#prefillTxt').textContent = d.label ? `: ${d.label}` : '';
      note.classList.add('is-on');
      $('#prefillX').addEventListener('click', () => {
        msg.value = '';
        $$('input[name="need"]', form).forEach(c => { c.checked = false; });
        note.classList.remove('is-on');
        msg.focus();
      });
    }
    // kontekst: po wejściu przewijamy prosto do formularza
    gate.then(() => setTimeout(() => {
      scrollToEl($('#formularz'));
      if (FINE) setTimeout(() => { const n = $('#f-name'); if (n && !n.value) n.focus({ preventScroll: true }); }, 900);
    }, ARRIVING ? 350 : 150));
  });

  /* ---------- FAQ ---------- */
  mod('faq', () => $$('.qa').forEach(qa => {
    const btn = $('button', qa);
    btn.addEventListener('click', () => {
      const open = !qa.classList.contains('is-open');
      qa.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  }));

  /* ---------- kopiuj e-mail ---------- */
  mod('copy', () => {
    const copyText = async txt => {
      try { await navigator.clipboard.writeText(txt); return true; } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
        ta.remove(); return ok;
      }
    };
    $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
      const ok = await copyText(b.dataset.copy), lbl = $('span', b) || b;
      if (!ok) { location.href = 'mailto:' + b.dataset.copy; return; }
      lbl.textContent = t().copiedShort; toast(t().copied);
      setTimeout(() => { lbl.textContent = t().copy; }, 2200);
    }));
  });

  /* ---------- zegar: Sieradz ---------- */
  mod('clock', () => {
    const time = $('#clockTime'), status = $('#clockStatus');
    if (!time || !status) return;
    const update = () => {
      let h = 12, m = 0;
      try {
        const parts = new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
        h = +parts.find(p => p.type === 'hour').value % 24; m = +parts.find(p => p.type === 'minute').value;
      } catch (e) { const d = new Date(); h = d.getHours(); m = d.getMinutes(); }
      time.innerHTML = `${String(h).padStart(2, '0')}<i>:</i>${String(m).padStart(2, '0')}`;
      const C = t().clock;
      status.textContent = (h >= 7 && h < 21) ? C.work : (h >= 21 && h < 23) ? C.evening : C.night;
    };
    update(); setInterval(update, 20000);
    langHooks.push(update);
  });

  /* ---------- formularz: walidacja + wysyłka ---------- */
  mod('form', () => {
    const form = $('#leadForm');
    if (!form) return;
    const fName = $('#f-name'), fContact = $('#f-contact'), msg = $('#f-msg');
    const fieldErr = (input, text) => {
      const f = input.closest('.field');
      f.classList.toggle('err', !!text);
      $('.ferr', f).textContent = text || '';
      input.setAttribute('aria-invalid', text ? 'true' : 'false');
    };
    const validContact = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || v.replace(/\D/g, '').length >= 9;
    const validate = (focus = true) => {
      const F = t().form;
      let ok = true;
      if (fName.value.trim().length < 2) { fieldErr(fName, F.errName); ok = false; } else fieldErr(fName, '');
      const c = fContact.value.trim();
      if (!c) { fieldErr(fContact, F.errContact); ok = false; }
      else if (!validContact(c)) { fieldErr(fContact, F.errContactBad); ok = false; }
      else fieldErr(fContact, '');
      if (!ok && focus) { const bad = $('.err input', form); if (bad) bad.focus(); }
      return ok;
    };
    langHooks.push(() => { if ($('.field.err', form)) validate(false); });
    [fName, fContact].forEach(i => i.addEventListener('input', () => { if (i.closest('.field').classList.contains('err')) validate(false); }));
    // długość pól przycięta także tutaj (maxlength w HTML da się obejść)
    const cut = (v, n) => v.trim().slice(0, n);
    const collect = () => ({
      name: cut(fName.value, 80), biz: cut($('#f-biz').value, 120), contact: cut(fContact.value, 120),
      needs: $$('input[name="need"]:checked', form).map(c => c.nextElementSibling.textContent.trim()).join(', '),
      link: cut($('#f-link').value, 300), msg: cut(msg.value, 3000)
    });
    // limit wysyłek z jednej przeglądarki: kolejna wiadomość po minucie, najwyżej 5 na dobę
    // (chroni skrzynkę przed seryjnym klikaniem; prawdziwe ograniczenia ma też Web3Forms po swojej stronie)
    const SENT_KEY = 'ms-sent', COOL = 60 * 1000, DAY = 24 * 3600 * 1000, PER_DAY = 5;
    const sentLog = () => { let a = []; try { a = JSON.parse(store.get(SENT_KEY) || '[]'); } catch (e) { a = []; } return (Array.isArray(a) ? a : []).filter(x => Date.now() - x < DAY); };
    const blocked = () => { const a = sentLog(); if (a.length >= PER_DAY) return 'limit'; if (a.length && Date.now() - a[a.length - 1] < COOL) return 'wait'; return ''; };
    const mailtoHref = d => {
      const F = t().form;
      const subject = `${F.mailSubject}${d.biz ? ' — ' + d.biz : ''}`;
      const body = [`${F.lblName}: ${d.name}`, d.biz ? `${F.lblBiz}: ${d.biz}` : '', `${F.lblContact}: ${d.contact}`,
        d.needs ? `${F.lblNeeds}: ${d.needs}` : '', d.link ? `${F.lblLink}: ${d.link}` : '']
        .filter(Boolean).concat(d.msg ? ['', d.msg] : []).join('\n');
      return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };
    const showSent = (mode, d) => {
      const F = t().form;
      $('#okTitle').textContent = mode === 'ajax' ? F.okAjaxT(d.name) : F.okMailT;
      $('#okText').innerHTML = mode === 'ajax' ? F.okAjaxD : F.okMailD(EMAIL);
      form.classList.add('is-sent');
    };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!validate()) return;
      const d = collect();
      if ($('input[name="_honey"]', form).value) { showSent('ajax', d); return; }
      const why = blocked();
      if (why) { toast(t().form[why]); return; }
      const btn = $('button[type="submit"]', form), lbl = $('span', btn), old = lbl.textContent;
      btn.disabled = true; lbl.textContent = t().form.sending;
      let ok = false;
      if (FORM_ENDPOINT && window.fetch && location.protocol !== 'file:') {
        try {
          const ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), 9000);
          const F = t().form;
          const r = await fetch(FORM_ENDPOINT, {
            method: 'POST', signal: ctrl.signal,
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(Object.assign({
              access_key: FORM_KEY,
              subject: `${F.mailSubject}: ${d.name}${d.biz ? ' (' + d.biz + ')' : ''}`,
              from_name: 'Strona — Marcel Struszczak',
              [F.lblName]: d.name, [F.lblBiz]: d.biz || '—', [F.lblContact]: d.contact, [F.lblNeeds]: d.needs || '—',
              [F.lblLink]: d.link || '—', [F.lblMsg]: d.msg || '—', [F.lblPage || 'Strona']: location.href.split('#')[0]
            }, /@/.test(d.contact) ? { replyto: d.contact } : {}))
          });
          clearTimeout(to);
          const j = await r.json().catch(() => ({}));
          ok = r.ok && (j.success === true || String(j.success) === 'true');
        } catch (err) { ok = false; }
      }
      btn.disabled = false; lbl.textContent = old;
      if (ok) { store.set(SENT_KEY, JSON.stringify(sentLog().concat(Date.now()))); showSent('ajax', d); }
      else { location.href = mailtoHref(d); showSent('mailto', d); }
    });
    $('#okAgain').addEventListener('click', () => {
      form.reset(); form.classList.remove('is-sent');
      const note = $('#prefill'); if (note) note.classList.remove('is-on');
      fName.focus();
    });
  });

  /* ---------- wizytówka: obracanie, przechył, podpis ---------- */
  mod('bcard', () => {
    const card = $('#bcard');
    if (!card) return;
    const sig = $('.bc-sig', card);
    // starsze przeglądarki (iOS < 16) nie znają jednostek cqw: litery liczone z szerokości karty
    if (!(window.CSS && CSS.supports && CSS.supports('width', '1cqw'))) {
      const fit = () => card.style.setProperty('--cq', (card.offsetWidth / 100).toFixed(3) + 'px');
      fit(); resizeFns.push(fit);
    }
    let flipped = false, flips = 0, flipT = 0;
    const flip = () => {
      flipped = !flipped;
      card.classList.toggle('is-flipped', flipped);
      card.setAttribute('aria-pressed', String(flipped));
      // telefon: krótka wibracja jak przy odwracaniu prawdziwej kartki (Android)
      if (!FINE && navigator.vibrate) { try { navigator.vibrate(8); } catch (e) { /* ok */ } }
      if (flipped && sig && !sig.classList.contains('is-drawn')) setTimeout(() => sig.classList.add('is-drawn'), 380);
      flips++;
      clearTimeout(flipT);
      flipT = setTimeout(() => { flips = 0; }, 1800);
      if (flips >= 4) { flips = 0; toast(t().bcEgg); }
    };
    card.addEventListener('click', flip);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    if (FINE && !RM) {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1);
        card.classList.add('is-tilting');
        card.style.setProperty('--ry', ((x - 0.5) * 18).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(2) + 'deg');
        card.style.setProperty('--gx', ((flipped ? 1 - x : x) * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    }
    // delikatna podpowiedź przy pierwszym pokazaniu: karta lekko się uchyla
    if (!RM && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setTimeout(() => {
          card.style.setProperty('--ry', '-24deg');
          setTimeout(() => card.style.setProperty('--ry', '0deg'), 700);
        }, 900);
      }, { threshold: 0.6 });
      gate.then(() => io.observe(card));
    }
  });

  /* ---------- prace: podgląd na żywo (komputer / telefon) ---------- */
  mod('studio', () => {
    const stage = $('#stage');
    if (!stage) return;
    const dev = $('#device'), frame = $('#devFrame'), poster = $('#devPoster'), play = $('#devPlay'), url = $('#devUrl');
    const tabs = $$('.ptab'), ind = $('.ptabs .tabs__ind'), devBtns = $$('[data-dev]');
    const PR = {
      d94: { file: '94-detailing', dom: '94detailing.pl', img: '94detailing', n: '01', open: 'https://94detailing.pl/' },
      luxe: { file: 'luxe-salon', dom: 'luxe-salon.pl', img: 'luxe', n: '02' },
      vesper: { file: 'vesper-barber', dom: 'vesper-barber.pl', img: 'vesper', n: '03' },
      zar: { file: 'zar-burger', dom: 'zar-burger.pl', img: 'zar', n: '04' }
    };
    let proj = 'd94', mode = innerWidth < 760 ? 'phone' : 'desk', live = false, loaded = '';
    const place = () => {
      const c = tabs.find(x => x.dataset.proj === proj);
      if (!c || !ind) return;
      ind.style.width = c.offsetWidth + 'px';
      ind.style.transform = `translateX(${c.offsetLeft}px)`;
    };
    const layout = () => {
      const sw = stage.clientWidth, pad = sw < 640 ? 14 : 36;
      let w, h, s, sh;
      if (mode === 'desk') { w = sw - pad * 2; h = Math.round(w * 800 / 1280) + 32; s = w / 1280; sh = h + pad * 2; }
      else {
        // telefon zawsze mieści się w scenie razem z ramką (także na najwęższych ekranach)
        h = Math.round(clamp(innerHeight * 0.74, 440, 660));
        const maxW = sw - pad * 2 - 24;
        if (h * 390 / 844 > maxW) h = Math.round(maxW * 844 / 390);
        w = Math.round(h * 390 / 844); s = w / 390; sh = h + pad * 2 + 20;
      }
      stage.style.setProperty('--stage-h', sh + 'px');
      dev.style.setProperty('--dw', w + 'px');
      dev.style.setProperty('--dh', h + 'px');
      dev.style.setProperty('--s', s.toFixed(4));
    };
    const renderInfo = animate => {
      const P = PR[proj], D = (t().projects || {})[proj] || {};
      const set = () => {
        $('#stNum').textContent = `${P.n} / 04`;
        $('#stTitle').textContent = CONCEPTS[proj];
        $('#stCat').innerHTML = D.cat || '';
        $('#stDesc').innerHTML = D.desc || '';
        ['m1', 'm2', 'm3', 'm4'].forEach((m, i) => { $('#stM' + (i + 1)).innerHTML = D[m] || ''; });
        const op = $('#stOpen');
        op.href = P.open || P.file;
        if (P.open) { op.target = '_blank'; op.rel = 'noopener'; } else { op.removeAttribute('target'); op.removeAttribute('rel'); }
        $('#stWant').dataset.pick = 'concept-' + proj;
        frame.title = t().frame(CONCEPTS[proj]);
      };
      if (!animate) { set(); return; }
      const box = $('#studioInfo');
      box.classList.remove('swap-in'); box.classList.add('swap-out');
      setTimeout(() => { set(); box.classList.remove('swap-out'); void box.offsetWidth; box.classList.add('swap-in'); }, 260);
    };
    const load = () => {
      live = true;
      dev.classList.add('is-live');
      const src = PR[proj].file;
      if (loaded === src) return;
      loaded = src;
      dev.classList.remove('is-ready');
      dev.classList.add('is-loading');
      frame.tabIndex = 0;
      frame.src = src;
    };
    frame.addEventListener('load', () => {
      if (!loaded) return;
      dev.classList.remove('is-loading');
      dev.classList.add('is-ready');
    });
    play.addEventListener('click', load);
    const setProj = (k, focus) => {
      if (!PR[k] || k === proj) return;
      proj = k;
      tabs.forEach(b => {
        const on = b.dataset.proj === k;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      place();
      url.textContent = PR[k].dom;
      poster.src = `assets/img/${PR[k].img}-1200.webp`;
      if (poster.animate && !RM) poster.animate([{ opacity: 0.2, transform: 'scale(1.03)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)' });
      renderInfo(true);
      if (live) load(); else dev.classList.remove('is-ready');
    };
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => setProj(b.dataset.proj));
      b.addEventListener('keydown', e => {
        let j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        if (j !== null) { e.preventDefault(); setProj(tabs[j].dataset.proj, true); }
      });
    });
    const setMode = m => {
      mode = m;
      dev.classList.toggle('is-phone', m === 'phone');
      devBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dev === m)));
      layout();
    };
    devBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.dev)));
    setMode(mode);
    let q = null;
    try { q = new URLSearchParams(location.search).get('projekt'); } catch (e) { /* ok */ }
    if (q && PR[q]) setProj(q);
    if ('ResizeObserver' in window) new ResizeObserver(() => { layout(); place(); }).observe(stage);
    else resizeFns.push(() => { layout(); place(); });
    langHooks.push(() => { renderInfo(false); requestAnimationFrame(place); });
    if (document.fonts) document.fonts.ready.then(place);
    place();
  });

  /* ---------- kursor (kropka; „Zobacz” nad projektami) ---------- */
  mod('cursor', () => {
    const c = $('#cursor');
    if (!c || !FINE) return;
    let x = -100, y = -100, cx = x, cy = y, raf = 0, shown = false;
    const loop = () => {
      cx += (x - cx) * 0.35; cy += (y - cy) * 0.35;
      c.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) translate(-50%,-50%)`;
      raf = (Math.abs(x - cx) > 0.1 || Math.abs(y - cy) > 0.1) ? requestAnimationFrame(loop) : 0;
    };
    addEventListener('mousemove', e => {
      x = e.clientX; y = e.clientY;
      if (!shown) { shown = true; cx = x; cy = y; c.classList.add('on'); }
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener('mouseleave', () => c.classList.remove('on'));
    document.addEventListener('mouseenter', () => { if (shown) c.classList.add('on'); });
    document.addEventListener('mouseover', e => {
      if (c.classList.contains('lock')) return;
      const tg = e.target;
      const el = tg.closest && tg.closest('[data-cursor],a,button,label,[role="tab"],[role="button"]');
      const view = !!(el && el.dataset.cursor === 'view');
      c.classList.toggle('view', view);
      c.classList.toggle('big', !!el && !view);
      c.classList.toggle('dark', !!(tg.closest && tg.closest('[data-dark]')));
    });
    frameOut(c);
  });
  function frameOut(c) {
    // nad ramką z podglądem kursor systemowy przejmuje stery
    const f = $('#devFrame');
    if (!f) return;
    f.addEventListener('mouseenter', () => c.classList.remove('on'));
  }

  /* ---------- magnetyczne przyciski ---------- */
  mod('magnetic', () => {
    if (!FINE) return;
    $$('.mag').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const mx = clamp((e.clientX - r.left - r.width / 2) * 0.25, -12, 12);
        const my = clamp((e.clientY - r.top - r.height / 2) * 0.3, -8, 8);
        el.style.transform = `translate(${mx.toFixed(1)}px,${my.toFixed(1)}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  });

  /* ---------- drobiazgi ---------- */
  mod('misc', () => {
    $$('.year').forEach(y => { y.textContent = new Date().getFullYear(); });
    $$('[data-totop]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); scrollToY(0); }, true));
    // 5 szybkich kliknięć w logo na stronie startowej = gwiazdki
    const logo = $('.logo-mark');
    let clicks = 0, ct = 0;
    if (logo) logo.addEventListener('click', () => {
      if (PAGE !== 'index') return;
      clicks++; clearTimeout(ct); ct = setTimeout(() => { clicks = 0; }, 1400);
      if (clicks < 5) return;
      clicks = 0; toast(t().egg);
      if (RM || !document.body.animate) return;
      const r = logo.getBoundingClientRect();
      for (let i = 0; i < 22; i++) {
        const s = document.createElement('span');
        s.className = 'spark';
        s.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z"/></svg>';
        document.body.appendChild(s);
        const x0 = r.left + r.width * Math.random(), y0 = r.top + r.height / 2;
        const ang = Math.random() * Math.PI * 2, dist = 80 + Math.random() * 160, sc = 0.5 + Math.random() * 0.9;
        const an = s.animate([
          { transform: `translate(${x0}px,${y0}px) scale(0) rotate(0deg)`, opacity: 1 },
          { transform: `translate(${x0 + Math.cos(ang) * dist}px,${y0 + Math.sin(ang) * dist + 60}px) scale(${sc}) rotate(${Math.random() * 360}deg)`, opacity: 0 }
        ], { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
        an.onfinish = () => s.remove();
      }
    });
    document.addEventListener('visibilitychange', () => {
      const L = t();
      document.title = document.hidden ? L.away : ((L.titles && L.titles[PAGE]) || document.title);
    });
    try {
      console.log('%cMarcel Struszczak', 'font:28px Georgia,serif;font-style:italic;color:#17171a');
      console.log('%cZaglądasz pod maskę? Lubię to. Jeśli Twoja firma potrzebuje strony, która robi robotę: ' + EMAIL, 'color:#6f6d66;font:12px monospace');
    } catch (e) { /* ok */ }
  });

  /* ---------- płynny scroll (tylko myszka) ---------- */
  // Lenis pobiera się tylko na komputerach z myszką (telefony i słaby sprzęt przewijają natywnie)
  mod('lenis', () => {
    if (!FINE || RM || isLite()) return;
    const init = () => {
      if (!window.Lenis || lenis || leaving || isLite()) return;
      lenis = new window.Lenis({ lerp: 0.105, smoothWheel: true, wheelMultiplier: 1 });
      root.classList.add('lenis');
      lenis.on('scroll', requestScroll);
      const inst = lenis;
      const raf = time => { if (lenis !== inst) return; inst.raf(time); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
      if (!gateOpen || menuCtl.open) { lenis.stop(); gate.then(() => { if (lenis && !leaving && !menuCtl.open) lenis.start(); }); }
    };
    if (window.Lenis) { init(); return; }
    const s = document.createElement('script');
    s.src = 'assets/js/lenis.min.js' + (VER ? '?v=' + VER : '');
    s.async = true;
    s.onload = init;
    document.head.appendChild(s);
    liteHooks.push(() => {
      if (!lenis) return;
      try { lenis.destroy(); } catch (e) { /* ok */ }
      lenis = null;
      root.classList.remove('lenis', 'lenis-stopped', 'lenis-smooth', 'lenis-scrolling');
    });
  });

  /* ---------- sprawdzenie płynności: jeśli sprzęt nie wyrabia, włącza się tryb lekki ---------- */
  mod('perf', () => {
    if (isLite() || !window.requestAnimationFrame) return;
    const slow = ds => { ds.sort((a, b) => a - b); const n = ds.length; return ds[Math.floor(n * 0.5)] > 24 || ds[Math.floor(n * 0.8)] > 42; };
    // 1) w spoczynku, chwilę po wczytaniu
    let tries = 0;
    const sample = () => {
      if (isLite() || tries > 2) return;
      if (document.hidden || leaving || !gateOpen || menuCtl.open) { tries++; setTimeout(sample, 2500); return; }
      const ds = [];
      let prev = 0;
      const f = now => {
        if (prev) ds.push(now - prev);
        prev = now;
        if (ds.length < 48) { requestAnimationFrame(f); return; }
        if (slow(ds)) setLite();
      };
      requestAnimationFrame(f);
    };
    const go = () => setTimeout(sample, 1800);
    if (document.readyState === 'complete') go(); else addEventListener('load', go);
    // 2) podczas przewijania — tu słaby sprzęt tnie się najbardziej (pomiar tylko w trakcie ruchu, do 3 serii)
    let runs = 0, active = false, lastScroll = 0, ds = [], prev = 0;
    const f = now => {
      if (now - lastScroll > 220 || leaving) { active = false; prev = 0; return; }
      if (prev) ds.push(now - prev);
      prev = now;
      if (ds.length >= 50) {
        active = false; prev = 0; runs++;
        if (slow(ds)) { setLite(); return; }
        ds = [];
        return;
      }
      requestAnimationFrame(f);
    };
    addEventListener('scroll', () => {
      if (isLite() || runs >= 3 || !gateOpen) return;
      lastScroll = performance.now();
      if (!active) { active = true; requestAnimationFrame(f); }
    }, { passive: true });
  });

  /* ---------- język ---------- */
  mod('lang', () => {
    // zmiana języka: treść na chwilę gaśnie, podmienia się i wraca; ekran zostaje przy tym samym fragmencie strony
    let swapping = false;
    const anchorEl = () => {
      const y = Math.min(innerHeight * 0.3, 240);
      let el = document.elementFromPoint(innerWidth / 2, y);
      while (el && el !== document.body && !/^(SECTION|HEADER|FOOTER|ARTICLE)$/.test(el.tagName)) el = el.parentElement;
      return el && el !== document.body ? el : null;
    };
    $$('[data-lang]').forEach(b => b.addEventListener('click', () => {
      const l = b.dataset.lang;
      if ((l === LANG && root.lang === l) || swapping) return;
      store.set('ms-lang', l);
      $$('[data-lang]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.lang === l)));
      $$('.lang').forEach(g => g.classList.toggle('is-en', l === 'en'));
      swapping = true;
      root.classList.add('lang-out');
      setTimeout(() => {
        const a = scrollY > 40 ? anchorEl() : null, top = a ? a.getBoundingClientRect().top : 0;
        applyLang(l);
        if (a) { const d = a.getBoundingClientRect().top - top; if (Math.abs(d) > 1) scrollToY(scrollY + d, true); }
        requestScroll();
        requestAnimationFrame(() => { root.classList.remove('lang-out'); swapping = false; });
      }, 190);
    }));
    if (initLang === 'en') applyLang('en');
    else langHooks.forEach(f => { try { f(); } catch (e) { /* ok */ } });
    root.classList.add('i18n-done');
  });

  /* ---------- pętla scrolla ---------- */
  let rT = 0;
  addEventListener('scroll', requestScroll, { passive: true });
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => { resizeFns.forEach(f => { try { f(); } catch (e) { /* ok */ } }); requestScroll(); }, 140);
  }, { passive: true });
  addEventListener('load', requestScroll);
  runScroll();
})();
