// Snel herhalen (<examen>/snel.html en grammatica/snel.html): vóór een oefenexamen nog één keer het belangrijkste, in een paar minuten.
// Niet alles: ongeveer tien punten per examen (KNM: twee per thema). Bij elk punt één korte vraag, en daarna de regel om te onthouden.
// Onder de knop Begin staan dezelfde punten om te lezen. De inhoud: snel.json in de map van het examen, gemaakt door tools/bouw.py.
// Dezelfde vragen maakt Grammatica bij elke regel (grammatica/regel.html): Snel.ronde.
// Nodig vóór dit bestand: woorden.js, srs.js, audio.js, app.js, lezen/lezen.js; bij Luisteren luisteren.js, bij Spreken spreken.js, bij Grammatica schrijven.js.
window.Snel = (() => {
  const { el, teken } = App;
  const NAAM = { lezen: 'Lezen', luisteren: 'Luisteren', schrijven: 'Schrijven', spreken: 'Spreken', knm: 'KNM', grammatica: 'Grammatica' };
  const SEC = { lezen: 14, luisteren: 15, schrijven: 11, spreken: 20, knm: 12, grammatica: 11 }; // ongeveer hoeveel tellen een vraag duurt
  const leesP = (map) => { const P = App.lees(map, {}); P.trainers = P.trainers || {}; return P; };

  // ---------- één vraag ----------
  // v = vraag uit snel.json of regels.json. klaar(ok) na het antwoord. extra = het vak voor de regel om te onthouden (Spreken laat hem eerder zien).
  const gatZin = (zin, vol) => { // "Ik heb {geen} auto.": met een leeg gat, of (vol) met het goede woord
    const [voor, woord, na] = zin.split(/[{}]/);
    return el('p', { class: 'voorbeeld zin' }, voor, el('span', { class: 'gatwoord' + (vol ? '' : ' leeg') }, vol ? woord : '\u2003\u2003'), na);
  };
  const heleZin = (v) => { // de goede zin, om te horen na het antwoord; '' als het goede antwoord geen zin is
    const z = (v.zin || v.maak || (v.o || [''])[0]).replace(/[{}]/g, '');
    return /^['A-ZÀ-Ý].*[.?!]$/.test(z) ? z : '';
  };
  const SOORT = {
    kies(vak, v, klaar) {
      if (Array.isArray(v.tekst)) Lezen.tekst(vak.appendChild(el('div')), { tekst: v.tekst });
      const blok = vak.appendChild(el('div')), r = Lezen.vraag(blok, v, { op: (nr) => { r.teken(nr, true); klaar(nr === 0); } });
    },
    gat(vak, v, klaar) {
      let zin = vak.appendChild(gatZin(v.zin));
      const blok = vak.appendChild(el('div')), goed = v.zin.split(/[{}]/)[1];
      const r = Lezen.vraag(blok, { v: 'Wat past in de zin?', o: [goed, ...v.niet] }, { op: (nr) => {
        const vol = gatZin(v.zin, true);
        zin.replaceWith(vol); zin = vol;
        r.teken(nr, true); klaar(nr === 0);
      } });
    },
    maak(vak, v, klaar) { Schrijven.tegels(vak, v.maak, (eersteKeer) => klaar(eersteKeer, true), null, false, v.ook); },
    hoor(vak, v, klaar) {
      vak.append(Luister.speler(v.regels));
      const blok = vak.appendChild(el('div')), r = Lezen.vraag(blok, v, { op: (nr) => { r.teken(nr, true); vak.append(Luister.transcript(v.regels).vak); klaar(nr === 0); } });
      Luister.speel(v.regels);
    },
    // Spreken: u zegt het antwoord hardop, ziet dan een goed antwoord, en zegt zelf of het lukte. Geen opname: dat doet u in de les.
    zeg(vak, v, klaar, onthoud) {
      const oordeel = (vraag, en) => el('div', { class: 'midden' }, el('p', { class: 'zacht', en }, vraag),
        el('div', { class: 'knoppen', style: 'justify-content:center' },
          el('button', { type: 'button', class: 'knop licht', en: 'not yet', onclick: () => klaar(false, true, true) }, '✘ Nog niet'),
          el('button', { type: 'button', class: 'knop', en: 'yes', onclick: () => klaar(true, true, true) }, '✔ Ja')));
      if (!v.vraag) { // een zin om na te zeggen
        vak.append(el('div', { class: 'kaart midden' },
          el('p', { class: 'zacht', en: 'Say the sentence aloud. Then listen: does it sound like you said it?' }, 'Zeg het hardop. Luister dan: klinkt het zo?'),
          v.beeld ? el('div', { class: 'klemtoon' }, v.beeld) : null,
          el('p', { class: 'spreekvraag' }, v.tekst),
          v.en ? App.vertaling(v.en) : null,
          el('div', { class: 'knoppen', style: 'justify-content:center' }, el('button', { type: 'button', class: 'knop licht', en: 'listen', onclick: () => Spreken.speel(v.tekst) }, teken('luid'), 'Luister'))),
        onthoud(), oordeel('Kon u het goed zeggen?', 'Could you say it well?'));
        return;
      }
      const toon = el('button', { type: 'button', class: 'knop', en: 'show a good answer', onclick: () => {
        toon.parentElement.remove();
        const uit = el('div', {},
          el('div', { class: 'model' }, v.model.map((z) => el('p', { class: 'zin' }, z)), el('button', { type: 'button', class: 'knop licht klein', en: 'listen', onclick: () => Spreken.speel(v.model) }, teken('luid'), 'Luister')),
          onthoud(), oordeel('Zei u ook zoiets?', 'Did you say something like this?'));
        vak.append(uit);
        Lezen.inBeeld(uit);
      } }, 'Toon een goed antwoord');
      vak.append(el('div', { class: 'kaart' },
        Spreken.scene(v.beelden, v.fotos),
        v.sit ? el('p', {}, v.sit) : null,
        el('p', { class: 'spreekvraag' }, v.vraag, ' ', App.luisterKnop(() => Spreken.speel(Spreken.vraagTekst(v)), 'luister naar de vraag')),
        el('p', { class: 'zacht', en: 'Say your answer aloud.' }, 'Zeg uw antwoord hardop.')),
      el('div', { class: 'knoppen' }, toon));
      Spreken.speel(Spreken.vraagTekst(v));
    },
  };

  // ---------- een ronde vragen ----------
  // o = { rij: [{ vraag, kop() (het nummer en de naam van de les, mag weg), t, t_en (de regel om te onthouden, mag weg) }], nr, goed: [true, false, ...],
  //   na(goed) (na elk antwoord: bewaren), stop() (de knop Stop), eind(goed) }
  function ronde(doel, o) {
    const goed = (o.goed || []).slice();
    const stil = () => { Spraak.stop(); if (window.Luister) Luister.stop(); };
    function toon() {
      stil();
      doel.textContent = '';
      const nr = goed.length, n = o.rij.length;
      if (nr >= n) { o.eind(goed); window.scrollTo(0, 0); return; }
      const it = o.rij[nr], v = it.vraag;
      const onthoud = () => (it.t ? el('div', { class: 'waarom' }, el('p', {}, el('b', { en: 'remember' }, 'Onthoud:'), ' ', it.t, el('span', { class: 'waarom-hulp', en: it.t_en }))) : null);
      const vak = el('div', { class: 'snelvraag' });
      doel.append(
        el('div', { class: 'snelkop' }, el('div', { class: 'balk' }, el('i', { style: `width:${Math.round(100 * nr / n)}%` })),
          el('span', { class: 'zacht klein' }, `${nr + 1} / ${n}`),
          el('button', { type: 'button', class: 'knop tekst klein', en: 'end this round', onclick: () => { stil(); o.stop(); } }, 'Stop')),
        ...[it.kop ? it.kop() : null, vak].filter(Boolean));
      let af = false;
      // eigen: de oefening zei zelf al goed of fout (de tegels, Spreken). meteen: direct door naar de volgende (Spreken)
      SOORT[v.soort || (v.zin ? 'gat' : v.maak ? 'maak' : 'kies')](vak, v, (ok, eigen, meteen) => {
        if (af) return;
        af = true;
        goed.push(ok);
        if (o.na) o.na(goed);
        App.telDag();
        if (meteen) { toon(); return; }
        const verder = el('button', { type: 'button', class: 'knop', en: 'next', onclick: toon }, 'Verder');
        const zin = o.metZin ? heleZin(v) : '';
        const waarom = v.w && (!ok || !it.t) ? el('p', {}, el('b', { en: 'why' }, 'Waarom?'), ' ', v.w, v.w_en ? el('span', { class: 'waarom-hulp', en: v.w_en }) : null) : null;
        const regel = onthoud();
        if (regel && waarom) regel.prepend(waarom);
        const uit = el('div', {},
          eigen ? null : el('p', { class: 'uitslag ' + (ok ? 'goed' : 'fout'), en: ok ? 'right' : 'Not right. The right answer is green.' }, ok ? '✔ Goed!' : '✘ Niet goed. Het goede antwoord is groen.'),
          zin && !v.zin ? el('p', { class: 'snelzin' }, el('span', { class: 'zin' }, zin), ' ', App.luisterKnop(() => Spraak.zeg(zin), 'luister naar de zin')) : null,
          regel || (waarom ? el('div', { class: 'waarom' }, waarom) : null));
        vak.append(uit);
        const rijtje = doel.appendChild(el('div', { class: 'knoppen' }, verder));
        // telefoon: Verder staat vast onder in beeld; breed scherm: de knop zelf in beeld brengen, met de uitslag erboven
        if (getComputedStyle(rijtje).position === 'sticky') Lezen.inBeeld(uit); else Lezen.inBeeld(rijtje, uit);
        if (zin) Spraak.zeg(zin);
        if (ok) App.goed(verder); else verder.focus({ preventScroll: true });
      }, onthoud);
      window.scrollTo(0, 0);
    }
    toon();
  }

  // ---------- de pagina Snel herhalen ----------
  async function start(map) {
    App.kop('Snel herhalen', 'index.html');
    const doel = document.getElementById('pagina'), K = `snel-${map}`;
    const { items } = await App.json('snel.json');
    const keer = {}; // een thema van KNM heeft twee punten: 1-gezondheid.0 en 1-gezondheid.1
    items.forEach((it) => { keer[it.id] = (keer[it.id] || 0) + 1; it.sleutel = `${it.id}.${keer[it.id] - 1}`; });
    const van = new Map(items.map((it) => [it.sleutel, it]));
    const lesHref = (it) => (map === 'knm' ? `thema.html?t=${it.id}&stap=b` : map === 'grammatica' ? `regel.html?r=${it.id}` : `les.html?les=${it.id}`);
    const naam = (it) => [map === 'knm' || map === 'grammatica' ? null : el('small', {}, it.id), el('b', it.n_en ? { en: it.n_en } : {}, it.n)]; // L07 Niet en geen: zo heet de les op het overzicht

    function speel(rij, alles, goed) { // rij = sleutels; alles = false: alleen wat fout was (dat telt niet voor de beste keer)
      const lijst = rij.map((s) => van.get(s)).filter(Boolean);
      const bewaar = (g) => { if (alles) App.schrijf(K, g && g.length < lijst.length ? { rij, goed: g } : null); };
      ronde(doel, {
        rij: lijst.map((it) => ({ vraag: it.vraag || App.schud(it.vragen)[0], t: it.t, t_en: it.t_en, kop: () => el('p', { class: 'snelles' }, naam(it)) })),
        goed, na: bewaar, stop: begin, eind: (g) => { bewaar(null); eind(lijst, g, alles); },
      });
    }

    function eind(lijst, goed, alles) {
      const n = goed.filter(Boolean).length, mis = lijst.filter((_, i) => !goed[i]);
      if (alles) { // de beste keer staat op het overzicht van het examen
        const P = leesP(map), oud = P.trainers.snel || { beste: 0, keer: 0 };
        P.trainers.snel = { beste: Math.max(oud.totaal === lijst.length ? oud.beste : 0, n), totaal: lijst.length, keer: (oud.keer || 0) + 1, datum: new Date().toISOString().slice(0, 10) };
        App.schrijf(map, P);
      }
      App.tel('trainer.klaar');
      doel.textContent = '';
      const verder = map === 'grammatica' ? el('a', { class: 'knop licht', href: 'index.html', en: 'all rules' }, 'Alle regels')
        : el('a', { class: mis.length ? 'knop licht' : 'knop', href: 'index.html#examens', en: 'to the practice exams' }, 'Naar de oefenexamens');
      doel.append(el('div', { class: 'kaart midden' }, el('div', { class: 'groot' }, `${n} / ${lijst.length}`),
        mis.length ? (n ? el('p', { en: 'You still know the rest.' }, 'De rest weet u nog goed.') : el('p', { en: 'First look at the lessons again.' }, 'Kijk eerst nog een keer naar de lessen.'))
          : el('p', { class: 'uitslag goed', en: 'You still know everything.' }, '✔ U weet alles nog!'),
        el('div', { class: 'knoppen', style: 'justify-content:center' },
          mis.length ? el('button', { type: 'button', class: 'knop', en: 'only the wrong ones again', onclick: () => speel(mis.map((it) => it.sleutel), false) }, `Nog een keer: ${mis.length} ${mis.length === 1 ? 'vraag' : 'vragen'}`) : null,
          verder, el('button', { type: 'button', class: 'knop tekst', en: 'back', onclick: begin }, 'Terug'))));
      if (mis.length) doel.append(el('h2', { en: 'look at these again' }, 'Kijk hier nog een keer naar'), kortLijst(mis));
      else App.confetti(18);
      window.scrollTo(0, 0);
    }

    // de punten om te lezen: wat u onthoudt, en eronder de les waar het in zit
    const kortLijst = (lijst) => el('div', { class: 'kortlijst' }, lijst.map((it) => el('div', { class: 'kortles' },
      el('p', { en: it.t_en }, it.t), el('a', { href: lesHref(it) }, naam(it), teken('pijl')))));

    function begin() {
      const open = App.lees(K, null), bezig = open && Array.isArray(open.rij) && Array.isArray(open.goed) && open.goed.length && open.rij.every((s) => van.has(s)) ? open : null;
      const min = Math.max(1, Math.round(items.length * SEC[map] / 60)), r = (leesP(map).trainers || {}).snel;
      doel.textContent = '';
      doel.append(
        el('div', { class: 'kaart snelbegin' },
          el('h2', {}, el('span', { class: 'ex-icoon', 'aria-hidden': 'true' }, teken(map)), NAAM[map]),
          el('p', { en: 'The most important things, with one short question each.' }, 'Het belangrijkste nog één keer, met steeds één korte vraag.'),
          el('div', { class: 'feiten' }, el('span', { class: 'feit' }, teken('vraag'), `${items.length} vragen`), el('span', { class: 'feit' }, teken('klok'), `ongeveer ${min} min`),
            r ? el('span', { class: 'feit' }, teken('ster'), `beste keer: ${r.beste} / ${r.totaal}`) : null),
          el('div', { class: 'knoppen' },
            bezig ? el('button', { type: 'button', class: 'knop', en: 'continue', onclick: () => speel(bezig.rij, true, bezig.goed) }, 'Ga verder', el('span', { class: 'knop-stap' }, `${bezig.goed.length + 1} / ${bezig.rij.length}`)) : null,
            el('button', { type: 'button', class: bezig ? 'knop licht' : 'knop', en: bezig ? 'start over' : 'start', onclick: () => speel(items.map((it) => it.sleutel), true) }, bezig ? 'Begin opnieuw' : 'Begin'))),
        el('h2', { en: 'in short: read it through' }, 'In het kort'), kortLijst(items));
      window.scrollTo(0, 0);
    }
    begin();
  }
  return { start, ronde, gatZin };
})();
