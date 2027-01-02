// DE NAAM VAN DE SITE. Dit is de enige plek: alle pagina's, de kop, de titels in het tabblad en tools/deelkaart.py lezen hem hier.
window.SITE_NAAM = 'Taal Klim';

// Zet het thema (licht / donker) vóór de pagina getekend wordt: geen witte flits in het donker.
// Staat in de <head> van elke pagina. Keuze: instellingen.html of de knop ☀ / 🌙 in de kop.
// 'auto' (of niets) = het thema van het apparaat; dat regelt shared/app.css zelf.
(() => {
  let t = 'auto';
  try { t = JSON.parse(localStorage.getItem('dutch-exam:thema')) || 'auto'; } catch (e) { /* geen opslag */ }
  if (t === 'donker') document.documentElement.dataset.theme = 'dark';
  else if (t === 'licht') document.documentElement.dataset.theme = 'light';
})();

// De grootte van de tekst (instellingen.html): klein, gewoon, groot of extra groot. Ook vóór het tekenen, zodat de pagina niet verspringt.
// shared/app.css rekent alle letters, plaatjes en tekens om met --schaal.
window.TEKST_SCHAAL = { klein: 0.9, gewoon: 1, groot: 1.15, extra: 1.3 };
(() => {
  let t = 'gewoon';
  try { t = JSON.parse(localStorage.getItem('dutch-exam:tekst')) || 'gewoon'; } catch (e) { /* geen opslag */ }
  const s = window.TEKST_SCHAAL[t];
  if (s && s !== 1) document.documentElement.style.setProperty('--schaal', s);
})();

