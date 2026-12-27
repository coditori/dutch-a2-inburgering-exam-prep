// Het woordspel (plan 6, plans/6-woorden.md): vragen over woorden van de woordenlijst, steeds 4 antwoorden.
// Op de ladder (startpagina), bij Mijn woorden en in stap 1 van een les. Nodig vóór dit bestand: woorden.js, srs.js, audio.js, app.js.
//   A, lees en kies:    het Nederlandse woord, met geluid; kies uit 4 plaatjes of 4 betekenissen   (het eerste punt)
//   B, luister en kies: alleen het geluid; kies uit 4 plaatjes of 4 betekenissen                  (het tweede punt)
//   C, kies het woord:  het plaatje of de betekenis; kies uit 4 Nederlandse woorden               (zonder geluid, en gekende woorden)
//   D, zin met gat:     de voorbeeldzin met een gat, en de betekenis; kies uit 4 woorden          (Herhalen; geen zin met het woord? dan C)
// "Ik weet het niet" telt als fout, maar zonder rood: u ziet het goede antwoord.
window.Woordspel = (() => {
  const { el, teken, W } = App, WL = W.lijst;
  // deze keer op de pagina: welk woord bij welke vraag (teller), en of de leerling "Geen geluid" koos
  const zitting = { teller: 0, gevraagd: new Map(), stil: false };
  const GAT = 4, IN_SPEL = 8; // een woord komt terug na 4 andere vragen; hoogstens 8 woorden tegelijk in het spel

  // ---------- welke woorden ----------
  // pool: de woorden waaruit het spel kiest (een trede, een thema, Mijn woorden). extra: de volgende trede, als vulling.
  // Eerst terug (na 4 andere vragen, de oudste eerst, hoogstens 3), dan vers: 2 met één punt, dan 1 zonder (eerst woorden met een
  // kaart, dan nieuwe, op volgorde van de lijst: thema na thema). Een woord zonder punt komt er alleen bij zolang er minder dan 8 in
  // het spel zijn. Te weinig? Dan meer terug, de volgende trede, nieuwe woorden boven de 8, en woorden zonder het gat ertussen.
  function kies(pool, st = App.woordStand(), extra = [], aantal = 5) {
    const p = (nr) => App.punten(nr, st), open = (nr) => p(nr) < 2;
    const vandaag = (nr) => { const c = st.kaarten.get(nr); return !!c && !!c.a && c.due === st.vandaag; }; // vandaag al gevraagd
    const wanneer = (nr) => zitting.gevraagd.get(nr);
    const inSpel = pool.filter((nr) => open(nr) && zitting.gevraagd.has(nr)).sort((a, b) => wanneer(a) - wanneer(b));
    const terug = inSpel.filter((nr) => zitting.teller - wanneer(nr) >= GAT);
    const vers = (lijst) => {
      const v = lijst.filter((nr) => open(nr) && !zitting.gevraagd.has(nr) && !vandaag(nr));
      const kaart = (nr) => (st.kaarten.has(nr) ? 0 : 1);
      return { een: App.schud(v.filter((nr) => p(nr) === 1)), nul: v.filter((nr) => p(nr) === 0).sort((a, b) => kaart(a) - kaart(b) || a - b) };
    };
    const rij = [], neem = (nr) => { if (rij.length < aantal && !rij.includes(nr)) rij.push(nr); };
    terug.slice(0, 3).forEach(neem);
    const { een, nul } = vers(pool);
    let i = 0, j = 0, inPlay = inSpel.length;
    while (rij.length < aantal) {
      let iets = false;
      for (let x = 0; x < 2 && i < een.length && rij.length < aantal; x++) { neem(een[i++]); inPlay++; iets = true; }
      if (j < nul.length && rij.length < aantal && inPlay < IN_SPEL) { neem(nul[j++]); inPlay++; iets = true; }
      if (!iets) break;
    }
    terug.slice(3).forEach(neem);
    // woorden van deze trede die vandaag al gevraagd zijn (na opnieuw laden weet de zitting dat niet meer): eerst wat fout was. Zij gaan vóór
    // de volgende trede, anders staat er "Trede 0" boven woorden van trede 1 en komt een fout woord niet terug
    pool.filter((nr) => open(nr) && vandaag(nr) && !zitting.gevraagd.has(nr)).sort((x, y) => p(x) - p(y)).forEach(neem);
    if (extra.length && j >= nul.length) { const v = vers(extra); [...v.een, ...v.nul].forEach(neem); } // de trede heeft geen nieuwe woorden meer
    nul.slice(j).forEach(neem);
    inSpel.forEach(neem);
    pool.filter((nr) => open(nr) && vandaag(nr)).forEach(neem); // liever een woord van vandaag dan geen spel
    return rij;
  }
  // gekende woorden oefenen: eerst wat aan de beurt is, dan de rest door elkaar
  function kiesGekend(pool, st = App.woordStand(), aantal = 5) {
    const gekend = App.schud(pool.filter((nr) => App.punten(nr, st) === 2));
    const due = (nr) => (st.kaarten.get(nr) || { due: Infinity }).due;
    return gekend.sort((a, b) => (due(a) <= st.vandaag ? 0 : 1) - (due(b) <= st.vandaag ? 0 : 1)).slice(0, aantal);
  }
  // de woordcheck: hoogstens n open woorden, verspreid over de thema's
  function kiesCheck(pool, st = App.woordStand(), n = 20) {
    const groepen = new Map();
    for (const nr of App.schud(pool.filter((x) => App.punten(x, st) < 2))) {
      if (!groepen.has(WL[nr][3])) groepen.set(WL[nr][3], []);
      groepen.get(WL[nr][3]).push(nr);
    }
    const lijsten = App.schud([...groepen.values()]), rij = [];
    for (let k = 0; rij.length < n && lijsten.some((l) => k < l.length); k++) for (const l of lijsten) if (k < l.length && rij.length < n) rij.push(l[k]);
    return rij;
  }
  // welke soort vraag: geen punt = A, één punt = B (zonder geluid C), gekend = C
  const soort = (nr, st = App.woordStand()) => { const p = App.punten(nr, st); return p === 0 ? 'A' : p === 1 && !zitting.stil ? 'B' : 'C'; };

  // ---------- plaatjes ----------
  // Een plaatje is één emoji, een paar ('📅🎉' het weekend), of een eigen tekening ('[[keuken]]', App.el).
  // stukken: de losse delen, zo gelijk gemaakt dat wat op elkaar lijkt hetzelfde deel is: zonder huidskleur, een beroep als man of
  // vrouw (👨‍⚕️ 👩‍⚕️) als één, en emoji die bijna hetzelfde zijn (📆 🗓️ 📅, 🍏 🍎). Twee plaatjes met een gelijk deel lijken op elkaar.
  const LIJKT = { '🍏': '🍎', '🌞': '☀', '🏡': '🏠', '🗓': '📅', '📆': '📅' };
  // een plaatje dat niets zegt (een cijfer, een pijl, een teken): dan kiest de leerling uit de betekenis
  const VAAG = /[0-9#*]\uFE0F?\u20E3|[\u25B6\u23E9\u23EA\u23ED\u23F1\u23F0\u231B\u23F3\u2753\u2757\u27A1\u2B05\u2B06\u2B07\u2705\u274C\u2795\u2796]|\uD83D[\uDD39\uDD38\uDD37\uDD36\uDD22\uDD24\uDD1A\uDD1C\uDD04\uDD01\uDD3A\uDD3B\uDD35\uDD34]|\uD83C\uDD95/;
  const zegtIets = (b) => !!b && !VAAG.test(b);
  const SEG = window.Intl && Intl.Segmenter ? new Intl.Segmenter() : null;
  const TEKENING = /\[\[[a-z-]+\]\]/g;
  function delen(beeld) { // '📅🎉' -> ['📅', '🎉'];  '[[tafel]]🪑' -> ['[[tafel]]', '🪑']
    const s = String(beeld || ''), rest = s.replace(TEKENING, '');
    return [...(s.match(TEKENING) || []), ...(SEG ? [...SEG.segment(rest)].map((x) => x.segment) : Array.from(rest))].filter((x) => x.replace(/[\u200D\uFE0F]/g, '').trim());
  }
  const stukken = (beeld) => delen(beeld).map((d) => {
    const x = d.replace(/[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, '').replace(/^[\u{1F468}\u{1F469}\u{1F9D1}]\u200D/u, '\u{1F9D1}\u200D');
    return LIJKT[x] || x;
  });
  // hoe groot: een plaatje van twee of meer delen krijgt een klasse, zodat het in zijn vak past (shared/app.css: .paar, .veel)
  const beeldMaat = (beeld) => { const n = delen(beeld).length; return n >= 3 ? ' veel' : n === 2 ? ' paar' : ''; };

  // ---------- de vraag ----------
  // 3 foute antwoorden: eerst dezelfde soort woord, dan een trede zo dichtbij als kan, dan hetzelfde thema. Nooit hetzelfde plaatje of dezelfde betekenis als het goede
  // antwoord (anders zijn er twee goed), en geen plaatje dat erop lijkt: geen gelijk deel (📆 naast 📅🎉). Bij een vraag met
  // plaatjes lijken ook de foute niet op elkaar.
  // groeten: bij "hallo" past ook "als u iemand ziet, tot 12 uur". Een groet staat dus nooit als fout antwoord bij een andere groet.
  // Zo ook andere woorden die bijna hetzelfde betekenen: "die man of die jongen" (hem) is ook waar bij hij.
  // Welke woorden dat zijn staat in woorden/gelijk.txt (een woord mag in meer groepen staan); W.gelijk = per groep de nummers.
  const GROEP = new Map();
  (W.gelijk || []).forEach((g, i) => g.forEach((nr) => GROEP.set(nr, [...(GROEP.get(nr) || []), i])));
  const zelfdeGroep = (a, b) => (GROEP.get(a) || []).some((i) => (GROEP.get(b) || []).includes(i));
  // De soort: een werkwoord, een woord met de of het, een zin uit het examen, of een ander woord (veilig, tijdens). Staat er een werkwoord
  // tussen drie woorden met de of het, dan is het goede antwoord te zien zonder dat u het woord kent.
  const soortWoord = (r) => (/^werkwoord/.test(r[3]) || /^to [a-z]/.test(r[2]) ? 'werkwoord' : /^[A-Z].*([.?!,]$|\.\.\.)/.test(r[1]) ? 'zin' : /^(de|het|een) \S/i.test(r[1]) ? 'naam' : 'ander');
  const SOORT = WL.map(soortWoord);
  // Hoe goed past n als fout antwoord bij nr (laag = goed)? Bij een werkwoord telt het thema niet (bijna alle werkwoorden hebben hetzelfde), en
  // trede 3 en hoger is één grote groep: ook de werkwoorden die niet op de ladder staan, want op de ladder staan er daar maar een paar.
  const hoog = (n) => SOORT[n] === 'werkwoord' && WL[n][0] >= 3;
  const magFout = (nr, n) => App.opLadder(WL[n]) || (hoog(nr) && hoog(n));
  function afstand(nr, n) {
    const a = WL[nr], b = WL[n], ww = SOORT[nr] === 'werkwoord', t = (r) => (ww ? Math.min(r[0], 3) : r[0]);
    return (SOORT[n] === SOORT[nr] ? 0 : 100) + 2 * Math.abs(t(a) - t(b)) + (ww || a[3] === b[3] ? 0 : 1);
  }
  // plaat: het plaatje dat op het scherm staat, als dat niet het plaatje van het woord zelf is (woorden/kort.txt)
  function fouten(nr, waarde, metBeeld, mag, plaat) {
    const r = WL[nr], uit = [], gezien = new Set([String(waarde(nr))]);
    const goedBeeld = new Set(stukken(r[4])), opScherm = new Set(goedBeeld), platen = new Set(plaat ? stukken(plaat(nr)) : []);
    const kand = App.schud(WL.map((_, n) => n).filter((n) => n !== nr && WL[n][1] !== r[1] && magFout(nr, n))).sort((a, b) => afstand(nr, a) - afstand(nr, b));
    for (const n of kand) {
      if (uit.length === 3) break;
      if ((metBeeld && !zegtIets(WL[n][4])) || (mag && !mag(n)) || zelfdeGroep(nr, n)) continue;
      const w = waarde(n), b = stukken(WL[n][4]);
      if (!w || gezien.has(String(w)) || WL[n][2] === r[2] || b.some((x) => goedBeeld.has(x)) || (metBeeld && b.some((x) => opScherm.has(x)))) continue;
      const p = plaat ? stukken(plaat(n)) : [];
      if (p.some((x) => platen.has(x))) continue;
      gezien.add(String(w)); uit.push(n); p.forEach((x) => platen.add(x));
      if (metBeeld) b.forEach((x) => opScherm.add(x));
    }
    return uit;
  }
  // het woord zonder lidwoord, per vorm: 'de koffie / de thee' -> ['koffie', 'thee']
  const vormen = (nl) => String(nl).split(/\s+\/\s+|,\s+/).map((v) => v.replace(/[.?!]/g, '').trim().replace(/^(de|het|een) /i, '')).filter(Boolean);
  // de voorbeeldzin met een gat waar het woord staat: { voor, woord, na, vorm }, of null als het woord er niet letterlijk in staat
  // "De les gaat vandaag niet door": door heeft hier een andere betekenis (through, door de deur) dan die onder de zin staat. Dan C.
  const ANDERS = new Set(['door']);
  function zinGat(r) {
    if (!r[6] || ANDERS.has(r[1])) return null;
    for (const v of vormen(r[1])) {
      const m = new RegExp('(^|[^\\p{L}])(' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?=[^\\p{L}]|$)', 'iu').exec(r[6]);
      if (m) { const i = m.index + m[1].length; return { voor: r[6].slice(0, i), woord: m[2], na: r[6].slice(i + m[2].length), vorm: v }; }
    }
    return null;
  }
  const zeg = (t) => { if (window.Spraak && t) window.Spraak.zeg(t); };
  // In beeld brengen, niet onder de kop bovenaan of de balk met de examens onderaan (telefoon). scrollIntoView ziet die balken niet.
  // geheel = het hele vak moet passen (anders: de bovenkant onder de kop); anders alleen het element (de knop Verder).
  function inBeeld(e, geheel) {
    if (!e || !e.isConnected) return;
    if (e.closest('dialog')) { e.scrollIntoView({ block: geheel ? 'start' : 'nearest' }); return; }
    let boven = 0, onder = 0;
    for (const x of document.querySelectorAll('body > *, body > header > *')) { // de balk onderaan staat in de kop
      const pos = getComputedStyle(x).position;
      if (pos !== 'fixed' && pos !== 'sticky') continue;
      const b = x.getBoundingClientRect();
      if (!b.height || b.height > innerHeight / 3) continue;
      if (b.top <= 4) boven = Math.max(boven, b.bottom); else if (b.bottom >= innerHeight - 4) onder = Math.max(onder, innerHeight - b.top);
    }
    const r = e.getBoundingClientRect(), rand = 12, laag = innerHeight - onder - rand;
    let dy = 0;
    if (r.top < boven + rand) dy = r.top - boven - rand;
    else if (r.bottom > laag) dy = geheel ? r.top - boven - rand : Math.min(r.bottom - laag, r.top - boven - rand);
    if (Math.abs(dy) > 2) window.scrollBy({ top: dy, behavior: 'smooth' });
  }
  // de uitleg als vraag of antwoord: alleen de eerste betekenis
  // Is die langer dan vijf woorden, dan staat er iets korters in woorden/kort.txt: een paar woorden, bij trede 0 en 1 ook een plaatje. Vier lange
  // zinnen lezen voor een woord is te veel, en wie pas begint kan ze nog niet lezen. De hele uitleg staat na het antwoord op het kaartje.
  // Een woord van trede 0 of 1 dat zelf een goed plaatje heeft (meneer), staat er met dat plaatje.
  const kortVan = (n) => (W.kort && W.kort[n]) || (WL[n][0] <= 1 && zegtIets(WL[n][4]) ? [WL[n][4], ''] : null);
  const kortBeeld = (n) => (kortVan(n) || [''])[0];
  const kortTekst = (n) => (kortVan(n) ? kortVan(n)[1] : String(WL[n][7] || '').split(/\.?\s+Ook:\s+/)[0]);
  // de uitleg van een van de twee noemt het andere woord ("geld geven" bij geven, "jij en Anna" bij en): die staan nooit samen in een vraag
  const losse = (t) => new Set(String(t).toLowerCase().split(/[^\p{L}]+/u).filter(Boolean));
  const noemt = (tekst, nl) => { const t = losse(tekst); return vormen(nl).some((v) => t.has(v.toLowerCase())); };
  const kortUitleg = (n) => [kortBeeld(n), kortTekst(n)].filter(Boolean).join(' ');
  const luister = (t, label) => el('button', { type: 'button', class: 'rond', title: 'luister', 'aria-label': label || 'luister', onclick: () => zeg(t) }, teken('luid'));

  // het goede antwoord: plaatje, woord met geluid, betekenis, en de voorbeeldzin met geluid
  function antwoordKaart(nr) {
    const r = WL[nr];
    return el('div', { class: 'spel-antwoord' },
      el('div', { class: 'kaart-antwoord' },
        r[4] ? el('div', { class: 'beeld' + beeldMaat(r[4]), 'aria-hidden': 'true' }, r[4]) : null,
        el('div', {}, el('b', {}, r[1], ' ', luister(r[1])), r[7] ? el('div', { class: 'klein', lang: 'nl' }, r[7]) : null,
          App.hulpAan() || !r[7] ? el('div', { class: 'zacht', style: 'font-style:italic', hulp: r[2] }) : null /* geen hulp gekozen en er is uitleg in het Nederlands: dan geen Engels */)),
      r[6] ? el('p', { class: 'kaart-zin' }, el('span', {}, r[6]), ' ', luister(r[6], 'luister naar de zin')) : null);
  }

  // de betekenis zonder wat er tussen haakjes staat: daar staat soms het Nederlandse woord ("pas om drie uur"), en dat verraadt het antwoord.
  // Ook bij het kiezen van de foute antwoorden: "I like ... (a)" en "I like ... (b)" zijn op het scherm hetzelfde.
  const HAAKJES = /\s*\([^)]*\)/g;
  const zonderHaakjes = (n) => WL[n][2].replace(HAAKJES, '').trim() || WL[n][2];
  // Bij C en D is de betekenis de vraag. Wat tussen haakjes staat helpt daar (netto: "net (after tax)"), behalve als het woord er zelf in staat:
  // "too (te duur = too expensive)" bij te, "to fill in (ik vul in)" bij invullen, "allowance (huurtoeslag)" bij de toeslag.
  const verraadt = (n, tekst) => [...losse(tekst)].some((t) => (W.vormen[t] || []).some((i) => [].concat(i)[0] === n) || vormen(WL[n][1]).some((v) => v.length > 2 && t.endsWith(v.toLowerCase())));
  function vraagBetekenis(n) {
    const e = el('span', { class: 'spel-betekenis', hulp: WL[n][2] }), kaal = e.textContent.replace(HAAKJES, (h) => (verraadt(n, h) ? '' : h)).replace(/[\s/;,]+$/, '').trim();
    if (kaal) e.textContent = kaal;
    return e;
  }
  const kortDelen = (n) => [kortBeeld(n) ? el('span', { class: 'kort-beeld' }, kortBeeld(n)) : null, kortTekst(n) ? el('span', { class: 'kort-tekst', lang: 'nl' }, kortTekst(n)) : null].filter(Boolean);
  // de betekenis als vraag, los van het spel (Herhalen: typ het woord): zonder hulp in makkelijk Nederlands, anders in de taal van de hulp
  const uitlegRegel = (n) => el('p', { class: 'spel-hint' }, !App.hulpAan() && kortUitleg(n) ? kortDelen(n) : vraagBetekenis(n));
  // Eén vraag. o = { soort, snel (de woordcheck: na een tik meteen door), antwoord(nr, goed) -> punten, klaar(uitkomst),
  //   fout: [nl, en] (de zin na een fout antwoord; anders "Dit woord komt zo terug"), kort: na goed alleen "Goed!" (Herhalen) }
  // uitkomst = { nr, goed, voor, na, weetNiet }
  function vraag(nr, o) {
    const r = WL[nr], gat = o.soort === 'D' ? zinGat(r) : null, s = o.soort === 'D' && !gat ? 'C' : o.soort, rijtje = (n) => /,|\.\.\./.test(WL[n][1]) || WL[n][1].length > 24, hulpUit = !document.body.classList.contains('en'),
      metBeeld = (s === 'A' || s === 'B') && (zegtIets(r[4]) || (hulpUit && rijtje(nr) && !!r[4]));
    // geen goed plaatje en geen hulptaal: een Engels antwoord helpt niet. Luisteren gaat dan om het woord zelf: welk woord hoort u?
    // Nooit een regel met een heel rijtje (maandag, dinsdag, ...) als antwoord.
    // Zonder hulp en zonder plaatje: kies de uitleg in makkelijk Nederlands (woorden/uitleg.txt), niet een Engels woord.
    // Bij D staat de uitleg onder de zin: in "Het boek is ..." past ook mooi of goed, en dan is een goed antwoord fout.
    const metUitleg = hulpUit && !metBeeld && s !== 'B' && !!kortUitleg(nr);
    const hoorWoord = s === 'B' && !metBeeld && hulpUit;
    const kort = (n) => (rijtje(n) ? WL[n][1].replace(/\s*\.\.\.\s*/g, ', ').split(/\s+\/\s+|,\s+/).slice(0, 2).join(', ') : WL[n][1]); // van een heel rijtje alleen het begin: dertig, veertig
    const waarde = hoorWoord ? kort : s === 'D' ? (n) => (n === nr ? gat.vorm : vormen(WL[n][1])[0]) : s === 'C' ? (n) => WL[n][1] : metBeeld ? (n) => WL[n][4] : metUitleg && s === 'A' ? kortUitleg : zonderHaakjes;
    const heel = (n) => s !== 'D' || !WL[n][1].includes('...'); // "januari ... december" is geen woord voor in een zin
    const opties = App.schud([nr, ...fouten(nr, waarde, metBeeld, hoorWoord ? (n) => !rijtje(n) : metUitleg ? (n) => heel(n) && !!kortUitleg(n) && kortUitleg(n) !== kortUitleg(nr) && !noemt(kortTekst(n), r[1]) && !noemt(kortTekst(nr), WL[n][1]) : heel, metUitleg ? kortBeeld : null)]);
    const platen = metUitleg && s === 'A' && opties.every(kortBeeld); // alle vier een plaatje: dan naast elkaar, zoals bij de andere plaatjes
    // een lang woord past niet in een halve breedte (praktijkondersteuner): dan staan de antwoorden onder elkaar, zonder afbreken
    const lang = (metUitleg && s === 'A' && !platen) || (s === 'C' || s === 'D' || hoorWoord) && opties.some((n) => String(waarde(n)).split(/\s+/).some((x) => x.length > 12));
    zitting.gevraagd.set(nr, zitting.teller++);
    const doos = el('div', { class: 'spel-vraag' });
    let uitkomst = null;
    const melding = el('div', { class: 'spel-melding', 'aria-live': 'polite' });
    const verder = el('button', { type: 'button', class: 'knop', hidden: true, en: 'next', onclick: () => { if (uitkomst) o.klaar(uitkomst); } }, 'Verder'); // twee keer "klaar" voor één woord maakte het venster leeg
    const betekenis = (n) => { const e = el('span', { hulp: WL[n][2] }), kaal = e.textContent.replace(HAAKJES, '').trim(); if (kaal) e.textContent = kaal; return e; };
    const knoppen = opties.map((n) => el('button', { type: 'button', class: 'optie' + (metBeeld ? ' beeld' + beeldMaat(WL[n][4]) : platen ? ' beeld plaat' + beeldMaat(kortBeeld(n)) : ''), onclick: () => kies(n) },
      s === 'C' || s === 'D' || hoorWoord ? el('span', {}, waarde(n)) : metBeeld ? WL[n][4] : metUitleg ? kortDelen(n) : betekenis(n)));
    const weetNiet = el('button', { type: 'button', class: 'knop licht weet-niet', en: 'I do not know', onclick: () => kies(null) }, 'Ik weet het niet');
    function kies(n) {
      if (uitkomst) return;
      const goed = n === nr, voor = App.punten(nr);
      knoppen.forEach((b, i) => { b.disabled = true; if (opties[i] === nr) b.classList.add('goed'); });
      if (n != null && !goed) knoppen[opties.indexOf(n)].classList.add('fout');
      weetNiet.remove();
      doos.querySelectorAll('.geen-geluid').forEach((b) => b.remove());
      const na = (o.antwoord || App.woordAntwoord)(nr, goed);
      uitkomst = { nr, goed, voor, na, weetNiet: n == null };
      if (o.snel) { if (goed) App.goed(); setTimeout(() => o.klaar(uitkomst), goed ? 450 : 900); return; }
      if (goed && o.kort) melding.append(el('p', { class: 'uitslag goed', en: 'right' }, '✔ Goed!'));
      else if (goed) {
        melding.append(el('p', { class: 'uitslag goed', en: na === 2 && voor < 2 ? 'Right! You know this word now.' : na === 1 ? 'Right! One more right answer and you know this word.' : 'right' },
          na === 2 && voor < 2 ? '✔ Goed! Dit woord kent u nu.' : na === 1 ? '✔ Goed! Nog één keer goed, dan kent u dit woord.' : '✔ Goed!'));
      } else {
        zeg(r[1]);
        const [nl, en] = o.fout || (voor === 2 ? ['Dit woord komt terug bij Herhalen.', 'This word comes back in Herhalen.'] : ['Dit woord komt zo terug.', 'This word comes back soon.']);
        melding.append(antwoordKaart(nr), el('p', { class: 'zacht', en }, nl));
      }
      verder.hidden = false;
      if (goed) App.goed(verder); else verder.focus({ preventScroll: true });
      requestAnimationFrame(() => { inBeeld(verder); const rol = doos.closest('dialog.spelvenster > div'); if (rol) rol.scrollTop = rol.scrollHeight; }); // op een telefoon: Verder boven de balk met de examens; in het venster: de laatste regel boven Verder
    }
    // wat de leerling ziet, per soort
    const vraagTekst = metBeeld || platen ? ['Welk plaatje is goed?', 'Which picture is right?'] : ['Wat betekent dit?', 'What does it mean?'];
    if (s === 'A') {
      doos.append(el('div', { class: 'spel-woord' }, el('span', {}, r[1]), luister(r[1])), el('p', { class: 'zacht', en: vraagTekst[1] }, vraagTekst[0]));
      setTimeout(() => zeg(r[1]), 150); // u hoort het woord ook, net als bij B (C en D niet: daar zou het geluid het antwoord geven)
    }
    if (s === 'B') {
      doos.append(el('div', { class: 'spel-woord' }, el('button', { type: 'button', class: 'rond groot-geluid', title: 'luister', 'aria-label': 'luister naar het woord', onclick: () => zeg(r[1]) }, teken('luid'))),
        metBeeld ? el('p', { class: 'zacht', en: 'Listen. Which picture is right?' }, 'Luister. Welk plaatje is goed?') : hoorWoord ? el('p', { class: 'zacht', en: 'Listen. Which word do you hear?' }, 'Luister. Welk woord hoort u?') : el('p', { class: 'zacht', en: 'Listen. What does it mean?' }, 'Luister. Wat betekent dit?'),
        el('button', { type: 'button', class: 'knop licht klein geen-geluid', en: 'no sound: show the word in another way', onclick: () => { zitting.stil = true; zitting.gevraagd.delete(nr); zitting.teller--; doos.replaceWith(vraag(nr, Object.assign({}, o, { soort: 'C' }))); } }, 'Geen geluid'));
      setTimeout(() => zeg(r[1]), 150);
    }
    if (s === 'D') {
      // staat de uitleg al in de zin ("De burgemeester is de baas van de gemeente"), dan niet nog een keer
      const staatErAl = metUitleg && !kortBeeld(nr) && [...losse(kortTekst(nr))].every((w) => losse(gat.voor + ' ' + gat.na).has(w));
      doos.append(el('p', { class: 'spel-zin' }, gat.voor, el('span', { class: 'gat-leeg', 'aria-label': 'gat' }, '\u2003\u2003\u2003'), gat.na));
      if (!staatErAl) doos.append(uitlegRegel(nr));
      doos.append(el('p', { class: 'zacht', en: 'Which word goes in the gap?' }, 'Welk woord past in het gat?'));
    }
    if (s === 'C') {
      doos.append(el('div', { class: 'spel-woord' }, r[4] && !(metUitleg && kortBeeld(nr)) ? el('span', { class: 'spel-beeld' + beeldMaat(r[4]), 'aria-hidden': 'true' }, r[4]) : null, metUitleg ? kortDelen(nr).map((x) => { x.className = x.className === 'kort-beeld' ? 'spel-beeld' + beeldMaat(kortBeeld(nr)) : 'spel-betekenis nl'; return x; }) : vraagBetekenis(nr)),
        el('p', { class: 'zacht', en: 'Which word is it?' }, 'Welk woord is het?'));
    }
    doos.append(el('div', { class: 'opties' + (metBeeld || platen ? ' beelden' : '') + (lang ? ' lang' : '') }, knoppen), weetNiet, melding, el('div', { class: 'knoppen' }, verder));
    return doos;
  }

  // ---------- een spel ----------
  // o = { rij: [nr], soort(nr), kop() (wat boven de vraag staat, bijvoorbeeld de balk van de trede), snel, antwoord, eind(uitslag) }
  function spel(doel, o) {
    const uitslag = [];
    const stippen = () => el('div', { class: 'spel-stippen', 'aria-hidden': 'true' },
      o.rij.map((_, i) => el('i', { class: i < uitslag.length ? (uitslag[i].goed ? 'goed' : 'fout') : i === uitslag.length ? 'nu' : '' })));
    const st = App.woordStand();
    const soorten = o.rij.map((nr) => (typeof o.soort === 'function' ? o.soort(nr, st) : o.soort || soort(nr, st)));
    function volgende() {
      if (uitslag.length >= o.rij.length) { o.eind(uitslag); return; }
      const i = uitslag.length;
      doel.textContent = '';
      doel.append(...[o.kop ? o.kop() : null, stippen(),
        vraag(o.rij[i], { soort: soorten[i] === 'B' && zitting.stil ? 'C' : soorten[i], snel: o.snel, antwoord: o.antwoord, klaar: (u) => { uitslag.push(u); volgende(); } })].filter(Boolean));
      inBeeld(doel, true); // de hele vraag in beeld: past hij niet, dan de bovenkant onder de kop
    }
    volgende();
  }

  // ---------- de punten laten zien ----------
  const NIVEAU_EN = { nieuw: 'new', bezig: 'learning', gekend: 'known', sterk: 'strong' };
  // twee stipjes: leeg, één vol, twee vol; een ster erbij bij sterk. Wat ze betekenen staat in het label (schermlezer) en in de
  // titel (muis), in de taal van de hulp als die aan staat: geen tekst erbij op het scherm.
  const STIP_UITLEG = ['Twee keer goed = gekend.', 'Two right answers = known.'];
  function stipjes(nr, st = App.woordStand()) {
    const p = App.punten(nr, st), n = App.niveau(nr, st);
    const nl = `${p} van 2 keer goed` + (n === 'sterk' ? ', sterk' : '') + '. ' + STIP_UITLEG[0];
    return el('span', { class: 'stipjes', role: 'img', 'aria-label': nl, title: App.hulpAan() ? `${nl} (\u2068${App.hulp(STIP_UITLEG[1])}\u2069)` : nl },
      el('i', { class: p >= 1 ? 'vol' : '' }), el('i', { class: p >= 2 ? 'vol' : '' }), n === 'sterk' ? teken('ster') : null);
  }
  // een woord als chip: kleur naar het niveau, de punten erachter. Een klik op het woord: de pop-up (plaatje, geluid, vertaling).
  // mis: in deze ronde fout: dan niet groen
  function chip(nr, st = App.woordStand(), mis = false) {
    const r = WL[nr], n = App.niveau(nr, st), p = App.punten(nr, st);
    return el('span', { class: 'wchip ' + (mis ? 'mis' : n + (p === 1 ? ' half' : '')), title: NIVEAU_EN[n] }, r[4] ? el('span', { 'aria-hidden': 'true' }, r[4] + ' ') : null, App.woorden(r[1]), ' ', stipjes(nr, st));
  }
  const chips = (nrs, st = App.woordStand(), mis = []) => el('div', { class: 'wchips' }, nrs.map((nr) => chip(nr, st, mis.includes(nr))));
  // uitleg bij de chips: wat de kleuren en stipjes betekenen
  const legenda = () => el('p', { class: 'klein zacht legenda' },
    el('span', { class: 'wchip' }, 'nieuw ', el('span', { class: 'stipjes' }, el('i'), el('i'))), ' ',
    el('span', { class: 'wchip bezig half' }, 'half ', el('span', { class: 'stipjes' }, el('i', { class: 'vol' }), el('i'))), ' ',
    el('span', { class: 'wchip gekend' }, 'gekend ', el('span', { class: 'stipjes' }, el('i', { class: 'vol' }), el('i', { class: 'vol' }))), ' ',
    el('span', { class: 'wchip sterk' }, 'sterk ', el('span', { class: 'stipjes' }, el('i', { class: 'vol' }), el('i', { class: 'vol' }), teken('ster'))),
    el('span', { en: 'Two right answers in a row = known. Still right 4 days later = strong. Click a word: picture, sound and translation.' },
      ' Twee keer goed = gekend. Na 4 dagen nog goed = sterk. Tik op een woord: plaatje, geluid en vertaling.'));

  // een balk met twee kleuren: gekend (vol) en half (één punt). Van procent "van" naar "naar" (de balk loopt mee).
  function balk(x, van) {
    const i = el('i', { style: `width:${van == null ? x.procent : van}%` });
    const b = el('div', { class: 'balk twee' }, el('b', { style: `width:${x.totaal ? (100 * x.bekend / x.totaal) : 0}%` }), i);
    if (van != null) requestAnimationFrame(() => requestAnimationFrame(() => { i.style.width = x.procent + '%'; }));
    return b;
  }

  // ---------- het spel in een venster (stap 1 van een les, Mijn woorden) ----------
  // nrs: de woorden; titel: boven het spel. Speelt vijf vragen per keer; daarna de chips en Nog 5 / Klaar.
  // langs (mag weg) = { gedaan: Set van nummers, op(nummers) }: elk woord komt langs tot het een keer goed is, vijf per ronde (Leer de woorden, na een
  // oefenexamen). op krijgt na elke ronde de woorden die goed waren. Alles een keer goed: klaar, ook als een woord nog niet gekend is (twee keer goed).
  function venster(nrs, titel, en, langs) {
    const d = el('dialog', { class: 'vraagvenster spelvenster', 'aria-label': titel });
    const doel = el('div');
    const sluit = () => { d.close(); d.remove(); document.dispatchEvent(new CustomEvent('woordspel')); };
    const kop = () => el('div', { class: 'spel-kop' }, el('b', { en }, titel), el('button', { type: 'button', class: 'knop tekst klein', en: 'stop this game', onclick: sluit }, 'Stop'));
    // Eén ronde: de woorden die nog niet gekend zijn (hoogstens 5); kent u ze allemaal, dan gekende woorden om te oefenen.
    // De streepjes boven de vraag, "Nog 3 woorden te gaan" en de knop "Nog 3 woorden" tellen zo allemaal dezelfde woorden.
    const rondeRij = (st = App.woordStand()) => { if (langs) { const nog = nrs.filter((nr) => !langs.gedaan.has(nr)), vers = nog.filter((nr) => !zitting.gevraagd.has(nr)); return { rij: [...vers, ...nog.filter((nr) => zitting.gevraagd.has(nr))].slice(0, 5) }; } const rij = kies(nrs, st); return rij.length ? { rij } : { rij: kiesGekend(nrs, st), soort: 'C' }; };
    function ronde() {
      const r = rondeRij();
      if (!r.rij.length) return klaar([]);
      spel(doel, { rij: r.rij, soort: r.soort, kop, eind: klaar });
    }
    function klaar(uitslag) {
      if (langs) { const g = uitslag.filter((u) => u.goed).map((u) => u.nr); g.forEach((nr) => langs.gedaan.add(nr)); langs.op(g); }
      const st = App.woordStand(), open = nrs.filter((nr) => (langs ? !langs.gedaan.has(nr) : App.punten(nr, st) < 2)).length, n = open ? rondeRij(st).rij.length : 0;
      const mis = uitslag.filter((u) => !u.goed).length;
      doel.textContent = '';
      doel.append(kop(),
        uitslag.length ? chips(uitslag.map((u) => u.nr), st, uitslag.filter((u) => !u.goed).map((u) => u.nr)) : '',
        langs && !open ? el('p', { class: 'midden uitslag goed', en: 'You had every word right once. They stay in My words.' }, '✔ U had elk woord een keer goed. Ze staan in Mijn woorden.')
          : el('p', { class: 'spel-slot', en: open ? 'words to go' : mis ? 'The words you got wrong come back in Herhalen.' : 'You know all these words.' }, open ? `Nog ${open} ${open === 1 ? 'woord' : 'woorden'} te gaan.`
            : mis ? `${uitslag.length - mis} van de ${uitslag.length} goed. ${mis === 1 ? 'Eén woord komt' : `${mis} woorden komen`} terug bij Herhalen.` : 'U kent al deze woorden.'),
        el('div', { class: 'knoppen', style: 'justify-content:center' },
          n ? el('button', { type: 'button', class: 'knop', en: 'more words', onclick: ronde }, `Nog ${n} ${n === 1 ? 'woord' : 'woorden'}`) : null,
          el('button', { type: 'button', class: open ? 'knop rand' : 'knop', en: 'done', onclick: sluit }, 'Klaar')));
    }
    d.append(doel);
    d.addEventListener('cancel', (e) => { e.preventDefault(); sluit(); });
    document.body.append(d);
    d.showModal();
    ronde();
  }

  // ---------- stap 1 van een les ----------
  // bij de kaart van een woord: de stipjes (alleen een woord uit de woordenlijst). Na het spel tekenen ze zichzelf opnieuw.
  function stipjesVan(nl, st) {
    const nr = App.lemmaNr(nl);
    return nr < 0 ? null : el('span', { class: 'stip-houder', 'data-nr': String(nr) }, stipjes(nr, st));
  }
  // onder de woorden: hoeveel u er al kent, en het spel voor de woorden die u nog niet kent (5 per keer, in een venster)
  function lesSpel(woorden, titel) {
    const nrs = [...new Set(woorden.map((w) => App.lemmaNr(w.nl || w)).filter((nr) => nr >= 0))];
    const vak = el('div', { class: 'les-spel' });
    vak.tekenOpnieuw = () => {
      const st = App.woordStand(), gekend = nrs.filter((nr) => App.punten(nr, st) === 2).length;
      vak.textContent = '';
      if (!nrs.length) return;
      vak.append(
        el('span', { class: 'klein zacht', en: 'words of this lesson you know (two right answers = known)' }, `U kent ${gekend} van ${nrs.length} woorden.`),
        gekend < nrs.length ? el('button', { type: 'button', class: 'knop licht klein', en: 'practise these words: 5 at a time', onclick: () => venster(nrs, titel || 'De woorden van deze les', 'the words of this lesson') }, 'Oefen deze woorden')
          : el('span', { class: 'les-spel-af', 'aria-label': 'alles gekend' }, teken('vink')));
    };
    vak.tekenOpnieuw();
    return vak;
  }
  document.addEventListener('woordspel', () => {
    const st = App.woordStand();
    document.querySelectorAll('.stip-houder').forEach((h) => h.replaceChildren(stipjes(Number(h.dataset.nr), st)));
    document.querySelectorAll('.les-spel').forEach((v) => v.tekenOpnieuw && v.tekenOpnieuw());
  });

  return { inBeeld, kies, kiesGekend, kiesCheck, soort, spel, vraag, chip, chips, stipjes, stipjesVan, lesSpel, legenda, balk, venster, antwoordKaart, uitlegRegel, zitting, vormen, zinGat, stukken, beeldMaat };
})();
