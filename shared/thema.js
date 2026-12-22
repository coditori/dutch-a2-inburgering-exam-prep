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
    start: [[375, { vandaag: 263, accounttip: 124, gereed: 328, cijfers: 82, examens: 1070, ladder: 465 }], [768, { vandaag: 201, accounttip: 88, gereed: 328, cijfers: 84, examens: 777, ladder: 373 }], [1280, { vandaag: 201, accounttip: 88, gereed: 328, cijfers: 84, examens: 520, ladder: 373 }]],
    lezen: [[375, { vandaag: 223, ladder: 964, toetsen: 66 }], [1024, { vandaag: 234, ladder: 952, toetsen: 66 }]],
    luisteren: [[375, { vandaag: 223, ladder: 964, toetsen: 66 }], [1024, { vandaag: 234, ladder: 952, toetsen: 66 }]],
    schrijven: [[375, { vandaag: 233, ladder: 748, toetsen: 66 }], [1024, { vandaag: 234, ladder: 720, toetsen: 66 }]],
    spreken: [[375, { vandaag: 223, ladder: 806, toetsen: 66 }], [1024, { vandaag: 234, ladder: 778, toetsen: 66 }]],
    knm: [[375, { vandaag: 247, themas: 958, toetsen: 66 }], [1024, { vandaag: 258, themas: 909, toetsen: 66 }]],
  };
  const map = (location.pathname.match(/(?:^|\/)(lezen|luisteren|schrijven|spreken|knm)\/(?:index\.html)?$/) || [])[1] || (/\/(?:index\.html)?$/.test(location.pathname) ? 'start' : '');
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