// Het teken van de site in het tabblad (en op het beginscherm van een iPhone). Hier, omdat dit bestand in de <head> van elke pagina staat.
(() => {
  const map = new URL('.', document.currentScript.src).href; // de map shared/
  const zet = (rel, bestand, type) => { const l = document.createElement('link'); l.rel = rel; l.href = map + bestand; if (type) l.type = type; document.head.append(l); };
  zet('icon', 'icoon.svg', 'image/svg+xml');
  zet('apple-touch-icon', 'icoon-180.png');
  // Als app op het beginscherm (Android: "App installeren", iPhone: "Zet op beginscherm"): opent zonder de balk van de browser,
  // met het teken en de naam van de site (manifest.webmanifest in de hoofdmap).
  const l = document.createElement('link'); l.rel = 'manifest'; l.href = map + '../manifest.webmanifest'; document.head.append(l);
  const meta = (naam, inhoud) => { const m = document.createElement('meta'); m.name = naam; m.content = inhoud; document.head.append(m); return m; };
  meta('mobile-web-app-capable', 'yes');
  // De browser biedt niet aan om de pagina te vertalen: de lessen moeten Nederlands blijven, en de hulp in het Engels of
  // Perzisch zit al in de site (de knop EN / FA). Zo komt er ook geen balk van de browser over de kop van de app.
  meta('google', 'notranslate');
  document.documentElement.setAttribute('translate', 'no');
  meta('apple-mobile-web-app-capable', 'yes');
  meta('apple-mobile-web-app-status-bar-style', 'default');
  meta('apple-mobile-web-app-title', window.SITE_NAAM);
  // de kleur van de balk van de telefoon: dezelfde als de achtergrond van de pagina (licht of donker, ook als de leerling het thema koos)
  const kleur = meta('theme-color', '');
  const zetKleur = () => {
    const t = document.documentElement.dataset.theme;
    const donker = t === 'dark' || (!t && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    kleur.content = donker ? '#101318' : '#e9edf4';
  };
  zetKleur();
  document.addEventListener('thema', zetKleur);
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', zetKleur);
})();

// De titel in het tabblad eindigt altijd op de naam van de site: "Lezen: les | Taal Klim".
// Ook als een pagina de titel later zelf zet (document.title = ...): daarom kijken we mee.
(() => {
  const naam = window.SITE_NAAM;
  const zet = () => { if (document.title && !document.title.includes(naam)) document.title = document.title + ' | ' + naam; };
  zet();
  const t = document.querySelector('title');
  if (t) new MutationObserver(zet).observe(t, { childList: true, characterData: true, subtree: true });
})();

// Eerst klaar, dan tonen. Een pagina is meestal in een kwart seconde klaar; grijze blokken die zo kort in beeld komen, knipperen alleen.
// 1. De browser tekent pas als de hele pagina gelezen is (rel=expect: Chrome en Safari); tot dan blijft de vorige pagina staan.
// 2. Zijn er dan nog lege vakken (een les die laadt), dan blijven die onzichtbaar tot ze gevuld zijn; de kop staat er al.
// Duurt het langer dan een seconde (traag internet), dan komen de grijze blokken toch. Opacity en geen visibility: een
// pagina die de cursor meteen in een invulvak zet, kan dat dan gewoon doen.
(() => {
  const html = document.documentElement, LANGST = 1000;
  const VAK = '#pagina, #themas, div#ladder, .tegels, .examens, .kaart, .cijfers';
  const leeg = (e) => !e.hidden && !['niets', 'verborgen'].includes(e.dataset.plek) && !e.classList.contains('acc-skelet') && ((!e.childElementCount && !e.textContent.trim()) || (e.id === 'pagina' && /^\s*Even wachten\.\.\.\s*$/.test(e.textContent)));
  const rem = document.createElement('link');
  rem.rel = 'expect'; rem.href = '#einde'; rem.dataset.rem = ''; rem.setAttribute('blocking', 'render'); // #einde bestaat niet: de browser wacht tot de pagina uit is
  document.head.append(rem);
  let kijker = null, gelezen = false;
  const toon = () => { html.classList.remove('nog-niet'); if (kijker) kijker.disconnect(); };
  // de kop komt van het script onder aan de pagina: staat hij er, dan zijn alle vakken er ook
  const kijk = () => { if ((gelezen || document.querySelector('.kop')) && ![...document.querySelectorAll(VAK)].some(leeg)) toon(); };
  html.classList.add('nog-niet');
  kijker = new MutationObserver(kijk);
  kijker.observe(html, { childList: true, subtree: true });
  setTimeout(() => { document.querySelectorAll('[data-rem]').forEach((e) => e.remove()); toon(); }, LANGST);
  document.addEventListener('DOMContentLoaded', () => { gelezen = true; kijk(); });
})();

// Een les, een toets en een trainer hebben elk één bestand nodig. Dat halen we hier al op, tegelijk met de scripts, en al als de leerling
// een link aanwijst of aanraakt: het is er dan als de pagina zich tekent. App.json (shared/app.js) neemt het hier over.
// Het nummer komt uit het adres, en dat kan iedereen maken (toets.html?t=//andere-site/x). Daarom haalt dit alleen bestanden van de site
// zelf op; bij elk ander adres krijgt de pagina een fout en zegt zij dat de les of toets niet bestaat. Test: node tools/test_eigen_site.js
(() => {
  const WORTEL = new URL('../', document.currentScript.src).href; // de hoofdmap van de site
  const eigen = (u) => u.startsWith(WORTEL); // u: een heel adres uit new URL(...).href, dus zonder ../ erin
  const V = new URL(document.currentScript.src).searchParams.get('v'); // de versie van de site (tools/cachebreker.py); lokaal is die er niet
  const EERSTE_LES = { lezen: 'L01', luisteren: 'U01', schrijven: 'S01', spreken: 'P01' };
  const SOORT = [
    [/\/(lezen|luisteren|schrijven|spreken)\/les\.html$/, (m, q) => !q.get('terug') && `lessons/${q.get('les') || EERSTE_LES[m[1]]}.json`],
    [/\/knm\/thema\.html$/, (m, q) => `themes/${q.get('t') || '1-gezondheid'}.json`],
    [/\/snel\.html$/, () => 'snel.json'],
    [/\/grammatica\/regel\.html$/, () => 'regels.json'],
    [/\/toets\/toets\.html$/, (m, q) => `${q.get('t') || 'A'}.json`],
    [/\/knm\/trainers\/oefen\.html$/, (m, q) => (q.get('t') === 'lezen' ? 'lezen.json' : 'verwar.json')],
    [/\/trainers\/(\w+)\.html$/, (m) => `${m[1]}.json`],
    [/\/schrijven\/(kaders|formulier)\.html$/, (m) => `trainers/${m[1]}.json`],
    [/\/spreken\/patronen\.html$/, () => 'patronen.json'],
  ];
  const bestandVan = (adres) => {
    for (const [r, f] of SOORT) { const m = r.exec(adres.pathname), b = m && f(m, adres.searchParams); if (m) { const u = b && /^[\w/-]+\.json$/.test(b) ? new URL(b, adres).href : ''; return eigen(u) ? u : null; } }
    return null;
  };
  const klaar = {}; // adres -> Promise<de data>
  const haal = (u) => {
    const p = !eigen(u) ? Promise.reject(new Error('niet van deze site')) : fetch(V ? `${u}?v=${V}` : u, V ? {} : { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(u + ' niet gevonden'); return r.json(); });
    p.catch(() => {}); // de pagina die erom vraagt, krijgt de fout zelf
    return p;
  };
  // één keer uit de voorraad; daarna gewoon opnieuw (dan komt het uit de cache van de browser)
  window.haalBestand = (u) => { const p = klaar[u] || haal(u); delete klaar[u]; return p; };
  const hier = bestandVan(new URL(location.href));
  // De browser wacht met tekenen tot dit bestand er is (blocking=render), dan staat de les er in het eerste beeld. Een browser die dat
  // niet kan (Firefox), of die geen json als module kent, haalt het gewoon op.
  if (hier) klaar[hier] = !('blocking' in HTMLScriptElement.prototype) ? haal(hier) : new Promise((goed, fout) => {
    const s = document.createElement('script');
    let binnen = false;
    window.bestandKlaar = (d) => { binnen = true; goed(d); };
    s.type = 'module'; s.dataset.rem = ''; s.setAttribute('blocking', 'render');
    s.textContent = `import d from ${JSON.stringify(V ? `${hier}?v=${V}` : hier)} with { type: 'json' }; window.bestandKlaar(d);`;
    s.onload = s.onerror = () => { if (!binnen) haal(hier).then(goed, fout); };
    document.head.append(s);
  });
  if (hier) klaar[hier].catch(() => {});
  const gezien = new Set(hier ? [hier] : []);
  const straks = (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!V || !a || a.origin !== location.origin) return;
    const u = bestandVan(new URL(a.href));
    if (u && !gezien.has(u)) { gezien.add(u); haal(u); }
  };
  for (const soort of ['mouseover', 'touchstart', 'focusin']) document.addEventListener(soort, straks, { passive: true });
})();

