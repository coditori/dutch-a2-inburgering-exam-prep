// Gedeelde hulpjes: opslag, klikbare woorden met pop-up, de knop voor de vertaling, en de lijst Mijn woorden.
// Nodig: woorden.js, srs.js en audio.js staan vóór dit bestand in de pagina.
window.App = (() => {
  // De versie van de site (onder aan elke pagina). Niet met de hand veranderen: de CI verhoogt haar bij elke pull request (tools/versie.py).
  const NAAM = window.SITE_NAAM || ''; // de naam van de site staat op één plek: shared/thema.js
  const VERSIE = '1.69.1';
  const W = window.WOORDEN || { lijst: [], vormen: {} };
  const TOKEN = /[A-Za-zÀ-ÿ]+(?:['’-][A-Za-zÀ-ÿ]+)*/g;

  const WORTEL = new URL('../', document.currentScript.src).href; // de hoofdmap van de site
  // De site op een eigen computer (tools/dienst.py): dit apparaat zelf, of een adres op het thuisnetwerk. Alleen daar stuurt een pagina
  // iets naar het logboek (?log=1) of naar de spraakserver (spreken/spreken.js). Op de echte site kan een link dat dus niet aanzetten.
  const LOKAAL = /^(localhost|127(\.\d+){3}|\[::1\]|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2}|[\w-]+\.local)$/i.test(location.hostname);
  const EXAMENS = ['lezen', 'luisteren', 'schrijven', 'spreken', 'knm'];
  // De les of het oefenexamen waar u mee bezig bent: '<examen>-bezig' en '<examen>-toets-bezig' (één per examen). Ze gaan mee naar het
  // account (shared/account.js): op een ander apparaat gaat u verder waar u was. schrijf() geeft elke stand t (wanneer); van twee
  // apparaten wint de nieuwste. Weg (null) wordt { weg: 1, t, wie }: zo brengt een apparaat met een oudere kopie een les die u afmaakte
  // of opnieuw begon niet terug. lees() geeft dan de standaardwaarde, net als bij een lege plek.
  // n = het aantal stappen van de balk in die les (App.balk), voor "Ga verder" met 4 / 11.
  const BEZIG = /-bezig$/;
  const bezigRuw = (k) => { try { return JSON.parse(localStorage.getItem('dutch-exam:' + k)); } catch (e) { return null; } };
  const tVan = (v) => (v && typeof v === 'object' && Number(v.t)) || 0;
  const isWeg = (v) => !!v && typeof v === 'object' && v.weg === 1;
  const gezien = {}; // de bezig-sleutels die deze pagina las of schreef, met hun t: komt er een nieuwere van het account, dan opnieuw laden
  let stapTal = 0; // het aantal stappen in de balk van deze les
  const ruw = (k, d) => { try { const v = JSON.parse(localStorage.getItem('dutch-exam:' + k)); return v == null || (BEZIG.test(k) && isWeg(v)) ? d : v; } catch (e) { return d; } };
  // Instellingen gelden voor alle examens (pagina instellingen.html). "open" = alle lessen zonder slot: dat is nu altijd zo.
  // De leerling kiest zelf: elke les, trainer en toets is open (de volgende les staat wel voorop, met de klasse "nu").
  // "door" = na een goed antwoord gaat de pagina vanzelf naar de volgende vraag.
  const instellingen = () => { const i = Object.assign({ door: true }, ruw('instellingen', {})); i.open = true; return i; };
  const lees = (k, d) => {
    if (BEZIG.test(k)) gezien[k] = tVan(bezigRuw(k));
    const v = ruw(k, d);
    if (EXAMENS.includes(k) && v && typeof v === 'object') v.open = instellingen().open;
    return v;
  };
  const werk = (v) => JSON.stringify([(v && v.lessen) || {}, (v && v.toets) || {}, (v && v.trainers) || {}]); // wat de leerling deed in een examen
  const schrijf = (k, v) => {
    // een les, een trainer of een oefenexamen erbij? Dan is vandaag een dag waarop u oefende (Dagen, verderop)
    if (EXAMENS.includes(k) && werk(v) !== werk(ruw(k, null))) {
      telDag();
      try { localStorage.setItem('dutch-exam:laatst', JSON.stringify(k)); } catch (e) { /* geen opslag */ } // het examen waar de leerling het laatst aan werkte
    }
    if (BEZIG.test(k)) {
      const oud = bezigRuw(k);
      if (v == null && (oud == null || isWeg(oud))) return; // er stond niets: dan hoeft er ook niets weg
      const t = Math.max(Date.now(), tVan(oud) + 1); // altijd nieuwer dan wat er stond, ook als de klok van een ander apparaat voorliep
      v = v == null ? { weg: 1, t, wie: (oud && (oud.les || oud.id)) || undefined } : Object.assign({}, v, { t }, stapTal ? { n: stapTal } : {});
      gezien[k] = t;
    }
    try { localStorage.setItem('dutch-exam:' + k, JSON.stringify(v)); } catch (e) { /* geen opslag */ }
    document.dispatchEvent(new CustomEvent('opgeslagen', { detail: k })); // ingelogd? Dan gaat het na een korte pauze naar het account
  };
  // Hulptaal: 'en' (Engels) of 'fa' (Perzisch). De hulp staat bij knoppen en uitleg (knop EN / FA in de kop) en achter de knop Vertaling bij een woord.
  // De lessen hebben alleen Engels; shared/fa.js heeft bij elke Engelse tekst de Perzische. Geen Perzisch gevonden? Dan blijft het Engels staan.
  const hulptaal = () => (ruw('hulptaal', 'en') === 'fa' ? 'fa' : 'en');
  if (hulptaal() === 'fa') document.write('<script src="' + WORTEL + 'shared/fa.js?v=' + VERSIE + '"><\/script>'); // geladen vóór de scripts van de pagina
  // Nederlands in het Perzisch ("در مطب huisarts", "praktijkondersteuner (پرستار مطب)"): elk stuk Latijnse tekst staat los
  // (⁦ ... ⁩), zodat de woorden, haakjes en punten eromheen op hun plek blijven in een regel van rechts naar links.
  // Een punt of haakje direct na het woord hoort bij de Perzische zin en blijft er dus buiten.
  const LATIJN = /[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9]*(?:['’./-][A-Za-zÀ-ÿ0-9]+)*(?: [A-Za-zÀ-ÿ0-9]+(?:['’./-][A-Za-zÀ-ÿ0-9]+)*)*/g;
  const losLatijn = (f) => (f ? f.replace(LATIJN, (m) => '⁦' + m + '⁩') : f);
  const fa = (en) => losLatijn((hulptaal() === 'fa' && window.FA && typeof en === 'string' && window.FA[en]) || '');
  const hulp = (en) => fa(en) || en || '';
  const zetHulp = (e, en) => { if (en) e.dataset.en = en; else delete e.dataset.en; const f = fa(en); if (f) e.dataset.fa = f; else delete e.dataset.fa; };
  const zetTekstHulp = (e) => { const f = fa(e.dataset.hulp); e.textContent = f || e.dataset.hulp; e.dir = f ? 'rtl' : 'ltr'; }; // richting vast: rtl bij Perzisch
  const kaal = (s) => s.toLowerCase().replace(/’/g, "'").normalize('NFD').replace(/[̀-ͯ]/g, '');

  function el(tag, props, ...kinderen) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'class') e.className = v;
      else if (k === 'en') zetHulp(e, v);
      else if (k === 'hulp') { e.dataset.hulp = v || ''; zetTekstHulp(e); } // de vertaling als tekst (achter de knop Vertaling)
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kinderen.flat()) if (k != null && k !== false) e.append(typeof k === 'string' && k.includes('[[') ? metPlaatjes(k) : k);
    return e;
  }
  // De knop Afdrukken. Op een iPhone duurt het een paar tellen voor het printvenster komt: de knop zegt meteen dat hij bezig is en doet
  // niets bij een tweede tik. Eerst 60 ms wachten: dan staat het nieuwe woord er al voor het printen begint. Op een computer staat de
  // pagina stil zolang het printvenster open is: daarna is de knop meteen weer gewoon.
  function printKnop(klas, en) {
    const woord = el('span', {}, 'Afdrukken');
    const zet = (bezig) => { woord.textContent = bezig ? 'Even wachten' : 'Afdrukken'; zetHulp(knop, bezig ? 'one moment' : en); knop.disabled = bezig; knop.toggleAttribute('aria-busy', bezig); };
    const knop = el('button', { type: 'button', class: 'knop licht' + (klas ? ' ' + klas : ''), en, onclick: () => {
      zet(true);
      setTimeout(() => { const t = Date.now(); window.print(); setTimeout(zet, Date.now() - t > 400 ? 0 : 4000, false); }, 60);
    } }, teken('print'), woord);
    return knop;
  }
  // Eigen plaatjes. Voor een keuken, een kamer of een tafel bestaat geen emoji; daar staat in de les "[[keuken]]".
  // Dat wordt de tekening shared/plaatjes/keuken.svg, even groot als een emoji ernaast. De rest van de tekst blijft tekst.
  function metPlaatjes(tekst) {
    const f = document.createDocumentFragment();
    tekst.split(/\[\[([a-z-]+)\]\]/).forEach((stuk, i) => {
      if (i % 2) f.append(el('img', { class: 'plaatje', src: WORTEL + 'shared/plaatjes/' + stuk + '.svg', alt: '', draggable: 'false' }));
      else if (stuk) f.append(stuk);
    });
    return f;
  }

  // De uitleg van een woord in makkelijk Nederlands (woorden/uitleg.txt). Staan er twee woorden op een regel (de opa / de oma),
  // dan staan er ook twee uitleggen, met ; ertussen: elk woord krijgt zijn eigen deel.
  let uitleggen = null;
  function uitlegVan(nl) {
    if (!uitleggen) {
      uitleggen = new Map();
      W.lijst.forEach((r) => {
        if (!r[7]) return;
        const w = r[1].split(/\s+\/\s+|,\s+/), u = r[7].split(/;\s+/);
        w.forEach((x, i) => { const k = kaal(x); if (!uitleggen.has(k)) uitleggen.set(k, u.length === w.length ? u[i] : r[7]); });
        uitleggen.set(kaal(r[1]), r[7]);
      });
      Object.entries(W.uitlegDeel || {}).forEach(([k, u]) => uitleggen.set(kaal(k), u));
    }
    return uitleggen.get(kaal(nl)) || '';
  }
  // bij een woord in een zin: dinsdag uit de regel met alle dagen heeft een eigen uitleg
  const uitlegBij = (woord, r) => { const k = kaal(woord), d = W.uitlegDeel || {}; return /,\s/.test(r.nl) ? d[k] || d['de ' + k] || d['het ' + k] || r.uitleg : r.uitleg; };
  // op een woordkaart van een les: het plaatje, of de uitleg als er geen plaatje past (een abstract woord)
  const kaartBeeld = (w) => (w.beeld ? el('div', { class: 'beeld' + (window.Woordspel ? window.Woordspel.beeldMaat(w.beeld) : ''), 'aria-hidden': 'true' }, w.beeld) : el('div', { class: 'wk-uitleg', lang: 'nl' }, uitlegVan(w.nl)));
  // achter de knop Vertaling van een woordkaart: de uitleg (als die er nog niet staat) en de vertaling
  const kaartBetekenis = (w) => { const u = w.beeld ? uitlegVan(w.nl) : ''; return el('div', { class: 'en', hidden: true }, u ? el('div', { class: 'wk-uitleg', lang: 'nl' }, u) : null, el('span', { hulp: w.en })); };

  // woord -> alle regels uit de woordenlijst waar het bij kan horen (zonder te kijken naar de zin)
  const vormVan = (s) => kaal(s).replace(/^'+|'+$/g, '');
  // W.vormen: een nummer past altijd, [nummer, soort] alleen in de goede zin (tools/woordenlib.py, Lijst.soort)
  const regelsVan = (vorm) => (W.vormen[vorm] || []).map((r) => (typeof r === 'number' ? { nr: r, soort: '' } : { nr: r[0], soort: r[1] }));
  function zoek(vorm) {
    return regelsVan(vormVan(vorm)).map((r) => ({ nr: r.nr, trede: W.lijst[r.nr][0], nl: W.lijst[r.nr][1], en: W.lijst[r.nr][2], thema: W.lijst[r.nr][3], beeld: W.lijst[r.nr][4], extra: W.lijst[r.nr][5] }));
  }

  // ---------- welke betekenis past in deze zin ----------
  // "Neem uw afval dan weer mee" -> meenemen, niet meebrengen. "Hoe laat is het?" -> de woordgroep eerst, dan zijn.
  // Een zin: de woorden met hun plek. zinRond zoekt de zin waar een plek in een tekst in valt.
  function woordenIn(tekst) {
    const uit = [];
    let m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(tekst))) uit.push({ t: vormVan(m[0]), a: m.index, b: m.index + m[0].length });
    return uit;
  }
  function zinRond(tekst, plek) {
    const eind = /[.!?]+["'’”)\]]*(?:\s+|$)/g; // 17.00 uur is geen einde: na de punt komt geen spatie
    let begin = 0, m;
    while ((m = eind.exec(tekst))) {
      const e = m.index + m[0].length;
      if (plek < e) return [begin, e];
      begin = e;
      if (!m[0].length) eind.lastIndex++;
    }
    return [begin, tekst.length];
  }
  // de zin rond een plek in een tekst: { zin, toks, deel, i } (i = het hoeveelste woord van de zin het geklikte woord is)
  // deel = per woord het stuk van de zin: een komma of een woord als "en" begint een nieuw stuk.
  // Zo hoort "mee" in "Een fiets die u klein kunt maken, mag mee." niet bij maken.
  // "en" en "of" alleen als er een nieuwe zin achter begint ("en sta op", "en ik bel"), niet in "de keuken en de badkamer" of "'s nachts of op zondag".
  const NIEUW_STUK = new Set('maar want dus omdat als wanneer toen terwijl nadat voordat zodat hoewel'.split(' '));
  const ONDERWERP = new Set('ik jij je u hij zij ze wij we jullie men dan daarna nu'.split(' '));
  const isWerkwoord = (t) => regelsVan(t).some((r) => r.soort !== 'q' && W.lijst[r.nr][3] === 'werkwoord');
  function context(tekst, plek) {
    const [a, b] = zinRond(tekst, plek);
    const zin = tekst.slice(a, b), toks = woordenIn(zin);
    const i = toks.findIndex((w) => plek - a >= w.a && plek - a < w.b);
    let stuk = 0;
    const nieuw = (w, j) => /[,;:()–—]|\s-\s/.test(zin.slice(toks[j - 1].b, w.a)) || NIEUW_STUK.has(w.t)
      || ((toks[j - 1].t === 'en' || toks[j - 1].t === 'of') && (ONDERWERP.has(w.t) || isWerkwoord(w.t)));
    const deel = toks.map((w, j) => (j && nieuw(w, j) ? ++stuk : stuk));
    const na = toks.map((w, j) => zin.slice(w.b, j + 1 < toks.length ? toks[j + 1].a : zin.length)); // wat er na elk woord staat: een getal, "..."
    let k = 0;
    const komma = toks.map((w, j) => (j && /[,;:()–—]|\s-\s/.test(zin.slice(toks[j - 1].b, w.a)) ? ++k : k)); // alleen leestekens (de patronen van betekenis.txt)
    return { zin: zin.trim(), toks: toks.map((w) => w.t), deel, komma, na, i: Math.max(0, i) };
  }
  // de zin rond een woord op de pagina. Zo telt de hele zin mee, ook als hij in stukjes op het scherm staat (een gat, een cel).
  const BLOK = '.wchip, .zin, p, li, td, th, h1, h2, h3, h4, h5, h6, label, button, div'; // het stuk tekst rond een woord op de pagina
  function contextBij(span) {
    const blok = span.closest(BLOK) || span.parentNode;
    // zonder de vertaling die in hetzelfde stuk staat, ook als zij niet te zien is: anders kwam er Engels achter de bewaarde zin
    const w = document.createTreeWalker(blok, NodeFilter.SHOW_TEXT, (n) => {
      const hulp = n.parentElement.closest('[data-uitleg], .en'); // alleen een vertaling BINNEN dit stuk: met de hulp aan heeft de hele pagina (body) de klasse en
      return hulp && hulp !== blok && blok.contains(hulp) && !span.contains(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    });
    let tekst = '', plek = -1;
    while (w.nextNode()) {
      if (/[.?!]$/.test(tekst) && /^\S/.test(w.currentNode.data)) tekst += ' '; // een nieuwe regel (br) zonder spatie: "gehaald.U kent"
      if (plek < 0 && span.contains(w.currentNode)) plek = tekst.length; tekst += w.currentNode.data; }
    return context(tekst, Math.max(0, plek));
  }

  // Een los deel (op, mee, aan) is pas een los deel als er geen zelfstandig naamwoord, lidwoord of naam achter staat:
  // "Ik bel je morgen op." en "Neem uw afval mee naar huis" wel, "Hij gaat op vakantie", "op de fiets" en "uit Nederland" niet.
  const BEPALERS = new Set(('de het een mijn je jouw uw zijn haar ons onze hun deze die dit dat elke elk alle geen dezelfde hetzelfde '
    + 'welke welk ieder iedere veel weinig meer minder enkele sommige beide').split(' '));
  const isNaamwoord = (t) => {
    const r = regelsVan(t);
    return BEPALERS.has(t) || !r.length || r.some((x) => lidwoord(W.lijst[x.nr][1])[0] || W.lijst[x.nr][3] === 'getal' || W.lijst[x.nr][3] === 'tijd'); // !r.length: een naam
  };
  // mee, toe, weg, terug ... zijn nooit een voorzetsel (dat is met, tot): "Emma gaat mee het water in"
  const ALTIJD_LOS = new Set('mee toe weg terug thuis neer open schoon kennis plaats deel bekend eruit mede'.split(' '));
  // "Schrijf in hele zinnen": een bijvoeglijk naamwoord (op -e) en dan een zelfstandig naamwoord: ook een voorzetsel
  const bijNaamwoord = (ctx, j) => j + 2 < ctx.toks.length && ctx.deel[j + 2] === ctx.deel[j] && /e$/.test(ctx.toks[j + 1])
    && !isWerkwoord(ctx.toks[j + 1]) && isNaamwoord(ctx.toks[j + 2]) && !BEPALERS.has(ctx.toks[j + 2]);
  const losDeel = (ctx, j) => !/^\s*(\d|\.\.\.|…)/.test((ctx.na || [])[j] || '') // "op 0900 - 8844", "Ik ga in ...": een voorzetsel
    && (ALTIJD_LOS.has(ctx.toks[j]) || j + 1 >= ctx.toks.length || ctx.deel[j + 1] !== ctx.deel[j] || ctx.toks[j + 1] === 'te'
      || (!isNaamwoord(ctx.toks[j + 1]) && !bijNaamwoord(ctx, j)));
  // "Ik vind jouw idee niet goed" is een mening, geen goedvinden: deze delen tellen alleen aan elkaar (goedvinden, goedgevonden)
  const ALLEEN_VAST = new Set(['goed']);
  // werkwoord (i) en los deel (j) in hetzelfde stuk van de zin: het deel erna ("Ik bel je op"), ervoor met te ("om het op te lossen"),
  // of ervoor met het hele werkwoord aan het eind ("weer mee naar huis nemen"). "daar ... op" is daarop: dan telt het niet.
  function losPast(ctx, i, j, nr) {
    const { toks, deel } = ctx;
    if (ALLEEN_VAST.has(toks[j]) || deel[i] !== deel[j]) return false;
    if (j === i - 2 && toks[i - 1] === 'te') return true;
    if (j < i) return toks[i] === kaal(W.lijst[nr][1]).slice(toks[j].length) && (i + 1 >= toks.length || deel[i + 1] !== deel[i]) && losDeel(ctx, j);
    return losDeel(ctx, j) && !toks.slice(i + 1, j).some((t) => t === 'daar' || t === 'hier' || t === 'waar');
  }
  // de andere woorden van een woordgroep staan ook in de zin, in hetzelfde stuk en in dezelfde volgorde.
  // Een werkwoord (*) mag overal in dat stuk staan: "Ik heb een pen nodig". "Als dat niet kan, leg ik ..." is geen "Kan ik ... ?".
  // Een vraag (^ vooraan, "Kan ik ... ?") alleen aan het begin van de zin, of na één voorzetsel ("Tot hoe laat is ...?").
  // "Woensdag kan ik wel." is geen "Kan ik ... ?".
  const VOOR_VRAAG = new Set('tot om vanaf sinds van voor na in op met bij'.split(' '));
  function samenPast(nr, ctx, i) {
    const toks = ctx.toks.map((t, j) => (ctx.deel[j] === ctx.deel[i] ? t : '')); // woorden uit een ander stuk tellen niet
    return ((W.samen || {})[nr] || []).some((alleGroepen) => {
      const vraag = alleGroepen[0] === '^', groep = vraag ? alleGroepen.slice(1) : alleGroepen;
      const eerste = groep[0].replace(/^\*/, '').split(' ');
      if (vraag && !eerste.includes(ctx.toks[0]) && !(VOOR_VRAAG.has(ctx.toks[0]) && eerste.includes(ctx.toks[1]))) return false;
      const g = groep.map((s) => ({ ww: s[0] === '*', vormen: s.replace(/^\*/, '').split(' ') }));
      const k = g.findIndex((x) => x.vormen.includes(toks[i]));
      if (k < 0) return false;
      const ergens = (x) => toks.some((t, j) => j !== i && x.vormen.includes(t));
      let j = i - 1;
      for (let a = k - 1; a >= 0; a--) {
        if (g[a].ww || g[k].ww) { if (!ergens(g[a])) return false; continue; }
        while (j >= 0 && !g[a].vormen.includes(toks[j])) j--;
        if (j < 0) return false;
        j--;
      }
      j = i + 1;
      for (let a = k + 1; a < g.length; a++) {
        if (g[a].ww || g[k].ww) { if (!ergens(g[a])) return false; continue; }
        while (j < toks.length && !g[a].vormen.includes(toks[j])) j++;
        if (j >= toks.length) return false;
        j++;
      }
      return true;
    });
  }
  // Past de regel bij de zin? Geeft de afstand (0 = woordgroep; bij een los deel: hoe ver werkwoord en deel uit elkaar staan), of -1.
  // "Emma gaat mee het water in": mee staat dichter bij gaat dan in, dus meegaan.
  function past(r, ctx, i) {
    const los = (W.los || {})[r.nr] || [], { toks } = ctx;
    const dichtst = (js) => (js.length ? Math.min(...js.map((j) => Math.abs(j - i))) : -1);
    if (r.soort === 'p') return samenPast(r.nr, ctx, i) ? 0 : -1;
    if (r.soort === 's') return dichtst(toks.map((t, j) => j).filter((j) => los.includes(toks[j]) && losPast(ctx, i, j, r.nr))); // "bel": staat "op" er los bij?
    if (r.soort === 'q') return dichtst(toks.map((t, j) => j).filter((j) => regelsVan(toks[j]).some((x) => x.nr === r.nr && x.soort === 's') && losPast(ctx, j, i, r.nr))); // "op": staat "bel" erbij?
    return -1;
  }
  // ---------- woorden/betekenis.txt: weer is "het weer" in "het weer is slecht", maar "weer" (again) in "Neem uw afval weer mee" ----------
  // W.kies: woord -> { s: de standaard, r: [[regel, [patronen]]] }. Een patroon: "het [weer]", "op [zijn] *", "^ [zijn] NAAM".
  // Dezelfde regels als tools/woordenlib.py (patroon_past): tools/controleer.py --betekenis weer toont wat hier gekozen wordt.
  const isNW = (t) => !BEPALERS.has(t) && regelsVan(t).some((r) => r.soort !== 'x' && /^(de|het) [^/]/.test(W.lijst[r.nr][1]));
  const isMV = (t) => /(en|s)$/.test(t) && isNW(t) && !regelsVan(t).some((r) => /^(de|het) [^/]/.test(W.lijst[r.nr][1]) && kaal(W.lijst[r.nr][1]).split(' ').slice(1).join(' ') === t);
  const patronen = {};
  function patroonPast(p, ctx, i) {
    const alle = patronen[p] || (patronen[p] = p.split(' '));
    const beginZin = alle[0] === '^', d = beginZin ? alle.slice(1) : alle;
    const b = i - d.findIndex((x) => x[0] === '[');
    if (b < 0 || b + d.length > ctx.toks.length || (beginZin && b !== 0)) return false;
    return d.every((x, j) => {
      const t = ctx.toks[b + j];
      if (ctx.komma && ctx.komma[b + j] !== ctx.komma[i]) return false; // niet over een komma heen
      if (x[0] === '[' || x === '*') return true;
      if (x === 'NW') return isNW(t);
      if (x === 'MV') return isMV(t);
      if (x === 'NAAM') return !regelsVan(t).length;
      return kaal(x) === t;
    });
  }
  // { nr, patroon }: de regel die een patroon kiest (patroon: true), of de standaard (patroon: false). null: het woord staat er niet in.
  function kiesRegel(vorm, ctx) {
    const k = (W.kies || {})[vorm];
    if (!k) return null;
    for (const [nr, ps] of k.r) if (ps.some((p) => patroonPast(p, ctx, ctx.i))) return { nr, patroon: true };
    return k.s == null ? null : { nr: k.s, patroon: false };
  }

  // De betekenissen van een woord in een zin: { hoofd: [nummers], ook: [nummers] }.
  // hoofd = wat bij deze zin past (een samengesteld woord: alle delen), ook = de andere betekenissen (achter "Ook" op het kaartje).
  // Wat niet bij de zin past, staat er niet bij: "komt" is komen, niet ook aankomen, afkomen en binnenkomen.
  function betekenis(vorm, ctx) {
    const alle = regelsVan(vorm);
    if (!alle.length) return { hoofd: [], ook: [] };
    const delen = alle.filter((r) => r.soort === 'd');
    if (delen.length) return { hoofd: delen.map((r) => r.nr), ook: [] };
    const c = ctx && ctx.toks.length ? ctx : { toks: [vorm], deel: [0], i: 0 };
    const zeker = alle.filter((r) => r.soort && r.soort !== 'x').map((r) => ({ nr: r.nr, af: past(r, c, c.i) }))
      .filter((x) => x.af >= 0).sort((a, b) => a.af - b.af).map((x) => x.nr);
    const gewoon = alle.filter((r) => !r.soort).map((r) => r.nr);
    let lijst = [...zeker, ...gewoon];
    if (!lijst.length) lijst = alle.filter((r) => r.soort === 'x').slice(0, 1).map((r) => r.nr);
    if (!lijst.length) lijst = alle.map((r) => r.nr); // niets past bij de zin: dan alles, zoals het woord in de lijst staat
    // betekenis.txt: een patroon dat past gaat voor alles; de standaard alleen als er niets zeker is ("Bent u het niet eens" blijft de woordgroep)
    const keuze = kiesRegel(vorm, c);
    if (keuze && (keuze.patroon || !zeker.length)) lijst = [keuze.nr, ...lijst];
    lijst = [...new Set(lijst)];
    return { hoofd: lijst.slice(0, 1), ook: lijst.slice(1) };
  }
  // de betekenis van een woord op de pagina, met de zin eromheen
  const betekenisBij = (span) => { const ctx = contextBij(span); return Object.assign(betekenis(vormVan(span.textContent), ctx), { ctx }); };

  // Het nummer van een regel van de woordenlijst. Eerst de hele regel ("dag / doei": zo bewaart de ladder een kaart),
  // anders een deel ervan ('de koffie' -> de regel 'de koffie / de thee'). Niet gevonden: -1.
  // Zonder de hele regel vond de ladder 116 woorden nooit terug: die bleven "nieuw", kwamen elk spel terug en telden nooit mee.
  let lemmas = null, regelNrs = null;
  function lemmaNr(nl) {
    if (typeof nl !== 'string') return -1; // een kaart zonder woord
    if (!lemmas) {
      lemmas = {}; regelNrs = new Map();
      W.lijst.forEach((r, i) => {
        if (!regelNrs.has(r[1])) regelNrs.set(r[1], i);
        r[1].split(/\s+\/\s+|,\s+/).forEach((s) => { const k = kaal(s).replace(/[.?!]/g, '').trim(); if (!(k in lemmas)) lemmas[k] = i; });
      });
    }
    if (regelNrs.has(nl)) return regelNrs.get(nl);
    const nr = lemmas[kaal(nl).replace(/[.?!]/g, '').trim()];
    return nr == null ? -1 : nr;
  }
  const lijstNr = lemmaNr;

  // tekst -> stukjes met klikbare woorden. nieuw = Set met regelnummers van de nieuwe woorden van de les
  // Oranje (nieuw) als een betekenis die bij de zin past een nieuw woord is; een streep (bewaard) als de betekenis hier bewaard is.
  function woorden(tekst, nieuw) {
    const f = document.createDocumentFragment();
    let vorige = 0;
    const spans = [];
    const zet = (s, b) => { // data-n: de betekenis die bij de zin past, zodat streepjes() na het bewaren niet alles opnieuw hoeft uit te zoeken
      s.dataset.n = b.hoofd.join(',');
      s.classList.toggle('nieuw', !!nieuw && [...b.hoofd, ...b.ook].some((n) => nieuw.has(n)));
      s.classList.toggle('bewaard', b.hoofd.some((n) => Mijn.heeft(W.lijst[n][1])));
    };
    for (const w of woordenIn(tekst)) {
      if (w.a > vorige) f.append(tekst.slice(vorige, w.a));
      const stuk = tekst.slice(w.a, w.b);
      if (regelsVan(w.t).length) {
        const s = el('span', { class: 'w' }, stuk);
        zet(s, betekenis(w.t, context(tekst, w.a)));
        spans.push(s);
        f.append(s);
      } else f.append(stuk);
      vorige = w.b;
    }
    if (vorige < tekst.length) f.append(tekst.slice(vorige));
    // Staat deze tekst in stukjes op de pagina (een zin met een gat: "Geef dat binnen vier weken {door}")? Kijk dan opnieuw
    // met de hele zin, zoals het kaartje doet: dan is "Geef" doorgeven, niet geven. Een hele zin of regel: niets te doen.
    if (spans.length) requestAnimationFrame(() => {
      const eerste = spans.find((s) => s.isConnected), blok = eerste && eerste.closest(BLOK);
      if (!blok || blok.textContent.trim() === tekst.trim()) return;
      spans.forEach((s) => { if (s.isConnected) zet(s, betekenisBij(s)); });
    });
    return f;
  }

  // ---------- elk woord op elke pagina is klikbaar ----------
  // Een tik op een woord opent het kaartje (geluid, vertaling, Bewaar). Niet alleen in de les, ook in de uitleg erboven, de voorbeelden en
  // de uitslag. klikbaar(vak) maakt alle woorden in het vak klikbaar en kijkt daarna mee: tekst die er later bij komt, doet vanzelf mee.
  // App.kop() doet dit voor de hele pagina. Niet:
  //   wat zelf al iets doet bij een tik (knop, link, vakje, woordkaart, de naam op het profiel), een vertaling, de vraag voor de chatbot (code)
  //   waar het kaartje het antwoord zou geven: het woordspel (.spel-...)
  //   een oefenexamen dat bezig is (body.geen-woorden, het papier .blad, Spreken): op het examen is er ook geen woordenboek
  const NIET_KLIKBAAR = 'button, a, label, input, textarea, select, summary, svg, code, dialog, .w, .wkaart, .blad, .pkaart-kop, .mw-woord, .spel, [class^="spel-"], [class*=" spel-"], .paar-woord, [data-hulp]'; // .paar-woord: een woord in stukjes (k-eu-ken): het stukje "ken" is geen woord
  function klikbaar(vak) {
    const doe = (n) => {
      const e = n.nodeType === 3 ? n.parentElement : n;
      if (!e || !e.closest || document.body.classList.contains('geen-woorden') || e.closest(NIET_KLIKBAAR)) return;
      if (n.nodeType !== 3) { [...n.childNodes].forEach(doe); return; }
      const f = woorden(n.data);
      if (!f.querySelector('.w')) return;
      // (bdi en geen span: regels als ".tekstproef span" zijn voor het plaatje, niet voor de zin)
      // in een vak met flex of grid wordt elk los woord een eigen blokje: "Zij gaat met de fiets" viel uit elkaar en maakte de pagina te breed
      n.replaceWith(/flex|grid/.test(getComputedStyle(e).display) ? el('bdi', {}, f) : f);
    };
    doe(vak);
    const kijker = new MutationObserver((lijst) => {
      lijst.forEach((m) => m.addedNodes.forEach((n) => { if (vak.contains(n)) doe(n); }));
      kijker.takeRecords(); // de eigen veranderingen niet nog een keer
    });
    kijker.observe(vak, { childList: true, subtree: true });
    return vak;
  }

  // ---------- samengestelde woorden: ziekenhuis = zieken + huis ----------
  // W.delen (gemaakt door tools/bouw.py): woord -> de plekken waar een nieuw deel begint. De delen staan er zoals ze in het woord staan,
  // één keer gesplitst: zorgtoeslag = zorg + toeslag. Geen samenstelling: null.
  function delen(woord) {
    const plek = (W.delen || {})[kaal(woord)];
    return plek ? [0, ...plek].map((p, i) => woord.slice(p, plek[i])) : null;
  }
  // Een woord voor een smalle kaart: breekt het af, dan tussen de delen (huur-woning), niet op een lettergreep (huurwo-ning).
  // Een zacht streepje is alleen te zien aan het eind van een regel. Een deel dat zelf niet op een kaart past: de browser breekt af.
  // hoogstens = zo lang mag een deel zijn (letters): op het kaartje van een woord is meer plek dan op een kleine kaart.
  function afbreek(tekst, hoogstens = 13) {
    const uit = String(tekst).replace(TOKEN, (w) => { const d = delen(w); return d && d.every((x) => x.length <= hoogstens) ? d.join('\u00AD') : w; });
    return uit === String(tekst) ? uit : el('span', { class: 'per-deel' }, uit);
  }
  // De regel "zieken + huis" voor elk samengesteld woord in een tekst ("de huisarts / de tandarts" geeft er twee). Niets te splitsen: null.
  function delenRegel(tekst) {
    const rijen = (String(tekst).match(TOKEN) || []).map(delen).filter(Boolean);
    return rijen.length ? el('div', { class: 'delen', lang: 'nl', en: 'the parts of this word' },
      rijen.map((d) => el('span', { class: 'delen-woord' }, d.flatMap((stuk, i) => [i ? el('i', {}, '+') : null, el('span', {}, stuk)])))) : null;
  }

  // ---------- Mijn woorden: de lijst die de leerling zelf maakt (pagina mijn-woorden.html) ----------
  // Bewaard als { "het huis": { t, sinds, n, weg, z, v, b } }. De sleutel is het woord uit de woordenlijst, dus met de of het erbij.
  //   sinds = wanneer bewaard, n = de notitie van de leerling, t = de laatste verandering, weg = van de lijst gehaald.
  //   Bewaard vanuit een tekst: z = de zin, v = het woord zoals het in de zin stond (komt), b = de pagina (lezen/les.html?les=L16).
  //   Zo weten we later ook welke betekenis de leerling bedoelde, als een woord er een betekenis bij krijgt.
  // Een weggehaald woord blijft als regel staan (weg: true): zo komt het niet terug van een ander apparaat (shared/account.js).
  // Ingelogd met Google? Dan gaat de lijst mee naar het account. "Wis alle voortgang" laat de lijst staan: het zijn uw eigen aantekeningen.
  const MAX_NOTITIE = 500;
  // "Mijn excuses.My apologies.": vóór 1.61.0 bleef de vertaling van de vaste zinnen achter de zin hangen
  // Een hele woordenlijst van de ladder als "zin" (vier plaatjes of meer) bewaren we niet meer, en laten we niet meer zien
  // Van de startpagina komt nooit een zin: daar staan alleen woordenlijsten (b = de pagina)
  const schoneZin = (z, b) => (b === 'index.html' || (String(z || '').match(/\p{Extended_Pictographic}/gu) || []).length > 3 ? '' : String(z || '')).replace(/([a-zà-ÿ][.?!])(?=[A-Z(][a-z]).*$/, '$1');
  const Mijn = (() => {
    let kopie = null; // één keer lezen per pagina; een ander tabblad of het account maakt de kopie leeg
    const alle = () => { if (!kopie) { const v = ruw('mijn-woorden', {}); kopie = v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } return kopie; };
    const bewaar = () => { schrijf('mijn-woorden', kopie); document.dispatchEvent(new CustomEvent('mijn-woorden')); };
    const leeg = () => { kopie = null; };
    window.addEventListener('storage', (e) => { if (!e.key || e.key === 'dutch-exam:mijn-woorden') { leeg(); document.dispatchEvent(new CustomEvent('mijn-woorden-anders')); } });
    document.addEventListener('account-gegevens', leeg);
    document.addEventListener('gewist', leeg);
    const heeft = (nl) => { const r = alle()[nl]; return !!r && !r.weg; };
    return {
      heeft,
      // aan = true: op de lijst (en bij de woordkaarten van Herhalen). aan = false: van de lijst; de notitie blijft bewaard voor "Ongedaan maken".
      // bron = { z, v, b }: waar het woord bewaard werd (de zin, het woord in de zin, de pagina). Geen bron: wat er al stond, blijft staan.
      // Een bron met alleen b (een woordkaart, zonder zin): de oude zin en pagina blijven, en had het woord nog geen pagina, dan deze.
      zet(nl, aan, bron) {
        const a = alle(), nu = Date.now(), r = a[nl] || {};
        if (aan === heeft(nl)) return;
        const waar = {};
        for (const k of ['z', 'v', 'b']) { const x = bron && bron.z ? bron[k] : r[k] || (k === 'b' && bron ? bron.b : ''); if (x) waar[k] = x; }
        a[nl] = Object.assign(aan ? { t: nu, sinds: nu, n: r.n || '' } : { t: nu, sinds: r.sinds || nu, n: r.n || '', weg: true }, waar);
        if (aan) window.SRS.voegToe('w:' + nl, { soort: 'w', nl });
        bewaar();
      },
      // na "Ongedaan maken": het woord staat er weer, met de oude datum en notitie
      terug(nl) { const r = alle()[nl]; if (!r || !r.weg) return; delete r.weg; r.t = Date.now(); bewaar(); },
      notitie(nl, tekst) {
        const r = alle()[nl], n = String(tekst || '').slice(0, MAX_NOTITIE);
        if (!r || r.weg || r.n === n) return;
        r.n = n; r.t = Date.now(); bewaar();
      },
      // de lijst, nieuwste eerst: [{ nl, sinds, n, z, v, b, regel }]  regel = de regel uit de woordenlijst (of null: het woord staat er niet meer in)
      lijst() {
        const a = alle();
        return Object.keys(a).filter((nl) => !a[nl].weg).map((nl) => {
          const nr = lijstNr(nl);
          return { nl, sinds: a[nl].sinds || 0, n: a[nl].n || '', z: schoneZin(a[nl].z, a[nl].b), v: a[nl].v || '', b: a[nl].b || '', regel: nr < 0 || W.lijst[nr][1] !== nl ? null : zoekNr(nr) };
        }).sort((x, y) => y.sinds - x.sinds);
      },
      tel: () => { const a = alle(); return Object.keys(a).filter((nl) => !a[nl].weg).length; },
    };
  })();
  const zoekNr = (i) => ({ nr: i, trede: W.lijst[i][0], nl: W.lijst[i][1], en: W.lijst[i][2], thema: W.lijst[i][3], beeld: W.lijst[i][4], extra: W.lijst[i][5], zin: W.lijst[i][6], uitleg: W.lijst[i][7] || '' });
  // "het huis" -> ['het', 'huis'];  "lopen" -> ['', 'lopen'];  "de koffie / de thee" -> ['de', 'koffie / de thee']
  const lidwoord = (nl) => { const m = /^(de|het)\s+(.+)$/i.exec(nl); return m ? [m[1].toLowerCase(), m[2]] : ['', nl]; };
  // het woord met het lidwoord in een eigen kleur: zo blijft de of het hangen
  const metLidwoord = (nl) => { const [lw, rest] = lidwoord(nl); return lw ? [el('span', { class: 'lw lw-' + lw }, lw), ' ', rest] : [nl]; };
  // zet het streepje onder de bewaarde woorden in de teksten van deze pagina opnieuw
  function streepjes() {
    document.querySelectorAll('.w').forEach((w) => {
      const nrs = w.dataset.n ? w.dataset.n.split(',').map(Number) : betekenisBij(w).hoofd;
      w.classList.toggle('bewaard', nrs.some((n) => Mijn.heeft(W.lijst[n][1])));
    });
  }
  document.addEventListener('mijn-woorden', streepjes);
  document.addEventListener('mijn-woorden-anders', streepjes);

  // ---------- drie knoppen die op veel plekken staan: luister, vertaling, bewaar ----------
  // luisterKnop(doe)        een rondje met een luidspreker. doe = wat er gebeurt bij een klik.
  // vertaalKnop(doel)       laat het element met de vertaling zien, of haalt het weer weg.
  // bewaarKnop(nl, metTekst, bron) zet het woord op de lijst Mijn woorden, of haalt het eraf. null als het woord niet in de woordenlijst staat.
  //   bron = { z, v, b }: de zin waar het woord in stond (alleen bij het kaartje van een woord in een tekst).
  const stil = (doe) => (e) => { e.stopPropagation(); doe(e); }; // een klik op de knop is geen klik op de kaart eromheen
  // deze pagina, voor Mijn woorden (b): lezen/les.html?les=L16. Niet Mijn woorden zelf, en niets buiten de site.
  const hierPagina = () => { const p = location.href.split('#')[0]; return p.startsWith(WORTEL) && !/^mijn-woorden\.html/.test(p.slice(WORTEL.length)) ? p.slice(WORTEL.length) : ''; };
  const luisterKnop = (doe, naam) => el('button', { type: 'button', class: 'rond', title: 'luister', 'aria-label': naam || 'luister', onclick: stil(doe) }, teken('luid'));
  function vertaalKnop(doel) {
    const k = el('button', { type: 'button', class: 'rond', title: 'vertaling', 'aria-label': 'vertaling', 'aria-pressed': String(!doel.hidden),
      onclick: stil(() => { doel.hidden = !doel.hidden; k.setAttribute('aria-pressed', String(!doel.hidden)); }) }, teken('vertaal'));
    return k;
  }
  // Een zin in de taal van de hulp: de knop Vertaling met de tekst ernaast. Met de hulp aan (EN / FA in de kop) staat de tekst er
  // meteen, anders na een klik op de knop, net als bij een woord. en = de Engelse tekst; het Perzisch komt uit shared/fa.js.
  function vertaling(en) {
    if (!en) return null;
    const tekst = el('span', { class: 'vertaling', hulp: en, hidden: !hulpAan() });
    return el('div', { class: 'vertaal-rij' }, vertaalKnop(tekst), tekst);
  }
  // ---------- waarom is dit het goede antwoord? Een geel vak vlak onder de antwoorden, bij Lezen, Luisteren en KNM ----------
  // o = { zin, zinEn, w, wEn, hoor, speel, nieuw } (alles mag weg)
  //   zin = de plek in de tekst die het zegt, of wat u hoorde (hoor: true). Op een telefoon staat de tekst zelf vaak niet meer in beeld.
  //   w = de uitleg in een of twee korte zinnen; zinEn en wEn = de hulp daarbij; speel() = die zin nog een keer horen
  // "# " (een kop), "- " (een lijst) en " | " (een tabel) horen bij de opmaak van de tekst, niet bij de zin.
  function waarom(o) {
    if (!o.zin && !o.w) return null;
    const schoon = (o.zin || '').split('\n').map((r) => r.replace(/^# (.*)$/, '$1:').replace(/^- /, '').replace(/ \| /g, ', ')).join(' ');
    return el('div', { class: 'waarom' },
      o.zin ? el('p', {}, el('b', { en: o.hoor ? 'you heard' : 'in the text' }, o.hoor ? 'U hoorde:' : 'In de tekst:'), ' ', el('q', {}, woorden(schoon, o.nieuw)), ' ',
        o.speel ? luisterKnop(o.speel, 'luister naar deze zin') : null, o.zinEn ? el('span', { class: 'waarom-hulp', en: o.zinEn }) : null) : null,
      o.w ? el('p', {}, el('b', { en: 'why' }, 'Waarom?'), ' ', woorden(o.w, o.nieuw), o.wEn ? el('span', { class: 'waarom-hulp', en: o.wEn }) : null) : null);
  }
  function bewaarKnop(woord, metTekst, bron) {
    const nr = lijstNr(woord);
    if (nr < 0) return null; // niet in de woordenlijst: geen vertaling en geen geluid, dus niet te bewaren
    const nl = W.lijst[nr][1];
    const tekst = metTekst ? el('span', {}) : null;
    const k = el('button', { type: 'button', class: metTekst ? 'knop licht klein bewaarknop' : 'rond bewaarknop', onclick: stil(() => {
      const aan = !Mijn.heeft(nl);
      Mijn.zet(nl, aan, bron || { b: hierPagina() });
      if (aan) tel('woord.bewaar');
      if (metTekst) return; // de knop zegt zelf "Bewaard"; een melding erbij is te veel
      // boven: op een telefoon bovenaan, niet over de knop Verder of het blad van een woord onderaan (shared/app.css, #toast.boven)
      if (aan) toast('Bewaard in Mijn woorden', 'saved in My words', { naam: 'Bekijk', en: 'view', href: WORTEL + 'mijn-woorden.html', boven: true });
      else toast('Van uw lijst gehaald', 'removed from your list', { naam: 'Ongedaan maken', en: 'undo', doe: () => Mijn.terug(nl), boven: true });
    }) }, teken('bewaar'), tekst);
    const zet = () => {
      const aan = Mijn.heeft(nl);
      k.classList.toggle('aan', aan); k.setAttribute('aria-pressed', String(aan));
      k.title = aan ? 'haal van mijn woorden' : 'bewaar in mijn woorden'; k.setAttribute('aria-label', k.title);
      if (tekst) { tekst.textContent = aan ? 'Bewaard' : 'Bewaar'; zetHulp(tekst, aan ? 'saved' : 'save'); }
    };
    zet();
    const hoor = () => { if (k.isConnected) zet(); else { document.removeEventListener('mijn-woorden', hoor); document.removeEventListener('mijn-woorden-anders', hoor); } };
    document.addEventListener('mijn-woorden', hoor); document.addEventListener('mijn-woorden-anders', hoor);
    return k;
  }

  // ---------- het kaartje bij een woord in een tekst ----------
  // Het woord met de of het, het plaatje, en drie knoppen: luister, vertaling, bewaar.
  // De vertaling: staat de hulp aan (Engels of Perzisch, knop in de kop), dan staat ze er meteen. Hulp uit: pas na een klik op Vertaling.
  // Een samengesteld woord (ziekenhuis, fietsenwinkel) heeft bovenaan de losse delen: zieken + huis.
  // Sluiten: het kruis rechtsboven, een klik naast het kaartje, nog een klik op het woord, of Escape.
  // Breed scherm: het kaartje staat bij het woord (eronder, of erboven als daar geen plek is). Telefoon: een blad onder aan het scherm.
  // Het kaartje toont de betekenis die bij de zin past. Heeft het woord nog een betekenis, dan staat eronder "Ook: het weer";
  // een klik daarop zet de andere betekenissen eronder, net zo als de eerste. Bewaar bewaart de betekenis met de zin erbij.
  // W.vorm (tools/bouw.py): wat de vorm in de tekst is van het woord op het kaartje. "zakken = meervoud", "ging = verleden tijd".
  const VORM_SOORT = { mv: ['meervoud', 'plural'], vk: ['verkleinwoord', 'small form'], vt: ['verleden tijd', 'past tense'], vd: ['voltooid deelwoord', 'past participle'] };
  function vormRegel(vorm, nr) {
    const k = vormVan(vorm), dag = { ochtends: 'de ochtend', middags: 'de middag', avonds: 'de avond', nachts: 'de nacht' }[k];
    if (dag) return el('div', { class: 'wpop-vorm klein', lang: 'nl' }, el('b', {}, `'s ${k}`), ` = in ${dag}`);
    if (kaal(lidwoord(W.lijst[nr][1])[1]) === k) return null; // "Ik wil verzetten": het hele werkwoord, niet "verleden tijd"
    const x = ((W.vorm || {})[k] || []).find((y) => y[0] === nr), s = x && VORM_SOORT[x[1]];
    return s ? el('div', { class: 'wpop-vorm klein' }, el('b', { lang: 'nl' }, vorm.trim()), ' = ', el('span', { en: s[1] }, s[0])) : null;
  }
  let pop = null, popDoel = null;
  function sluitPop() { if (pop) { pop.remove(); pop = null; } if (popDoel) { popDoel.classList.remove('open'); popDoel = null; } }
  function toonPop(doel) {
    if (popDoel === doel) return sluitPop(); // nog een klik op hetzelfde woord: weg
    sluitPop();
    const b = betekenisBij(doel);
    if (!b.hoofd.length) return;
    // een woord uit een lijst met woorden (de ladder) heeft geen zin eromheen: dan alleen de pagina
    const bron = doel.closest('.wchip') ? { b: hierPagina() } : b.ctx.zin && b.ctx.zin.length <= 300 ? { z: b.ctx.zin, v: vormVan(doel.textContent), b: hierPagina() } : null;
    const rij = (nr) => {
      const r = zoekNr(nr);
      const en = el('div', { class: 'en', hidden: !hulpAan(), hulp: r.en }); // hulp aan: de vertaling meteen in de gekozen taal
      // Alleen wat de leerling ziet, krijgt een kaart. Een woord dat al gekend is, opzoeken: dan komt het vandaag bij Herhalen (plan 6).
      const d = regelKaarten().get(r.nr), dag = window.SRS.vandaag();
      if (isGekend(d)) d.ids.forEach((id) => window.SRS.pas(id, (c) => { if (c.due > dag) c.due = dag; }));
      else window.SRS.voegToe('w:' + r.nl, { soort: 'w', nl: r.nl });
      return el('div', { class: 'rij' },
        el('div', { class: 'wpop-kop' },
          r.beeld ? el('span', { class: 'beeld', 'aria-hidden': 'true' }, r.beeld) : null,
          // onder het woord alleen een vorm (heeft geslapen), geen thema: "mening" onder "leuk" leest als een vertaling
          el('div', { class: 'wpop-woord' }, el('b', {}, metLidwoord(r.nl).map((x) => (typeof x === 'string' ? afbreek(x, 20) : x))), r.extra ? el('span', { class: 'klein zacht', lang: 'nl' }, r.extra) : null)),
        vormRegel(doel.textContent, nr),
        r.uitleg ? el('p', { class: 'wpop-uitleg', lang: 'nl' }, uitlegBij(doel.textContent, r)) : null, // wat het betekent, in makkelijk Nederlands (woorden/uitleg.txt)
        en,
        el('div', { class: 'wpop-knoppen' }, luisterKnop(() => window.Spraak.zeg(r.nl), 'luister naar ' + r.nl), vertaalKnop(en), bewaarKnop(r.nl, true, bron)));
    };
    pop = el('div', { id: 'wpop', role: 'dialog', 'aria-label': 'woord: ' + doel.textContent }, b.hoofd.map(rij));
    if (b.ook.length) {
      const ook = el('button', { type: 'button', class: 'wpop-ook', 'aria-expanded': 'false', onclick: stil(() => { ook.replaceWith(...b.ook.map(rij)); schik(); plaats(); }) },
        el('span', { class: 'wpop-ook-tekst' }, el('span', { en: 'also' }, 'Ook'), ': ', el('span', { lang: 'nl' }, b.ook.map((n) => W.lijst[n][1]).join(', '))), teken('open'));
      pop.append(ook);
    }
    // bovenaan: het woord (of zijn losse delen), met het kruis om te sluiten. Deze regel blijft staan als een lang kaartje rolt.
    const losseDelen = delenRegel(doel.textContent);
    pop.prepend(el('div', { class: 'wpop-top' + (losseDelen ? ' lijn' : '') }, losseDelen || pop.querySelector('.wpop-kop'),
      el('button', { type: 'button', class: 'rond sluit', title: 'sluiten', 'aria-label': 'sluiten', onclick: stil(sluitPop) }, teken('kruis'))));
    // onderaan: de weg naar de lijst, zodra er iets op staat
    const naarLijst = el('a', { class: 'wpop-lijst', href: WORTEL + 'mijn-woorden.html' });
    const zetLijst = () => { const n = Mijn.tel(); naarLijst.hidden = !n; naarLijst.textContent = ''; naarLijst.append(el('span', { en: 'my words' }, `Mijn woorden: ${n}`), teken('pijl')); };
    zetLijst();
    const hoor = () => { if (naarLijst.isConnected) zetLijst(); else document.removeEventListener('mijn-woorden', hoor); };
    document.addEventListener('mijn-woorden', hoor);
    pop.append(naarLijst);
    document.body.append(pop);
    popDoel = doel; doel.classList.add('open');
    tel('woord.open');
    // Past het woord niet op één regel naast zijn plaatjes (een lang woord, drie plaatjes, grote letters)? Dan staan de plaatjes erboven,
    // naast elkaar, en krijgt het woord de hele breedte. Passen de plaatjes zelf niet naast elkaar, dan worden ze kleiner (veel, heel-veel).
    function schik() {
      for (const kop of pop.querySelectorAll('.wpop-kop')) {
        const beeld = kop.querySelector('.beeld'), woord = kop.querySelector('.wpop-woord b');
        if (!beeld || kop.dataset.klaar) continue;
        kop.dataset.klaar = 1;
        if (woord.offsetHeight < 1.5 * parseFloat(getComputedStyle(woord).lineHeight) && woord.scrollWidth <= woord.clientWidth) continue;
        kop.classList.add('onder');
        if (kop.parentElement.classList.contains('wpop-top')) kop.parentElement.classList.add('onder');
        for (const maat of ['veel', 'heel-veel']) if (beeld.scrollWidth > beeld.clientWidth) beeld.classList.add(maat);
      }
    }
    function plaats() { // opnieuw na "Ook": het kaartje is dan hoger
      if (!pop || window.matchMedia('(max-width: 560px)').matches) return; // telefoon: het blad onderaan (shared/app.css)
      const r = doel.getBoundingClientRect(), hoog = pop.offsetHeight;
      const boven = r.bottom + 6 + hoog > window.innerHeight && r.top - 6 - hoog > 0;
      pop.style.top = (window.scrollY + (boven ? r.top - 6 - hoog : r.bottom + 6)) + 'px';
      pop.style.left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 8)) + 'px';
    }
    schik(); plaats();
  }
  document.addEventListener('click', (e) => {
    if (pop && pop.contains(e.target)) return;
    if (e.target.closest && e.target.closest('#toast')) return; // "Ongedaan maken" in de melding sluit het kaartje niet
    const w = e.target.closest && e.target.closest('.w');
    if (w && !document.body.classList.contains('geen-woorden')) toonPop(w); else sluitPop();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') sluitPop(); });

  // ---------- tekens (lijn-iconen, 24 x 24) voor de knoppen in de kop ----------
  const TEKENS = {
    terug: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    zon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    maan: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    instel: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/>',
    stem: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
    deel: '<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    vink: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    print: '<path d="M7 9V3h10v6"/><path d="M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v7H7z"/>',
    // de balk met examens en de startpagina
    huis: '<path d="m3 10.5 9-7.5 9 7.5"/><path d="M5 9v12h14V9"/><path d="M10 21v-6h4v6"/>',
    lezen: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    luisteren: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
    schrijven: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    spreken: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    ster: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>', // de sterren van het opnamescherm
    microfoon: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>', // het opnamescherm van Spreken
    knm: '<path d="M3 21h18"/><path d="M5 21V10M9.5 21V10M14.5 21V10M19 21V10"/><path d="M12 3 2.5 8.5V10h19V8.5z"/>',
    grammatica: '<rect x="2" y="8" width="5" height="8" rx="1"/><rect x="9.5" y="8" width="5" height="8" rx="1" fill="currentColor"/><rect x="17" y="8" width="5" height="8" rx="1"/>', // drie woorden van een zin, met het werkwoord op plaats 2
    pijl: '<path d="m9 18 6-6-6-6"/>',
    open: '<path d="m6 9 6 6 6-6"/>', // een pijl omlaag: er komt meer onder (Ook op het kaartje van een woord)
    mens: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5v.01"/>',
    // bij een woord of een zin: luister, vertaling, bewaar in Mijn woorden
    luid: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
    vertaal: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
    bewaar: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    kopie: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>', // een lange tekst kopieren
    zoek: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    kruis: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    // het oefenexamen: de klok en de vlag (een vraag markeren om later terug te komen)
    vraag: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5"/><path d="M12 17h.01"/>',
    klok: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/>',
    zacht: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
    vlag: '<path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/>',
    speel: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
    pauze: '<path d="M8 5v14M16 5v14" stroke-width="3.2"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
    terug10: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 3.5v4.5h4.5"/><text x="12.4" y="15.3" text-anchor="middle" font-size="7.2" font-weight="700" fill="currentColor" stroke="none">10</text>',
    verder10: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.5v4.5h-4.5"/><text x="11.6" y="15.3" text-anchor="middle" font-size="7.2" font-weight="700" fill="currentColor" stroke="none">10</text>',
    raster: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    opnieuw: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 3.5v4.5h4.5"/>', // een les opnieuw beginnen (de balk met stappen van Schrijven)
    tekst: '<path d="M3 7V5h11v2"/><path d="M8.5 5v14"/><path d="M6.5 19h4"/><path d="M14 12v-1.5h7V12"/><path d="M17.5 10.5V19"/><path d="M16 19h3"/>', // de grootte van de tekst (het menu in de kop)
  };
  function teken(naam) { // vaste tekst uit TEKENS, geen invoer van buiten
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icoon icoon-' + naam); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = TEKENS[naam];
    return s;
  }

  // ---------- thema: 'auto' (zoals het apparaat), 'licht' of 'donker'. shared/thema.js zet het bij het laden. ----------
  const thema = () => ruw('thema', 'auto');
  const isDonker = () => { const t = thema(); return t === 'donker' || (t !== 'licht' && window.matchMedia('(prefers-color-scheme: dark)').matches); };
  function zetThema(t) {
    schrijf('thema', t);
    const r = document.documentElement;
    if (t === 'donker') r.dataset.theme = 'dark'; else if (t === 'licht') r.dataset.theme = 'light'; else delete r.dataset.theme;
    document.dispatchEvent(new CustomEvent('thema'));
  }
  // ---------- grootte van de tekst: 'klein', 'gewoon', 'groot' of 'extra'. shared/thema.js zet haar bij het laden. ----------
  const tekst = () => { const t = ruw('tekst', 'gewoon'); return window.TEKST_SCHAAL && window.TEKST_SCHAAL[t] ? t : 'gewoon'; };
  function zetTekst(t) {
    tel('tekst.kies', t);
    const s = (window.TEKST_SCHAAL || {})[t] || 1;
    schrijf('tekst', s === 1 ? 'gewoon' : t);
    if (s === 1) document.documentElement.style.removeProperty('--schaal'); else document.documentElement.style.setProperty('--schaal', s);
  }
  // Vier knoppen "Aa", van klein naar groot: een tik maakt alle tekst meteen zo groot. Op het blad van de eerste keer (vraagHulp)
  // en in het menu in de kop, zodat wie slecht ziet het vindt zonder te lezen (de pagina Instellingen heeft dezelfde keuze).
  const TEKST_KNOP = [['klein', 'Klein', .8], ['gewoon', 'Gewoon', 1], ['groot', 'Groot', 1.25], ['extra', 'Extra groot', 1.5]];
  function tekstKeuze() {
    const groep = el('div', { class: 'tekst-keuze', role: 'radiogroup', 'aria-label': 'grootte van de tekst' });
    const zet = () => groep.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.t === tekst())));
    groep.append(...TEKST_KNOP.map(([t, naam, maat]) => el('button', { type: 'button', role: 'radio', 'data-t': t, 'aria-label': 'Tekst: ' + naam, title: naam,
      onclick: stil(() => { zetTekst(t); zet(); }) }, el('span', { 'aria-hidden': 'true', style: `font-size:${maat}em` }, 'Aa'))));
    zet();
    return groep;
  }
  // ---------- het menu achter de knop Profiel in de kop: profiel, instellingen en het thema ----------
  // Eén knop in plaats van drie: zo staan er in de kop alleen nog Delen (in een les), deze knop en de hulptaal.
  // ---------- een menu: op een groot scherm onder de knop, op een telefoon een blad van onder (binnen bereik van de duim) ----------
  // Op de telefoon: een donkere laag erachter, een greepje bovenaan. Sluiten: tik ernaast, veeg omlaag, of de terugknop van het toestel.
  const telefoon = () => window.matchMedia('(max-width: 600px)').matches;
  function toonMenu(menu, knop, sluit) {
    if (!telefoon()) { knop.parentNode.append(menu); return menu; }
    menu.classList.add('blad');
    menu.prepend(el('span', { class: 'blad-greep', 'aria-hidden': 'true' }));
    const laag = el('div', { class: 'blad-laag', 'aria-hidden': 'true' });
    document.body.append(laag, menu);
    menu._weg = () => { laag.remove(); if (menu._wacht) menu._wacht.destroy(); };
    if (window.CloseWatcher) { try { menu._wacht = new CloseWatcher(); menu._wacht.onclose = sluit; } catch (e) { /* geen terugknop: tik ernaast */ } }
    // omlaag vegen sluit het blad
    let y0 = null, dy = 0;
    menu.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; dy = 0; menu.style.transition = 'none'; }, { passive: true });
    menu.addEventListener('touchmove', (e) => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); menu.style.transform = dy ? `translateY(${dy}px)` : ''; }, { passive: true });
    menu.addEventListener('touchend', () => {
      menu.style.transition = '';
      if (dy > 60) sluit(); else menu.style.transform = '';
      y0 = null;
    });
    const eerste = menu.querySelector('a, button');
    if (eerste) eerste.focus({ preventScroll: true });
    return menu;
  }
  const weg = (menu) => { if (menu._weg) menu._weg(); menu.remove(); };

  let kopMenu = null;
  const sluitKopMenu = () => { if (kopMenu) { weg(kopMenu); kopMenu = null; } };
  function profielKnop() {
    const k = el('button', { type: 'button', class: 'rond profielknop', title: 'menu', 'aria-label': 'menu: profiel, instellingen, stem en thema', 'aria-haspopup': 'menu', onclick: (e) => {
      e.stopPropagation();
      if (kopMenu) return sluitKopMenu();
      sluitTaalMenu();
      const A = window.Account, g = A && A.staat.gebruiker, kan = A && A.staat.beschikbaar && !g;
      const regel = (naam, t, en) => [teken(t), el('span', { en }, naam)];
      kopMenu = el('div', { class: 'taalmenu kopmenu', role: 'menu' },
        el('a', { role: 'menuitem', href: WORTEL + 'profiel.html' }, regel(kan ? 'Profiel: log in' : 'Profiel', 'mens', kan ? 'profile: log in with Google' : 'profile')),
        el('a', { role: 'menuitem', href: WORTEL + 'grammatica/index.html' }, regel('Grammatica', 'grammatica', 'grammar')),
        el('a', { role: 'menuitem', href: WORTEL + 'mijn-woorden.html' }, regel('Mijn woorden', 'bewaar', 'my words'), Mijn.tel() ? el('span', { class: 'menu-tel' }, String(Mijn.tel())) : null),
        el('a', { role: 'menuitem', href: WORTEL + 'mijn-vragen.html' }, regel('Mijn vragen', 'vlag', 'my questions'), MijnVragen.tel() ? el('span', { class: 'menu-tel' }, String(MijnVragen.tel())) : null),
        el('a', { role: 'menuitem', href: WORTEL + 'instellingen.html' }, regel('Instellingen', 'instel', 'settings')),
        el('a', { role: 'menuitem', href: WORTEL + 'instellingen.html#stem' }, regel('Stem en snelheid', 'stem', 'voice and speed')),
        // op de telefoon staat Delen niet in de kop maar hier (de knop in de kop is dan verborgen)
        telefoon() && document.querySelector('.kop .deel') && !document.body.classList.contains('met-nav')
          ? el('button', { type: 'button', role: 'menuitem', onclick: () => { sluitKopMenu(); deel(); } }, regel('Deel deze pagina', 'deel', 'share this page')) : null,
        el('button', { type: 'button', role: 'menuitem', onclick: () => { sluitKopMenu(); const t = isDonker() ? 'licht' : 'donker'; tel('thema.kies', t); zetThema(t); } },
          isDonker() ? regel('Licht thema', 'zon', 'light theme') : regel('Donker thema', 'maan', 'dark theme')),
        // de grootte van de tekst: het menu blijft open, zodat u ziet hoe groot het wordt en nog een keer kunt kiezen
        el('div', { class: 'menu-tekst', onclick: (e) => e.stopPropagation() }, teken('tekst'), el('span', { en: 'text size' }, 'Tekst'), tekstKeuze()));
      toonMenu(kopMenu, k, sluitKopMenu);
    } }, teken('mens'));
    document.addEventListener('click', sluitKopMenu);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { sluitKopMenu(); sluitTaalMenu(); } });
    return k;
  }

  // ---------- delen: de link van deze les of toets naar iemand sturen ----------
  // Op een telefoon opent het deelvenster van het toestel (WhatsApp, Telegram, e-mail ...). Anders gaat de link naar het klembord.
  function deelLink() {
    const u = new URL(location.href);
    u.searchParams.set('deel', '1');
    u.hash = '';
    return u.href;
  }
  function deel(eigenUrl, tekst) { // zonder eigenUrl: de link van deze pagina
    const url = typeof eigenUrl === 'string' ? eigenUrl : deelLink();
    if (typeof eigenUrl !== 'string') tel('pagina.deel');
    if (navigator.share) return navigator.share(Object.assign({ title: document.title, url }, tekst ? { text: tekst } : {})).catch(() => { /* de gebruiker sloot het venster */ });
    return kopieer(url).then((ok) => { if (ok) toast('✔ Link gekopieerd', 'link copied'); else window.prompt('Kopieer deze link:', url); });
  }
  // Zet een tekst op het klembord. Geeft een belofte met true (gelukt) of false.
  function kopieer(tekst) {
    const metVeld = () => { // oude browser, geen https of geen toestemming voor het klembord
      const was = document.activeElement;
      const v = el('textarea', { readonly: true, 'aria-hidden': 'true', style: 'position:fixed;top:0;left:0;opacity:0' });
      v.value = tekst; document.body.append(v);
      let ok = false;
      try { v.focus({ preventScroll: true }); v.setSelectionRange(0, tekst.length); ok = document.execCommand('copy'); } catch (e) { /* niet gelukt */ }
      v.remove();
      if (was && was.focus) was.focus({ preventScroll: true });
      return ok;
    };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(tekst).then(() => true, metVeld);
    return Promise.resolve(metVeld());
  }
  // De knop Kopieer bij een lange tekst (een eigen tekst, een voorbeeld), bijvoorbeeld om een AI om hulp te vragen. Het teken wordt even een vinkje.
  // geef() = de tekst van nu. soort (voor het tellen, nooit de tekst zelf): eigen, voorbeeld of ai. naam, en: met tekst op de knop; zonder: alleen het teken.
  function kopieerKnop(geef, soort, naam, en) {
    let tik = 0;
    const k = el('button', { type: 'button', class: naam ? 'knop licht kopieer' : 'rond kopieer niet-print', title: 'kopieer', 'aria-label': naam ? null : 'kopieer de tekst', en: naam ? en : null, onclick: stil(() => {
      kopieer(geef()).then((ok) => {
        if (!ok) { toast('Kopiëren lukt niet in deze browser', 'copying does not work in this browser'); return; }
        tel('tekst.kopie', soort);
        toast('✔ Tekst gekopieerd', 'text copied');
        k.firstChild.replaceWith(teken('vink'));
        clearTimeout(tik); tik = setTimeout(() => k.firstChild.replaceWith(teken('kopie')), 2000);
      });
    }) }, teken('kopie'), naam || null);
    return k;
  }

  // ---------- de hulp kiezen: uit, Engels of Perzisch. Knop EN / FA in de kop, en de pagina Instellingen. ----------
  let taalKnopEl = null, taalMenu = null;
  const hulpAan = () => !!lees('en', false);
  // zet de pagina zoals de keuze is: klassen op body, de hulp bij elk element, de tekst op de knop
  function ververs() {
    const b = document.body.classList;
    b.toggle('en', hulpAan()); b.toggle('fa', hulptaal() === 'fa');
    document.querySelectorAll('[data-en]').forEach((e) => zetHulp(e, e.dataset.en));
    document.querySelectorAll('[data-hulp]').forEach(zetTekstHulp);
    zetTaalKnop();
    document.dispatchEvent(new CustomEvent('hulptaal'));
  }
  // k = 'uit' | 'en' | 'fa'. Perzisch laadt eerst shared/fa.js (als dat nog niet gebeurd is).
  function kiesHulp(k) {
    tel('hulp.kies', k);
    if (k === 'uit') schrijf('en', false); else { schrijf('en', true); schrijf('hulptaal', k); }
    if (k !== 'fa' || window.FA) return Promise.resolve(ververs());
    return new Promise((af) => {
      const s = el('script', { src: WORTEL + 'shared/fa.js?v=' + VERSIE });
      s.onload = s.onerror = () => { ververs(); af(); };
      document.head.append(s);
    });
  }
  // De eerste keer: vraag één keer in welke taal de leerling hulp wil. Veel leerlingen lezen nog geen Nederlands en weten niet dat
  // de knop EN in de kop er is. Een kaart onderaan, geen venster ervoor: de pagina werkt gewoon door. Na een keuze of het kruisje
  // komt hij nooit meer (hulpvraag, ook na "Wis alle voortgang"). Niet bij wie al oefende of al koos, en niet in een oefenexamen (klok).
  function vraagHulp() {
    if (ruw('hulpvraag', false) || ruw('en', null) !== null || location.pathname.includes('/toets/')) return;
    if (EXAMENS.some((m) => ruw(m, null)) || ruw('srs', null)) return;
    const klaar = (k) => { schrijf('hulpvraag', true); weg(kaart); tel('hulp.vraag', k); if (k !== 'weg') kiesHulp(k); };
    const kaart = el('div', { class: 'hulpvraag', role: 'dialog', 'aria-label': 'Hulp in uw eigen taal?' },
      el('button', { type: 'button', class: 'rond sluit', title: 'sluiten', 'aria-label': 'sluiten', onclick: () => klaar('weg') }, teken('kruis')),
      // in drie talen tegelijk: de hulp staat nog uit, dus geen data-en hier
      el('p', { class: 'hulpvraag-kop' }, el('b', {}, 'Hulp in uw eigen taal?'), el('span', { lang: 'en' }, 'Help in your own language?'), el('span', { lang: 'fa', dir: 'rtl' }, 'راهنما به زبان خودتان؟')),
      el('div', { class: 'knoppen' },
        el('button', { type: 'button', class: 'knop', lang: 'en', onclick: () => klaar('en') }, 'English'),
        el('button', { type: 'button', class: 'knop', lang: 'fa', onclick: () => klaar('fa') }, 'فارسی'),
        el('button', { type: 'button', class: 'knop licht', onclick: () => klaar('uit') }, 'Geen hulp')),
      // grotere letters: vier keer "Aa", meteen te zien, zonder te lezen. Het blad blijft staan tot u een taal kiest.
      tekstKeuze(),
      el('p', { class: 'klein zacht hulpvraag-later' }, el('span', {}, 'Later veranderen: de knop Hulp bovenaan.'), el('span', { lang: 'en' }, 'Change it later: the Hulp button at the top.'),
        el('span', { lang: 'fa', dir: 'rtl' }, 'بعداً با دکمه Hulp در بالا عوضش کنید.')));
    document.body.append(kaart);
  }
  const sluitTaalMenu = () => { if (taalMenu) { weg(taalMenu); taalMenu = null; } };
  // de knop in de kop: Hulp, met EN of FA eronder als de hulp aan staat (shared/app.css, .taal)
  function zetTaalKnop() {
    if (!taalKnopEl) return;
    const aan = hulpAan();
    taalKnopEl.classList.toggle('uit', !aan);
    // Het woord Hulp staat er altijd: zo heet de knop in elke uitleg. Uit: alleen een rand. Aan: gevuld, met de taal eronder.
    taalKnopEl.textContent = '';
    taalKnopEl.append(el('span', {}, 'Hulp'), aan ? el('b', {}, hulptaal() === 'fa' ? 'FA' : 'EN') : '');
    taalKnopEl.setAttribute('aria-label', 'taal van de hulp: ' + (!aan ? 'uit' : hulptaal() === 'fa' ? 'Perzisch' : 'Engels') + '. Kies uit, Engels of Perzisch.');
    taalKnopEl.title = aan ? 'taal van de hulp' : 'hulp staat uit';
  }
  function taalKnop() {
    taalKnopEl = el('button', { class: 'rond taal', title: 'taal van de hulp', 'aria-label': 'taal van de hulp: uit, Engels of Perzisch', 'aria-haspopup': 'menu', onclick: (e) => {
      e.stopPropagation();
      if (taalMenu) return sluitTaalMenu();
      sluitKopMenu();
      const nu = !hulpAan() ? 'uit' : hulptaal();
      taalMenu = el('div', { class: 'taalmenu', role: 'menu' }, [['uit', 'Geen hulp'], ['en', 'English'], ['fa', 'فارسی']].map(([k, naam]) =>
        el('button', { type: 'button', role: 'menuitemradio', 'aria-checked': String(k === nu), class: k === nu ? 'nu' : '', onclick: () => { sluitTaalMenu(); kiesHulp(k); } }, naam)),
        el('div', { class: 'taal-letters', onclick: (e) => e.stopPropagation() }, tekstKeuze())); // de grootte van de letters, zoals in de eerste kaart: "Later veranderen: de knop Hulp"
      toonMenu(taalMenu, taalKnopEl, sluitTaalMenu);
    } });
    zetTaalKnop();
    document.addEventListener('click', sluitTaalMenu);
    return taalKnopEl;
  }

  // ---------- melding "Goed antwoord!" ----------
  // actie (mag weg) = { naam, en, doe } of { naam, en, href }: een knop in de melding, zoals "Ongedaan maken". De melding blijft dan langer staan.
  //   boven: true = op een telefoon bovenaan (een woord bewaren: de melding ligt dan niet over Verder of over het blad van het woord)
  // Waar: zonder knop staat de melding op een telefoon bovenaan, over de kop (shared/app.css): niet over de knop Verder of de speler
  // onderaan, en niet over de vraag. Is er een venster open (het woordspel), dan in dat venster: anders ligt het venster eroverheen.
  let toastEl = null, toastTik = 0;
  // mis: er ging iets fout (geen geluid): donker, niet groen. Groen is goed nieuws.
  function toast(tekst, en, actie, ms, mis) {
    if (!toastEl) toastEl = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite' });
    const plek = document.querySelector('dialog[open]') || document.body;
    if (toastEl.parentNode !== plek) plek.append(toastEl);
    const weg = () => toastEl.classList.remove('aan');
    toastEl.textContent = '';
    const t = el('span', {}, tekst);
    toastEl.append(t);
    // zonder knop staat de hulp op de melding zelf (zoals altijd); met een knop bij de tekst, zodat ze voor de knop komt
    zetHulp(actie ? t : toastEl, en); if (actie) zetHulp(toastEl, '');
    if (actie) toastEl.append(actie.href ? el('a', { class: 'toast-knop', href: actie.href, en: actie.en }, actie.naam)
      : el('button', { type: 'button', class: 'toast-knop', en: actie.en, onclick: () => { weg(); actie.doe(); } }, actie.naam));
    toastEl.classList.toggle('met-knop', !!actie);
    toastEl.classList.toggle('boven', !!(actie && actie.boven));
    toastEl.classList.remove('pop', 'vuur');
    toastEl.classList.toggle('mis', !!mis);
    toastEl.classList.add('aan');
    clearTimeout(toastTik);
    toastTik = setTimeout(weg, ms || (actie ? 5000 : 1400));
  }
  // Na een goed antwoord: groene melding, en de knop "Verder" wordt na een korte tijd vanzelf ingedrukt
  // (instelling "door"; staat de knop niet meer op de pagina, dan gebeurt er niets). Fout antwoord: niets, de leerling leest eerst.
  // Drie of meer goede antwoorden na elkaar: de melding telt mee ("3 goed op rij!") met een vlam. Een fout antwoord begint opnieuw bij nul.
  // Een fout antwoord heeft geen eigen functie: de pagina's zetten de klasse "fout" op het antwoord of op de uitslag. Daar kijken we naar.
  // Bij een fout antwoord gaat ook de melding "Goed antwoord!" weg: ze staat 1,4 s, de pagina gaat na 1,1 s al verder,
  // dus anders stond "Goed" nog boven een snel fout antwoord in de volgende vraag. Alleen die melding: de klasse "pop" zet alleen goed().
  // ---------- een dubbele tik telt één keer ----------
  // Verder of Volgende zet een nieuwe vraag op dezelfde plek. De tweede tik van een dubbele tik viel dan op een antwoord dat de leerling
  // nog niet gelezen had, en in een oefenexamen sloeg hij een vraag over. Daarom: is de knop van de vorige tik weg, dan doet een tik
  // op die plek een halve seconde niets. Zo ook als de pagina zelf doorging (goed() hieronder) terwijl de leerling net tikte.
  const TIK_RUST = 500;
  let vorigeTik = null; // { e, r (waar hij stond), t }
  window.addEventListener('click', (e) => {
    const nu = performance.now(), v = vorigeTik, doel = e.target && e.target.closest ? e.target.closest('button, a, label, .w, .wkaart') : null;
    if (v && e.isTrusted && e.detail && !v.e.isConnected && !v.e.matches('.woordtegel') /* tegels snel weghalen mag */ && nu - v.t < TIK_RUST && e.clientX >= v.r.left - 12 && e.clientX <= v.r.right + 12 && e.clientY >= v.r.top - 12 && e.clientY <= v.r.bottom + 12) {
      e.preventDefault(); e.stopImmediatePropagation();
      return;
    }
    vorigeTik = doel ? { e: doel, r: doel.getBoundingClientRect(), t: nu } : null;
  }, true);

  let reeks = 0;
  const FOUT = '.optie.fout, .uitslag.fout, input.fout';
  if (window.MutationObserver) new MutationObserver((lijst) => {
    for (const m of lijst) for (const n of (m.type === 'attributes' ? [m.target] : m.addedNodes)) {
      if (n.nodeType === 1 && (n.matches(FOUT) || (m.type === 'childList' && n.querySelector(FOUT)))) { reeks = 0; if (toastEl && toastEl.classList.contains('pop')) toastEl.classList.remove('aan'); if (vorigeTik && performance.now() - vorigeTik.t < 1500) telDag(); } // een fout antwoord is ook oefenen: de dag telt
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  function goed(knop) {
    reeks++; telDag(); // een goed antwoord: vandaag is een dag waarop u oefende
    if (reeks >= 3) toast(`🔥 ${reeks} goed op rij!`, 'right answers in a row'); else toast('✔ Goed antwoord!', 'correct answer');
    void toastEl.offsetWidth; // de sprong van de melding begint bij elk goed antwoord opnieuw
    toastEl.classList.add('pop'); toastEl.classList.toggle('vuur', reeks >= 3);
    // staat er uitleg (Waarom?), dan niet vanzelf verder: wie goed gokte, leert het hier
    const uitleg = [...document.querySelectorAll('.waarom')].some((x) => x.offsetHeight > 0);
    if (knop && !uitleg && instellingen().door) setTimeout(() => { if (knop.isConnected && !knop.disabled) knop.click(); }, 1100);
  }

  // ---------- de balk met stappen boven een les ----------
  // o = { n, nu, max, min, open, namen, ga(i), staat(i), opnieuw() }  max = verste stap waar de leerling al was (zo ver is de balk gekleurd).
  // open (mag weg, anders max) = de verste stap waar u naartoe kunt. Niets staat op slot: een les geeft elke stap, behalve de uitslag.
  // gedaan(i) (mag weg) = false: de leerling sloeg deze stap over. Hij blijft grijs in de balk en krijgt geen vinkje in het blad.
  // namen (mag weg) = [[nl, en], ...]: hoe elke stap heet, voor het blad met de stappen.
  // staat(i) (mag weg) = 'fout' als de leerling in die stap een vraag fout had: de stap is dan rood en dikker. Een klik brengt de leerling terug.
  // De les tekent de balk opnieuw na een antwoord (balk()): zo wordt een stap rood of weer blauw meteen.
  // opnieuw() (mag weg) = een rond teken "Begin opnieuw" tussen "n / N" en Volgende: de les opnieuw beginnen. Alleen Schrijven geeft het mee.
  // Op een telefoon is elke stap om op te tikken minstens 44 x 44 px (het streepje zelf blijft dun). Past dat niet (een les met veel stappen),
  // dan is de hele balk één knop: die opent een blad met de stappen als grote nummers (stappenBlad).
  let balkNu = null, balkBreed = 0;
  function balk(o) {
    const doel = document.getElementById('stappen');
    if (!doel) return;
    stapTal = Math.max(stapTal, o.n); // de hele les (een ronde "Oefen de foute" in Schrijven heeft minder stappen)
    balkNu = o; balkBreed = innerWidth;
    // dezelfde naam vaker (negen keer "Typ de zin")? Dan met een nummer erachter: "Typ de zin 3"
    if (o.namen && !o.genummerd) {
      const keer = {}, nr = {};
      o.namen.forEach(([nl]) => { keer[nl] = (keer[nl] || 0) + 1; });
      o.namen = o.namen.map(([nl, en]) => { if (keer[nl] < 2) return [nl, en]; nr[nl] = (nr[nl] || 0) + 1; return [`${nl} ${nr[nl]}`, en]; });
      o.genummerd = true;
    }
    const min = o.min || 0, nu = Math.min(o.nu, o.n - 1), max = Math.min(Math.max(o.max == null ? nu : o.max, nu), o.n - 1), open = Math.min(Math.max(max, o.open || 0), o.n - 1);
    const naam = (i) => (o.namen && o.namen[i] ? `: ${o.namen[i][0]}` : '');
    doel.textContent = '';
    const rij = el('div', { class: 'stappen-rij' });
    for (let i = 0; i < o.n; i++) {
      const kan = !!o.ga && i >= min && i <= open && i !== nu;
      const fout = !!o.staat && i <= max && o.staat(i) === 'fout', af = !o.gedaan || o.gedaan(i);
      rij.append(el('button', { type: 'button', class: 'stap' + (i === nu ? ' nu' : !af ? '' : i < nu ? ' aan' : i <= max ? ' geweest' : '') + (fout ? ' fout' : ''), disabled: !kan,
        title: `stap ${i + 1}${naam(i)}` + (fout ? ': fout, probeer opnieuw' : ''), 'aria-label': `stap ${i + 1} van ${o.n}${naam(i)}` + (fout ? ': fout, probeer opnieuw' : ''), 'aria-current': i === nu ? 'step' : null, onclick: () => o.ga(i) }));
    }
    doel.append(rij);
    if (o.ga && o.n > 1 && window.HTMLDialogElement && matchMedia('(max-width: 600px)').matches && rij.getBoundingClientRect().width / o.n < 44) {
      rij.replaceWith(el('button', { type: 'button', class: 'stappen-rij smal', 'aria-haspopup': 'dialog', 'aria-label': `stap ${nu + 1} van ${o.n}: kies een stap`, onclick: () => stappenBlad(o, nu, max, min, open) },
        [...rij.children].map((b) => el('span', { class: b.className, 'aria-hidden': 'true' }))));
    }
    if (o.ga && o.n > 1) doel.append(el('div', { class: 'stappen-nav' },
      el('button', { type: 'button', class: 'knop licht klein', en: 'previous', disabled: nu <= min, onclick: () => o.ga(nu - 1) }, 'Vorige'),
      el('span', { class: 'zacht klein' }, `${nu + 1} / ${o.n}`),
      o.opnieuw ? el('button', { type: 'button', class: 'rond opnieuw', title: 'Begin opnieuw', 'aria-label': 'Begin opnieuw', en: 'start over', onclick: o.opnieuw }, teken('opnieuw')) : null,
      el('button', { type: 'button', class: 'knop licht klein', en: 'next', disabled: nu >= open, onclick: () => o.ga(nu + 1) }, 'Verder') /* hetzelfde woord als de oranje knop: hij doet hetzelfde */));
  }
  // het blad met de stappen (telefoon, een les met veel stappen): elke stap een rij met zijn naam ("2 Lees en kies"), of zonder namen
  // (de kaarten van KNM) een nummer van 48 px. Rood = een stap met een foute vraag. Een vinkje = daar was u al.
  // Tik op een rij: naar die stap. Sluiten: de knop, Escape, de terugknop van het toestel of tik ernaast.
  function stappenBlad(o, nu, max, min, open) {
    const knop = (i) => {
      const fout = !!o.staat && i <= max && o.staat(i) === 'fout', kan = i >= min && i <= open, naam = o.namen && o.namen[i], af = i <= max && (!o.gedaan || o.gedaan(i));
      return el('button', { type: 'button', class: ((fout ? 'fout' : af ? 'af' : '') + (i === nu ? ' nu' : '')).trim(), disabled: !kan,
        'aria-current': i === nu ? 'step' : null, 'aria-label': `stap ${i + 1}` + (naam ? `: ${naam[0]}` : '') + (fout ? ': fout, probeer opnieuw' : ''), onclick: () => { d.close(); if (i !== nu) o.ga(i); } },
      naam ? [el('b', {}, String(i + 1)), el('span', { en: naam[1] }, naam[0]), fout ? teken('kruis') : af && i !== nu && i < o.n - 1 ? teken('vink') : null] : String(i + 1));
    };
    const d = el('dialog', { class: 'vraagvenster stappen-blad', 'aria-labelledby': 'stappen-kop' },
      el('h3', { id: 'stappen-kop', en: 'steps' }, 'Stappen'),
      el('div', { class: o.namen ? 'stappen-lijst' : 'raster' }, Array.from({ length: o.n }, (_, i) => knop(i))),
      open < o.n - 1 && o.namen ? el('p', { class: 'zacht klein', en: 'You see the result after the last step.' }, 'De uitslag ziet u na de laatste stap.') : null,
      el('div', { class: 'knoppen' }, el('button', { type: 'button', class: 'knop licht', en: 'close', onclick: () => d.close() }, 'Sluiten')));
    const ernaast = (e) => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
    let begonErnaast = false;
    d.addEventListener('pointerdown', (e) => { begonErnaast = ernaast(e); });
    d.addEventListener('click', (e) => { if (begonErnaast && ernaast(e)) d.close(); begonErnaast = false; });
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
  }
  // de telefoon gedraaid (andere breedte): past elke stap nu wel of niet meer? De balk opnieuw.
  window.addEventListener('resize', () => { if (balkNu && innerWidth !== balkBreed) balk(balkNu); });
  // Na de uitslag van een les: de foute vragen, als knoppen. lijst = [{ naam, kort, ga }]: naam = "Vraag 3", kort (mag weg) = de vraag
  // in een paar woorden ("Vraag 3: Zij gaat met de fiets…"), zodat de leerling weet welke vraag het is. Leeg: niets (null).
  // Altijd rustig grijs, nooit een rood blok: een paar fouten zijn geen alarm. Niet gehaald: blauwe knoppen, want dit is wat u nu doet.
  const foutKnoppen = (lijst, gehaald) => {
    if (!lijst.length) return null;
    // hele woorden tot ongeveer n tekens, dan "…": nooit een half woord, emoji of [[plaatje]]
    const inkort = (s, n) => { const w = s.split(' '); let uit = w[0]; for (const x of w.slice(1)) { if ((uit + ' ' + x).length > n) break; uit += ' ' + x; } return uit === s ? s : uit.replace(/[,.:;?!]+$/, '') + '…'; };
    return el('div', { class: 'foutlijst gehaald' },
      gehaald ? el('p', { class: 'klein', en: 'You passed. These were wrong: tap one and try again.' }, 'U hebt de les gehaald. Deze waren fout: tik erop en probeer het opnieuw.')
        : el('p', { class: 'klein', en: 'Tap a question and try again.' }, 'Tik op een vraag en probeer het opnieuw.'),
      el('div', { class: 'foutlijst-rij' }, lijst.map((x) => el('button', { type: 'button', class: 'knop klein' + (gehaald ? ' licht' : ''), en: 'question', onclick: x.ga },
        x.kort ? `${x.naam}: ${inkort(x.kort, 26)}` : x.naam))));
  };
  // de knop bij een fout antwoord in een les
  const opnieuwKnop = (doe) => el('button', { type: 'button', class: 'knop licht', en: 'try again', onclick: doe }, 'Probeer opnieuw');
  // Een les die u al haalde (80% of meer) is helemaal open: in de balk kunt u naar elke stap, ook als u de les opnieuw opent.
  // r = het bewaarde resultaat van de les ({ beste, totaal }), n = het aantal stappen. Antwoord: de verste stap die open is. Dat is de laatste, de uitslag: wie daarheen springt, ziet zijn beste score van eerder (App.alGehaald).
  const lesGehaald = (r) => !!r && !!r.totaal && r.beste / r.totaal >= 0.8;
  const vrijTot = (r, n) => (lesGehaald(r) ? Math.max(0, n - 1) : 0);
  // Rondkijken in een les die u al haalde telt niet als een nieuwe poging: anders stond er "0 / 5" na een paar klikken in de balk.
  //   sprong(stand, i)   bij een klik in de balk naar stap i: onthoudt dat de leerling stappen oversloeg (stand.ver = de verste stap die gewoon bereikt is)
  //   bladert(stand, r)  bij de uitslag: sloeg de leerling stappen over in een les die al gehaald is? Dan geen nieuwe score.
  //   alGehaald(r, knoppen) het vak dat dan in plaats van de uitslag komt: de beste score van eerder.
  const sprong = (stand, i) => { if (i > (stand.ver || 0)) stand.sprong = true; };
  const bladert = (stand, r) => !!stand.sprong && !stand.geteld && lesGehaald(r);
  const alGehaald = (r, knoppen) => el('div', { class: 'kaart midden' },
    el('div', { class: 'groot' }, `${r.beste} / ${r.totaal}`),
    el('p', { class: 'uitslag goed', en: 'You passed this lesson before. This is your best score.' }, '✔ Deze les haalde u al. Dit is uw beste score.'),
    el('p', { class: 'zacht klein', en: 'You looked around without doing every step, so this time is not counted.' }, 'U keek rond zonder elke stap te doen. Daarom telt deze keer niet mee.'),
    el('div', { class: 'knoppen', style: 'justify-content:center' }, knoppen));
  // Bij de uitslag, maar er zijn stappen overgeslagen in een les die nog niet gehaald is: eerst de open vragen, dan pas de uitslag.
  // gemaakt van n; naar() = naar de eerste open vraag; toch() = de uitslag zoals hij nu is (een open vraag telt als niet goed).
  const nogOpen = (gemaakt, n, naar, toch) => el('div', { class: 'kaart midden' },
    // dit is hoeveel er af is, niet de score: die komt pas op de volgende pagina
    el('div', { class: 'groot' }, `${gemaakt} / ${n}`), el('p', { class: 'zacht', en: 'finished (this is not your score)' }, 'af'),
    el('p', { en: 'Some questions are not finished. Do them now, then you see your result.' }, `Nog ${n - gemaakt} ${n - gemaakt === 1 ? 'vraag is' : 'vragen zijn'} niet af. Maak ${n - gemaakt === 1 ? 'die' : 'ze'} nu. Daarna ziet u de uitslag.`),
    el('div', { class: 'knoppen', style: 'justify-content:center' }, el('button', { type: 'button', class: 'knop', en: 'to the open questions', onclick: naar }, 'Naar de open vragen'),
      el('button', { type: 'button', class: 'knop licht', en: 'show the result anyway', onclick: toch }, 'Toch de uitslag')));
  // knoppen 1 2 3 voor de vragen bij één tekst. staat(i) = 'goed' | 'fout' | null (nog niet gedaan). Klik: terugkijken.
  function vraagKnoppen(n, nu, staat, ga) {
    let eerste = 0;
    while (eerste < n && staat(eerste)) eerste++;
    return el('div', { class: 'vraagnav' }, el('span', { class: 'zacht klein', en: 'question' }, 'Vraag'),
      el('div', { class: 'raster' }, Array.from({ length: n }, (_, i) => el('button', { type: 'button', class: ((staat(i) || '') + (i === nu ? ' nu' : '')).trim(),
        disabled: !(staat(i) || i === eerste), 'aria-current': i === nu ? 'step' : null, onclick: () => ga(i) }, String(i + 1)))));
  }

  // "Eerder: 5,8 op 23 december en 6,4 op 24 december": de laatste drie keer. lijst = [{ score, totaal, datum: '2026-12-24', minuten? }]
  function eerderTekst(map, lijst) {
    if (!lijst || !lijst.length) return null;
    const rij = lijst.slice(-3).map((r) => { const [j, m, d] = String(r.datum || '').split('-').map(Number); return cijferVan(map, r.score, r.totaal) + (d ? ` op ${d} ${MAANDEN[m - 1]}${j !== new Date().getFullYear() ? ' ' + j : ''}` : '') + (r.minuten ? ` (${r.minuten} min)` : ''); });
    return 'Eerder: ' + (rij.length > 1 ? rij.slice(0, -1).join(', ') + ' en ' : '') + rij[rij.length - 1];
  }
  // ---------- het begin van een oefenexamen ----------
  // Kort, zoals in een app: de naam, de feiten als blokjes (25 vragen | 65 min), de lange uitleg achter de i naast de naam,
  // eerdere cijfers, en Start. o = { wacht: true als de klok stilstaat zolang de leerling weg is, titel, feiten: [[teken, tekst, hulp]], uitleg: [[nl, en]], kort: [nl, en] (altijd te zien), eerder, start }
  function toetsBegin(o) {
    const vak = el('div', { class: 'kaart toets-begin' },
      el('h2', {}, o.titel),
      o.uitleg && o.uitleg.length ? el('div', { class: 'uitleg' }, [...o.uitleg, ...(o.wacht ? [['Gaat u weg? Dan staat de klok stil. U gaat later verder waar u was.', 'Do you leave? Then the clock stops. Later you go on where you were.']] : [])].map(([nl, en]) => el('p', { class: 'zacht', en }, nl))) : null,
      el('div', { class: 'feiten' }, o.feiten.map(([t, tekst, en]) => el('span', { class: 'feit', en: en || null }, teken(t), tekst))),
      o.kort ? el('p', { en: o.kort[1] }, o.kort[0]) : null,
      o.eerder ? el('p', { class: 'zacht klein' }, o.eerder) : null,
      el('div', { class: 'knoppen' }, el('button', { class: 'knop', 'data-tel': 'toets.start', onclick: o.start }, 'Start'),
        el('a', { class: 'knop licht', href: '../snel.html', en: 'first a quick recap' }, 'Eerst snel herhalen')));
    uitleg(vak);
    return vak;
  }

  // ---------- de stand van de oefenexamens: per toets (A, B, C, D) een eigen stand ----------
  // Eén sleutel per examen ('lezen-toets-bezig', ...: die gaat mee naar het account, zie schrijf), met daarin elke toets apart:
  //   { id: de toets die het laatst geschreven is, toetsen: { A: stand, B: stand } }
  // Zo wist toets B een halve toets A niet meer. Een ingeleverde stand (klaar) blijft staan tot u die toets opnieuw begint: zo opent
  // u de uitslag en de vragen later nog. id bovenaan: komt er van het account een nieuwere stand van de toets die open staat, dan laadt
  // die pagina opnieuw (de luisteraar 'account-gegevens'); een stand van een andere toets laat haar met rust.
  // Van vóór deze versie: één stand { id, start, ... } in de sleutel; die wordt toetsen[id]. Leeg of weg ({ weg: 1 }): geen standen.
  // Een toets die opnieuw begint, laat { weg: 1, t } achter: anders komt de oude stand terug van een ander apparaat of uit een bestand,
  // want die voegen per toets samen (shared/account.js). ook = met die weggehaalde toetsen erbij, alleen om te bewaren.
  function toetsStanden(map, ook) {
    const v = lees(map + '-toets-bezig', null);
    if (!v || typeof v !== 'object') return {};
    if (v.toetsen && typeof v.toetsen === 'object' && !Array.isArray(v.toetsen)) return Object.fromEntries(Object.entries(v.toetsen).filter(([, s]) => ook || !isWeg(s)));
    return typeof v.id === 'string' && v.start ? { [v.id]: v } : {};
  }
  // de stand van één toets. lees(): de stand of null (nog niet begonnen). bewaar(stand): null haalt alleen deze toets eruit.
  // bewaar() leest eerst opnieuw: wat intussen (op een ander apparaat) bij een andere toets gebeurde, blijft staan. Elke stand krijgt
  // zijn eigen t. Het account voegt per toets samen (shared/account.js); daarom kijkt deze toets zelf na elke keer
  // gelijk maken ('account-gegevens'): is zijn stand daar nieuwer (verder op een ander apparaat, of daar pas begonnen), dan laadt de
  // pagina opnieuw; kwam er een oudere kopie van deze toets mee (het andere apparaat schreef later een andere toets), dan zet hij de
  // eigen stand terug.
  function toetsStand(map, id) {
    let mijn = null, mijnT = 0; // de stand die deze pagina las of schreef, en zijn t
    let gewist = false; // uitgelogd of alles gewist in een ander tabblad: deze pagina schrijft haar oude stand niet terug, ook niet bij het sluiten
    const werk = (s) => JSON.stringify([(s || {}).antwoorden || {}, (s || {}).gedaan || {}]); // wat de leerling deed: alleen iets nieuws telt als oefenen
    let was = null;
    const zelf = {
      lees() { const s = toetsStanden(map)[id]; mijn = s && typeof s === 'object' ? s : null; mijnT = tVan(mijn); was = werk(mijn); return mijn; },
      bewaar(stand) {
        if (gewist) return;
        const alle = toetsStanden(map, true);
        mijnT = Math.max(Date.now(), mijnT + 1, tVan(alle[id]) + 1);
        // een nieuw antwoord op een examenvraag is ook oefenen: de dag telt. Het examen alleen openen niet (de klok bewaart ook)
        if (stand && !stand.klaar && (Object.keys(stand.antwoorden || {}).length || Object.keys(stand.gedaan || {}).length) && werk(stand) !== was) telDag();
        was = werk(stand);
        if (stand) { stand.t = mijnT; alle[id] = stand; } else if (alle[id]) alle[id] = { weg: 1, t: mijnT };
        mijn = stand || null;
        schrijf(map + '-toets-bezig', { id, toetsen: alle });
      },
    };
    // Dezelfde toets open in een tweede tabblad: wat de leerling daar antwoordt, komt meteen hier bij. Anders schreef het laatste tabblad
    // zijn eigen, oude kopie over de antwoorden van het andere heen (Femke, 24 december 2026). Daar ingeleverd: hier opnieuw laden.
    window.addEventListener('storage', (e) => {
      if (e.key !== null && e.key !== `dutch-exam:${map}-toets-bezig` || !mijn) return;
      if (e.newValue == null) { gewist = true; location.reload(); return; }
      const s = toetsStanden(map)[id];
      if (!s || tVan(s) <= mijnT) return;
      if (s.start !== mijn.start && Math.abs(s.start - mijn.start) > 3600000 || s.klaar || mijn.klaar) { location.reload(); return; }
      for (const k of ['antwoorden', 'vlag', 'gedaan', 'punten', 'taal']) if (s[k]) mijn[k] = Object.assign(mijn[k] || {}, s[k]);
      mijnT = tVan(s);
    });
    document.addEventListener('account-gegevens', () => {
      const t = tVan(toetsStanden(map)[id]);
      if (t > mijnT) herlaad();
      else if (mijn && t < mijnT) zelf.bewaar(mijn);
    });
    return zelf;
  }
  // Is toets id van dit examen half af? null = niet begonnen of al ingeleverd; anders het deel van de vragen met een antwoord (0 tot 1).
  function toetsBezig(map, id) {
    const s = map ? toetsStanden(map)[id] : null;
    if (!s || typeof s !== 'object' || s.klaar) return null;
    const n = Array.isArray(s.volgorde) ? s.volgorde.length : 0;
    const af = s.antwoorden && typeof s.antwoorden === 'object' ? Object.keys(s.antwoorden).length : 0;
    return n ? Math.min(1, af / n) : 0;
  }
  // Het oefenexamen dat nog loopt, voor "Ga verder": { map, toets (uit toets/index.json), stap, n, t, nakijken } of null.
  // De klok staat stil als de leerling weg is, dus een begonnen examen blijft staan. Alleen Schrijven (op papier) loopt door: 40 minuten,
  // daarna staat het nog op zijn eigen knop. Schrijven en Spreken kijkt de leerling zelf na: dat kan altijd nog.
  function halfToets(map, toetsen) {
    let uit = null;
    for (const toets of toetsen || []) {
      const s = toetsStanden(map)[toets.id];
      if (!s || typeof s !== 'object' || !s.start) continue;
      const nakijken = !!s.klaar && (map === 'schrijven' ? !s.bewaard : map === 'spreken' ? !s.geteld : false);
      if (s.klaar ? !nakijken : map === 'schrijven' && Date.now() - s.start > 40 * 60000) continue;
      const n = Array.isArray(s.volgorde) ? s.volgorde.length : 0, t = tVan(s) || s.start;
      if (!uit || t > uit.t) uit = { map, toets, stap: n ? Math.min(n, (s.vraag != null ? s.vraag : s.nu || 0) + 1) : 0, n, t, nakijken };
    }
    return uit;
  }
  // Wat nu, na een oefenexamen? Voor "Ga verder", als een ingeleverd oefenexamen het laatste is wat de leerling deed (nieuwer dan elke les):
  // onder de 6,0 en nog niet alles geoefend: naar de uitslag, met hoeveel van de 3 stappen klaar zijn. Anders het volgende oefenexamen dat nog
  // niet gehaald is. Nooit les 1 voor wie begon met een oefenexamen (Ana, 24 december 2026). examens = App.overzicht(). Geeft { x, toets, stap } of null.
  function naToets(examens) {
    let uit = null;
    const les = Math.max(0, ...examens.map((x) => tVan(bezigRuw(x.map + '-bezig'))));
    for (const x of examens) for (const toets of x.toetsen) {
      const s = toetsStanden(x.map)[toets.id];
      if (s && s.klaar && (x.map !== 'schrijven' || s.bewaard) && (x.map !== 'spreken' || s.geteld) && tVan(s) > les && (!uit || tVan(s) > uit.t)) uit = { x, toets, t: tVan(s), s };
    }
    if (!uit) { // de les van stap 2 kwam na het examen: dan loopt het plan nog
      const p = herstelPlan(examens);
      return p && p.t > Math.max(0, ...examens.map((x) => { const v = bezigRuw(x.map + '-bezig'); return p.les && (isWeg(v) ? v.wie : (v || {}).les) === p.les ? 0 : tVan(v); })) ? p : null;
    }
    const P = ruw(uit.x.map, {}) || {}, h = (P.herstel || {})[uit.toets.id], poging = pogingVan((P.toets || {})[uit.toets.id], uit.s), af = h && h.p === poging ? herstelAf(h) : 0;
    const laatste = ((P.toets || {})[uit.toets.id] || []).slice(-1)[0];
    if (laatste && !medaille(cijferDeel(uit.x.map, laatste.score, laatste.totaal || uit.toets.vragen || 1)) && af < 3) return { x: uit.x, toets: uit.toets, stap: af, t: uit.t };
    const volgende = uit.x.toetsen.find((t) => !medaille(t.beste) && t.id !== uit.toets.id) || uit.x.toetsen.find((t) => !medaille(t.beste));
    return volgende ? { x: uit.x, toets: volgende, stap: null, t: uit.t } : null;
  }
  // hoeveel van de drie stappen klaar zijn, ook als de les van stap 2 net af is en de leerling de uitslag nog niet opnieuw opende
  const herstelAf = (h) => ['a', 'b', 'c'].filter((k) => h[k] || (h[k + 's'] && h[k + 'v'] != null && keerVan(h[k + 's']) > h[k + 'v'] && lesGehaald(uitslagVan(h[k + 's'])))).length;
  // Het plan "Oefen uw fouten" dat nog niet af is: het nieuwste oefenexamen onder de 6,0 van de laatste drie weken. Wat de leerling daarna ook
  // deed, het plan blijft te vinden tot de drie stappen klaar zijn. examens = [{ map, toetsen }]. Geeft { x, toets, stap, t, les } of null.
  function herstelPlan(examens) {
    let uit = null;
    for (const x of examens) for (const toets of x.toetsen || []) {
      const P = ruw(x.map, {}) || {}, l = (P.toets || {})[toets.id] || [], r = l[l.length - 1], s = toetsStanden(x.map)[toets.id];
      if (!r || !s || !s.klaar || !r.totaal || l.some((y) => medaille(cijferDeel(x.map, y.score, y.totaal))) || Date.now() - Date.parse(r.datum) > 21 * 864e5) continue;
      const poging = pogingVan(l, s), h = (P.herstel || {})[toets.id], mijn = h && h.p === poging ? h : {}, af = herstelAf(mijn), t = Math.max(tVan(s), mijn.u || 0);
      if (af < 3 && (!uit || t > uit.t)) uit = { x, toets, stap: af, t, les: mijn.bs ? mijn.bs[2] : null };
    }
    return uit;
  }
  // de knoppen boven aan een overzicht: loopt er een plan van dit examen, dan staat dat vooraan en wordt de volgende les de tweede knop
  function metPlan(map, toetsen, knop, loopt) {
    const p = loopt ? null : herstelPlan([{ map, toetsen }]);
    if (!p) return [knop];
    if (knop) knop.classList.add('licht');
    return [el('a', { class: 'knop', href: `toets/toets.html?t=${p.toets.id}`, en: 'practise your mistakes from this practice exam' }, `Oefen uw fouten: ${p.toets.id}`, el('span', { class: 'knop-stap' }, `${p.stap} / 3`)), knop];
  }
  // de knop daarbij: "Lezen: oefenexamen B" met 2 / 25. naam (mag weg) = het examen ervoor (de startpagina); pad = waar de map staat
  const halfToetsKnop = (h, pad, naam, extra) => el('a', Object.assign({ class: 'knop', href: `${pad}toets/toets.html?t=${h.toets.id}`, en: h.nakijken ? 'check your practice exam' : 'back to your practice exam' }, extra),
    naam ? `${naam}: o` : 'O', `efenexamen ${h.toets.id}` + (h.nakijken ? ' nakijken' : ''), stapTeken(h));
  // Een knop A, B, C, D van een toets die half af is: een ring in de hoek, die volloopt met de vragen die al een antwoord hebben. Geen tekst.
  function bezigTeken(knop, map, id) {
    const d = toetsBezig(map, id);
    if (d == null) return knop;
    knop.classList.add('bezig');
    knop.style.setProperty('--af', Math.round(d * 100) + '%');
    knop.setAttribute('aria-label', (knop.getAttribute('aria-label') || id) + ', nog bezig');
    knop.append(el('i', { class: 'bezig-ring', 'aria-hidden': 'true' }));
    return knop;
  }

  // ---------- venster "Weet u het zeker?"  o = { titel, tekst, en, ja, titelEn, jaEn } -> Promise<boolean> ----------
  // titelEn en jaEn (mogen weg): de hulp bij de titel en bij de knop ja. rustig: ja is geen rode knop. nee, neeEn: wat er op de andere knop staat
  function bevestig(o) {
    return new Promise((af) => {
      if (!window.HTMLDialogElement) return af(window.confirm(o.titel + '\n\n' + o.tekst));
      const d = el('dialog', { class: 'vraagvenster' }, el('h3', { en: o.titelEn || null }, o.titel), el('p', { en: o.en || '' }, o.tekst),
        el('div', { class: 'knoppen' },
          el('button', { type: 'button', class: 'knop licht', en: o.neeEn || 'cancel', onclick: () => d.close('nee') }, o.nee || 'Annuleer'),
          el('button', { type: 'button', class: o.rustig ? 'knop' : 'knop rood', en: o.jaEn || null, onclick: () => d.close('ja') }, o.ja || 'Ja')));
      d.addEventListener('close', () => { d.remove(); af(d.returnValue === 'ja'); });
      document.body.append(d);
      d.showModal();
    });
  }

  // ---------- Meld een probleem: de vlag in de kop en een blad met vier keuzes, een kort veld en Verstuur ----------
  // Op de telefoon een blad van onder (zoals "Weet u het zeker?"), op een groot scherm een venster in het midden. Het blad wordt
  // bij elke tik nieuw gemaakt, dus het begint altijd leeg. Het schrijft niets in de opslag en de pagina eronder blijft zoals ze was
  // (ook de klok van een oefenexamen loopt door). Sluiten: de knop Sluiten, Escape, de terugknop van het toestel, of tik ernaast.
  // Geen data-tel in het blad: de melding gaat alleen via meldProbleem (één Verstuur, één verzoek).
  const MELD_KNOP = { nl: 'Meld een probleem', en: 'report a problem' };
  const MELD_VELD = { nl: 'Wat ging er mis? (geen naam of e-mail)', en: 'What went wrong? No name or e-mail.' };
  const MELD_SOORTEN = [
    { soort: 'werkt-niet', nl: 'Iets werkt niet', en: 'something does not work' },
    { soort: 'fout-tekst', nl: 'Fout in een tekst of antwoord', en: 'a mistake in a text or answer' },
    { soort: 'geluid', nl: 'Het geluid', en: 'the sound' },
    { soort: 'anders', nl: 'Iets anders', en: 'something else' },
  ];
  let meldKnopEl = null;
  // de naam van de vlag (title en aria-label), met de hulp erachter als de hulp aan staat: de knop heeft alleen een teken
  const zetMeldNaam = () => {
    if (!meldKnopEl) return;
    const n = MELD_KNOP.nl + (hulpAan() ? ` (\u2068${hulp(MELD_KNOP.en)}\u2069)` : ''); // \u2068 \u2069: het Perzisch los van de haakjes
    meldKnopEl.title = n; meldKnopEl.setAttribute('aria-label', n);
  };
  document.addEventListener('hulptaal', zetMeldNaam);
  function meldKnop() {
    if (!window.HTMLDialogElement) return null; // een heel oude browser: geen blad, dan ook geen vlag
    meldKnopEl = el('button', { type: 'button', class: 'rond meld', 'aria-haspopup': 'dialog', onclick: meldBlad }, teken('vlag'));
    zetMeldNaam();
    return meldKnopEl;
  }
  function meldBlad() {
    sluitKopMenu(); sluitTaalMenu();
    let soort = null;
    const veld = el('textarea', { class: 'meld-veld', rows: '3', maxlength: String(MELD_MAX), 'aria-label': MELD_VELD.nl });
    const zetVeld = () => { veld.placeholder = MELD_VELD.nl + (hulpAan() ? '\n' + hulp(MELD_VELD.en) : ''); };
    zetVeld();
    const status = el('p', { class: 'meld-status', role: 'status', 'aria-live': 'polite' });
    const chips = MELD_SOORTEN.map((s) => el('button', { type: 'button', class: 'mw-chip meld-chip', 'data-soort': s.soort, 'aria-pressed': 'false', en: s.en, onclick: () => kies(s.soort) }, s.nl));
    const stuur = el('button', { type: 'button', class: 'knop meld-stuur', disabled: true, en: 'send', onclick: () => {
      if (!soort || stuur.disabled) return;
      stuur.disabled = true; // één tik, één melding
      if (meldProbleem(soort, veld.value)) {
        d.close();
        toast('Dank u! Wij kijken ernaar.', 'Thank you! We will look at it.');
        return;
      }
      status.textContent = '';
      status.append(el('span', { en: 'Sending is not possible here.' }, 'Versturen kan hier niet.'));
      stuur.disabled = false;
    } }, 'Verstuur');
    function kies(k) {
      soort = k;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.soort === k)));
      stuur.disabled = false;
    }
    const d = el('dialog', { class: 'vraagvenster meldvenster', 'aria-labelledby': 'meld-kop' },
      el('h3', { id: 'meld-kop', en: 'What is wrong?' }, 'Wat is er mis?'),
      el('div', { class: 'meld-chips', role: 'group', 'aria-labelledby': 'meld-kop' }, chips),
      veld, status,
      el('div', { class: 'knoppen' },
        el('button', { type: 'button', class: 'knop licht meld-sluit', en: 'close', onclick: () => d.close() }, 'Sluiten'),
        stuur));
    // op de telefoon: zodra de leerling in het veld tikt (het toetsenbord gaat open) staat het blad bovenaan, met Verstuur in beeld.
    // Het blijft daar tot het dicht gaat: sprong het terug bij het verlaten van het veld, dan kon een tik op Verstuur ernaast vallen.
    // Pas na de tik (setTimeout): verschoof het blad al tijdens de tik, dan viel die tik naast het blad.
    veld.addEventListener('focus', () => setTimeout(() => d.classList.add('typt')));
    // een tik naast het blad sluit het; een tik op de rand van het blad zelf niet (die rand hoort ook bij de dialog).
    // Begin en eind van de tik allebei ernaast: een tik die op het blad begon, sluit het nooit.
    const ernaast = (e) => {
      const r = d.getBoundingClientRect();
      return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    };
    let begonErnaast = false;
    d.addEventListener('pointerdown', (e) => { begonErnaast = ernaast(e); });
    d.addEventListener('click', (e) => { if (begonErnaast && ernaast(e)) d.close(); begonErnaast = false; });
    d.addEventListener('close', () => {
      document.removeEventListener('hulptaal', zetVeld);
      d.remove();
      if (meldKnopEl && meldKnopEl.isConnected) meldKnopEl.focus({ preventScroll: true });
    });
    document.addEventListener('hulptaal', zetVeld);
    document.body.append(d);
    d.showModal();
  }

  // ---------- opnieuw beginnen ----------
  // wis('lezen') = alles van één examen, wis('herhalen') = de woordkaarten, wis() = alle voortgang.
  // De instellingen (thema, Engels, slot) en de lijst Mijn woorden blijven altijd; uw eigen gegevens voor het formulier blijven bij wis('schrijven').
  // 'account-in' = deze browser is ingelogd (shared/account.js); de demo-sleutels zijn het nep-account van { "demo": true }
  const BLIJFT = ['instellingen', 'en', 'thema', 'hulptaal', 'hulpvraag', 'stem', 'tempo', 'mijn-woorden', 'profiel', 'account-in', 'account-bij', 'account-kan', 'account-apparaten', 'demo-in', 'demo-wolk', 'demo-kaart'];
  BLIJFT.push('tekst', 'tellen'); // de grootte van de tekst is ook een instelling, en of deze browser meetelt (Privacy)
  function wis(wat) {
    const VOOR = 'dutch-exam:';
    try {
      const weg = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k.startsWith(VOOR)) continue;
        const n = k.slice(VOOR.length);
        if (wat === 'herhalen' ? n === 'srs' : wat ? (n === wat || (n.startsWith(wat + '-') && n !== 'schrijven-gegevens')) : !BLIJFT.includes(n)) weg.push(k);
      }
      weg.forEach((k) => localStorage.removeItem(k));
    } catch (e) { /* geen opslag */ }
    document.dispatchEvent(new CustomEvent('gewist')); // ingelogd? Dan gaat het ook weg bij het account (shared/account.js)
  }

  // ---------- de balk met examens: op de startpagina en op de vijf overzichten (niet in een les of toets) ----------
  // Breed scherm: in de kop. Telefoon: vast onder aan het scherm (shared/app.css, .nav).
  const NAV = [['', 'Start', 'home', 'huis'], ['lezen/', 'Lezen', 'reading', 'lezen'], ['luisteren/', 'Luisteren', 'listening', 'luisteren'],
    ['schrijven/', 'Schrijven', 'writing', 'schrijven'], ['spreken/', 'Spreken', 'speaking', 'spreken'], ['knm/', 'KNM', 'Dutch society', 'knm']];
  function nav() {
    const hier = location.href.split(/[?#]/)[0];
    if (!hier.startsWith(WORTEL)) return null;
    const pad = hier.slice(WORTEL.length).replace(/index\.html$/, '');
    if (!NAV.some(([p]) => p === pad)) return null;
    document.body.classList.add('met-nav');
    return el('nav', { class: 'nav', 'aria-label': 'de examens' }, NAV.map(([p, naam, en, t]) =>
      el('a', { href: WORTEL + p + 'index.html', class: p === pad ? 'nu' : '', 'aria-current': p === pad ? 'page' : null, title: en }, teken(t), el('span', {}, naam))));
  }

  // ---------- nieuwe voortgang van het account (shared/account.js, gebeurtenis 'account-gegevens') ----------
  // Een les of oefenexamen: kwam er een nieuwere stand van precies deze les of dit examen (?les= of ?t= in het adres), van een ander
  // apparaat? Dan opnieuw laden: u ziet waar u daar was. Een andere les of een ander examen laat de pagina met rust.
  // De vijf overzichten tekenen dan alles opnieuw, net als de startpagina (index.html doet dat zelf).
  document.addEventListener('account-gegevens', () => {
    const q = new URLSearchParams(location.search);
    for (const k of Object.keys(gezien)) {
      const v = bezigRuw(k), id = k === 'knm-bezig' ? q.get('t') && `${q.get('t')}-${q.get('stap') || 'a'}` // KNM: thema.html?t=<thema>&stap=<a-d>
        : q.get(k.endsWith('-toets-bezig') ? 't' : 'les');
      if (id && tVan(v) > gezien[k] && (isWeg(v) ? v.wie : v.les || v.id) === id) { herlaad(); return; }
    }
    const hier = location.href.split(/[?#]/)[0], pad = hier.startsWith(WORTEL) ? hier.slice(WORTEL.length).replace(/index\.html$/, '') : null;
    if (pad && NAV.some(([p]) => p === pad)) herlaad(); // pad is leeg op de startpagina: die doet het zelf
  });
  // Opnieuw laden omdat het account nieuwere voortgang bracht: hoogstens één keer per 30 seconden. Brengt elke keer gelijk maken
  // weer iets nieuws (in 1.43.0 kwamen opgeruimde KNM-kaarten steeds terug), dan laadt de pagina toch niet zonder einde opnieuw.
  function herlaad() {
    try {
      const vorige = Number(sessionStorage.getItem('dutch-exam:herladen')) || 0;
      if (Math.abs(Date.now() - vorige) < 30000) return;
      sessionStorage.setItem('dutch-exam:herladen', String(Date.now()));
    } catch (e) { return; }
    location.reload();
  }
  // Per sleutel een opruimer (tekst naar tekst) voor wat het account samenvoegt (shared/account.js): wat een pagina opruimt, komt zo
  // niet terug van het account. knm/knm.js zet er een voor 'knm-kaarten'.
  const opruimen = {};
  // Een les die u half maakte (hier of op een ander apparaat): { les (uit lessons/index.json), stap, n, t } of null.
  // Half = voorbij de eerste stap en nog zonder uitslag. stap telt vanaf 1, zoals de balk; n = het aantal stappen (0 = onbekend).
  // KNM heeft geen lessen maar stappen: "Gezondheid: Weetjes" 6 / 10, zodra er één kaart of vraag gedaan is. href = waar de knop heen gaat.
  const KNM_STAP = { a: ['Woorden', 'words'], b: ['Weetjes', 'facts'], c: ['Situaties', 'situations'], d: ['Meer weetjes', 'more facts'] };
  function halfLes(map, lessen) {
    if (map === 'knm') {
      const k = ruw('knm-bezig', null), id = k && typeof k.les === 'string' ? k.les : '', naam = KNM_STAP[id.slice(-1)];
      const thema = naam && (lijst(WORTEL + 'knm/themes/index.json') || []).find((x) => x.id === id.slice(0, -2));
      if (!thema || !Array.isArray(k.antw) || !k.antw.some(Boolean)) return null;
      return { les: { id, titel: `${thema.titel}: ${naam[0]}`, titel_en: naam[1] }, stap: (k.stap | 0) + 1, n: k.aantal | 0, t: tVan(k), href: `knm/thema.html?t=${thema.id}&stap=${id.slice(-1)}` };
    }
    const s = ruw(map + '-bezig', null);
    const les = s && typeof s === 'object' && !s.geteld && s.stap >= 1 && (lessen || []).find((l) => l.id === s.les);
    return les ? { les, stap: s.stap + 1, n: s.n > s.stap ? s.n : 0, t: tVan(s), href: `${map}/les.html?les=${les.id}` } : null;
  }
  // "Ga verder" op de startpagina: de les waar u het laatst aan werkte, als die half is. examens = [{ map, lessen }] (App.overzicht).
  // Het laatst = de nieuwste t van alle '<examen>-bezig', ook van een les die u afmaakte. Gelijk (oude stand zonder t)? Dan het examen van 'laatst'.
  function verderLes(examens) {
    const laatst = ruw('laatst', null);
    const rij = examens.filter((x) => x.map === 'knm' || (x.lessen || []).length).map((x) => ({ x, t: tVan(bezigRuw(x.map + '-bezig')) }))
      .sort((a, b) => b.t - a.t || (b.x.map === laatst) - (a.x.map === laatst));
    const h = rij.length ? halfLes(rij[0].x.map, rij[0].x.lessen) : null;
    return h && Object.assign({ x: rij[0].x }, h);
  }
  // hoe ver u in de halve les bent, klein op de knop: 4 / 11
  const stapTeken = (h) => (h && h.n ? el('span', { class: 'knop-stap' }, `${h.stap} / ${h.n}`) : null);

  // ---------- uitleg achter een knop ----------
  // Lange uitleg staat niet open op de pagina: er staat een knop met een i. Een klik laat de uitleg zien, nog een klik haalt hem weg.
  // Zet class="uitleg" op het element met de uitleg. Staat het direct onder een kop (h2, h3), dan komt de knop in die kop.
  // Anders komt er een knop met een woord erbij: "Uitleg", of de tekst van data-knop (en data-knop-en voor de hulp).
  // App.kop() doet dit voor wat al op de pagina staat; komt er later iets bij, roep dan App.uitleg(element) aan.
  let uitlegNr = 0;
  function uitleg(wortel) {
    (wortel || document).querySelectorAll('[data-klaar]').forEach((e) => {
      const t = KLAAR_TEKST[e.dataset.klaar]; if (!t) return;
      delete e.dataset.klaar;
      e.prepend(el('span', { en: 'Ready for the exam:' }, 'Klaar voor het examen:'), ' ', el('span', { en: t.en }, t.nl + '.'), ' ', el('span', { en: KLAAR_DUO.en }, KLAAR_DUO.nl), ' ');
    });
    (wortel || document).querySelectorAll('.uitleg:not(.uitleg-tekst)').forEach((doel) => {
      doel.classList.add('uitleg-tekst'); doel.hidden = true;
      if (!doel.id) doel.id = 'uitleg-' + (++uitlegNr);
      let vorige = doel.previousElementSibling;
      if (vorige && vorige.classList.contains('kop-rij')) vorige = vorige.querySelector('h2, h3') || vorige; // een kop met een knop ernaast
      const inKop = vorige && /^H[1-4]$/.test(vorige.tagName);
      const naam = inKop ? '' : (doel.dataset.knop || 'Uitleg');
      const k = el('button', { type: 'button', class: 'infoknop' + (inKop ? '' : ' met-tekst'), title: 'uitleg', 'aria-label': naam || 'uitleg', 'aria-expanded': 'false', 'aria-controls': doel.id,
        onclick: () => { doel.hidden = !doel.hidden; k.setAttribute('aria-expanded', String(!doel.hidden)); k.classList.toggle('open', !doel.hidden); } },
        teken('info'), naam ? el('span', { en: doel.dataset.knopEn || 'explanation' }, naam) : null);
      if (inKop) vorige.append(' ', k); else doel.before(el('p', { class: 'uitleg-rij' }, k));
    });
  }

  // ---------- de pijl terug ----------
  // De pijl brengt u terug naar de pagina waar u vandaan kwam: Instellingen of Profiel vanuit een les brengt u terug in die les,
  // op dezelfde plek. Maar niet dieper het examen in: van een les naar de volgende les, of van een les naar het overzicht, en dan
  // de pijl? Dan gaat hij een niveau omhoog, naar het adres bij App.kop (het overzicht, of de startpagina). Zo ook als u van een
  // andere site kwam, of de pagina zelf opende (een gedeelde link): er is dan geen vorige pagina van deze site.
  // Diepte: de startpagina 0, een overzicht 1, een les 2, een oefenexamen 3. Instellingen, Profiel, Mijn woorden en Mijn vragen
  // staan naast de rest: daar, en daarvandaan, gaat de pijl altijd terug.
  function pijlGaatTerug() {
    try {
      const hier = location.href.split(/[?#]/)[0], daar = new URL(document.referrer).href.split(/[?#]/)[0];
      if (history.length < 2 || !daar.startsWith(WORTEL) || daar === hier) return false;
      const pad = (u) => u.slice(WORTEL.length).replace(/index\.html$/, '');
      const naast = (p) => p !== '' && !p.includes('/'); // instellingen.html, profiel.html, mijn-woorden.html, mijn-vragen.html
      const diepte = (p) => (p.match(/\//g) || []).length + (p === '' || p.endsWith('/') ? 0 : 1);
      const a = pad(hier), b = pad(daar);
      // Grammatica en Snel herhalen staan naast de lessen: van een les naar een regel, of van de uitslag van Snel herhalen naar een les, en
      // weer terug. Maar op een overzicht (lezen/) gaat de pijl omhoog, naar de startpagina.
      const gram = (p) => p.startsWith('grammatica/'), snel = (p) => p.endsWith('/snel.html'), overzicht = a.endsWith('/');
      if ((gram(a) !== gram(b) && !(gram(b) && overzicht)) || ((snel(a) || snel(b)) && !overzicht)) return true;
      return naast(a) || naast(b) || diepte(b) < diepte(a);
    } catch (e) { return false; } // geen vorige pagina (document.referrer is leeg)
  }
  const terugPijl = (terug) => el('a', { class: 'terug', href: terug, title: 'terug', 'aria-label': 'terug',
    onclick: (e) => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || !pijlGaatTerug()) return; e.preventDefault(); history.back(); } }, teken('terug'));
  // Terug op een pagina uit de cache van de browser (de pijl terug na Instellingen): de pagina staat er nog zoals hij was.
  // Wat u bij Instellingen koos, geldt dan ook hier: het thema, de grootte van de tekst en de hulp. De stem en de snelheid leest
  // shared/audio.js zelf opnieuw.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    const r = document.documentElement, t = ruw('thema', 'auto'), s = (window.TEKST_SCHAAL || {})[tekst()] || 1;
    if (t === 'donker') r.dataset.theme = 'dark'; else if (t === 'licht') r.dataset.theme = 'light'; else delete r.dataset.theme;
    document.dispatchEvent(new CustomEvent('thema'));
    if (s === 1) r.style.removeProperty('--schaal'); else r.style.setProperty('--schaal', s);
    if (!hulpAan() || hulptaal() !== 'fa' || window.FA) return ververs();
    const fa = el('script', { src: WORTEL + 'shared/fa.js?v=' + VERSIE });
    fa.onload = fa.onerror = ververs;
    document.head.append(fa);
  });

  // Een les of oefenexamen dat er niet is (een oude of verkeerde link): toch de kop met de pijl terug, wat er mis is,
  // en een knop naar het overzicht. Zo zit de leerling nooit vast op een lege pagina.
  function bestaatNiet(pagina, toets, overzicht) {
    kop(toets ? 'Oefenexamen' : 'Les', overzicht);
    pagina.textContent = '';
    pagina.append(el('div', { class: 'kaart midden' },
      el('p', { en: toets ? 'This practice exam does not exist.' : 'This lesson does not exist.' }, toets ? 'Dit oefenexamen bestaat niet.' : 'Deze les bestaat niet.'),
      el('div', { class: 'knoppen', style: 'justify-content:center' }, el('a', { class: 'knop', href: overzicht, en: 'all lessons' }, 'Alle lessen'))));
  }

  // een oefenexamen: Volgende wordt pas oranje als er een antwoord is (oranje = dit doet u nu). Zonder antwoord doorgaan mag gewoon.
  const volgendeOranje = () => { const k = document.querySelector('.voet > .knop:last-child'); if (k) k.classList.remove('licht'); };
  // het eindscherm van een les die nog niet gehaald is: hoeveel er nog bij moet, in een hele zin
  const nogNodig = (n) => el('p', { class: 'uitslag', en: 'You need more right answers to pass. Practise your mistakes.' }, `U hebt nog ${n} ${n === 1 ? 'goed antwoord' : 'goede antwoorden'} nodig.`);

  // Wie is er ingelogd? Tot shared/account.js klaar is: wat deze browser van het vorige bezoek weet. Zo staan de knop Profiel en het vak
  // "Bewaar uw voortgang" er meteen, en komen ze niet pas later in beeld.
  function account() {
    const A = window.Account;
    if (A && A.staat.geladen) return A.staat;
    const in_ = ruw('account-in', null) || ruw('demo-in', null);
    return { geladen: false, beschikbaar: !!ruw('account-kan', null), apparaten: !!ruw('account-apparaten', null), gebruiker: in_ ? { naam: '' } : null, status: 'uit', fout: '' };
  }
  function inloggen() { // ook als u klikt voordat account.js er is
    if (window.Account && window.Account.staat.geladen) return window.Account.login();
    document.addEventListener('account', () => window.Account.login(), { once: true });
  }

  // kop met terug-pijl, de knop Delen, Meld een probleem, het menu en de taal van de hulp
  function kop(titel, terug) {
    terug = herstelTerug() || terug; // vanuit een uitslag hierheen? Dan brengt de pijl daar weer terug
    const h = el('header', { class: 'kop' },
      terug ? terugPijl(terug) : el('a', { class: 'merk-link', href: WORTEL + 'index.html', 'aria-label': NAAM + ': de startpagina' }, el('img', { class: 'merk', src: WORTEL + 'shared/icoon.svg?v=' + VERSIE, alt: '', width: 38, height: 38 })),
      el('h1', String(titel).length > 12 ? { class: 'lang' } : /^\S{10,}$/.test(titel) ? { class: 'breed' } : {}, titel), // breed: één lang woord (Grammatica), dat past op de smalste telefoon alleen kleiner
      nav(),
      el('button', { class: 'rond deel', title: 'deel deze pagina', 'aria-label': 'deel deze pagina', onclick: () => deel() }, teken('deel')),
      meldKnop(),
      profielKnop(),
      taalKnop());
    // de kop krijgt een schaduw zodra de pagina rolt
    const rol = () => document.body.classList.toggle('gerold', window.scrollY > 4);
    window.addEventListener('scroll', rol, { passive: true }); rol();
    document.body.prepend(h);
    // voet: wie de site maakte. Niet in een toets: daar staat onderaan de vaste balk met de knoppen.
    // Op een telefoon staat hij alleen op de pagina Instellingen, zoals "over deze app" in een app (shared/app.css).
    if (/instellingen\.html$/.test(location.pathname)) document.body.classList.add('met-maker');
    if (!location.pathname.includes('/toets/')) document.body.append(el('footer', { class: 'maker' },
      el('span', { en: 'made by Ario; this site is not from DUO' }, 'Gemaakt door Ario, niet door DUO'),
      el('a', { href: 'https://github.com/coditori', target: '_blank', rel: 'noopener' }, 'GitHub'),
      el('a', { href: 'https://www.linkedin.com/in/coditori/', target: '_blank', rel: 'noopener' }, 'LinkedIn'),
      el('span', { class: 'versie', title: 'versie van de site' }, 'v' + VERSIE)));
    uitleg();
    ververs();
    // inloggen met Google (als de site dat heeft): laadt na de pagina, en zet de eerste letter van de naam op de knop Profiel
    const zetProfiel = () => {
      const s = account(), g = s.gebruiker, k = h.querySelector('.profielknop');
      if (!k) return;
      k.classList.toggle('in', !!g); k.textContent = '';
      k.classList.toggle('tip', !g && s.beschikbaar); // een stip: u kunt inloggen
      k.append((g && ((ruw('profiel', {}) || {}).naam || g.naam || g.email || '').trim().slice(0, 1).toUpperCase()) || teken('mens')); // zonder Google en zonder naam: het poppetje
    };
    document.addEventListener('account', zetProfiel);
    zetProfiel(); // meteen, met wat deze browser nog weet: de knop verandert dan niet als account.js klaar is
    document.head.append(el('script', { src: WORTEL + 'shared/account.js?v=' + VERSIE }));
    vraagHulp();
    const vak = document.getElementById('pagina') || document.querySelector('main');
    if (vak && window.MutationObserver && !/spreken\/toets\//.test(location.pathname)) klikbaar(vak);
    if (/\/(?:les|thema)\.html$/.test(location.pathname)) klikbaar(h.querySelector('h1')); // de titel van een les
    return h;
  }

  // ---------- de woorden van de ladder (plan 6, plans/6-woorden.md) ----------
  // Elk woord heeft twee punten. Een goed antwoord vult een punt; twee keer goed achter elkaar = gekend. Gekend gaat nooit meer weg
  // (k op de kaart). Sterk = gekend en ook later nog goed (vak 3 of 4): dat werk doet Herhalen. Een les die u haalde (80%) geeft
  // elk ladderwoord in die les één punt, tot het woord beantwoord is (W.lessen, gemaakt door tools/bouw.py).
  // Trede 5 (woorden die alleen in de examenteksten staan) hoort er niet bij: die hebben wel een kaartje, maar geen plaats op de ladder.
  const opLadder = (r) => !!r && r[0] <= 4 && (r[3] !== 'werkwoord' || r[0] <= 2);
  // De woordkaarten per regel van de woordenlijst: nummer -> { ids, box, due, k, a }.
  // Eén woord kan twee kaarten hebben: "de koffie" uit een les en "de koffie / de thee" van de ladder. Samen zijn ze één woord:
  // het hoogste vak, de vroegste datum, de vroegste dag van gekend, en beantwoord als één van de twee beantwoord is.
  function regelKaarten() {
    const vak = window.SRS.alle(), m = new Map();
    for (const id of Object.keys(vak)) {
      const k = vak[id];
      if (k.soort !== 'w') continue;
      const nr = lemmaNr(k.nl);
      if (nr < 0) continue;
      const x = m.get(nr);
      if (!x) m.set(nr, { ids: [id], box: k.box, due: k.due, k: k.k == null ? null : k.k, a: !!k.a });
      else {
        x.ids.push(id); x.box = Math.max(x.box, k.box); x.due = Math.min(x.due, k.due); x.a = x.a || !!k.a;
        if (k.k != null) x.k = x.k == null ? k.k : Math.min(x.k, k.k);
      }
    }
    return m;
  }
  // de ladderwoorden uit de lessen die u haalde (zelfde regel als het overzicht: 80% of meer)
  function lesWoorden() {
    const uit = new Set();
    for (const [x, lessen] of Object.entries(W.lessen || {})) {
      const P = (ruw(x, {}) || {}).lessen || {};
      for (const [id, nrs] of Object.entries(lessen)) if (lesGehaald(P[id])) nrs.forEach((n) => uit.add(n));
    }
    return uit;
  }
  // alles wat nodig is om de punten te tellen, in één keer gelezen: geef het door als u veel woorden telt
  const woordStand = () => ({ kaarten: regelKaarten(), les: lesWoorden(), vandaag: window.SRS.vandaag() });
  const isGekend = (c) => !!c && (c.k != null || c.box >= window.SRS.BEKEND);
  // 0, 1 of 2 punten
  function punten(nr, st = woordStand()) {
    const c = st.kaarten.get(nr);
    if (isGekend(c)) return 2;
    if (c && c.box === 1) return 1; // ook een oude kaart in vak 1 (van voor plan 6): één punt
    if (c && c.a) return 0; // beantwoord, en het laatste antwoord was fout
    return st.les.has(nr) ? 1 : 0; // nog nooit beantwoord: de les telt mee
  }
  // nieuw (nooit gezien) | bezig | gekend | sterk; opfrissen = gekend, maar bij Herhalen fout (het vak zakte)
  function niveau(nr, st = woordStand()) {
    const c = st.kaarten.get(nr), p = punten(nr, st);
    if (p === 2) return c && c.box >= 3 ? 'sterk' : 'gekend';
    return p || c ? 'bezig' : 'nieuw';
  }
  const opfrissen = (c) => !!c && c.k != null && c.box < window.SRS.BEKEND;

  // Een antwoord in het woordspel (ladder, Mijn woorden, de woorden van een les). Geldt voor alle kaarten van het woord.
  //   gekend woord: houden. Nog niet aan de beurt? Dan verandert een goed antwoord niets en zet een fout het woord op vandaag.
  //                 Aan de beurt: vak omhoog, of vak 0 (opfrissen); gekend blijft.
  //   leren: goed = een punt erbij, fout = terug naar 0. Twee punten = gekend: vak 2, over 4 dagen bij Herhalen.
  //          Geen datum om op te wachten: due = vandaag zegt alleen "vandaag gevraagd" (Herhalen laat leerwoorden met rust).
  // Geeft de punten na het antwoord.
  function woordAntwoord(nr, goed) {
    const S = window.SRS, st = woordStand(), r = W.lijst[nr], d = st.kaarten.get(nr), vandaag = st.vandaag;
    let ids = d ? d.ids : [];
    if (!ids.length) { S.voegToe('w:' + r[1], { soort: 'w', nl: r[1] }, true); ids = ['w:' + r[1]]; }
    if (isGekend(d)) {
      for (const id of ids) {
        S.pas(id, (c) => { if (c.k == null) c.k = d.k != null ? d.k : vandaag; });
        if (d.due > vandaag) { if (!goed) S.pas(id, (c) => { c.due = vandaag; }); } else S.antwoord(id, goed);
      }
      return 2;
    }
    const p = goed ? punten(nr, st) + 1 : 0;
    for (const id of ids) S.pas(id, (c) => {
      c.a = 1;
      if (p >= 2) { c.box = S.BEKEND; c.k = vandaag; c.due = vandaag + 4; } else { c.box = p; c.due = vandaag; }
    });
    return Math.min(p, 2);
  }
  // Gekend zonder vraag: na de woordcheck van een trede (90% of meer goed). Komt verspreid over 14 dagen bij Herhalen.
  function woordGekend(nr, st = woordStand()) {
    const S = window.SRS, r = W.lijst[nr], d = st.kaarten.get(nr), vandaag = st.vandaag;
    const ids = d ? d.ids : (S.voegToe('w:' + r[1], { soort: 'w', nl: r[1] }, true), ['w:' + r[1]]);
    const due = vandaag + 1 + Math.floor(Math.random() * 14);
    for (const id of ids) S.pas(id, (c) => { if (c.box < S.BEKEND) c.box = S.BEKEND; if (c.k == null) c.k = vandaag; c.due = Math.max(c.due, due); });
  }
  // Eén punt zonder vraag: na de woordcheck van een trede (70% of meer), voor een woord dat nog nooit beantwoord is
  function woordPunt(nr, st = woordStand()) {
    const S = window.SRS, r = W.lijst[nr], d = st.kaarten.get(nr);
    if (punten(nr, st) >= 1 || (d && d.a)) return;
    const ids = d ? d.ids : (S.voegToe('w:' + r[1], { soort: 'w', nl: r[1], box: 1 }, true), ['w:' + r[1]]);
    for (const id of ids) S.pas(id, (c) => { if (c.box < 1) c.box = 1; });
  }

  // per trede: totaal (woorden), bekend (gekend, met sterk), sterk, half (één punt), bezig (gezien, niet gekend), nieuw, punten,
  // procent = punten / (2 × woorden), naar beneden afgerond: 100% = elk woord gekend
  function tredeStand(st = woordStand()) {
    const stand = [0, 1, 2, 3, 4].map(() => ({ totaal: 0, bekend: 0, sterk: 0, half: 0, bezig: 0, nieuw: 0, punten: 0, procent: 0 }));
    W.lijst.forEach((r, nr) => {
      if (!opLadder(r)) return;
      const x = stand[r[0]], p = punten(nr, st), n = niveau(nr, st);
      x.totaal++; x.punten += p;
      if (p === 2) x.bekend++; else if (n === 'bezig') x.bezig++; else x.nieuw++;
      if (p === 1) x.half++;
      if (n === 'sterk') x.sterk++;
    });
    stand.forEach((x) => { x.procent = x.totaal ? Math.floor(100 * x.punten / (2 * x.totaal)) : 0; });
    return stand;
  }

  // Herhalen (plan 6): wat vandaag aan de beurt is. Gekende woorden, zinnen uit de lessen, en woorden die niet op de ladder staan.
  // Een woord dat u nog leert, oefent u op de ladder: dat staat hier niet. Volgorde: opfrissen, dan het laagste vak, dan de laagste
  // trede; hoogstens 3 zinnen, de nieuwste les eerst. Geeft [{ id, ids, soort, nl, nr, box, due, k, zin, les }].
  // wat er te herhalen is, in woorden: "3 zinnen" (de zinnen van gisteren met een gat) of "5 woorden". Geeft [nl, en].
  // wacht (mag weg) = hoeveel er samen wacht: "3 van 8 zinnen", na de ronde "3 van 5". Meer dan 30: alleen de ronde, een berg schrikt af.
  function herhaalTekst(lijst, wacht) {
    const n = lijst.length, zin = n && lijst.every((k) => k.soort === 'z'), meer = wacht > n && wacht <= 30, tal = meer ? `${n} van ${wacht}` : n;
    return zin ? [`${tal} ${n === 1 && !meer ? 'zin' : 'zinnen'}`, 'review the sentences of your lesson'] : [`${tal} ${n === 1 && !meer ? 'woord' : 'woorden'}`, 'review the words you know'];
  }
  // Een ronde Herhalen die vandaag nog niet af is: { rij, goed, gedaan, totaal } of null (lezen/herhaal.html)
  function herhaalOpen() { const o = ruw('herhaal-open', null); return o && o.dag === window.SRS.vandaag() && Array.isArray(o.rij) && o.rij.length ? o : null; }
  function herhaalLijst(dag) {
    const st = woordStand(), t = dag == null ? st.vandaag : dag, vak = window.SRS.alle(), uit = [], zinnen = [], gezien = new Set();
    for (const id of Object.keys(vak)) {
      const c = vak[id];
      if (c.due > t) continue;
      if (c.soort === 'z') { zinnen.push(Object.assign({ id, ids: [id] }, c)); continue; }
      if (c.soort !== 'w') continue;
      const nr = lemmaNr(c.nl);
      if (nr >= 0 && opLadder(W.lijst[nr])) {
        const d = st.kaarten.get(nr);
        if (!isGekend(d) || gezien.has(nr)) continue;
        gezien.add(nr);
        uit.push(Object.assign({ id, nr }, c, { ids: d.ids, box: d.box, k: d.k }));
      } else uit.push(Object.assign({ id, ids: [id], nr }, c)); // niet op de ladder: een werkwoord van trede 3, of een woord buiten de lijst
    }
    const trede = (x) => (x.nr >= 0 ? W.lijst[x.nr][0] : 9);
    uit.sort((x, y) => (opfrissen(y) - opfrissen(x)) || (x.box - y.box) || (trede(x) - trede(y)));
    zinnen.sort((x, y) => String(y.les || '').localeCompare(String(x.les || ''), 'nl', { numeric: true }));
    const rij = uit.concat(zinnen.slice(0, 3));
    rij.wacht = uit.length + zinnen.length; // alles wat vandaag wacht, ook wat na deze ronde komt
    return rij;
  }

  // cijfer tot 10 met één cijfer achter de komma: 30 van de 40 goed = 7,5
  // ---------- het profiel: de kaart die de leerling deelt (profiel.html), en die bij het account bewaard wordt (account.js) ----------
  // Als rij is de kaart kort genoeg voor een link: [1, naam, dag, woorden gekend, woorden totaal, [per examen: [gehaald, totaal, [[toets, cijfer × 10], ...]]]]
  const MAX_NAAM = 30;
  const schoneNaam = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, MAX_NAAM);
  const heel = (x, max) => Math.max(0, Math.min(max, Math.round(Number(x)) || 0));
  async function profielNu() {
    const stand = tredeStand();
    return { naam: account().gebruiker ? schoneNaam((ruw('profiel', {}) || {}).naam) : '', dag: window.SRS.vandaag(), // de naam komt van het inloggen (shared/account.js)
      woorden: stand.reduce((s, t) => s + t.bekend, 0), woordenTotaal: stand.reduce((s, t) => s + t.totaal, 0),
      examens: (await overzicht()).map((x) => ({ n: x.n, gedaan: x.gedaan, cijfers: x.toetsen.filter((t) => t.beste != null).map((t) => [t.id, honderd(t.beste)]) })) };
  }
  // De kaart die een ander ziet: alleen cijfers van 6,0 en hoger. Een cijfer daaronder blijft van de leerling zelf.
  const profielRij = (p) => [1, p.naam, p.dag, p.woorden, p.woordenTotaal, p.examens.map((x) => [x.gedaan, x.n, x.cijfers.filter((c) => c[1] >= 60)])];
  // Een rij van buiten (uit een link of van het account van iemand anders): streng controleren. null = niet goed.
  function profielUit(d) {
    if (!Array.isArray(d) || d[0] !== 1 || !Array.isArray(d[5]) || d[5].length !== EXAMENS.length) return null;
    const woordenTotaal = heel(d[4], 99999);
    return { naam: schoneNaam(d[1]), dag: heel(d[2], 99999), woordenTotaal, woorden: heel(d[3], woordenTotaal),
      examens: d[5].map((x) => {
        const n = heel(x && x[1], 999);
        return { n, gedaan: heel(x && x[0], n),
          cijfers: (Array.isArray(x && x[2]) ? x[2] : []).slice(0, 8).filter((c) => Array.isArray(c) && /^[A-Z]$/.test(c[0])).map((c) => [c[0], heel(c[1], 100)]) };
      }) };
  }

  // Het cijfer wordt naar beneden afgerond: 5,96 is een 5,9 en geen 6,0. Zo staat er nooit "6,0" bij een toets die niet gehaald is.
  const honderd = (deel) => Math.floor(deel * 100 + 1e-9);
  const cijfer = (goed, totaal) => (totaal ? honderd(goed / totaal) / 10 : 0).toFixed(1).replace('.', ',');

  // ---------- het cijfer zoals op het echte examen ----------
  // U slaagt met een 6. Maar een 6 is niet 60% goed: DUO legt de grens (de cesuur) per examen vast, en die ligt hoger.
  // De oefenexamens van DUO laten de grens zien: KNM "minimaal 28 van de 40 goed"; bij Lezen begint "een redelijke kans" bij 17 van de 25,
  // bij Luisteren "een kans" bij 19 van de 25. Schrijven en Spreken: het niveau "voldoende" op elk punt van het beoordelingsmodel van DUO
  // (Schrijven: 22 van de 37 punten; Spreken: 7 van de 12 punten per vraag). Die grens is hier een 6,0. Daaronder loopt het cijfer van 1 tot 6,
  // daarboven van 6 tot 10. Bronnen: research_notes/ (niet in git) en plans/0-masterplan.md.
  const CESUUR = { lezen: [17, 25], luisteren: [19, 25], knm: [28, 40], schrijven: [22, 37], spreken: [7, 12] };
  const grens = (map) => (CESUUR[map] ? CESUUR[map][0] / CESUUR[map][1] : 0.6);
  // het cijfer als deel van 1 (0,6 = 6,0): daarmee werken de medailles, de lijn en het profiel
  function cijferDeel(map, goed, totaal) {
    if (!totaal) return 0;
    const p = Math.max(0, Math.min(1, goed / totaal)), c = grens(map);
    return p + 1e-9 >= c ? 0.6 + 0.4 * Math.max(0, p - c) / (1 - c) : 0.1 + 0.5 * p / c;
  }
  const cijferVan = (map, goed, totaal) => cijfer(cijferDeel(map, goed, totaal), 1);
  // het beste cijfer (deel van 1) uit een lijst pogingen [{ score, totaal }], of null als er nog geen poging is
  const besteDeel = (map, lijst, totaal) => ((lijst || []).length ? Math.max(...lijst.map((x) => cijferDeel(map, x.score, x.totaal || totaal || 1))) : null);
  const nodigVoor = (map, totaal) => Math.ceil(grens(map) * totaal - 1e-9); // zoveel goed (of punten) is een 6,0
  // De oefenexamens van DUO zeggen na afloop hoe groot de kans is dat u slaagt voor het echte examen. Dezelfde stappen, bij 25 vragen.
  const KANS = {
    lezen: [0, 13, 17, 23],
    luisteren: [0, 16, 19, 22],
  };
  const KANS_TEKST = [['geen kans', 'no chance'], ['een kleine kans', 'a small chance'], ['een redelijke kans', 'a fair chance'], ['een grote kans', 'a good chance']];
  const KANS_KORT = ['geen', 'klein', 'redelijk', 'groot'];
  const kansStap = (map, goed, totaal) => { const g = Math.round(goed * 25 / (totaal || 25)); return KANS[map].filter((v) => g >= v).length - 1; };
  // KNM heeft geen balk: de grens van DUO (28 van de 40) is daar de 6,0, en die staat al in de regel onder het cijfer (cijferBlok).
  // metZin = false: alleen de blokjes. met een kopje erboven.
  // kent = de leerling zag de antwoorden kort geleden: dan zegt de score niets over het echte examen, en staat er wat wel helpt.
  function kansBalk(map, goed, totaal, metZin, kent) {
    if (!KANS[map]) return null;
    if (kent) {
      const gedaan = (ruw(map, {}) || {}).toets || {}, ander = (lijst(WORTEL + map + '/toets/index.json') || []).some((t) => !(gedaan[t.id] || []).length); // is er nog een ander?
      return ander ? el('p', { class: 'midden klein', en: 'You had already seen the answers. Take a different practice exam to see your chance in the real exam.' }, 'U zag de antwoorden al. Doe een ander oefenexamen: dan ziet u uw kans op het echte examen.')
        : el('p', { class: 'midden klein', en: 'You had already seen the answers. Take the practice exams of DUO, or this one again after 2 weeks.' }, 'U zag de antwoorden al. Doe de oefenexamens van DUO, of doe deze over 2 weken nog een keer.');
    }
    const stap = kansStap(map, goed, totaal);
    return el('div', { class: 'kans' },
      metZin === false ? null : el('p', { class: 'midden klein', en: `DUO practice exam: with this score you have ${KANS_TEKST[stap][1]} to pass the real exam.` },
        'Volgens DUO: ', el('b', {}, KANS_TEKST[stap][0]), ' om te slagen.'),
      metZin === false ? el('p', { class: 'midden klein kans-kop', en: 'your chance in the real exam. DUO gives this table with its own practice exams' }, 'Uw kans op het echte examen, volgens de tabel van de oefenexamens van DUO:') : null,
      el('div', { class: 'kans-balk', dir: 'ltr', role: 'img', 'aria-label': `kans om te slagen: ${KANS_TEKST[stap][0]}` },
        KANS_TEKST.map((t, i) => el('span', { class: `kans-${i}` + (i === stap ? ' nu' : ''), }, el('small', {}, `${KANS[map][i]}${i < 3 ? '-' + (KANS[map][i + 1] - 1) : '-25'}`), el('b', { en: ['none', 'low', 'fair', 'high'][i] }, KANS_KORT[i])))));
  }
  // ---------- medailles voor de oefenexamens ----------
  // Geslaagd is 6,0 of hoger (60% goed), net als op het echte examen: dat is brons. Zilver vanaf 7,5 en goud vanaf 9,0.
  // deel = het deel goed, van 0 tot 1 (0,75 = cijfer 7,5). Antwoord: 'brons' | 'zilver' | 'goud', of null: (nog) niet geslaagd.
  const MEDAILLES = [['goud', 0.9, 'gold'], ['zilver', 0.75, 'silver'], ['brons', 0.6, 'bronze']];
  const medaille = (deel) => { const m = deel == null ? null : MEDAILLES.find((x) => deel + 1e-9 >= x[1]); return m ? m[0] : null; };
  // De tekening: een lint met een schijf. Goud heeft een ster, zilver een ring, brons een vinkje: zo ziet u het verschil ook zonder kleur.
  // Zonder soort (null): een lege plek met een stippellijn, voor een oefenexamen dat u nog niet haalde.
  const MEDAILLE_VORM = { goud: '<path class="m-teken m-vol" d="m12 10.4 1.35 2.8 3.05.4-2.25 2.1.55 3L12 17.3l-2.7 1.4.55-3-2.25-2.1 3.05-.4z"/>',
    zilver: '<circle class="m-teken" cx="12" cy="15" r="3.6"/>', brons: '<path class="m-teken" d="m9.4 15.1 1.8 1.8 3.4-3.6"/>' };
  function medailleTeken(soort) { // vaste tekst, geen invoer van buiten
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'medaille m-' + (MEDAILLE_VORM[soort] ? soort : 'leeg')); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<path class="m-lint" d="M7.5 2h3.2l2 4.6-2.6 2zM16.5 2h-3.2l-2 4.6 2.6 2z"/><circle class="m-schijf" cx="12" cy="15" r="7"/>' + (MEDAILLE_VORM[soort] || '');
    return s;
  }
  // De lijn van 0 tot 10 met uw cijfer als stip. De streep bij 6 is "geslaagd"; bij 6, 7,5 en 9 staat de medaille die u daar krijgt.
  // eerder = de delen (0 tot 1) van uw eerdere pogingen: vage stippen, zodat u ziet of u vooruit gaat.
  function slaagBalk(deel, eerder) {
    const pct = (d) => Math.max(0, Math.min(100, d * 100));
    return el('div', { class: 'slaagbalk' + (medaille(deel) ? ' geslaagd' : ''), dir: 'ltr', role: 'img', 'aria-label': `uw cijfer op een lijn van 0 tot 10. Geslaagd vanaf 6,0.` },
      el('div', { class: 'slaag-medailles' }, MEDAILLES.map(([m, v]) => el('span', { class: deel + 1e-9 >= v ? 'aan' : '', style: `left:${v * 100}%` }, medailleTeken(m), el('small', {}, cijfer(v, 1))))),
      el('div', { class: 'slaag-spoor' },
        el('i', { class: 'slaag-vul', style: `width:${pct(deel)}%` }),
        el('i', { class: 'slaag-streep', style: 'left:60%' }),
        (eerder || []).map((d) => el('i', { class: 'slaag-stip oud', style: `left:${pct(d)}%` })),
        el('i', { class: 'slaag-stip', style: `left:${pct(deel)}%` })));
  }
  // Feest na een gehaald oefenexamen: de medaille springt, er valt confetti en de telefoon trilt kort.
  // Alleen als er een medaille is, en niet als het apparaat om minder beweging vraagt.
  function vier(deel) {
    tel('toets.klaar', medaille(deel) || 'onder');
    if (!medaille(deel)) return;
    const groot = document.querySelector('.medaille-groot');
    if (groot) groot.classList.add('spring');
    confetti(46);
  }
  function confetti(aantal) {
    try { if (navigator.vibrate) navigator.vibrate(70); } catch (e) { /* geen trilling */ }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const KLEUR = ['#ff9b3d', '#1d4a94', '#ffd166', '#17376e', '#abc7ff', '#ffe9a6'];
    const vak = el('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: aantal }, (_, i) => el('i', {
      style: `left:${Math.random() * 100}%;background:${KLEUR[i % KLEUR.length]};animation-delay:${(Math.random() * 0.5).toFixed(2)}s;animation-duration:${(1.5 + Math.random()).toFixed(2)}s;--draai:${Math.round(Math.random() * 720 - 360)}deg;--opzij:${Math.round(Math.random() * 120 - 60)}px` })));
    document.body.append(vak);
    setTimeout(() => vak.remove(), 3200);
  }
  // Na een les: het teken van het examen met een balk "13 van 38 lessen". Haalde u net een nieuwe les? Dan loopt de balk een stukje vol
  // en valt er een beetje confetti (minder dan bij een oefenexamen). Wat al gevierd is staat in 'feest': opnieuw laden viert niet nog een keer.
  // stil: de balk loopt wel vol, maar zonder confetti (KNM: weetjes die nieuw voor u waren)
  function lesVoortgang(map, n, gehaald, stil) {
    const gedaan = Math.min(n, Object.values(lees(map, {}).lessen || {}).filter(lesGehaald).length);
    const oud = ruw('feest', {}) || {}, was = oud[map] == null ? gedaan - 1 : oud[map], nieuw = !!gehaald && gedaan > was;
    const pct = (g) => (n ? Math.round(100 * Math.max(0, g) / n) : 0);
    const vul = el('i', { style: `width:${pct(nieuw ? gedaan - 1 : gedaan)}%` });
    if (nieuw) { oud[map] = gedaan; schrijf('feest', oud); setTimeout(() => { vul.style.width = pct(gedaan) + '%'; if (!stil) confetti(18); }, 300); }
    return el('div', { class: 'les-voortgang' + (nieuw ? ' nieuw' : ''), style: `--k:var(--k-${map})` },
      el('span', { class: 'ex-icoon', 'aria-hidden': 'true' }, teken(map)),
      el('div', {}, el('div', { class: 'balk' }, vul), el('span', { class: 'klein zacht', en: 'lessons passed' }, `${gedaan} van ${n} lessen gehaald`),
        // plan 6: een gehaalde les geeft de ladderwoorden erin één punt
        gehaald ? el('a', { class: 'klein les-ladder', href: WORTEL + 'index.html#woorden', en: 'The words of this lesson count on the word ladder.' }, 'De woorden van deze les tellen mee op de ladder.') : null));
  }
  // ---------- de dagen waarop u oefende: de week met zeven rondjes en "4 dagen geoefend" ----------
  // Bewaard als een rij dagnummers (zoals SRS.vandaag). Een dag telt bij een goed antwoord, of als een les, trainer of oefenexamen bewaard wordt;
  // alleen de site openen telt niet. Het getal is het aantal dagen samen: wie ziek is of nachtdienst heeft, verliest niets.
  // De eerste keer is de rij leeg: dan komen de dagen uit de datums van de lessen en oefenexamens die al bewaard zijn.
  const Dagen = (() => {
    const nr = (iso) => Math.floor(Date.parse(iso + 'T00:00:00Z') / 86400000);
    function uitVoortgang() {
      const s = new Set();
      for (const m of EXAMENS) {
        const P = ruw(m, {}) || {};
        for (const r of Object.values(P.lessen || {})) if (r && r.datum) s.add(nr(r.datum));
        for (const l of Object.values(P.toets || {})) for (const r of (Array.isArray(l) ? l : [])) if (r && r.datum) s.add(nr(r.datum));
      }
      return [...s].filter((d) => Number.isFinite(d)).sort((a, b) => a - b);
    }
    const lijst = () => { const v = ruw('dagen', null); return Array.isArray(v) ? v : uitVoortgang(); };
    return {
      tel() {
        const t = window.SRS.vandaag(), l = lijst();
        if (l.includes(t)) return;
        l.push(t); l.sort((a, b) => a - b);
        const n = l.length; // hoeveel dagen geoefend, vandaag erbij: alleen als groep, nooit de dagen zelf
        tel('dag.nieuw', n === 1 ? '1' : n <= 3 ? '2-3' : n <= 7 ? '4-7' : n <= 30 ? '8-30' : '31+');
        try { localStorage.setItem('dutch-exam:dagen', JSON.stringify(l.slice(-400))); } catch (e) { /* geen opslag */ }
        document.dispatchEvent(new CustomEvent('dagen'));
      },
      // alle dagen waarop u oefende: dit getal gaat nooit terug, ook niet na een week zonder tijd (een rij op zijn langst ging terug naar 1)
      totaal: () => lijst().length,
      // hoeveel dagen geleden de laatste dag was (0 = vandaag, of nog nooit)
      weg() { const l = lijst(); return l.length ? Math.max(0, window.SRS.vandaag() - Math.max(...l)) : 0; },
      // deze week, maandag tot en met zondag: [{ aan, vandaag, straks }]
      week() {
        const s = new Set(lijst()), t = window.SRS.vandaag(), ma = t - ((t + 3) % 7); // dag 0 was een donderdag
        return [0, 1, 2, 3, 4, 5, 6].map((i) => ({ aan: s.has(ma + i), vandaag: ma + i === t, straks: ma + i > t }));
      },
      vandaag: () => lijst().includes(window.SRS.vandaag()),
    };
  })();
  function telDag() { try { Dagen.tel(); } catch (e) { /* geen opslag */ } }
  // Het vak met aanmoediging, in het blauwe vak op de startpagina en op de profielkaart.
  //   procent = hoe ver u bent (klaarProcent), delen = de beste cijfers van de oefenexamens (0 tot 1, of null)
  //   metDagen = ook de week en de rij dagen (alleen voor uw eigen voortgang: van een vriend weten we de dagen niet)
  const MOED = [[100, 'U bent klaar voor het examen. Succes!', 'You are ready for the exam. Good luck!'], [75, 'Bijna klaar voor het examen. Nog een klein stukje!', 'Almost ready for the exam. Just a little more!'],
    [50, 'U bent over de helft. Ga zo door!', 'You are past halfway. Keep going!'], [25, 'U bent al een heel eind. De helft komt in zicht!', 'You have come a long way. Halfway is in sight!'],
    [1, 'Goed begin! Elke dag een beetje.', 'A good start! A little every day.'], [0, 'Begin vandaag: vijf minuten is genoeg.', 'Start today: five minutes is enough.']];
  const heeftDatum = () => (Number(instellingen().examenDag) || 0) > window.SRS.vandaag();
  function aanmoediging(procent, delen, metDagen) {
    let [, nl, en] = MOED.find(([v]) => procent >= v);
    if (procent < 1 && metDagen && Dagen.vandaag()) [, nl, en] = MOED[4]; // vandaag al geoefend: niet "Begin vandaag"
    const tel = { goud: 0, zilver: 0, brons: 0 };
    for (const d of delen || []) { const m = medaille(d); if (m) tel[m]++; }
    // meer dan vijf dagen weg: eerst dat alles er nog is, niet "Goed begin!" zoals op de eerste dag
    if (metDagen && Dagen.weg() >= 5) [nl, en] = ['Welkom terug. Alles staat er nog.', 'Welcome back. Everything is still here.'];
    const n = metDagen ? Dagen.totaal() : 0, LETTER = ['M', 'D', 'W', 'D', 'V', 'Z', 'Z'];
    return el('div', { class: 'moed' },
      // een klein kopje boven de rondjes: M D W D V Z Z zijn de dagen van deze week, een vinkje = een dag waarop u oefende.
      // De hulp (EN / FA) zegt het helemaal; zonder hulp is "Deze week" genoeg.
      metDagen ? el('span', { class: 'moed-kop', 'aria-hidden': 'true', en: 'this week, Monday to Sunday: a tick on each day you practise' }, 'Deze week') : null,
      metDagen ? el('div', { class: 'moed-week', dir: 'ltr', role: 'img', 'aria-label': `deze week, maandag tot en met zondag: u oefende op ${Dagen.week().filter((x) => x.aan).length} dagen` },
        Dagen.week().map((x, i) => el('span', { class: 'moed-dag' + (x.aan ? ' aan' : '') + (x.vandaag ? ' vandaag' : '') + (x.straks ? ' straks' : '') }, el('i', {}, x.aan ? '✓' : ''), LETTER[i])),
        n ? el('b', { class: 'moed-reeks', en: 'days of practice' }, `🔥 ${n} ${n === 1 ? 'dag' : 'dagen'} geoefend`) : null) : null,
      tel.goud + tel.zilver + tel.brons ? el('div', { class: 'moed-medailles', dir: 'ltr', 'aria-label': `uw medailles: ${tel.goud} goud, ${tel.zilver} zilver, ${tel.brons} brons` },
        ['goud', 'zilver', 'brons'].filter((m) => tel[m]).map((m) => el('span', {}, medailleTeken(m), `× ${tel[m]}`))) : null,
      // nog niet geoefend vandaag: "Oefen vandaag vijf minuten." erbij, behalve als de zin dat al zegt (0%: "vijf minuten is genoeg").
      // Wel geoefend: dat ziet u al aan het vinkje bij vandaag in de week.
      // Zei de leerling wanneer het examen is? Dan staat het echte aantal minuten bij het plan: "vijf minuten" is dan geen goede raad.
      metDagen ? el('p', { class: 'moed-tekst', en: Dagen.vandaag() || procent < 1 ? en : en + (heeftDatum() ? ' Practise today too.' : ' Practise five minutes today.') },
        Dagen.vandaag() || procent < 1 ? nl : nl + (heeftDatum() ? ' Oefen ook vandaag.' : ' Oefen vandaag vijf minuten.')) : null);
  }
  // Hoe ver bent u, van 0 tot 100? Per examen telt het hoogste van twee: het deel van de lessen dat u haalde, of het deel van
  // de oefenexamens dat u haalde (1 van de 4 = een kwart). Zo staat iemand die de basis al kent en direct een oefenexamen haalt niet op 0%, en ook niet
  // op "over de helft" na twee examens die hij zelf nakeek. lijst = [{ n, gedaan, toetsDeel }]
  const klaarProcent = (lijst) => Math.round(100 * lijst.reduce((s, x) => s + Math.max(x.n ? x.gedaan / x.n : 0, x.toetsDeel || 0), 0) / (lijst.length || 1));
  // het deel van de oefenexamens dat gehaald is, voor klaarProcent. toetsen = [{ beste (0 tot 1, of null) }]
  // Niet gehaald telt hoogstens voor de helft, naar hoe dicht het bij de 6,0 was: twee examens met een 5,8 en een 5,7 zijn niet niets.
  const toetsDeel = (toetsen) => (toetsen.length ? toetsen.reduce((s, t) => s + (medaille(t.beste) ? 1 : t.beste == null ? 0 : Math.max(0, t.beste - 0.1)), 0) / toetsen.length : 0);
  // de uitslag van een toets: groot het cijfer, klein eronder hoeveel goed. wat = 'vragen goed' of 'punten'
  // Eronder de knop naar het profiel: daar deelt de leerling het cijfer met vrienden.
  // Erboven de medaille (of een lege plek), eronder de lijn met de streep bij 6: zo ziet u zonder te lezen of u geslaagd bent.
  // o (mag weg) = { eerder: [delen van eerdere pogingen], zelf: true als de leerling zelf nakeek (Schrijven, Spreken) }
  // o.map = het examen: het cijfer volgt de grens van DUO (CESUUR). o.beantwoord = hoeveel vragen de leerling beantwoordde (zoals bij DUO).
  // o.eerder = de eerdere pogingen, al als cijfer (deel van 1).
  // De hulp (EN / FA) heeft geen getallen: een vaste tekst vindt zijn Perzisch in shared/fa.js, een tekst met getallen erin niet.
  // Eén regel tekst, niet vier die hetzelfde zeggen: geslaagd of niet, hoeveel goed, en (niet geslaagd) hoeveel er nog bij moet voor
  // een 6,0. De 6,0 ligt op de grens van DUO (CESUUR), dus "nog 21 erbij" is precies wat DUO vraagt. Delen alleen na een 6,0 of hoger.
  function cijferBlok(goed, totaal, wat, o) {
    o = o || {};
    const deel = cijferDeel(o.map, goed, totaal), m = medaille(deel), eerder = (o.eerder || []).filter((d) => d != null && isFinite(d));
    const punten = wat === 'punten';
    const nodig = Math.max(1, nodigVoor(o.map, totaal) - goed);
    const telling = `${goed} van de ${totaal} ${punten ? 'punten' : 'goed'}`;
    const zelf = o.zelf ? el('p', { class: 'midden zacht klein', en: 'You checked this yourself. In the real exam a person marks it.' }, 'U keek dit zelf na. Op het examen kijkt een mens het na.') : null;
    const record = eerder.length && deel > Math.max(...eerder) + 1e-9 ? el('p', { class: 'midden record', en: 'your best mark so far' }, '★ Uw beste cijfer tot nu toe!') : null;
    // Nog niet gehaald: hoeveel goed, wat er nog bij moet, en één knop. Dan pas de lijn en de kans. (Zes leerlingen vonden het oude scherm het
    // moeilijkste van de site: een lege medaille, rode regels en geen knop.) De knop doet de eerste taak van het herstel eronder.
    if (!m) {
      const knop = el('div', { class: 'knoppen', style: 'justify-content:center' }, el('button', { type: 'button', class: 'knop', en: 'practise your mistakes', onclick: () => { const r = document.querySelector('.herstel-rij:not(.af)'); if (r) r.click(); } }, 'Oefen uw fouten'));
      requestAnimationFrame(() => { if (!document.querySelector('.herstel-rij:not(.af)')) knop.remove(); }); // nog niet bewaard, of alles al geoefend
      const wat1 = punten ? (nodig === 1 ? 'punt' : 'punten') : nodig === 1 ? 'goed antwoord' : 'goede antwoorden';
      return [
        el('div', { class: 'groot midden' }, `${goed} van ${totaal} ${punten ? 'punten' : 'goed'}`),
        el('p', { class: 'midden uitslag', en: punten ? 'Your mark, and how many more points you need for a 6.0.' : 'Your mark, and how many more right answers you need for a 6.0.' }, `Cijfer ${cijfer(deel, 1)}. U hebt nog ${nodig} ${wat1} nodig voor een 6,0.`),
        knop, slaagBalk(deel, eerder), record, kansBalk(o.map, goed, totaal, false, o.kent), zelf].filter(Boolean);
    }
    return [
      el('div', { class: 'medaille-groot midden' }, medailleTeken(m)),
      el('div', { class: 'groot midden' }, cijfer(deel, 1), el('span', { class: 'cijfer-van' }, ' / 10')),
      slaagBalk(deel, eerder),
      el('p', { class: 'midden uitslag goed', en: punten ? 'Congratulations, you passed! Your points out of the total.' : 'Congratulations, you passed! Your right answers out of the total.' },
        `Gefeliciteerd, u bent geslaagd: ${telling}.`),
      record, kansBalk(o.map, goed, totaal, false, o.kent), zelf,
      el('p', { class: 'midden' }, el('a', { class: 'knop licht klein', href: WORTEL + 'profiel.html', en: 'share your mark with friends' }, teken('deel'), 'Deel uw cijfer'))].filter(Boolean);
  }

  // ---------- overzicht van de vijf examens: lessen, toetsen en wat de leerling al deed (startpagina en profiel) ----------
  const NAMEN = { lezen: 'Lezen', luisteren: 'Luisteren', schrijven: 'Schrijven', spreken: 'Spreken', knm: 'KNM', grammatica: 'Grammatica' }; // Grammatica is geen examen (EXAMENS), maar heeft wel een eigen overzicht
  // De lijsten met lessen en toetsen staan in shared/woorden.js (tools/bouw.py): een pagina hoeft niet te wachten en staat er meteen,
  // zonder grijze blokken. Geeft een eigen kopie, of null als dit bestand er niet bij is. pad: vanaf deze pagina, of een heel adres.
  function lijst(pad) {
    const u = new URL(pad, location.href).href, l = u.startsWith(WORTEL) && (window.LIJSTEN || {})[u.slice(WORTEL.length)];
    return l ? JSON.parse(JSON.stringify(l)) : null;
  }
  // een bestand met data (een les, een toets, een lijst): shared/thema.js is er meestal al mee bezig (haalBestand)
  async function json(pad) {
    return lijst(pad) || window.haalBestand(new URL(pad, location.href).href);
  }
  const haal = async (pad) => lijst(WORTEL + pad) || fetch(WORTEL + pad, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  // de kop van het grote vak boven aan een overzicht: het teken en de naam van het examen, groot. Zo ziet u meteen waar u bent.
  // ---------- de lessen van een examen: per trede (of thema) een vak dat open- en dichtgaat ----------
  // Het vak met de volgende les staat open. Wat klaar is en wat nog komt is dicht: één regel met hoe ver u bent. Tik = open.
  // Niets staat op slot: wie al wat Nederlands kent, opent een hogere trede. Een trainer staat in de trede, na zijn les.
  // groepen = [{ nr, naam, en, items: [{ label, titel, en, href, score, klaar, nu, extra }] }]   extra = een trainer (telt niet mee), en = de hulp
  const hoofdletter = (t) => t.replace(/^één/, 'Eén').replace(/^./, (c) => c.toUpperCase()); // één zin -> Eén zin
  function lesPlan(groepen) {
    return el('div', { class: 'treden lesplan' }, groepen.map((g, gi) => {
      const lessen = g.items.filter((x) => !x.extra);
      const n = lessen.filter((x) => x.klaar).length, af = lessen.length && n === lessen.length, hier = g.items.some((x) => x.nu);
      return el('details', { class: 'trede' + (af ? ' af' : '') + (hier ? ' nu' : ''), open: hier },
        el('summary', {},
          el('span', { class: 'trede-nr', 'aria-hidden': 'true' }, af ? teken('vink') : String(g.nr || gi + 1)),
          el('span', { class: 'trede-naam' }, el('b', g.en ? { en: g.en } : {}, hoofdletter(g.naam)), el('span', { class: 'zacht' }, `${n} van ${lessen.length}`)),
          el('span', { class: 'trede-stand' }, el('div', { class: 'balk' }, el('i', { style: `width:${lessen.length ? Math.round(100 * n / lessen.length) : 0}%` }))),
          teken('pijl')),
        el('div', { class: 'les-lijst' }, g.items.map((x) => el('a', { class: 'les-rij' + (x.klaar ? ' klaar' : '') + (x.nu ? ' nu' : '') + (x.extra ? ' extra' : ''), href: x.href, 'aria-current': x.nu ? 'step' : null },
          el('span', { class: 'les-stip', 'aria-hidden': 'true' }, x.klaar ? teken('vink') : x.nu ? teken('speel') : x.extra ? teken('ster') : null),
          el('span', { class: 'les-naam' }, x.label ? el('small', {}, x.label) : null, el('b', x.en ? { en: x.en } : {}, x.titel)),
          x.score ? el('span', { class: 'les-score' }, x.score) : null))));
    }));
  }
  // de oefenexamens van een examen: A, B, C, D met de medaille en het beste cijfer, net als op de startpagina.
  // lijst = [{ id, titel, href, beste (0 tot 1, of null) }]. Een toets die half af is krijgt een ring (bezigTeken). Geen vinkje op een
  // toets onder de 6,0, ook niet als de leerling zijn fouten oefende: een vinkje op een examen leest als gehaald.
  function toetsRij(lijst) {
    return el('div', { class: 'toetsknoppen' }, lijst.map((t) => {
      const m = medaille(t.beste);
      const map = (new URL(t.href, location.href).pathname.match(/\/(lezen|luisteren|schrijven|spreken|knm)\/toets\//) || [])[1];
      return bezigTeken(el('a', { class: 'toetsknop' + (m ? ' gedaan' : ''), href: t.href, title: t.titel,
        'aria-label': t.titel + (t.beste == null ? '' : `: ${cijfer(t.beste, 1)}` + (m ? `, ${m}` : ', nog niet geslaagd')) },
        medailleTeken(m), el('b', {}, t.id), t.beste == null ? null : el('span', {}, cijfer(t.beste, 1))), map, t.id);
    }));
  }
  const sectieKop = (map) => [
    el('span', { class: 'oogje', en: 'today' }, 'Vandaag'),
    el('h3', { class: 'sectie-naam' }, el('span', { class: 'sectie-icoon', 'aria-hidden': 'true' }, teken(map)), NAMEN[map])];
  // bij de uitleg van een les: de regels van Grammatica die erbij horen (lessen in grammatica/regels.json). Geen regel: null
  function gramLinks(les) {
    const l = (lijst(WORTEL + 'grammatica/index.json') || []).filter((r) => r.lessen.includes(les));
    return l.length ? el('p', { class: 'gramlinks' }, el('span', { class: 'zacht', en: 'more about this' }, 'Meer uitleg:'), l.map((r) => el('a', { href: `${WORTEL}grammatica/regel.html?r=${r.id}` }, r.titel))) : null;
  }
  // Vóór de oefenexamens op elk overzicht: nog één keer het belangrijkste (shared/snel.js), en alle regels van Grammatica bij elkaar.
  function snelTegels(map) {
    const r = (lees(map, {}).trainers || {}).snel, n = (lijst(WORTEL + 'snel.json') || {})[map] || 0, regels = (lijst(WORTEL + 'grammatica/index.json') || []).length;
    return [el('a', { class: 'tegel', href: 'snel.html' }, el('b', { en: 'the most important things' }, 'Het belangrijkste'),
      el('span', { en: r ? 'best score' : 'short questions' }, r ? `beste keer: ${r.beste} / ${r.totaal}` : `${n} korte vragen`)),
    el('a', { class: 'tegel', href: '../grammatica/index.html' }, el('b', { en: 'grammar' }, 'Grammatica'), el('span', { en: 'all rules in one place' }, `alle ${regels} regels bij elkaar`))];
  }
  function overzicht() {
    return Promise.all(EXAMENS.map(async (map) => {
      // lessen staan in lessons/ ; bij KNM in themes/ (elk thema = 4 stappen: woorden, weetjes, situaties, meer weetjes)
      // een examen is klaar als de map een index.html heeft
      // alleen wat bestaat: KNM heeft geen lessons/, de andere vier geen themes/ (anders vijf keer "niet gevonden" in de console)
      const [klaar, lessen, themas, toetsen] = await Promise.all([
        !!lijst(`${WORTEL}${map}/toets/index.json`) || fetch(`${WORTEL}${map}/index.html`, { method: 'HEAD' }).then((r) => r.ok).catch(() => false),
        map === 'knm' ? [] : haal(`${map}/lessons/index.json`), map === 'knm' ? haal(`${map}/themes/index.json`) : [], haal(`${map}/toets/index.json`)]);
      const P = lees(map, {});
      const n = lessen.length || 4 * themas.length;
      const gedaan = Math.min(n, Object.values(P.lessen || {}).filter((r) => r && r.beste / r.totaal >= 0.8).length);
      // per toets het beste resultaat als deel van 1 (0,75 = cijfer 7,5); null = nog niet gedaan
      const beste = (t) => { const r = (P.toets || {})[t.id] || []; return r.length ? Math.max(...r.map((y) => cijferDeel(map, y.score, y.totaal || t.vragen || 1))) : null; };
      return { naam: NAMEN[map], map, href: `${map}/index.html`, klaar, n, gedaan, lessen, toetsen: toetsen.map((t) => Object.assign({ beste: beste(t) }, t)) };
    }));
  }

  const schud = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  // ---------- het oefenexamen: zoals de oefenexamens van DUO ----------
  // De volgorde van de antwoorden. Bij DUO staan getallen, prijzen, tijden, dagen en datums op volgorde, van klein naar groot;
  // "niets" of "geen" staat dan achteraan. Bij KNM staan de andere antwoorden op alfabet. Anders: door elkaar, elke keer anders.
  // Geeft de nummers van de antwoorden (0 = het goede antwoord in de data) in de volgorde op het scherm.
  const DAGEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
  const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const TELWOORD = { een: 1, twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, zeven: 7, acht: 8, negen: 9, tien: 10, elf: 11, twaalf: 12, dertien: 13, veertien: 14,
    vijftien: 15, zestien: 16, zeventien: 17, achttien: 18, negentien: 19, twintig: 20, dertig: 30, veertig: 40, vijftig: 50, zestig: 60, zeventig: 70, tachtig: 80, negentig: 90, honderd: 100 };
  const telwoord = (w) => {
    if (TELWOORD[w] != null && w !== 'een') return TELWOORD[w];
    const m = /^(een|twee|drie|vier|vijf|zes|zeven|acht|negen)en(twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig)$/.exec(w);
    return m ? TELWOORD[m[1]] + TELWOORD[m[2]] : null;
  };
  const RESTJE = /^(niets|niks|geen|geen van (deze|allen)|nooit|niemand|nergens)\b/;
  // [soort, waarde] van één antwoord, of null als het geen getal, tijd, dag of datum is
  function ordeWaarde(tekst) {
    const t = kaal(String(tekst)).replace(/\[\[[a-z-]+\]\]/g, '').trim();
    if (RESTJE.test(t)) return ['rest', Infinity];
    let m = /\b(\d{1,2})[.:](\d{2})\b/.exec(t);
    if (m && !/€|euro/.test(t)) return ['tijd', +m[1] * 60 + +m[2]];
    m = /\b(\d{1,2}) (januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december)\b/.exec(t);
    if (m) return ['datum', MAANDEN.indexOf(m[2]) * 32 + +m[1]];
    const dag = DAGEN.findIndex((d) => new RegExp('\\b' + d + '\\b').test(t));
    if (dag >= 0 && t.split(/\s+/).length <= 3) return ['dag', dag];
    m = /\d+(?:[.,]\d+)?/.exec(t.replace(/(\d)\.(\d{3})\b/g, '$1$2'));
    if (m) return ['getal', parseFloat(m[0].replace(',', '.'))];
    for (const w of t.split(/[^a-z]+/)) { const n = telwoord(w); if (n != null) return ['getal', n]; }
    return null;
  }
  function volgorde(opties, o) {
    const nrs = opties.map((_, i) => i);
    const w = opties.map(ordeWaarde);
    const soorten = new Set(w.filter((x) => x && x[0] !== 'rest').map((x) => x[0]));
    if (w.every(Boolean) && soorten.size === 1 && w.filter((x) => x[0] !== 'rest').length >= 2) return nrs.sort((a, b) => w[a][1] - w[b][1]);
    // op alfabet; maar "Ja ..." altijd eerst en "Nee ..." altijd laatst, zoals bij DUO (Ja / Alleen als ... / Nee)
    const plek = (t) => (/^ja\b/.test(kaal(t)) ? 0 : /^nee\b/.test(kaal(t)) ? 2 : 1);
    if (o && o.alfabet) return nrs.sort((a, b) => plek(opties[a]) - plek(opties[b]) || kaal(opties[a]).localeCompare(kaal(opties[b]), 'nl'));
    return schud(nrs);
  }

  // De balk onderaan een oefenexamen (.voet: Vorige | 3 / 25, overzicht, markeren | Volgende) ligt vast op het scherm. De ruimte
  // erboven volgt zijn echte hoogte: --voet op <html> (en --kop, de kop bovenaan), gemeten zodra een balk op de pagina komt of van
  // hoogte verandert. Met de hulp (EN, FA), grotere tekst of een smalle telefoon wordt de balk hoger; met een vaste waarde viel het
  // laatste antwoord eronder. Begint met de klok (elk oefenexamen heeft er een); één keer per pagina.
  let voetKijker = null;
  function volgVoet() {
    if (voetKijker || !window.ResizeObserver || !window.MutationObserver) return;
    const r = document.documentElement.style;
    voetKijker = new ResizeObserver(() => {
      const v = document.querySelector('.voet'), k = document.querySelector('.kop');
      if (v) r.setProperty('--voet', Math.ceil(v.getBoundingClientRect().height) + 'px');
      if (k) r.setProperty('--kop', Math.ceil(k.getBoundingClientRect().height) + 'px');
    });
    const kijk = () => { voetKijker.disconnect(); for (const e of document.querySelectorAll('.voet, .kop')) voetKijker.observe(e); };
    const isVoet = (n) => n.nodeType === 1 && (n.matches('.voet, .kop') || !!n.querySelector('.voet'));
    new MutationObserver((lijst) => { if (lijst.some((m) => [...m.addedNodes].some(isVoet))) kijk(); }).observe(document.body, { childList: true, subtree: true });
    kijk();
  }
  // De klok van een oefenexamen: de tijd in hele minuten ("44 min") staat er meteen. Bij DUO staat alleen een wekker, maar leerlingen
  // dachten dat de klok kapot was (keuze van de eigenaar, 13 december 2026). Een tik verbergt de tijd, nog een tik laat hem weer zien;
  // verborgen, dan toont de muis erop hem even. Een melding bij nog 15 en nog 1 minuut. o = { kop, minuten, start (ms), verborgen, op0() }.
  // Met stand en bewaar in plaats van start: de klok staat stil zolang de leerling weg is (pagina dicht, of een andere app). Wie na tien
  // vragen uitstapt, gaat morgen verder met de tijd die over was. Vroeger liep de klok door, leverde het examen zichzelf in en stond er
  // een 1,5 (Olena en Kees, 24 december 2026). stand.gezien = het laatste moment dat de pagina open was.
  // Niet bij Schrijven: daar schrijft de leerling op papier terwijl het scherm uit gaat.
  function klokStil(stand, bewaar) {
    const terug = () => {
      const laatst = Math.max(stand.gezien || 0, tVan(stand), stand.start), weg = Date.now() - laatst;
      if (weg > 5000) { stand.start += weg; stand.gezien = Date.now(); bewaar(); }
    };
    const weg = () => { if (!stand.klaar) { stand.gezien = Date.now(); bewaar(); } };
    const zicht = () => { if (stand.klaar) return; if (document.visibilityState === 'hidden') weg(); else terug(); };
    terug();
    document.addEventListener('visibilitychange', zicht);
    window.addEventListener('pagehide', weg);
    return () => { document.removeEventListener('visibilitychange', zicht); window.removeEventListener('pagehide', weg); };
  }
  function examenKlok(o) {
    volgVoet();
    const los = o.stand ? klokStil(o.stand, o.bewaar) : null;
    let vast = !o.verborgen, zweef = false, vorige = null;
    const tijd = el('span', { class: 'klok-tijd' });
    const knop = el('button', { type: 'button', class: 'klok', title: 'Tik om de tijd te verbergen of te laten zien', 'aria-label': 'de tijd: tik om hem te verbergen of te laten zien', en: 'time left' }, teken('klok'), tijd);
    knop.addEventListener('click', () => { vast = !vast; toon(); });
    // alleen een echte muis: een tik op een telefoon geeft ook mouseenter, maar nooit mouseleave (dan ging de tijd niet meer weg)
    knop.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { zweef = true; toon(); } });
    knop.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { zweef = false; toon(); } });
    const rest = () => Math.max(0, o.minuten * 60 - Math.floor((Date.now() - (o.stand ? o.stand.start : o.start)) / 1000));
    function toon() {
      if (o.stand && document.visibilityState === 'hidden') return; // weg: de klok staat stil

      const s = rest();
      tijd.textContent = vast || zweef ? `${Math.ceil(s / 60)} min` : '';
      knop.classList.toggle('bijna', s <= 60);
      if (vorige != null) for (const m of [15, 1]) {
        if (vorige > m * 60 && s <= m * 60) toast(m === 1 ? 'Let op: nog 1 minuut.' : 'Let op: nog 15 minuten.', m === 1 ? 'one minute left' : '15 minutes left', null, 6000);
      }
      vorige = s;
      if (s <= 0) { clearInterval(tik); if (o.op0) { tel('toets.tijd'); o.op0(); toast('De tijd is om. Uw antwoorden zijn ingeleverd.', 'Time is up. Your answers are handed in.', null, 6000, true); } }
    }
    const h1 = o.kop.querySelector('h1');
    o.kop.insertBefore(knop, h1 ? h1.nextSibling : o.kop.lastChild); // in het midden van de balk (CSS), zoals bij DUO
    const tik = setInterval(toon, 1000);
    toon();
    return { stop() { clearInterval(tik); knop.remove(); if (los) los(); } };
  }

  // ---------- de stand van het geluid op een iPhone of iPad ----------
  // Wie in Safari de microfoon gebruikt, zet de telefoon in de stand "bellen" (play-and-record): daarna komt het geluid soms uit
  // het oortje in plaats van uit de luidspreker. Safari bleef zo staan na de eerste opname, ook bij de volgende zin en de
  // volgende opname (gezien op twee iPhones). navigator.audioSession (Safari 16.4 en nieuwer) zet het:
  //   geluidStand('opnemen')   vlak voor het opnemen: 'auto'. Safari kiest dan zelf de stand voor de microfoon, met de
  //                            luidspreker. Zelf 'play-and-record' kiezen doen we niet: dat gaf op iPhones het oortje (iOS 18)
  //                            en een herkenning die niets hoort (iOS 27), zie WebKit-bugs 218012 en 321436. En 'playback' mag
  //                            niet blijven staan: die stand wint van de microfoon.
  //   geluidStand('afspelen')  zodra de microfoon weer dicht is, en voor elk geluid van de site: 'playback' (de luidspreker).
  // Andere browsers hebben navigator.audioSession niet: daar doet dit niets.
  // Eén keer zetten is niet genoeg: iOS laat de microfoon soms pas na het "einde" los. Daarom steeds een echte wissel ('auto',
  // dan 'playback'), na het opnemen nog een keer 0,7 s later, en na een opname op deze pagina ook vlak voor elk geluid (de
  // play() hieronder). ?stand=uit in het adres (om te testen): de pagina zet niets, zoals voor deze oplossing.
  const STAND_UIT = /[?&]stand=uit(&|$)/.test(location.search);
  let opnameLoopt = false, opgenomen = false, later = null;
  function geluidStand(stand) {
    opnameLoopt = stand === 'opnemen';
    if (opnameLoopt) opgenomen = true;
    clearTimeout(later);
    const sessie = navigator.audioSession;
    if (!sessie || STAND_UIT) return;
    const voor = sessie.type;
    try {
      sessie.type = 'auto';
      if (!opnameLoopt) sessie.type = 'playback';
    } catch (e) { /* een Safari die dit nog niet kan */ }
    log('stand', stand + ':', voor, '->', sessie.type, `(${sessie.state})`);
    if (stand === 'afspelen') later = setTimeout(() => { if (!opnameLoopt) geluidStand('afspelen-nog-eens'); }, 700); // één keer, niet steeds opnieuw
  }

  // ---------- een logboek, om te testen op een telefoon ----------
  // Met ?log=1 in het adres (en daarna in dit tabblad) stuurt de pagina wat er gebeurt naar tools/dienst.py (/_log): de stand
  // van het geluid, de microfoon, elk geluid. Zo is op de computer te zien wat een telefoon deed. Er staat ook in wat de herkenning
  // hoorde: daarom alleen op een eigen computer (LOKAAL), nooit op de echte site.
  const LOGBOEK = LOKAAL && (() => {
    try { if (/[?&]log=1(&|$)/.test(location.search)) sessionStorage.setItem('dutch-exam:log', '1'); return sessionStorage.getItem('dutch-exam:log') === '1'; } catch (e) { return false; }
  })();
  const logBegin = performance.now();
  function log(...delen) {
    if (!LOGBOEK) return;
    const regel = `${((performance.now() - logBegin) / 1000).toFixed(2).padStart(6)} s ${location.pathname.split('/').slice(-2).join('/')}${location.search}: ${delen.join(' ')}`;
    try { fetch(WORTEL + '_log', { method: 'POST', body: regel, keepalive: true }).catch(() => {}); } catch (e) { /* geen verbinding */ }
  }
  if (LOGBOEK) {
    const sessie = navigator.audioSession;
    log('begin', navigator.userAgent, '| audioSession:', sessie ? `${sessie.type} (${sessie.state})` : 'geen');
    if (sessie && sessie.addEventListener) sessie.addEventListener('statechange', () => log('audioSession: staat', sessie.state));
    document.addEventListener('visibilitychange', () => log('pagina:', document.visibilityState));
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', () => log('apparaten: veranderd'));
  }

  // ---------- tellen: hoeveel leerlingen er zijn en wat ze gebruiken (plans/7-meten.md) ----------
  // Elke pagina stuurt "bekeken" naar Umami (umami.is), en elke handeling van de vaste lijst TEL. Zonder cookie en zonder vaste
  // code voor deze browser. Alleen op de echte site: daar zet tools/teller.py (in .github/workflows/site.yml) het nummer van de
  // site op <html data-tel>. Zonder nummer gaat er niets weg (localhost, tools/dienst.py, de emulator). Testen: ?tel=proef stuurt
  // alles naar tools/dienst.py (/_tel), dat het laat zien; alleen zonder nummer.
  // Wat weggaat: het nummer van de site, de host, de grootte van het scherm, de taal van de browser, het adres in een vaste vorm
  // (telAdres), alleen de naam van een andere site waar de leerling vandaan kwam, het label (telLabel) en de naam van de handeling.
  // Nooit: wat na # staat (de naam op een profielkaart), de titel, getypte tekst (behalve in een melding, hieronder), iets van het
  // Google-account, een antwoord.
  // Niet meetellen: Instellingen > Privacy, of één keer ?tel=uit in het adres (de eigen telefoon en laptop). Weer aan gaat alleen met
  // de schakelaar bij Privacy: een link zet tellen nooit aan, want iedereen kan iemand een link sturen.
  // Een melding (Meld een probleem, de vlag in de kop) is het enige dat getypte tekst meeneemt: alleen als de leerling zelf op
  // Verstuur tikt, schoongemaakt (meldSchoon: geen e-mailadres, geen reeks van 6 of meer cijfers, hoogstens 300 tekens), met de
  // versie, de hulptaal, de grootte van het venster en app of web als gegevens erbij. Ook als tellen uit staat: dan gaat alleen die
  // melding weg, naar dezelfde plek (telDoel), en tellen blijft uit.
  // Een naam of code die niet in TEL staat, gaat niet weg. Nieuwe handeling? Hier erbij, en tools/controleer_tel.py kijkt het na.
  const TREDEN = ['0', '1', '2', '3', '4'];
  const TEL = {
    'pagina.deel': [], 'hulp.kies': ['uit', 'en', 'fa'], 'hulp.vraag': ['en', 'fa', 'uit', 'weg'], 'thema.kies': ['auto', 'licht', 'donker'],
    'tekst.kies': ['klein', 'gewoon', 'groot', 'extra'], 'stem.kies': ['vindemiatrix', 'leda', 'algenib', 'puck'],
    'tempo.kies': ['gewoon', 'langzaam', 'heel-langzaam'],
    'woord.open': [], 'woord.vertaal': [], 'woord.bewaar': [], 'geluid.fout': [], 'app.installeer': [],
    'dag.nieuw': ['1', '2-3', '4-7', '8-30', '31+'],
    'start.verder': [], 'start.basis': [], 'start.herhaal': [], 'start.ook': ['lezen', 'luisteren', 'schrijven', 'spreken', 'knm'], 'start.zwak': [...EXAMENS], 'start.duo': [...EXAMENS], 'start.fouten': [...EXAMENS], 'start.plan': ['1', '2', '3', '4', '6', '8', '12', 'weg'],
    'account.in': [], 'account.fout': ['venster', 'anders'], 'account.later': [],
    'ladder.ronde': TREDEN, 'ladder.vol': TREDEN, 'ladder.check': ['gehaald', 'veel', 'niet'],
    'les.klaar': ['gehaald', 'niet'], 'les.laadfout': [], 'les.opnieuw': [], 'les.fouten': ['gehaald', 'niet'],
    'toets.start': [], 'toets.tijd': [], 'toets.klaar': ['onder', 'brons', 'zilver', 'goud'], 'toets.bewaar': [], 'toets.hardop': [],
    'uitslag.oefen': [], 'herstel.fouten': [], 'herstel.fouten-klaar': [], 'herstel.zwak': [], 'herstel.woorden': [],
    'spraak.soort': ['whisper', 'browser', 'opname'],
    'spraak.fout': ['not-allowed', 'service-not-allowed', 'no-speech', 'network', 'audio-capture', 'language-not-supported', 'anders'],
    'mic.fout': ['geen', 'nee', 'bezet', 'anders'],
    'trainer.klaar': [], 'herhaal.klaar': [], 'formulier.eigen': [], 'uit.duo': [],
    'plaatje.open': ['les', 'toets'], 'tekst.kopie': ['eigen', 'voorbeeld', 'ai'],
    'woorden.zoek': [], 'woorden.filter': ['alle', 'de', 'het', 'notitie', 'az', 'vertaling'], 'woorden.meer': [], 'woorden.notitie': [], 'woorden.oefen': [],
    'vragen.oefen': ['alle', 'een', ...EXAMENS], 'vragen.weg': [],
    'profiel.deel': ['link', 'account'],
    'instel.examens': [], 'instel.door': ['aan', 'uit'], 'instel.opnieuw': ['vak', 'herhalen', 'alles'], 'instel.bestand': ['bewaar', 'lees'],
    'probleem.meld': ['werkt-niet', 'fout-tekst', 'geluid', 'anders'],
  };
  // hoogstens één keer per pagina (een woord opzoeken doet een leerling tientallen keren: één keer zegt genoeg)
  const TEL_EENS = new Set(['woord.open', 'woord.vertaal', 'geluid.fout', 'spraak.soort', 'spraak.fout', 'mic.fout', 'woorden.zoek', 'woorden.filter', 'toets.hardop', 'les.laadfout']);
  const telNaam = (naam, code) => {
    if (!Object.prototype.hasOwnProperty.call(TEL, naam)) return null;
    const codes = TEL[naam];
    if (!codes.length) return code == null ? naam : null;
    if (code != null && !codes.includes(String(code)) && codes.includes('anders')) code = 'anders';
    return code != null && codes.includes(String(code)) ? `${naam}:${code}` : null;
  };
  // Waar een telling heen zou gaan, los van de keuze aan of uit: Umami (het nummer op <html data-tel>), of tools/dienst.py
  // (/_tel) na ?tel=proef in dit tabblad. Anders nergens (null). Een melding (Meld een probleem) gebruikt alleen dit.
  function telDoel() {
    try {
      const r = document.documentElement.dataset;
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.tel || '')) return { id: r.tel, naar: 'https://gateway.umami.is/api/send' };
      if (!r.tel && sessionStorage.getItem('dutch-exam:tel-proef') === '1') return { id: '00000000-0000-4000-8000-000000000000', naar: WORTEL + '_tel' };
    } catch (e) { /* geen opslag: nergens heen */ }
    return null;
  }
  let telStand = (() => {
    try {
      const m = location.search.match(/[?&]tel=(uit|proef)(&|$)/);
      if (m && m[1] === 'proef') sessionStorage.setItem('dutch-exam:tel-proef', '1');
      else if (m) schrijf('tellen', false);
      if (ruw('tellen', true) === false) return null;
    } catch (e) { return null; } // geen opslag: niet tellen
    return telDoel();
  })();
  // Het adres in een vaste vorm: alleen de map en de pagina, en de les, het thema of het oefenexamen als die op de lijst passen.
  // lezen/les.html?les=L12 -> /lezen/les/L12, knm/thema.html?t=3-werk&stap=b -> /knm/thema/3-werk-b, lezen/toets/toets.html?t=B -> /lezen/toets/B,
  // profiel.html#p=... (de kaart van een vriend) -> /profiel/vriend. Een gedeelde link (?deel=1) krijgt ?utm_source=deel.
  function telAdres() {
    const u = new URL(location.href), wortel = new URL(WORTEL).pathname;
    if (!u.pathname.startsWith(wortel)) return '/';
    let pad = '/' + u.pathname.slice(wortel.length).replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
    const q = (k, vorm, anders) => { const v = u.searchParams.get(k); return v == null ? anders : vorm.test(v) ? v : null; };
    let m, id;
    if ((m = pad.match(/^\/(lezen|luisteren|schrijven|spreken)\/les$/)) && (id = q('les', /^[LUSP]\d{2}$/, null))) pad += '/' + id;
    else if (pad === '/knm/thema' && (id = q('t', /^\d-[a-z]{2,24}$/, null))) pad += `/${id}-${q('stap', /^[a-d]$/, 'a') || 'a'}`;
    else if (/^\/(lezen|luisteren|schrijven|spreken|knm)\/toets\/toets$/.test(pad)) { pad = pad.slice(0, -6); if ((id = q('t', /^[A-Z]$/, 'A'))) pad += '/' + id; }
    else if (pad === '/grammatica/regel' && (id = q('r', /^[a-z0-9]{2,12}(-[a-z0-9]{1,12}){0,3}$/, null))) pad += '/' + id;
    else if (pad === '/profiel' && /^#[pu]=/.test(u.hash)) pad = '/profiel/vriend';
    return pad + (u.searchParams.get('deel') === '1' ? '?utm_source=deel' : '');
  }
  // Het label bij alles: de hulptaal (nl = geen hulp, en, fa) en of de site als app op het beginscherm staat. Een browser die
  // door een script bestuurd wordt: "automated", zodat die apart staat.
  const alsApp = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const telLabel = () => {
    if (navigator.webdriver) return 'automated';
    return `${hulpAan() ? hulptaal() : 'nl'}-${alsApp() ? 'app' : 'web'}`;
  };
  let telAantal = 0;
  const telGezien = new Set();
  // melding (mag weg) = { doel, data }: een melding van de leerling zelf (meldProbleem). Die gaat naar doel, ook als tellen uit staat,
  // met data (de gegevens van Umami bij een gebeurtenis), en telt niet mee voor de grens van 60.
  function telStuur(naam, melding) {
    // telAan() elke keer: ook deze pagina stopt als tellen intussen uit ging in een ander tabblad, of als de knop Terug haar weer opende
    const doel = melding ? melding.doel : telAan() && telStand;
    if (!doel || (!melding && ++telAantal > 60)) return; // een lus in een pagina mag de maand van Umami niet opmaken
    try {
      const payload = { website: doel.id, hostname: location.hostname, url: telAdres(), screen: `${window.screen.width}x${window.screen.height}`,
        language: navigator.language, tag: telLabel() };
      try { const r = new URL(document.referrer); if (r.host !== location.host && /^https?:$/.test(r.protocol)) payload.referrer = r.origin; } catch (e) { /* geen herkomst */ }
      if (naam) payload.name = naam;
      if (melding) payload.data = melding.data;
      log('tel', naam || 'bekeken', payload.url);
      // keepalive: een klik die de pagina verlaat (Ga verder) gaat toch nog weg. Nooit wachten: de pagina gaat meteen door.
      // text/plain: een eenvoudig verzoek zonder voorvraag (CORS preflight), zodat keepalive in elke browser werkt (ook Safari)
      // en een trage telefoon één rondje minder wacht. Umami leest de JSON net zo (nagekeken op gateway.umami.is, 4 december 2026).
      fetch(doel.naar, { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
        headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'event', payload }) }).catch(() => {});
    } catch (e) { /* een oude browser of geen verbinding: de pagina werkt gewoon */ }
  }
  // ---------- Meld een probleem: wat de leerling typt, zonder e-mailadres en zonder lange nummers ----------
  // Een e-mailadres (tekst@tekst.domein) en elke reeks van 6 of meer cijfers worden [weg]. Cijfers met één spatie, punt, streepje,
  // schuine streep of haakje ertussen (en een + ervoor) zijn één reeks: 06 1234 5678, +31 6 12345678, (020) 123 4567.
  // \p{Nd}: ook Perzische en Arabische cijfers. Daarna hoogstens 300 tekens. Het veld op het scherm houdt wat de leerling typte.
  const MELD_MAX = 300;
  function meldSchoon(tekst) {
    let s = String(tekst || '')
      .replace(/\S+@\S+\.\S+/gu, '[weg]')
      .replace(/\+?\(?\p{Nd}(?:(?:[\s./\-‐-―]|\s?[()]\s?)?\p{Nd})*\)?/gu, (m) => ((m.match(/\p{Nd}/gu) || []).length >= 6 ? '[weg]' : m))
      .trim().slice(0, MELD_MAX);
    if (/[\uD800-\uDBFF]$/.test(s)) s = s.slice(0, -1); // geen half teken (emoji) aan het eind
    return s.trim();
  }
  // Stuurt één melding: probleem.meld:<soort> op het vaste adres van deze pagina, met de schone tekst (weg als hij leeg is), de
  // versie, de hulptaal, de grootte van het venster en app of web. Ook als tellen uit staat: de leerling stuurt hem zelf. Tellen
  // blijft uit. Antwoord: false als hij nergens heen kan (geen nummer van Umami en geen ?tel=proef), anders true.
  function meldProbleem(soort, tekst) {
    const doel = telDoel(), naam = telNaam('probleem.meld', soort == null ? null : String(soort));
    if (!doel || !naam) return false;
    const data = {}, t = meldSchoon(tekst);
    if (t) data.tekst = t;
    data.versie = VERSIE;
    data.hulp = hulpAan() ? hulptaal() : 'nl';
    data.scherm = `${window.innerWidth}x${window.innerHeight}`;
    data.app = alsApp() ? 'app' : 'web'; // niet telLabel: die zegt "automated" in een bestuurde browser
    telStuur(naam, { doel, data });
    return true;
  }
  // tel('les.klaar', 'gehaald'): één handeling van de lijst. Een klik op een element met data-tel (en data-tel-code) telt vanzelf.
  const micFout = (e) => { const n = (e && e.name) || ''; return /NotFound|Overconstrained/.test(n) ? 'geen' : /NotAllowed|Security|PermissionDenied/.test(n) ? 'nee' : /NotReadable|TrackStart/.test(n) ? 'bezet' : 'anders'; };
  function tel(naam, code) {
    if (naam === 'les.klaar' || naam === 'trainer.klaar') zetHerstelKnop();
    try {
      const volledig = telNaam(naam, code == null ? null : String(code));
      if (!volledig) { log('tel: niet op de lijst', naam, code); return; }
      if (TEL_EENS.has(naam)) { if (telGezien.has(volledig)) return; telGezien.add(volledig); }
      telStuur(volledig);
    } catch (e) { /* tellen maakt nooit iets stuk */ }
  }
  // Instellingen > Privacy: uit = vanaf nu niets meer, aan = vanaf de volgende pagina. Blijft bij "Wis alle voortgang" (BLIJFT).
  const telAan = () => ruw('tellen', true) !== false;
  function zetTellen(aan) { schrijf('tellen', !!aan); if (!aan) telStand = null; }
  if (telStand) {
    telStuur();
    window.addEventListener('pageshow', (e) => { if (e.persisted) { telGezien.clear(); telAantal = 0; telStuur(); } }); // terug uit de cache van de browser
    document.addEventListener('click', (e) => {
      const m = e.target && e.target.closest && e.target.closest('[data-tel], button[title="vertaling"]');
      if (!m) return;
      if (m.dataset.tel) tel(m.dataset.tel, m.dataset.telCode);
      else tel('woord.vertaal'); // elke knop Vertaling (het kaartje, de woordkaarten in een les, de trainers): eens per pagina
    }, true);
    window.addEventListener('appinstalled', () => tel('app.installeer'));
  }

  // Het volume van een oefenexamen, zoals bij DUO: een zachte en een harde luidspreker met 7 blokjes ertussen.
  // Geldt voor elk geluid van de site (ook new Audio()): play() zet eerst het gekozen volume. Bewaard in deze browser.
  const VOLUME_STAPPEN = 7;
  let volumeStap = Math.max(0, Math.min(VOLUME_STAPPEN, Number(ruw('volume', VOLUME_STAPPEN))));
  const spelers = new Set();
  if (window.HTMLMediaElement) {
    const speelOrigineel = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...a) {
      try { this.volume = volumeStap / VOLUME_STAPPEN; } catch (e) { /* geen volume */ }
      if (opgenomen && !opnameLoopt) geluidStand('afspelen'); // iPhone: na een opname weer uit de luidspreker (zie geluidStand)
      if (LOGBOEK) {
        const naam = String(this.currentSrc || this.src || '').split('/').pop().slice(0, 12);
        log('geluid', naam, 'play()');
        for (const ev of ['playing', 'pause', 'ended', 'error']) this.addEventListener(ev, () => log('geluid', naam, ev), { once: true });
      }
      if (!spelers.has(this)) this.addEventListener('error', () => tel('geluid.fout'), { once: true });
      spelers.add(this);
      return speelOrigineel.apply(this, a);
    };
  }
  function volumeKnop(kop) {
    const blokjes = el('span', { class: 'vol-blokjes', 'aria-hidden': 'true' }, Array.from({ length: VOLUME_STAPPEN }, () => el('i')));
    const zet = (n) => {
      volumeStap = Math.max(0, Math.min(VOLUME_STAPPEN, n));
      try { localStorage.setItem('dutch-exam:volume', JSON.stringify(volumeStap)); } catch (e) { /* geen opslag */ }
      [...blokjes.children].forEach((b, i) => b.classList.toggle('aan', i < volumeStap));
      for (const m of spelers) { if (m.paused) spelers.delete(m); else m.volume = volumeStap / VOLUME_STAPPEN; }
      vak.setAttribute('aria-label', `volume ${volumeStap} van ${VOLUME_STAPPEN}`);
    };
    const vak = el('span', { class: 'volume', role: 'group' },
      el('button', { type: 'button', class: 'vol-knop', title: 'zachter', 'aria-label': 'zachter', onclick: () => zet(volumeStap - 1) }, teken('zacht')),
      blokjes,
      el('button', { type: 'button', class: 'vol-knop', title: 'harder', 'aria-label': 'harder', onclick: () => zet(volumeStap + 1) }, teken('luid')));
    zet(volumeStap);
    kop.insertBefore(vak, kop.querySelector('.deel') || kop.lastChild); // links van delen, profiel en taal: die staan op elke pagina op dezelfde plek
    return vak;
  }
  // Een vraag markeren (DUO: een bladwijzer). vlaggen = { nummer: true } in de stand van de toets.
  // mv = { map, toets, v, sit } (Lezen, Luisteren, KNM; sit alleen bij KNM): de gemarkeerde vraag staat meteen ook in Mijn vragen, en gaat eraf als de vlag weg is.
  function vlagKnop(vlaggen, nr, bewaar, mv) {
    const k = el('button', { type: 'button', class: 'voet-icoon vlag-knop', title: mv ? 'Markeer deze vraag: u ziet hem in het overzicht en in Mijn vragen' : 'Markeer deze vraag: u ziet hem in het overzicht', 'aria-label': 'markeer deze vraag', 'aria-pressed': String(!!vlaggen[nr]) }, teken('bewaar'));
    k.addEventListener('click', () => {
      if (vlaggen[nr]) delete vlaggen[nr]; else vlaggen[nr] = true;
      k.setAttribute('aria-pressed', String(!!vlaggen[nr]));
      bewaar();
      if (mv) {
        MijnVragen.zet(mv.map, mv.toets, nr, mv.v, !!vlaggen[nr], mv.sit);
        // een gewone melding, zonder knop: ze neemt geen tik weg van de antwoorden eronder, en een knop naar Mijn vragen hoort niet midden in een examen
        if (vlaggen[nr]) toast('Gemarkeerd: ook in Mijn vragen', 'marked: also in My questions');
      }
    });
    return k;
  }
  // ---------- Mijn vragen: vragen uit de oefenexamens die de leerling bewaarde, om later te oefenen (pagina mijn-vragen.html) ----------
  // Uit elk examen samen in één lijst. Sleutel "map|toets|nummer"; v = de tekst van de vraag, zodat de pagina ziet of de vraag nog dezelfde is.
  // sit = de situatie bij een KNM-vraag ('' als er geen is): met v samen vindt de pagina de vraag terug, ook op een ander nummer.
  // Lezen en Luisteren geven geen sit (undefined): dan staat er ook geen sit in de lijst.
  // Bewaard in deze browser; ingelogd met Google ook bij het account (shared/account.js). d = de dag van bewaren, t = de laatste
  // verandering: per vraag wint de nieuwste. Een vraag die van de lijst ging, blijft staan als { weg: 1, t }: zo komt zij niet terug van
  // een ander apparaat. Een vraag van vóór 1.66.2 heeft geen t: dat is de oudste. metWeg() = alles, alle() = alleen wat op de lijst staat.
  const MijnVragen = {
    metWeg() { const v = ruw('mijn-vragen', {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; },
    alle() { return Object.fromEntries(Object.entries(this.metWeg()).filter(([, x]) => x && !isWeg(x))); },
    sleutel: (map, toets, nr) => `${map}|${toets}|${nr}`,
    heeft(map, toets, nr) { return !!this.alle()[this.sleutel(map, toets, nr)]; },
    // de regel die op de plek van oud komt: altijd nieuwer, ook als de klok van een ander apparaat voorliep
    regel: (oud, x) => Object.assign(x, { t: Math.max(Date.now(), tVan(oud) + 1) }),
    vraag: (map, toets, nr, v, sit) => Object.assign({ map, toets, nr, v }, sit === undefined ? {} : { sit }, { d: window.SRS.vandaag() }),
    zet(map, toets, nr, v, aan, sit) {
      if (!aan && !this.heeft(map, toets, nr)) return; // stond er niet op
      const a = this.metWeg(), k = this.sleutel(map, toets, nr);
      a[k] = this.regel(a[k], aan ? this.vraag(map, toets, nr, v, sit) : { weg: 1 });
      schrijf('mijn-vragen', a);
      document.dispatchEvent(new CustomEvent('mijn-vragen'));
    },
    // meer vragen tegelijk (de foute vragen, of de gemarkeerde): lijst = [[nr, vraagtekst, sit], ...] (sit alleen bij KNM); geeft hoeveel er nieuw bij kwamen
    zetVeel(map, toets, lijst) {
      const a = this.metWeg(); let nieuw = 0;
      for (const [nr, v, sit] of lijst) { const k = this.sleutel(map, toets, nr); if (!a[k] || isWeg(a[k])) { a[k] = this.regel(a[k], this.vraag(map, toets, nr, v, sit)); nieuw++; } }
      schrijf('mijn-vragen', a);
      document.dispatchEvent(new CustomEvent('mijn-vragen'));
      return nieuw;
    },
    tel() { return Object.keys(this.alle()).length; },
  };
  // er kwam iets van het account: de knoppen met een bladwijzer op deze pagina kijken opnieuw
  document.addEventListener('account-gegevens', () => document.dispatchEvent(new CustomEvent('mijn-vragen')));
  // de bladwijzer bij een vraag na het oefenexamen: bewaar de vraag in Mijn vragen, of haal hem eraf (sit: zie MijnVragen)
  function bewaarVraagKnop(map, toets, nr, v, sit) {
    const k = el('button', { type: 'button', class: 'knop licht klein bewaar-vraag' });
    const zet = () => {
      const aan = MijnVragen.heeft(map, toets, nr);
      k.textContent = '';
      k.setAttribute('aria-pressed', String(aan));
      k.append(teken('bewaar'), el('span', { en: aan ? 'saved in My questions' : 'save in My questions, to practise later' }, aan ? 'Bewaard in Mijn vragen' : 'Bewaar in Mijn vragen'));
    };
    k.addEventListener('click', () => {
      const aan = !MijnVragen.heeft(map, toets, nr);
      MijnVragen.zet(map, toets, nr, v, aan, sit);
      if (aan) tel('toets.bewaar');
      zet();
      if (aan) toast('Bewaard in Mijn vragen', 'saved in My questions', { naam: 'Bekijk', en: 'view', href: WORTEL + 'mijn-vragen.html' });
    });
    zet();
    document.addEventListener('mijn-vragen', () => { if (k.isConnected) zet(); }); // "Bewaar de foute vragen" bewaarde deze ook: dan zegt de knop dat
    return k;
  }
  // op de uitslag: de foute vragen in één klik bewaren. De gemarkeerde vragen staan al in Mijn vragen (bij het inleveren, gemarkeerd = aantal).
  // fout = [[nr, vraagtekst], ...], bij KNM [[nr, vraagtekst, sit], ...]
  // Staan ze er al allemaal (ook na opnieuw openen van de uitslag)? Dan staat de knop als bewaard: de bladwijzer vol en "Bewaard".
  function bewaarVragenRij(map, toets, fout, gemarkeerd) {
    if (!fout.length && !gemarkeerd) return null;
    const bekijk = el('a', { href: WORTEL + 'mijn-vragen.html', en: 'view' }, 'Bekijk');
    const alBewaard = () => fout.every(([nr]) => MijnVragen.heeft(map, toets, nr));
    const uitleg = fout.length ? el('p', { class: 'zacht klein', en: 'Save questions to practise them again later, together with questions from the other exams.' }, 'Bewaar vragen om ze later nog een keer te oefenen, samen met vragen uit de andere examens.') : null;
    const knop = el('button', { type: 'button', class: 'knop licht bewaar-fout' });
    const zet = (bewaard) => {
      knop.textContent = '';
      knop.classList.toggle('bewaard', bewaard);
      knop.disabled = bewaard;
      knop.setAttribute('aria-pressed', String(bewaard));
      zetHulp(knop, bewaard ? 'saved' : 'save the questions you got wrong');
      knop.append(teken('bewaar'), bewaard ? 'Bewaard' : `Bewaar de foute vragen (${fout.length})`);
      if (uitleg) uitleg.hidden = bewaard;
    };
    knop.addEventListener('click', () => {
      const n = MijnVragen.zetVeel(map, toets, fout);
      tel('toets.bewaar');
      zet(true);
      toast(n ? `${n} ${n === 1 ? 'vraag' : 'vragen'} bewaard in Mijn vragen` : 'Deze vragen stonden al in Mijn vragen', 'saved in My questions', { naam: 'Bekijk', en: 'view', href: WORTEL + 'mijn-vragen.html' });
    });
    if (fout.length) zet(alBewaard());
    return el('div', { class: 'bewaar-rij' },
      gemarkeerd ? el('p', { class: 'bewaar-gemarkeerd', en: 'The questions you marked are now in My questions.' }, teken('bewaar'),
        `Uw ${gemarkeerd === 1 ? 'gemarkeerde vraag staat' : `${gemarkeerd} gemarkeerde vragen staan`} nu in Mijn vragen. `, bekijk) : null,
      uitleg,
      fout.length ? el('div', { class: 'knoppen', style: 'justify-content:center' }, knop) : null);
  }
  // ---------- na het oefenexamen: het raster met de nummers, en één vraag terugkijken ----------
  // staat(i) = 'goed' | 'fout' | 'open' (geen antwoord: grijs en leeg, niet rood zoals een fout antwoord).
  // Tik op een nummer: de vraag komt direct onder het raster en rolt in beeld (vroeger kwam hij ver onderaan, zonder te rollen, en
  // leek er niets te gebeuren). Bovenaan staan ‹ Vraag 3 › om naar de vorige of volgende vraag te gaan.
  // toon(i, vak, kop) vult het vak met de vraag (kop = de rij met het nummer: daar mag de bladwijzer bij). Antwoord:
  // { raster, legenda (of null), vak, kijk(i) }: de pagina zet ze onder elkaar.
  function uitslagRaster(n, staat, toon) {
    const NAAM = { goed: 'goed', fout: 'fout', open: 'geen antwoord' };
    const vak = el('div', { class: 'kijk-vak', hidden: true });
    const knoppen = Array.from({ length: n }, (_, i) => el('button', { type: 'button', class: staat(i), 'aria-label': `vraag ${i + 1}: ${NAAM[staat(i)]}`, onclick: () => kijk(i) }, String(i + 1)));
    function kijk(i) {
      knoppen.forEach((k, j) => { k.classList.toggle('nu', j === i); if (j === i) k.setAttribute('aria-current', 'true'); else k.removeAttribute('aria-current'); });
      const s = staat(i);
      const pijl = (stap, naam) => el('button', { type: 'button', class: 'rond kijk-pijl' + (stap < 0 ? ' terug' : ''), title: naam, 'aria-label': naam,
        disabled: i + stap < 0 || i + stap >= n, onclick: () => kijk(i + stap) }, teken('pijl'));
      const kop = el('div', { class: 'kijk-kop' }, el('div', { class: 'kijk-nav' }, pijl(-1, 'vorige vraag'),
        el('p', { class: 'kijk-nr ' + s }, teken(s === 'goed' ? 'vink' : s === 'fout' ? 'kruis' : 'vraag'),
          el('span', {}, `Vraag ${i + 1}`, s === 'open' ? el('span', { class: 'zacht', en: 'no answer' }, ', geen antwoord') : null)),
        pijl(1, 'volgende vraag')));
      vak.textContent = '';
      vak.hidden = false;
      vak.append(kop);
      toon(i, vak, kop);
      inBeeld(vak);
    }
    // wat de tekens in de vakjes zeggen: alleen wat er staat. Nooit alleen een kleur: rood en groen zijn voor sommige mensen hetzelfde.
    const EN = { goed: 'right', fout: 'wrong', open: 'no answer' }, staten = ['goed', 'fout', 'open'].filter((x) => knoppen.some((_, i) => staat(i) === x));
    return { raster: el('div', { class: 'raster uitslag-raster' }, knoppen), vak, kijk,
      legenda: el('p', { class: 'raster-legenda klein zacht' }, staten.map((x) => el('span', {}, el('i', { class: x, 'aria-hidden': 'true' }), el('span', { en: EN[x] }, NAAM[x])))) };
  }
  // zet vak in beeld, net onder de kop bovenaan (die blijft staan bij het rollen)
  function inBeeld(vak) {
    const kop = document.querySelector('.kop');
    const y = vak.getBoundingClientRect().top + window.scrollY - (kop ? kop.getBoundingClientRect().height : 0) - 8;
    window.scrollTo({ top: Math.max(0, y), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  // ---------- de speler van een oefenexamen, zoals bij DUO ----------
  // Speelt opnamen na elkaar (bij Luisteren: inleiding, opdracht, fragment, vraag, antwoorden; bij KNM: de vraag en elk antwoord;
  // bij Spreken: de vraag). Knoppen zoals bij DUO: 10 seconden terug, spelen of pauze in een ring die laat zien hoe ver het is,
  // 10 seconden verder. Geen snelheid en geen tekst; opnieuw spelen mag zo vaak als u wilt. Alleen tekens, zonder hulptekst.
  // delen = [{ sleutel, vast, anders: [{ sleutel, vast }] }] (anders = de delen als de sleutel geen opname heeft)
  // o = { opDeel(i): licht op wat nu speelt (-1 = niets), klaar: een belofte waarop eerst gewacht wordt (de mappen met opnamen) }
  let huidigeReeks = null;
  let reeksStop = 0; // telt elke stop: een speler die nog laadt, begint daarna niet alsnog (een andere vraag, inleveren)
  const stopReeks = () => { reeksStop++; if (huidigeReeks) huidigeReeks.pauze(); };
  function reeksSpeler(delen, o) {
    o = o || {};
    stopReeks();
    let lijst = null, nu = 0, speelt = false;
    const R = 20, OMTREK = 2 * Math.PI * R;
    const ns = 'http://www.w3.org/2000/svg';
    const boog = document.createElementNS(ns, 'circle');
    boog.setAttribute('cx', '24'); boog.setAttribute('cy', '24'); boog.setAttribute('r', String(R)); boog.setAttribute('class', 'ring-voor');
    boog.style.strokeDasharray = `0 ${OMTREK}`;
    const ring = document.createElementNS(ns, 'svg');
    ring.setAttribute('viewBox', '0 0 48 48'); ring.setAttribute('class', 'speel-ring'); ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = `<circle cx="24" cy="24" r="${R}" class="ring-achter"/>`;
    ring.append(boog);
    const speelTeken = el('span', { class: 'speel-teken' }, teken('speel'));
    const knop = el('button', { type: 'button', class: 'speel-knop', 'aria-label': 'spelen of pauze', title: 'spelen / pauze', onclick: () => (speelt ? pauze() : laden && !lijst ? null : speel()) }, ring, speelTeken);
    const terug = el('button', { type: 'button', class: 'spring-knop', 'aria-label': '10 seconden terug', title: '10 seconden terug', onclick: () => spring(-10) }, teken('terug10'));
    const verder = el('button', { type: 'button', class: 'spring-knop', 'aria-label': '10 seconden verder', title: '10 seconden verder', onclick: () => spring(10) }, teken('verder10'));
    const vak = el('div', { class: 'examen-speler' }, terug, knop, verder);
    async function adresVan(d) { return window.Spraak.adres(d.sleutel, d.vast ? { vast: true } : undefined); }
    // Laden: de ring om de knop loopt vol met wat er binnen is (of draait, zolang dat nog niet bekend is). Pas als alles binnen is,
    // speelt het: zo hapert een fragment niet halverwege op een trage verbinding.
    let laden = null;
    function laadStand(d) { // d: 0..1, null = draait, false = klaar met laden
      knop.classList.toggle('laadt', d !== false);
      knop.classList.toggle('draait', d === null);
      knop.setAttribute('aria-busy', String(d !== false));
      if (d !== false) boog.style.strokeDasharray = `${(d || 0) * OMTREK} ${OMTREK}`;
    }
    function laad() {
      if (lijst) return Promise.resolve(lijst);
      return (laden = laden || (async () => {
        laadStand(null);
        if (o.klaar) await o.klaar;
        const uit = [];
        for (const [i, d] of delen.entries()) {
          const url = await adresVan(d);
          if (url) uit.push({ url, deel: i });
          else for (const x of d.anders || []) { const u = await adresVan(x); if (u) uit.push({ url: u, deel: i }); }
        }
        const deel = uit.map(() => 0);
        const bronnen = await Promise.all(uit.map((x, k) => window.Spraak.laad(x.url, (d) => {
          deel[k] = d == null ? 0 : d;
          laadStand(deel.every((y) => !y) && d == null ? null : deel.reduce((t, y) => t + y, 0) / uit.length);
        }).catch(() => null)));
        laadStand(false);
        if (bronnen.some((b) => !b) || (delen.length && !uit.length && navigator.onLine === false)) { laden = null; window.Spraak.geenGeluid(); toon(); return null; } // de volgende tik probeert het opnieuw
        return maak(uit, bronnen);
      })());
    }
    function maak(uit, bronnen) {
      for (const [k, x] of uit.entries()) {
        x.a = new Audio(bronnen[k]);
        x.a.preload = 'auto';
        x.duur = 0;
        x.a.addEventListener('loadedmetadata', () => { x.duur = x.a.duration || 0; toon(); });
        x.a.addEventListener('timeupdate', toon);
        x.a.addEventListener('ended', () => { if (lijst[nu] !== x) return; if (nu < lijst.length - 1) { nu++; lijst[nu].a.currentTime = 0; start(); } else klaarMet(); });
      }
      lijst = uit;
      toon();
      return lijst;
    }
    const totaal = () => (lijst || []).reduce((t, x) => t + x.duur, 0);
    const plek = () => (lijst || []).slice(0, nu).reduce((t, x) => t + x.duur, 0) + (lijst && lijst[nu] ? lijst[nu].a.currentTime : 0);
    function toon() {
      const t = totaal(), deel = t ? Math.min(1, plek() / t) : 0;
      boog.style.strokeDasharray = `${deel * OMTREK} ${OMTREK}`;
      speelTeken.textContent = ''; speelTeken.append(teken(speelt ? 'pauze' : 'speel'));
      if (o.opDeel) o.opDeel(speelt && lijst && lijst[nu] ? lijst[nu].deel : -1);
    }
    function start() { if (!lijst[nu]) return; speelt = true; lijst[nu].a.play().catch(() => { speelt = false; toon(); }); toon(); }
    function klaarMet() { speelt = false; nu = 0; toon(); boog.style.strokeDasharray = `${OMTREK} ${OMTREK}`; }
    async function speel() {
      if (!window.Spraak.magSpelen()) return; // de pagina is net geopend: geen geluid tot de leerling zelf klikt
      stopReeks(); spraakStop();
      const mijn = reeksStop;
      huidigeReeks = api;
      await laad();
      if (!lijst || !lijst.length || huidigeReeks !== api || mijn !== reeksStop) return;
      start();
    }
    function pauze() { speelt = false; if (lijst && lijst[nu]) lijst[nu].a.pause(); toon(); }
    async function spring(sec) {
      await laad();
      if (!lijst || !lijst.length) return;
      const was = speelt;
      if (lijst[nu]) lijst[nu].a.pause();
      let doel = Math.max(0, Math.min(totaal() - 0.1, plek() + sec));
      nu = 0;
      while (nu < lijst.length - 1 && doel >= lijst[nu].duur) { doel -= lijst[nu].duur; nu++; }
      lijst[nu].a.currentTime = Math.max(0, doel);
      if (was) start(); else toon();
    }
    const api = { vak, speel, pauze, geladen: () => laad() };
    return api;
  }
  // Haalt de mp3's van een reeks alvast op, zonder iets te laten zien: de volgende vraag van een oefenexamen, terwijl de
  // leerling deze vraag maakt. Zo is het geluid er meteen bij Volgende, ook op een trage verbinding.
  async function voorLaad(delen, o) {
    if (!window.Spraak) return;
    if (o && o.klaar) await o.klaar;
    const opt = (d) => (d.vast ? { vast: true } : undefined);
    for (const d of delen) {
      const url = await window.Spraak.adres(d.sleutel, opt(d));
      if (url) { window.Spraak.laad(url).catch(() => {}); continue; }
      for (const x of d.anders || []) { const u = await window.Spraak.adres(x.sleutel, opt(x)); if (u) window.Spraak.laad(u).catch(() => {}); }
    }
  }
  // Spraak.stop() stopt ook een speler van een oefenexamen (een andere vraag, het overzicht, inleveren)
  const spraakStop = window.Spraak ? window.Spraak.stop.bind(window.Spraak) : () => {};
  if (window.Spraak) window.Spraak.stop = () => { spraakStop(); stopReeks(); };
  // het overzicht van alle vragen: een raster, zoals de knop van DUO
  const overzichtKnop = (op) => el('button', { type: 'button', class: 'voet-icoon', title: 'Overzicht', 'aria-label': 'overzicht van alle vragen', onclick: op }, teken('raster'));
  // Foto's bij de oefenexamens, zoals DUO echte foto's gebruikt (gemaakt door tools/plaatjes.py, in shared/fotos/).
  // foto(beschrijving, reserve): een plek met het plaatje van emoji (reserve); is er een foto bij de beschrijving, dan komt die ervoor in de plaats.
  let fotoLijst = null;
  const fotoIndex = () => (fotoLijst = fotoLijst || fetch(WORTEL + 'shared/fotos/index.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  function foto(beschrijving, reserve) {
    const vak = el('span', { class: 'foto-plek' }, reserve || '');
    if (beschrijving) fotoIndex().then((l) => {
      if (!l[beschrijving]) return;
      vak.textContent = ''; vak.classList.add('met-foto');
      vak.append(el('img', { src: WORTEL + 'shared/fotos/' + l[beschrijving], alt: '', draggable: 'false' }));
    });
    return vak;
  }
  // Wat vraagt een vraag? Uit de vraagwoorden: een tijd, een getal of prijs, een reden, wat iemand moet doen, wie, waar, of de rest.
  const VRAAGSOORT = [
    ['tijd', /\b(wanneer|hoe laat|welke dag|welke datum|hoe lang|vanaf wanneer|tot wanneer|welk uur)\b/, 'een tijd of dag', 'a time or day'],
    ['getal', /\b(hoeveel|wat kost|hoe duur|welk nummer|welk telefoonnummer|hoe oud)\b/, 'een getal of prijs', 'a number or price'],
    ['reden', /\bwaarom\b/, 'een reden: waarom?', 'a reason: why?'],
    ['doen', /\bwat (moet|moeten|kan|kunnen|mag|mogen|gaat|gaan|wil|willen|doet|doen)\b/, 'wat moet of gaat iemand doen?', 'what must or will someone do?'],
    ['wie', /\b(wie|met wie|voor wie|aan wie)\b/, 'wie?', 'who?'],
    ['waar', /\b(waar|waarheen|naar welke|in welke|op welke plek)\b/, 'waar?', 'where?'],
  ];
  function vraagSoort(tekst) {
    const t = kaal(String(tekst || ''));
    const r = VRAAGSOORT.find(([, re]) => re.test(t));
    return r ? { id: r[0], naam: r[2], en: r[3] } : { id: 'rest', naam: 'de tekst begrijpen', en: 'understand the text' };
  }
  // Na het oefenexamen: per soort vraag hoeveel goed. rijen = [{ soort, naam, en, goed, totaal, doel }] (doel = oefenDoel).
  // Elke soort met een fout is een link naar zijn eigen trainer of les: de naam van de trainer staat klein onder de soort.
  // De zwakste soort is rood. Zwakst = de meeste punten verloren (8 van 9 fout weegt zwaarder dan 3 van 3 fout): daar is het meest
  // te winnen. Gelijk? Dan het laagste deel goed.
  function zwaksteRij(rijen) {
    const z = rijen.filter((r) => r.totaal && r.goed < r.totaal).sort((a, b) => (b.totaal - b.goed) - (a.totaal - a.goed) || a.goed / a.totaal - b.goed / b.totaal)[0];
    return z || null;
  }
  function perSoort(rijen, titel) {
    rijen = rijen.filter((r) => r.totaal);
    if (rijen.length < 2) return null;
    const zwak = zwaksteRij(rijen);
    return el('div', { class: 'per-soort' },
      el('h3', { en: titel ? 'where did your points go?' : 'what went wrong?' }, titel || 'Wat ging fout?'),
      rijen.map((r) => {
        const link = !!r.doel && r.goed < r.totaal;
        const inhoud = [
          el('span', { class: 'ps-naam' }, el('span', { en: r.en || null }, r.naam),
            link ? el('small', { class: 'ps-doel', en: r.doel.en || null }, teken('speel'), r.doel.naam) : null),
          el('span', { class: 'ps-balk', role: 'img', 'aria-label': `${r.goed} van ${r.totaal} goed` }, Array.from({ length: r.totaal }, (_, i) => el('i', { class: i < r.goed ? 'goed' : '' }))),
          el('span', { class: 'ps-tel' }, `${r.goed} van ${r.totaal} goed`),
          link ? teken('pijl') : el('span')];
        const klas = 'ps-rij' + (r === zwak ? ' zwak' : '');
        return link ? el('a', { class: klas + ' link', href: WORTEL + r.doel.href, 'data-tel': 'uitslag.oefen', 'aria-label': `${r.naam}: ${r.goed} van ${r.totaal} goed. Oefen: ${r.doel.naam}` }, inhoud)
          : el('div', { class: klas }, inhoud);
      }));
  }

  // ---------- waar u een soort vraag oefent: een trainer of een les ----------
  // Na het oefenexamen (Waar gingen de punten heen?), op de startpagina (de zwakste soort) en in het herstel (oefen uw zwakste soort).
  // doel = { href (vanaf de hoofdmap), naam, en, sleutel: [examen, 'trainers' | 'lessen', id] }. De sleutel wijst naar het resultaat dat
  // de trainer of les bewaart, met keer (hoe vaak gedaan): zo ziet het herstel dat de leerling hem echt deed, niet alleen opende.
  //   Lezen: een tijd of getal snel vinden (Snel zoeken); wat iemand moet doen en de tekst begrijpen hangen vaak aan niet, alleen,
  //   behalve (Valwoorden); wie, waar en waarom: welk antwoord zoekt de vraag (Vraagwoorden).
  //   Luisteren: een tijd of getal verstaan (Getallen); doen en begrijpen hangen vaak aan niet of geen (Niet of wel); wie, waar,
  //   waarom: Vraagwoorden, de trainer van Lezen. KNM: de weetjes van het thema. Schrijven, Spreken: een les (soort = 'S16', 'P20').
  const trainerDoel = (map, id, naam, en) => ({ href: `${map}/trainers/${id}.html`, naam, en, sleutel: [map, 'trainers', id] });
  const SNEL = trainerDoel('lezen', 'snelzoeken', 'Snel zoeken', 'find fast: the price in 20 seconds');
  const VAL = trainerDoel('lezen', 'valwoorden', 'Kleine woorden', 'small words that change the answer: not, only, except');
  const VRAAGW = trainerDoel('lezen', 'vraagwoorden', 'Vraagwoorden', 'question words: when = a time');
  const GETAL = trainerDoel('luisteren', 'getallen', 'Getallen', 'numbers: hear them, type them in digits');
  const NIETWEL = trainerDoel('luisteren', 'nietwel', 'Niet of wel', 'not or yes: do you hear niet or geen?');
  const OEFEN_DOEL = {
    lezen: { tijd: SNEL, getal: Object.assign({}, SNEL, { href: SNEL.href + '?soort=getal' }), doen: VAL, rest: VAL, reden: VRAAGW, wie: VRAAGW, waar: VRAAGW },
    luisteren: { tijd: GETAL, getal: GETAL, doen: NIETWEL, rest: NIETWEL, reden: VRAAGW, wie: VRAAGW, waar: VRAAGW },
  };
  // de acht thema's van KNM zoals de toets ze noemt -> de map van het thema, de naam, de hulp
  const KNM_THEMA = { gezondheid: ['1-gezondheid', 'gezondheid en gezondheidszorg', 'Health'], wonen: ['2-wonen', 'wonen', 'Housing'], werk: ['3-werk', 'werk en inkomen', 'Work and income'],
    onderwijs: ['4-onderwijs', 'onderwijs en opvoeding', 'Education and raising children'], instanties: ['5-instanties', 'instanties', 'Government agencies'],
    omgang: ['6-omgangsvormen', 'omgangsvormen, waarden en normen', 'Manners, values and norms'], staat: ['7-staatsinrichting', 'staatsinrichting en rechtsstaat', 'How the state works, and the rule of law'],
    geschiedenis: ['8-geschiedenis', 'geschiedenis en geografie', 'History and geography'] };
  // les = { id, titel, titel_en } uit lessons/index.json (mag ook alleen het nummer zijn)
  // toets (mag weg, alleen KNM) = de letter van het oefenexamen: dan de weetjes bij de fouten van dat examen in dit thema (knm/herhaal.html)
  function oefenDoel(map, soort, les, toets) {
    if (/^[A-Z]\d\d$/.test(soort || '')) {
      const l = les && typeof les === 'object' ? les : null;
      return { href: `${map}/les.html?les=${soort}`, naam: l && l.titel ? `${soort}: ${l.titel}` : `Les ${soort}`, en: (l && l.titel_en) || 'lesson', sleutel: [map, 'lessen', soort] };
    }
    if (map === 'knm' && toets && KNM_THEMA[soort]) return { href: `knm/herhaal.html?toets=${encodeURIComponent(toets)}&thema=${soort}`, naam: 'Weetjes', en: 'facts' };
    if (map === 'knm') { const t = KNM_THEMA[soort]; return t ? { href: `knm/thema.html?t=${t[0]}&stap=b`, naam: 'Weetjes', en: 'facts', sleutel: ['knm', 'lessen', t[0] + '-b'] } : null; }
    return (OEFEN_DOEL[map] || {})[soort] || null;
  }

  // ---------- de zwakste soort van het laatste oefenexamen: voor de startpagina (P.zwak in de voortgang van het examen) ----------
  // { t: de toets, s: de soort (oefenDoel), n: de naam, en, d: wanneer }. Na het inleveren altijd; bij het openen van een oudere uitslag
  // alleen als er nog niets staat (een uitslag van vóór deze versie). Alles goed: s = null (dan geen zwakke soort).
  function zetZwak(P, toets, rij, nieuw) {
    if (!P || (!nieuw && P.zwak)) return false;
    P.zwak = { t: toets, s: rij ? rij.soort : null, n: rij ? rij.naam : '', en: (rij && rij.en) || '', d: Date.now() };
    return true;
  }

  // ---------- herstel: na een oefenexamen onder de 6,0 drie kleine taken ----------
  // 1. Verbeter uw fouten   2. Oefen uw zwakste soort   3. Leer de woorden. Elke taak vult een derde van de ring.
  // Bewaard in de voortgang van het examen (P.herstel: gaat mee naar het account, shared/account.js), per toets voor de laatste poging:
  //   { p: de poging (pogingSleutel), t: wanneer begonnen, a, b, c: 1 = gedaan,
  //     av, bv: hoe vaak de les of trainer van taak a of b al gedaan was toen de leerling erop tikte (keer), cn: hoeveel woorden bewaard,
  //     ag, bg, cg: de vragen, weetjes (KNM) en woorden die al een keer goed waren }
  // Een les of trainer telt als gedaan zodra hij daarna nog een keer klaar is (keer is hoger): niet al bij het openen.
  // Een nieuwe poging van dezelfde toets begint een nieuw herstel.
  const pogingSleutel = (r) => (r && typeof r === 'object' ? [r.datum, r.score, r.totaal, r.sec != null ? r.sec : r.minuten].join('|') : '');
  // de poging die bij een uitslag hoort: de stand weet hem (stand.poging); een stand van vóór deze versie: de laatste poging met dezelfde score
  function pogingVan(lijst, stand) {
    if (stand && stand.poging) return stand.poging;
    const l = Array.isArray(lijst) ? lijst : [];
    for (let i = l.length - 1; i >= 0; i--) {
      const r = l[i];
      if (r && (!stand || (r.score === stand.score && (stand.sec == null || r.sec == null || r.sec === stand.sec)))) return pogingSleutel(r);
    }
    return '';
  }
  const uitslagVan = (s) => (((ruw(s[0], {}) || {})[s[1]]) || {})[s[2]] || null;
  const keerVan = (s) => { if (!s) return 0; const r = (((ruw(s[0], {}) || {})[s[1]]) || {})[s[2]]; return (r && Number(r.keer)) || 0; };
  const herstelVan = (map, toets, p) => { const h = ((ruw(map, {}) || {}).herstel || {})[toets]; return h && typeof h === 'object' && h.p === p ? h : null; };
  // wijzig(h) past het herstel van deze poging aan. P (mag weg) = de voortgang die de pagina zelf vasthoudt (Lezen.P, KNM.P ...):
  // die krijgt het nieuwe herstel ook, zodat de pagina het later niet met een oude kopie overschrijft. Het herstel komt altijd vers
  // uit de opslag: een taak die op een andere pagina klaar kwam (Mijn vragen), blijft staan.
  function herstelZet(map, toets, p, wijzig, P) {
    if (!p) return null;
    const vers = ruw(map, {}) || {}, alle = Object.assign({}, vers.herstel || {});
    const h = Object.assign({}, alle[toets] && alle[toets].p === p ? alle[toets] : { p, t: Date.now() });
    wijzig(h);
    h.u = Date.now(); // de laatste keer dat er iets aan dit plan gebeurde
    alle[toets] = h;
    const doel = P || vers;
    doel.herstel = alle;
    schrijf(map, doel);
    return h;
  }
  // de drie taken van een herstel: welke zijn klaar? Ziet ook een les of trainer die sinds de tik klaar kwam (en bewaart dat).
  function herstelStand(map, toets, p, taken, P) {
    const h = herstelVan(map, toets, p) || {};
    const af = { a: !!h.a, b: !!h.b, c: !!h.c };
    const nu = {};
    // een les of trainer telt pas als hij goed ging (80%, zoals een les), niet als hij alleen gedaan is
    // (h.as, h.bs: een plan van vóór 1.63.0, toen stap 2 van KNM nog een les was)
    for (const k of ['a', 'b']) { const s = (taken[k] && taken[k].sleutel) || h[k + 's']; if (!af[k] && s && h[k + 'v'] != null && keerVan(s) > h[k + 'v'] && lesGehaald(uitslagVan(s))) { af[k] = true; nu[k] = 1; } }
    if (Object.keys(nu).length) herstelZet(map, toets, p, (x) => Object.assign(x, nu), P);
    return Object.assign(af, { cn: h.cn || 0, cw: Array.isArray(h.cw) ? h.cw : null, cg: Array.isArray(h.cg) ? h.cg.length : 0, ag: Array.isArray(h.ag) ? h.ag.length : null, bg: Array.isArray(h.bg) ? h.bg : null, bv: h.bv != null, n: (af.a ? 1 : 0) + (af.b ? 1 : 0) + (af.c ? 1 : 0) });
  }
  // de ring van drie delen: n = hoeveel taken klaar (0 tot 3)
  function herstelRing(n) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), R = 20, O = 2 * Math.PI * R, deel = O / 3, gat = 5;
    s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('class', 'herstel-ring'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = [0, 1, 2].map((i) => `<circle cx="24" cy="24" r="${R}" class="${i < n ? 'aan' : 'uit'}" stroke-dasharray="${(deel - gat).toFixed(2)} ${(O - deel + gat).toFixed(2)}" stroke-dashoffset="${(-i * deel - gat / 2).toFixed(2)}"/>`).join('');
    return s;
  }
  // De woorden uit teksten die in de woordenlijst staan (de betekenis die bij de zin past, zoals het kaartje), voor "Leer de woorden".
  // Niet trede 0 en 1 (de, het, ik, niet, wat: die kent de leerling al of oefent hij op de ladder) en niet de woorden die al gekend zijn.
  // Hoogstens max woorden (een kleine taak): eerst de examenwoorden (trede 3, 4 en 5), dan trede 2, elk in de volgorde van de teksten.
  function leerWoorden(teksten, max = 20) {
    const st = woordStand(), uit = new Set();
    for (const ruweTekst of teksten) {
      if (!ruweTekst) continue;
      const tekst = String(ruweTekst).replace(/\[\[[a-z-]+\]\]/g, '');
      for (const w of woordenIn(tekst)) {
        if (!regelsVan(w.t).length) continue;
        for (const nr of betekenis(w.t, context(tekst, w.a)).hoofd) if (W.lijst[nr][0] >= 2 && punten(nr, st) < 2) uit.add(nr);
      }
    }
    const l = [...uit];
    return [...l.filter((nr) => W.lijst[nr][0] >= 3), ...l.filter((nr) => W.lijst[nr][0] === 2)].slice(0, max);
  }
  // De kaart onder de uitslag, als het cijfer onder de 6,0 is. o = {
  //   map, toets, poging, P (de voortgang van de pagina, mag weg),
  //   a: { naam, en, klein, href, sleutel? }   1. Verbeter uw fouten: Mijn vragen met de foute vragen van deze toets (klaar als ze alle
  //        gedaan zijn: mijn-vragen.html zet a), of bij Schrijven en Spreken de les voor het punt dat het laagst scoorde (sleutel)
  //   b: { naam, en, klein, href, sleutel }      2. Oefen uw zwakste soort: de trainer of les (oefenDoel). KNM: de weetjes bij de fouten
  //        (alle = hun sleutels, zonder sleutel van een les): klaar als de leerling ze alle een keer wist (knm/herhaal.html zet b en bg)
  //   woorden: [nummers in de woordenlijst]       3. Leer de woorden: ze komen in Mijn woorden en u oefent ze daar meteen; dan pas is de taak af
  // }  Alle drie klaar: een vinkje in de ring, en rustig dat er een andere toets is, als de leerling wil. Geen knop, geen klok.
  function herstelKaart(o) {
    const taken = { a: o.a, b: o.b };
    const vak = el('section', { class: 'herstel', 'aria-labelledby': 'herstel-kop' });
    let ander = null; // een toets van dit examen die de leerling nog niet deed
    haal(`${o.map}/toets/index.json`).then((l) => {
      const P = ruw(o.map, {}) || {};
      ander = (Array.isArray(l) ? l : []).find((t) => t.id !== o.toets && !((P.toets || {})[t.id] || []).length) || null;
      if (vak.isConnected) teken3();
    });
    // de tik op een les of trainer: onthoud hoe vaak hij al gedaan was. Een doel zonder resultaat om naar te kijken (bijTik) telt meteen.
    const tik = (k) => () => {
      const x = taken[k];
      // onthoud waar de leerling vandaan komt: aan het einde van die les of trainer staat dan "Terug naar de uitslag" (herstelTerug)
      if (x && x.href) try { sessionStorage.setItem('dutch-exam:herstel-van', JSON.stringify({ doel: new URL(x.href, location.href).href.replace(/#.*/, ''), terug: location.href })); } catch (e) { /* geen opslag */ }
      if (x && x.sleutel) herstelZet(o.map, o.toets, o.poging, (h) => { h[k + 's'] = x.sleutel; if (!h[k] && h[k + 'v'] == null) h[k + 'v'] = keerVan(x.sleutel); }, o.P);
      else if (x && x.bijTik) herstelZet(o.map, o.toets, o.poging, (h) => { h[k] = 1; }, o.P);
    };
    function bewaarWoorden() {
      const bron = { b: hierPagina() };
      if (herstelStand(o.map, o.toets, o.poging, taken, o.P).cw) { naarWoorden(); return; } // al begonnen: met dezelfde woorden verder
      for (const nr of o.woorden) Mijn.zet(W.lijst[nr][1], true, bron);
      // bewaren is nog niet leren: de taak is af als u met deze woorden een ronde deed (mijn-woorden.html zet c). Geen woorden: meteen af.
      if (!o.woorden.length) { herstelZet(o.map, o.toets, o.poging, (h) => { h.c = 1; h.cn = 0; }, o.P); teken3(); return; }
      herstelZet(o.map, o.toets, o.poging, (h) => { h.cw = o.woorden.map((nr) => W.lijst[nr][1]); }, o.P);
      tel('herstel.woorden');
      naarWoorden();
    }
    const naarWoorden = () => { location.href = WORTEL + `mijn-woorden.html?herstel=${o.map}&t=${encodeURIComponent(o.toets)}&p=${encodeURIComponent(o.poging)}`; };
    function rij(nr, af, inhoud, props) {
      const stip = el('span', { class: 'herstel-nr', 'aria-hidden': 'true' }, af ? teken('vink') : String(nr));
      return el(props.href ? 'a' : 'button', Object.assign({ class: 'herstel-rij' + (af ? ' af' : '') }, props.href ? {} : { type: 'button' }, props), stip, inhoud, teken('pijl'));
    }
    // hoe ging de les of trainer? ", beste score 5 van 8" erachter, zodra hij na de tik gedaan is
    const score = (k) => { const x = taken[k], h = herstelVan(o.map, o.toets, o.poging) || {}, r = x && x.sleutel && h[k + 'v'] != null && keerVan(x.sleutel) > h[k + 'v'] ? uitslagVan(x.sleutel) : null; return !r || !r.totaal ? '' : x.sleutel[0] === 'knm' && /-b$/.test(x.sleutel[2]) ? ', gelezen' /* weetjes: gelezen is geen score */ : `, beste score ${r.beste} van ${r.totaal}`; };
    function teken3() {
      const s = herstelStand(o.map, o.toets, o.poging, taken, o.P), klaar = s.n === 3;
      const nW = o.woorden.length;
      vak.textContent = '';
      vak.classList.toggle('klaar', klaar);
      // alles via el() of filter(Boolean): append(null) zou het woord "null" op het scherm zetten
      vak.append(...[
        el('div', { class: 'herstel-kop' },
          el('span', { class: 'herstel-ring-vak', role: 'img', 'aria-label': `${s.n} van 3 klaar` }, herstelRing(s.n), el('b', {}, klaar ? teken('vink') : `${s.n}/3`)),
          el('div', {}, el('h3', { id: 'herstel-kop', en: 'practise your mistakes: 3 steps' }, 'Oefen uw fouten: 3 stappen'))),
        el('div', { class: 'herstel-rijen' },
          rij(1, s.a, el('span', { class: 'herstel-tekst' }, el('b', { en: o.a.en }, o.a.naam), el('small', {}, o.a.n && s.ag != null ? `${s.ag} van ${o.a.n} nu goed` : o.a.klein + score('a'))),
            { href: o.a.href, 'data-tel': 'herstel.fouten', onclick: tik('a') }),
          o.b ? rij(2, s.b, el('span', { class: 'herstel-tekst' }, el('b', { en: o.b.en }, o.b.naam), el('small', {}, o.b.alle && s.bg ? `${o.b.alle.filter((x) => s.bg.includes(x)).length} van ${o.b.alle.length} weet u nu` : o.b.klein + score('b'))),
            { href: o.b.href, 'data-tel': 'herstel.zwak', onclick: tik('b') }) : null,
          s.c ? rij(3, true, el('span', { class: 'herstel-tekst' }, el('b', { en: 'learn the words' }, 'Leer de woorden'),
            el('small', { en: s.cn ? 'practised, and saved in My words' : 'you know these words already' }, s.cn ? `${s.cn} ${s.cn === 1 ? 'woord' : 'woorden'} een keer goed` : 'U kent ze al')), { href: WORTEL + 'mijn-woorden.html' })
            : rij(3, false, el('span', { class: 'herstel-tekst' }, el('b', { en: 'learn the words: practise them with a short game' }, 'Leer de woorden'),
              el('small', {}, s.cw ? `${s.cg} van ${s.cw.length} woorden een keer goed` : nW ? `${nW} ${nW === 1 ? 'woord' : 'woorden'}: oefen met kaarten` : 'Geen nieuwe woorden')), { onclick: bewaarWoorden })),
        klaar ? el('p', { class: 'herstel-klaar' }, el('span', { en: 'You practised your mistakes and now have them right.' }, '✔ Geoefend: uw fouten zijn nu goed.'),
          ander ? [' ', el('span', { en: 'Another practice exam is there when you want it.' }, 'Een andere toets is er, als u wilt: ', el('a', { href: WORTEL + `${o.map}/toets/toets.html?t=${ander.id}` }, ander.titel), '.')] : null) : null].filter(Boolean));
    }
    teken3();
    // terug van een les, trainer of Mijn vragen (de knop Terug, de pagina uit het geheugen van de browser): de ring opnieuw
    const opnieuw = (e) => { if (!vak.isConnected) { window.removeEventListener('pageshow', opnieuw); document.removeEventListener('visibilitychange', opnieuw); return; } if (e.type === 'pageshow' ? e.persisted : document.visibilityState === 'visible') teken3(); };
    window.addEventListener('pageshow', opnieuw);
    document.addEventListener('visibilitychange', opnieuw);
    return vak;
  }

  // Kwam de leerling uit de uitslag van een oefenexamen naar deze les of trainer? Dan het adres van die uitslag, anders null.
  function herstelTerug() {
    try { const v = JSON.parse(sessionStorage.getItem('dutch-exam:herstel-van')); return v && v.doel === location.href.replace(/#.*/, '') && v.terug.startsWith(WORTEL) ? v.terug : null; } catch (e) { return null; }
  }
  // De les of trainer is klaar (tel('les.klaar') of tel('trainer.klaar')): op het eindscherm komt "Terug naar de uitslag" vooraan, als grote knop.
  function zetHerstelKnop() {
    const terug = herstelTerug();
    if (!terug) return;
    requestAnimationFrame(() => {
      const rij = [...document.querySelectorAll('.kaart.midden > .knoppen')].pop();
      if (!rij || rij.querySelector('.naar-uitslag')) return;
      rij.querySelectorAll('.knop').forEach((k) => k.classList.add('licht'));
      rij.prepend(el('a', { class: 'knop naar-uitslag', href: terug, en: 'back to your result' }, 'Terug naar de uitslag'));
    });
  }

  // taak 2 van het herstel: de zwakste soort (zwaksteRij) met zijn trainer of les. Geen doel bekend: het overzicht van het examen.
  const zwakTaak = (z, map) => (z && z.doel ? { naam: 'Oefen wat u moeilijk vindt', en: 'practise what is hard for you', klein: `${z.naam}${/[?!.]$/.test(z.naam) ? '' : ':'} ${z.doel.naam}`, href: WORTEL + z.doel.href, sleutel: z.doel.sleutel }
    : { naam: 'Oefen wat u moeilijk vindt', en: 'practise what is hard for you', klein: z ? z.naam : '', href: WORTEL + map + '/index.html', bijTik: true });
  // Het herstel na Lezen, Luisteren en KNM (vragen met één goed antwoord). o = { map, toets, stand (ingeleverd), P, n (vragen),
  //   fout: per foute vraag de teksten (vraag, goed antwoord, ...) voor de woorden, rijen: per soort (perSoort),
  //   b (mag weg): taak 2 als die niet de trainer van de zwakste soort is (KNM: de weetjes bij de fouten) }. Een 6,0 of hoger: null.
  function herstelNaToets(o) {
    if (!o.stand || medaille(cijferDeel(o.map, o.stand.score, o.n))) return null;
    const poging = pogingVan(((o.P || {}).toets || {})[o.toets], o.stand);
    if (!poging) return null;
    const n = o.fout.length;
    return herstelKaart({ map: o.map, toets: o.toets, poging, P: o.P,
      a: { naam: 'Doe de foute vragen opnieuw', en: 'do the questions you got wrong again', n, klein: `${n} ${n === 1 ? 'vraag' : 'vragen'}`,
        href: WORTEL + `mijn-vragen.html?herstel=${o.map}&t=${encodeURIComponent(o.toets)}` },
      b: o.b || zwakTaak(zwaksteRij(o.rijen), o.map),
      woorden: leerWoorden(o.fout.flat()) });
  }

  // een examenvraag met een som: hoe u aan het goede antwoord komt (v.som in toets/*.json)
  const somRegel = (som) => el('p', { class: 'waarom' }, el('b', { en: 'the sum' }, 'De som:'), ' ', woorden(som));

  // ---------- klaar voor het examen: de regel van "Wanneer bent u klaar?" op elk overzicht, als stippen (startpagina) ----------
  // goed = het deel goed dat telt (Lezen: 20 van 25), null = een 6,0. nodig = zoveel verschillende toetsen; 0 = alle toetsen.
  // min = hoogstens zoveel minuten. De oefenexamens van DUO zitten er niet in: die doet de leerling buiten deze site.
  const KLAAR_REGEL = {
    // Lezen en Luisteren: ruim in de stap die DUO "redelijk" noemt (KANS). Niet pas bij "groot" (23 en 22): dat is een 9,0, en wie een 7 haalt,
    // kan ook slagen. De startpagina zegt erbij hoe groot de kans is (klaarStand: kans). rust = zoveel dagen na een poging telt dezelfde toets niet:
    // na het inleveren staan alle antwoorden op het scherm, dus een tweede keer zegt niets over het echte examen.
    lezen: { goed: 20 / 25, nodig: 2, rust: 14 },
    luisteren: { goed: 21 / 25, nodig: 2, rust: 14 },
    knm: { goed: 32 / 40, nodig: 0, rust: 1 }, // KNM is weten: de volgende dag mag het weer
    // Schrijven en Spreken kijkt de leerling zelf na: daarom een 7,0 (niet de laagste voldoende) en twee keer
    schrijven: { cijfer: 0.7, nodig: 2, min: 35 },
    spreken: { cijfer: 0.7, nodig: 2 },
  };
  // De regel in woorden, op één plek: het vak "Klaar voor het examen?" op de startpagina en "Wanneer bent u klaar?" onder elk examen
  // (daar vult uitleg() elk element met data-klaar). Zo zeggen ze altijd hetzelfde.
  const KLAAR_TEKST = {
    lezen: { nl: 'minstens 20 van de 25 goed op 2 oefenexamens, de eerste keer dat u ze doet of na 2 weken. Bij 23 of meer is uw kans groot', en: 'at least 20 of 25 right on 2 practice exams, the first time you take them or after 2 weeks. With 23 or more you have a good chance' },
    luisteren: { nl: 'minstens 21 van de 25 goed op 2 oefenexamens, de eerste keer dat u ze doet of na 2 weken. Bij 22 of meer is uw kans groot', en: 'at least 21 of 25 right on 2 practice exams, the first time you take them or after 2 weeks. With 22 or more you have a good chance' },
    knm: { nl: 'minstens 32 van de 40 goed op alle 4 oefenexamens', en: 'at least 32 of 40 right on all 4 practice exams' },
    schrijven: { nl: 'minstens een 7,0 op 2 oefenexamens, elk binnen 35 minuten', en: 'at least a 7.0 on 2 practice exams, each within 35 minutes' },
    spreken: { nl: 'minstens een 7,0 op 2 oefenexamens', en: 'at least a 7.0 on 2 practice exams' },
  };
  const KLAAR_DUO = { nl: 'Doe daarna ook de oefenexamens van DUO.', en: 'After that, also take the practice exams of DUO.' };
  // Kende de leerling de antwoorden al? Ja als dezelfde toets te kort (rust, in dagen) ervoor is ingeleverd. rij = de pogingen, i = welke.
  function kentAntwoorden(map, rij, i) {
    const rust = (KLAAR_REGEL[map] || {}).rust, nu = rij[i] && Date.parse(rij[i].datum), eerder = i > 0 && rij[i - 1] && Date.parse(rij[i - 1].datum);
    return !!(rust && i > 0 && isFinite(nu) && isFinite(eerder) && (nu - eerder) / 864e5 < rust);
  }
  // de oefenexamens van DUO: de Nederlandse pagina, of met hulp (EN of FA) de Engelse. ververs() zet elke link goed als de hulp verandert.
  const DUO_OEFEN = 'https://www.inburgeren.nl/examen-doen/oefenen.jsp', DUO_OEFEN_EN = 'https://www.inburgeren.nl/en/taking-the-integration-exam/practicing.jsp';
  const zetDuo = () => document.querySelectorAll('a[href^="https://www.inburgeren.nl/"]').forEach((a) => { if (a.href === DUO_OEFEN || a.href === DUO_OEFEN_EN) a.href = hulpAan() ? DUO_OEFEN_EN : DUO_OEFEN; });
  document.addEventListener('hulptaal', zetDuo);
  // Klaar volgens de regel? Dan de knop naar de oefenexamens van DUO, voor het vak boven aan een overzicht. Anders null.
  function klaarKnop(map, toetsen, P) {
    const k = klaarStand(map, toetsen, P);
    return k.af >= k.nodig ? el('a', { class: 'knop', href: hulpAan() ? DUO_OEFEN_EN : DUO_OEFEN, target: '_blank', rel: 'noopener', en: 'you are ready here: now take the practice exams of DUO' }, 'Oefenexamens van DUO') : null;
  }
  // toetsen = [{ id }] van het examen, P = de voortgang. Geeft { af, nodig }: zoveel toetsen haalden de regel al.
  function klaarStand(map, toetsen, P) {
    const R = KLAAR_REGEL[map] || { goed: null, nodig: 1 }, lijst = (P && P.toets) || {};
    const telt = (r) => r && r.totaal && (R.goed == null ? cijferDeel(map, r.score, r.totaal) + 1e-9 >= (R.cijfer || 0.6) : r.score / r.totaal + 1e-9 >= R.goed) && (!R.min || r.minuten == null || r.minuten <= R.min);
    const goede = (toetsen || []).map((t) => (lijst[t.id] || []).filter((r, i, rij) => telt(r) && !kentAntwoorden(map, rij, i))).filter((l) => l.length);
    const af = goede.length, nodig = R.nodig || (toetsen || []).length || 1;
    // kans = de stap van DUO (0 tot 3) bij de zwakste van de beste toetsen die tellen; null: dit examen heeft geen tabel
    const stappen = KANS[map] && af >= nodig ? goede.map((l) => Math.max(...l.map((r) => kansStap(map, r.score, r.totaal)))).sort((a, b) => b - a).slice(0, nodig) : [];
    return { af: Math.min(af, nodig), nodig, kans: stappen.length ? stappen[stappen.length - 1] : null };
  }

  return { waarom, LOKAAL, printKnop, uitlegVan, kaartBeeld, kaartBetekenis, NAAM, VERSIE, W, lees, schrijf, herlaad, opruimen, kaal, el, teken, Mijn, MAX_NOTITIE, lidwoord, metLidwoord, delen, delenRegel, luisterKnop, vertaalKnop, vertaling, bewaarKnop, kopieerKnop, afbreek, nogNodig, volgendeOranje, hulp, hulptaal, hulpAan, kiesHulp, zetHulp, confetti, geluidStand, log, zoek, betekenis, context, kiesRegel, lemmaNr, regelKaarten, opLadder, woordStand, punten, niveau, opfrissen, woordAntwoord, woordGekend, woordPunt, herhaalLijst, herhaalOpen, herhaalTekst, lesWoorden, woorden, kop, bestaatNiet, tredeStand, schud, sluitPop, instellingen, WORTEL, EXAMENS,
    cijfer, cijferBlok, cijferDeel, cijferVan, besteDeel, nodigVoor, somRegel, KANS_TEKST, telDag, kansBalk, kentAntwoorden, klaarKnop, duoOefen: () => (hulpAan() ? DUO_OEFEN_EN : DUO_OEFEN), volgorde, telwoord, examenKlok, toetsStand, toetsBezig, bezigTeken, halfToets, halfToetsKnop, herstelPlan, metPlan, nogOpen, uitslagRaster, inBeeld, volumeKnop, vlagKnop, overzichtKnop, reeksSpeler, voorLaad, stopReeks, MijnVragen, bewaarVraagKnop, bewaarVragenRij, perSoort, zwaksteRij, oefenDoel, KNM_THEMA, zetZwak, pogingSleutel, pogingVan, herstelKaart, herstelNaToets, zwakTaak, herstelZet, leerWoorden, klaarStand, KLAAR_TEKST, KLAAR_DUO, toetsDeel, naToets, vraagSoort, foto, medaille, medailleTeken, slaagBalk, vier, lesVoortgang, klaarProcent, Dagen, aanmoediging, sectieKop, lesPlan, snelTegels, gramLinks, toetsRij, uitleg, lijst, json, haal, account, inloggen, overzicht, profielNu, profielRij, profielUit, schoneNaam, deel, deelLink, thema, zetThema, tekst, zetTekst, tekstKeuze, isDonker, toast, goed, balk, vraagKnoppen, foutKnoppen, opnieuwKnop, vrijTot, lesGehaald, sprong, bladert, alGehaald, bevestig, toetsBegin, eerderTekst, halfLes, verderLes, stapTeken, wis, tel, micFout, telAan, zetTellen, meldSchoon, meldProbleem };
})();
