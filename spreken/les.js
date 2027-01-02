// Eén sjabloon voor alle lessen van spreken: les.html?les=P01 laadt lessons/P01.json
// les.html?terug=1 : de vragen die eerder fout gingen en vandaag terugkomen.
// Soorten items: zegna (luister, zeg na, vergelijk), kaart (3 seconden: begin van het antwoord), vraag (examenvraag met opname)
(async () => {
  const { el } = App;
  const q = new URLSearchParams(location.search);
  const pagina = document.getElementById('pagina');
  Spraak.map('audio/');
  const index = await Spreken.json('lessons/index.json');
  let les, items, terugModus = q.get('terug') === '1';

  if (terugModus) {
    const ids = Spreken.terug.nu();
    const perLes = {};
    for (const id of ids) { const [l] = id.split(':'); perLes[l] = perLes[l] || await Spreken.json(`lessons/${l}.json`).catch(() => null); }
    items = ids.map((id) => { const [l, i] = id.split(':'); return perLes[l] && perLes[l].items[+i] ? Object.assign({ terugId: id }, perLes[l].items[+i]) : null; }).filter(Boolean);
    les = { id: 'terug', titel: 'Vragen van eerder', trede: 0, woorden: [], items };
  } else {
    const id = q.get('les') || 'P01';
    try { les = await Spreken.json(`lessons/${id}.json`); } catch (e) { App.tel('les.laadfout'); App.bestaatNiet(pagina, false, 'index.html'); return; }
    items = les.items;
  }
  document.title = `Spreken: ${les.id} ${les.titel}`;
  App.kop(terugModus ? les.titel : `${les.id}: ${les.titel}`, 'index.html');
  const nieuw = new Set((les.woorden || []).map((w) => App.lemmaNr(w.nl)).filter((n) => n >= 0));

  // stap 0 = uitleg + woorden, stap 1..n = items, stap n+1 = klaar
  let stand = App.lees('spreken-bezig', null);
  if (terugModus || !stand || stand.les !== les.id) stand = { les: les.id, stap: terugModus ? 1 : 0, goed: [], start: Date.now() };
  const bewaar = () => { if (!terugModus) App.schrijf('spreken-bezig', stand); };

  // de balk is klikbaar: terug naar elke stap waar u al was (stand.max). Bij "vragen van eerder" is er geen stap 0 (uitleg).
  const NAAM = { zegna: ['Zeg na', 'repeat aloud'], kaart: ['Begin van uw antwoord', 'start of your answer'], vraag: ['Vraag', 'question'] };
  const namen = [['Uitleg en woorden', 'what you practise'], ...items.map((it) => NAAM[it.soort] || NAAM.vraag), ['Uitslag', 'result']];
  const bezocht = (i) => (stand.was ? !!stand.was[i] : i <= (stand.ver || 0));
  const gedaan = (i) => (i >= 1 && i <= items.length ? stand.goed[i - 1] != null : bezocht(i));
  const balk = () => App.balk({ gedaan, n: items.length + 2, nu: stand.stap, max: stand.max, open: items.length, namen, min: terugModus ? 1 : 0, ga: (i) => { App.sprong(stand, i); stand.stap = i; bewaar(); toon(); } });
  const verder = () => { stand.stap++; bewaar(); toon(); };

  function toonUitleg() {
    pagina.append(el('div', { class: 'kaart' },
      el('h3', { en: 'what you practise' }, 'Dit oefent u'),
      el('p', { en: les.en || '' }, App.woorden(les.uitleg || '', nieuw)),
      les.patroon ? el('p', { class: 'patroon' }, les.patroon) : null, App.gramLinks(les.id)));
    if (les.woorden && les.woorden.length) {
      pagina.append(el('h2', { en: 'new words' }, 'Nieuwe woorden'),
        el('div', { class: 'wkaarten' }, les.woorden.map((w) => {
          SRS.voegToe('w:' + w.nl, { soort: 'w', nl: w.nl, en: w.en, beeld: w.beeld || '' });
          const zin = el('div', { class: 'zin', hidden: true }, App.woorden(w.zin || '', nieuw));
          const en = App.kaartBetekenis(w);
          const k = el('div', { class: 'wkaart' }, App.kaartBeeld(w), el('div', { class: 'nl' }, App.afbreek(w.nl), Woordspel.stipjesVan(w.nl)), zin, en,
            el('div', { class: 'knoppen', style: 'justify-content:center' },
              el('button', { class: 'rond', title: 'luister', onclick: (e) => { e.stopPropagation(); Spraak.zeg(zin.hidden ? w.nl : w.zin); } }, App.teken('luid')),
              el('button', { class: 'rond', title: 'vertaling', 'aria-label': 'vertaling', onclick: (e) => { e.stopPropagation(); en.hidden = !en.hidden; } }, App.teken('vertaal')), App.bewaarKnop(w.nl)));
          k.addEventListener('click', (e) => { if (e.target.closest('.w')) return; zin.hidden = !zin.hidden; k.classList.toggle('om', !zin.hidden); });
          return k;
        })), Woordspel.lesSpel(les.woorden));
    }
    pagina.append(el('div', { class: 'knoppen' }, el('button', { class: 'knop', en: 'start', onclick: verder }, 'Begin')));
  }

  function klaarMetItem(i, goed) {
    stand.goed[i] = goed;
    const it = items[i];
    if (terugModus) { if (goed) Spreken.terug.goed(it.terugId); else Spreken.terug.fout(it.terugId); }
    else if (!goed && it.soort !== 'zegna') Spreken.terug.fout(`${les.id}:${i}`);
    verder();
  }

  function toonItem(i) {
    const it = items[i];
    const vak = el('div');
    const onder = el('div');
    pagina.append(vak, onder);

    if (it.soort === 'zegna') {
      // één oranje knop: eerst Luister, en na het luisteren Opnemen
      const luister = el('button', { class: 'knop', en: 'listen', onclick: () => { Spreken.speel(it.tekst); luister.classList.add('licht'); const op = onder.querySelector('.opname > .knop'); if (op) op.classList.remove('licht'); } }, App.teken('luid'), 'Luister');
      vak.append(el('div', { class: 'kaart midden' },
        el('p', { class: 'zacht', en: 'Listen. Say the sentence. Then record your voice.' }, 'Luister. Zeg de zin. Neem dan uw stem op.'),
        it.beeld ? el('div', { class: 'klemtoon' }, it.beeld) : null,
        el('p', { class: 'spreekvraag' }, App.woorden(it.tekst, nieuw)),
        it.en ? (() => { const e = el('p', { class: 'zacht', hidden: true, style: 'font-style:italic', hulp: it.en }); return el('div', {}, el('button', { class: 'rond', title: 'vertaling', 'aria-label': 'vertaling', onclick: () => { e.hidden = !e.hidden; } }, App.teken('vertaal')), e); })() : null,
        el('div', { class: 'knoppen', style: 'justify-content:center' },
          luister)));
      Spreken.speel(it.tekst);
      Spreken.opnameBlok(onder, Object.assign(Spreken.punten(it), { id: `${les.id}:${i}`, klaar: (ok) => klaarMetItem(i, ok) }));
      const op = onder.querySelector('.opname > .knop'); if (op) op.classList.add('licht');
      return;
    }

    if (it.soort === 'kaart') {
      const balkje = el('i', { style: 'width:100%;background:var(--accent)' });
      const antwoord = el('div', { hidden: true },
        el('p', { class: 'patroon' }, it.begin),
        el('div', { class: 'model' }, el('p', {}, App.woorden(it.model, nieuw)), el('button', { class: 'knop licht klein', onclick: () => Spreken.speel(it.model) }, App.teken('luid'), 'Luister')),
        el('p', { class: 'zacht', en: 'Did you start your answer like this within 3 seconds?' }, 'Begon u binnen 3 seconden zo met uw antwoord?'),
        el('div', { class: 'knoppen', style: 'justify-content:center' },
          el('button', { class: 'knop licht', en: 'no', onclick: () => klaarMetItem(i, false) }, '✘ Nee'),
          el('button', { class: 'knop', en: 'yes', onclick: () => klaarMetItem(i, true) }, '✔ Ja')));
      vak.append(el('div', { class: 'kaart midden' },
        el('p', { class: 'zacht', en: 'Say the start of your answer aloud. You have 3 seconds.' }, 'Zeg hardop het begin van uw antwoord. U hebt 3 seconden.'),
        el('p', { class: 'spreekvraag' }, App.woorden(it.vraag, nieuw)),
        el('div', { class: 'balk' }, balkje), antwoord));
      Spreken.speel(it.vraag).then(() => {
        const start = Date.now();
        const tik = setInterval(() => {
          const over = 3 - (Date.now() - start) / 1000;
          balkje.style.width = Math.max(0, 100 * over / 3) + '%';
          if (over <= 0) { clearInterval(tik); antwoord.hidden = false; }
        }, 100);
      });
      return;
    }

    // examenvraag
    const tekst = el('div', { hidden: it.deel === 1 },
      it.sit ? el('p', {}, App.woorden(it.sit, nieuw)) : null,
      el('p', { class: 'spreekvraag' }, App.woorden(it.vraag, nieuw)));
    const hint = { 2: ['Gebruik het plaatje.', 'Use the picture.'], 3: ['Kies een van de plaatjes.', 'Choose one of the pictures.'], 4: ['Gebruik alle plaatjes.', 'Use all pictures.'] }[it.deel];
    vak.append(el('div', { class: 'kaart' },
      el('p', { class: 'zacht klein' }, `Onderdeel ${it.deel || 1}` + (it.deel === 1 ? ', u hoort de vraag (op het examen: een video)' : '')),
      Spreken.scene(it.beelden),
      tekst,
      hint ? el('p', { class: 'zacht', en: hint[1] }, hint[0]) : null,
      el('div', { class: 'knoppen' },
        el('button', { class: 'knop licht', en: 'listen to the question', onclick: () => Spreken.speel(Spreken.vraagTekst(it)) }, App.teken('luid'), 'Vraag'),
        it.deel === 1 ? el('button', { class: 'knop licht', en: 'show the text', onclick: () => { tekst.hidden = !tekst.hidden; } }, '👁 Tekst') : null),
      it.en ? (() => { const t = el('p', { class: 'tip', hidden: true, hulp: it.en }); return el('div', {}, el('button', { class: 'knop licht klein', title: 'tip (Engels)', onclick: () => { t.hidden = !t.hidden; } }, App.teken('vertaal'), 'Tip'), t); })() : null));
    Spreken.speel(Spreken.vraagTekst(it));
    Spreken.opnameBlok(onder, Object.assign(Spreken.punten(it), { id: `${les.id}:${i}`, klaar: (ok) => klaarMetItem(i, ok) }));
  }

  function toonKlaar() {
    const goed = items.filter((_, i) => stand.goed[i]).length;
    const totaal = items.length;
    if (terugModus) {
      App.tel('herhaal.klaar'); // Spreken herhalen: de zinnen die terugkwamen
      pagina.append(el('div', { class: 'kaart midden' }, el('div', { class: 'groot' }, `${goed} / ${totaal}`),
        el('p', { en: 'Wrong ones come back tomorrow.' }, 'Wat fout ging, komt morgen terug.'),
        el('div', { class: 'knoppen', style: 'justify-content:center' }, el('a', { class: 'knop', href: 'index.html' }, 'Alle lessen'))));
      return;
    }
    const oud = Spreken.P.lessen[les.id] || { beste: 0, keer: 0 };
    // rondgekeken in een les die al gehaald is (stappen overgeslagen in de balk): geen nieuwe score
    if (App.bladert(stand, oud)) {
      const volgende = index[index.findIndex((l) => l.id === les.id) + 1], weg = () => App.schrijf('spreken-bezig', null);
      return pagina.append(App.alGehaald(oud, [
      volgende ? el('a', { class: 'knop', href: `les.html?les=${volgende.id}`, en: 'next lesson', onclick: weg }, `Volgende les: ${volgende.id}`) : null,
      el('button', { class: 'knop licht', en: 'do the lesson again', onclick: () => { weg(); location.reload(); } }, 'Doe de les opnieuw'),
      el('a', { class: 'knop licht', href: 'index.html', en: 'all lessons', onclick: weg }, 'Alle lessen')]));
    }
    // stappen overgeslagen: eerst de open vragen
    const open = items.findIndex((_, i) => stand.goed[i] == null);
    if (open >= 0 && !stand.geteld && !stand.toch) stand.stap = open + 1, bewaar(); // "Ga verder" gaat dan naar de eerste open vraag
    if (open >= 0 && !stand.geteld && !stand.toch) return pagina.append(App.nogOpen(items.filter((_, i) => stand.goed[i] != null).length, totaal, () => { stand.stap = open + 1; bewaar(); toon(); }, () => { stand.toch = true; stand.stap = items.length + 1; bewaar(); toon(); }));
    if (!stand.geteld) {
      App.tel('les.klaar', goed / totaal >= 0.8 ? 'gehaald' : 'niet'); // de eerste uitslag van deze poging
      Spreken.P.lessen[les.id] = { score: goed, beste: Math.max(oud.beste, goed), totaal, keer: oud.keer + 1, datum: new Date().toISOString().slice(0, 10) };
      Spreken.bewaar();
      stand.geteld = true; bewaar();
    }
    const ok = goed / totaal >= 0.8;
    const volgende = index[index.findIndex((l) => l.id === les.id) + 1];
    const weg = () => App.schrijf('spreken-bezig', null);
    pagina.append(el('div', { class: 'kaart midden' },
      el('div', { class: 'groot' }, `${goed} / ${totaal}`),
      // niet gehaald: eerst wat goed ging, dan hoeveel genoeg is (rustig, geen rood alarm); Nog een keer is dan de grote knop
      ok ? el('p', { class: 'uitslag goed', en: 'Passed. Well done!' }, '✔ Gehaald. Goed gedaan!')
        : [/* geen groene regel met een vinkje: die leek op "Gehaald", en het getal staat er al */
          el('p', { class: 'uitslag', en: 'That many right answers is enough to pass. Try again!' }, `${Math.ceil(totaal * 4 / 5)} goed is genoeg. Probeer het nog een keer!`)],
      App.lesVoortgang('spreken', index.length, ok),
      el('p', { class: 'zacht klein', en: 'Questions that went wrong come back tomorrow.' }, 'Vragen die fout gingen, komen morgen terug.'),
      el('div', { class: 'knoppen', style: 'justify-content:center' },
        ok && volgende ? el('a', { class: 'knop', href: `les.html?les=${volgende.id}`, en: 'next lesson', onclick: weg }, `Volgende les: ${volgende.id}`) : null,
        el('button', { class: ok ? 'knop licht' : 'knop', en: 'again', onclick: () => { weg(); location.reload(); } }, 'Nog een keer'),
        el('a', { class: 'knop licht', href: 'index.html', en: 'all lessons', onclick: weg }, 'Alle lessen'))));
  }

  function toon() {
    App.sluitPop(); Spraak.stop(); Spreken.sluitScherm();
    pagina.textContent = '';
    stand.stap = Math.max(0, Math.min(stand.stap, items.length + 1));
    stand.max = Math.max(stand.max || 0, stand.stap, App.vrijTot(Spreken.P.lessen[les.id], items.length + 2)); // een les die u al haalde is helemaal open
    stand.ver = Math.max(stand.ver || 0, stand.stap);
    (stand.was = stand.was || Object.fromEntries(Array.from({ length: stand.ver }, (_, i) => [i, 1])))[stand.stap] = 1;
    balk();
    if (!items.length) { pagina.append(el('p', { class: 'kaart' }, 'Er zijn vandaag geen vragen die terugkomen.'), el('a', { class: 'knop', href: 'index.html' }, 'Alle lessen')); return; }
    if (stand.stap === 0) toonUitleg();
    else if (stand.stap <= items.length) toonItem(stand.stap - 1);
    else toonKlaar();
    window.scrollTo(0, 0);
  }
  toon();
})();