// Een pagina die springt als de inhoud komt, leest niet: de grijze blokken waren op een laptop de helft te laag. Daarom onthoudt de site
// per pagina en per breedte hoe hoog elk vak (main > [id]) werd, en houdt die plek vrij vóór de pagina getekend wordt. De eerste keer
// gelden de hoogten in shared/app.css (skelet). Alleen in deze browser; niets persoonlijks.
(() => {
  const K = 'dutch-exam:plek', VAK = 'main > [id]:not(h1, h2, h3, p)', html = document.documentElement;
  const lees = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
  const hulp = (() => { try { return JSON.parse(localStorage.getItem('dutch-exam:en')) ? 'h' : ''; } catch (e) { return ''; } })();
  const pagina = location.pathname.replace(/index\.html$/, '') + location.search + '|' + (html.style.getPropertyValue('--schaal') || 1) + hulp;
  // [[breedte, { id: hoogte }], ...]: precies deze breedte, of een die er bijna gelijk aan is
  const dichtst = (rij, ver) => (rij.map(([b, h]) => [Math.abs(b - innerWidth), h]).filter(([d]) => d <= ver).sort((a, b) => a[0] - b[0])[0] || [])[1];
  // de eerste keer: gemeten bij een nieuwe bezoeker op een telefoon, een tablet en een laptop (22 december 2026)
  const EERSTE = {
    start: [[375, { grammatica: 132, vandaag: 263, accounttip: 124, gereed: 328, cijfers: 82, examens: 1070, ladder: 465 }], [768, { grammatica: 117, vandaag: 201, accounttip: 88, gereed: 328, cijfers: 84, examens: 777, ladder: 373 }], [1280, { grammatica: 117, vandaag: 201, accounttip: 88, gereed: 328, cijfers: 84, examens: 520, ladder: 373 }]],
    lezen: [[375, { snel: 93, vandaag: 223, ladder: 964, toetsen: 66 }], [1024, { snel: 79, vandaag: 234, ladder: 952, toetsen: 66 }]],
    luisteren: [[375, { snel: 93, vandaag: 223, ladder: 964, toetsen: 66 }], [1024, { snel: 79, vandaag: 234, ladder: 952, toetsen: 66 }]],
    schrijven: [[375, { snel: 93, vandaag: 233, ladder: 748, toetsen: 66 }], [1024, { snel: 79, vandaag: 234, ladder: 720, toetsen: 66 }]],
    spreken: [[375, { snel: 93, vandaag: 223, ladder: 806, toetsen: 66 }], [1024, { snel: 79, vandaag: 234, ladder: 778, toetsen: 66 }]],
    knm: [[375, { snel: 93, vandaag: 247, themas: 958, toetsen: 66 }], [1024, { snel: 79, vandaag: 258, themas: 909, toetsen: 66 }]],
    grammatica: [[375, { vandaag: 287, ladder: 812 }], [1024, { vandaag: 234, ladder: 796 }]],
  };
  const map = (location.pathname.match(/(?:^|\/)(lezen|luisteren|schrijven|spreken|knm|grammatica)\/(?:index\.html)?$/) || [])[1] || (/\/(?:index\.html)?$/.test(location.pathname) ? 'start' : '');
  const weet = dichtst(lees()[pagina] || [], 40) || (EERSTE[map] ? dichtst(EERSTE[map], 9999) : null);
  const leeg = (e) => !e.childElementCount && !e.textContent.trim();
  const gezien = new Set(), vrij = new Set(); // vrij: de vakken waarvoor plek vrij is, tot de inhoud er staat
  const los = (e) => { e.style.minHeight = ''; delete e.dataset.plek; vrij.delete(e); };
  const kijk = () => document.querySelectorAll(VAK).forEach((e) => {
    if (gezien.has(e)) return;
    gezien.add(e);
    if (!weet || weet[e.id] == null || !leeg(e)) return;
    if (weet[e.id]) { e.style.minHeight = weet[e.id] + 'px'; e.dataset.plek = e.hidden ? 'verborgen' : 'open'; e.hidden = false; } else e.dataset.plek = 'niets';
    vrij.add(e);
    new MutationObserver((_, o) => {
      o.disconnect(); los(e);
      // de pagina vult nu: wat ze zelf verborgen laat (leeg en vroeger hidden), gaat weer weg
      for (const x of [...vrij]) if (x.dataset.plek === 'verborgen' && leeg(x)) { x.hidden = true; los(x); }
    }).observe(e, { childList: true });
  });
  const wacht = new MutationObserver(kijk); // de vakken komen er een voor een bij terwijl de browser de pagina leest
  wacht.observe(html, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => { kijk(); wacht.disconnect(); });
  const bewaar = () => {
    const vakken = [...document.querySelectorAll(VAK)];
    if (!vakken.length || vakken.some((e) => e.dataset.plek && e.dataset.plek !== 'niets')) return; // nog niet klaar met laden
    const h = Object.fromEntries(vakken.map((e) => [e.id, e.hidden ? 0 : e.offsetHeight])), al = lees();
    al[pagina] = [[innerWidth, h], ...(al[pagina] || []).filter(([b]) => Math.abs(b - innerWidth) > 40)].slice(0, 3);
    const namen = Object.keys(al); while (namen.length > 40) delete al[namen.shift()];
    try { localStorage.setItem(K, JSON.stringify(al)); } catch (e) { /* geen opslag */ }
  };
  // komt een vak deze keer niet (u bent nu ingelogd), dan gaat de vrije plek na een paar tellen weg
  addEventListener('load', () => { setTimeout(bewaar, 1500); setTimeout(() => { [...vrij].forEach((e) => { if (e.dataset.plek === 'verborgen') e.hidden = true; if (e.dataset.plek !== 'niets') los(e); }); bewaar(); }, 4000); });
  addEventListener('pagehide', bewaar);
})();
