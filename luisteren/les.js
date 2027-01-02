// Eén sjabloon voor alle lessen: les.html?les=U01 laadt lessons/U01.json
// Stappen: Woorden (als er nieuwe zijn) -> per fragment: Luister + Kies, dan Kijk -> Dictee -> Zeg na -> Klaar
(async () => {
  const { el } = App;
  const id = new URLSearchParams(location.search).get('les') || 'U01';
  const pagina = document.getElementById('pagina');
  let les, index;
  try { [les, index] = await Promise.all([Lezen.json(`lessons/${id}.json`), Lezen.json('lessons/index.json')]); }
  catch (e) { App.tel('les.laadfout'); App.bestaatNiet(pagina, false, 'index.html'); return; }
  document.title = `Luisteren: ${les.id} ${les.titel}`;
  App.kop(`${les.id}: ${les.titel}`, 'index.html');

  const woorden = les.woorden || [];
  const nieuw = new Set(woorden.map((w) => App.lemmaNr(w.nl)).filter((n) => n >= 0));
  const items = les.items.map((it) => Object.assign({}, it, { vragen: it.vragen || [{ v: it.v, o: it.o, typ: it.typ, w: it.w, w_en: it.w_en, regel: it.regel }] }));
  const vragen = items.flatMap((it, ii) => it.vragen.map((v) => ({ ii, v })));
  const dictee = les.dictee || [];
  const stappen = [
    ...(woorden.length ? [{ soort: 'woorden' }] : []),
    ...items.map((_, ii) => ({ soort: 'item', ii })),
    ...(dictee.length ? [{ soort: 'dictee' }, { soort: 'zegna' }] : []),
    { soort: 'klaar' }];

  let stand = App.lees('luisteren-bezig', null);
  if (!stand || stand.les !== id) stand = { les: id, stap: 0, antwoorden: [], dictee: [], start: Date.now() };
  const bewaar = () => App.schrijf('luisteren-bezig', stand);
  const verder = () => { Luister.stop(); stand.stap++; bewaar(); toon(); };
  const knopVerder = (tekst, en) => el('button', { class: 'knop', en: en || 'next', onclick: verder }, tekst || 'Verder');
  // de balk is klikbaar: terug naar elke stap waar u al was (stand.max)
  // Een stap met een foute vraag is rood: een klik brengt u terug, en met "Probeer opnieuw" maakt u de vraag nog een keer.
  const foutInItem = (ii) => vragen.some((q, nr) => q.ii === ii && stand.antwoorden[nr] != null && stand.antwoorden[nr] !== 0);
  const ga = (i) => { Luister.stop(); App.sprong(stand, i); stand.stap = i; bewaar(); toon(); };
  const NAAM = { woorden: ['Woorden', 'words'], dictee: ['Dictee', 'dictation'], zegna: ['Zeg na', 'repeat aloud'], klaar: ['Uitslag', 'result'] };
  const namen = stappen.map((s) => (s.soort === 'item' ? [items.length > 1 ? `Luister en kies ${s.ii + 1}` : 'Luister en kies', 'listen, then choose'] : NAAM[s.soort]));
  const bezocht = (i) => (stand.was ? !!stand.was[i] : i <= (stand.ver || 0));
  const gedaan = (i) => (stappen[i].soort === 'item' ? vragen.every((q, nr) => q.ii !== stappen[i].ii || stand.antwoorden[nr] != null) : bezocht(i));
  const balk = () => App.balk({ gedaan, n: stappen.length, nu: stand.stap, max: stand.max, open: stappen.length - 2, namen, ga, staat: (i) => (stappen[i].soort === 'item' && foutInItem(stappen[i].ii) ? 'fout' : null) });
  // Een knop "Fragment 2" op de uitslag opent de foute vragen van dat fragment opnieuw, zonder het goede antwoord en de tekst: dit zijn hun nummers.
  // Alleen in het geheugen: wie weggaat zonder te antwoorden, houdt zijn oude antwoord (en de stap blijft rood).
  let vers = null;

  // ---------- woorden ----------
  function toonWoorden() {
    const kaarten = woorden.map((w) => {
      SRS.voegToe('w:' + w.nl, { soort: 'w', nl: w.nl, en: w.en, beeld: w.beeld || '' });
      const zin = el('div', { class: 'zin', hidden: true }, App.woorden(w.zin || '', nieuw));
      const en = App.kaartBetekenis(w);
      const kaart = el('div', { class: 'wkaart' },
        App.kaartBeeld(w), el('div', { class: 'nl' }, App.afbreek(w.nl), Woordspel.stipjesVan(w.nl)), zin, en,
        el('div', { class: 'knoppen', style: 'justify-content:center' },
          el('button', { class: 'rond', title: 'luister', onclick: (e) => { e.stopPropagation(); Luister.speel([{ s: 'A', v: 1, t: zin.hidden ? w.nl : w.zin }]); } }, App.teken('luid')),
          el('button', { class: 'rond', title: 'vertaling', 'aria-label': 'vertaling', onclick: (e) => { e.stopPropagation(); en.hidden = !en.hidden; } }, App.teken('vertaal')), App.bewaarKnop(w.nl)));
      kaart.addEventListener('click', (e) => { if (e.target.closest('.w')) return; zin.hidden = !zin.hidden; kaart.classList.toggle('om', !zin.hidden); });
      return kaart;
    });
    pagina.append(el('h2', { en: 'words' }, 'Woorden'),
      el('p', { class: 'zacht', en: 'Listen to every word first. Tap a card for a sentence.' }, 'Luister eerst naar elk woord. Tik op een kaart: u ziet een zin.'),
      el('div', { class: 'wkaarten' }, kaarten), Woordspel.lesSpel(les.woorden), el('div', { class: 'knoppen' }, knopVerder()));
  }

  // ---------- luister + kies, daarna kijk ----------
  function toonItem(ii) {
    const it = items[ii];
    const eersteNr = vragen.findIndex((q) => q.ii === ii);
    const fris = vers || new Set();
    vers = null;
    const antwoord = (nr) => (fris.has(nr) ? null : stand.antwoorden[nr]);
    // na een vraag: de volgende; bij opnieuw proberen alleen de foute (daarna de uitslag)
    const herkans = fris.size > 0;
    const daarna = (k) => { if (!herkans) return k + 1; const j = it.vragen.findIndex((_, i) => i > k && fris.has(eersteNr + i)); return j < 0 ? it.vragen.length : j; };
    const nav = el('div'), vraagDoel = el('div'), onder = el('div'), kijk = el('div');
    // Trede 1 en 2: naast de grote knop wat u doet, kort (een beginner zag alleen een knop). Vanaf trede 3 staat er "Lees eerst de vraag".
    const speler = Luister.speler(it.regels), v0 = it.vragen[0];
    const plaatjes = !v0.typ && v0.o.every((x) => !/[A-Za-z]/.test(x.replace(/\[\[[a-z-]+\]\]/g, ''))); // zoals Lezen.vraag: geen letters = plaatjes
    if (les.trede < 3) speler.append(v0.typ ? el('p', { class: 'speel-uitleg', en: 'Listen first. Then type what you hear.' }, 'Luister eerst. Typ dan wat u hoort.')
      : plaatjes ? el('p', { class: 'speel-uitleg', en: 'Listen first. Then tap the right picture.' }, 'Luister eerst. Tik dan op het goede plaatje.')
        : el('p', { class: 'speel-uitleg', en: 'Listen first. Then choose the right answer.' }, 'Luister eerst. Kies dan het goede antwoord.'));
    pagina.append(...[
      el('h2', { en: v0.typ ? 'listen, then type' : 'listen, then choose' }, `Luister en ${v0.typ ? 'typ' : 'kies'}`),
      les.trede >= 3 ? el('p', { class: 'zacht klein', en: 'Read the question first. Then listen.' }, 'Lees eerst de vraag. Luister daarna.') : null,
      it.context ? el('p', { class: 'context' }, App.woorden(it.context, nieuw)) : null,
      speler, nav, vraagDoel, onder, kijk].filter(Boolean));

    function toonKijk() {
      const tr = Luister.transcript(it.regels, nieuw);
      kijk.textContent = '';
      kijk.append(el('h3', { style: 'margin-top:var(--s-16)', en: 'look: the text' }, 'Kijk: de tekst'),
        el('p', { class: 'zacht klein', en: 'Play again and read along. Tap a word for help.' }, 'Luister nog een keer en lees mee. Tik op een woord voor hulp.'),
        Luister.speler(it.regels, { opRegel: tr.opRegel, opTijd: tr.opTijd }), tr.vak);
      for (const r of it.vragen[it.vragen.length - 1].regel || []) if (tr.vak.children[r]) tr.vak.children[r].classList.add('antwoord'); // geel: daar hoorde u het antwoord op de laatste vraag
    }
    function toonVraag(k) {
      onder.textContent = '';
      if (k >= it.vragen.length) return toonKijk(); // de laatste vraag blijft staan boven de tekst
      kijk.textContent = '';
      const nr = eersteNr + k, v = it.vragen[k], al = antwoord(nr);
      // bij meer vragen over één fragment: 1 2 3, tik om een vorige vraag terug te zien
      const tekenNav = () => { nav.textContent = ''; if (it.vragen.length > 1) nav.append(App.vraagKnoppen(it.vragen.length, k, (i) => { const a = antwoord(eersteNr + i); return a == null ? null : a === 0 ? 'goed' : 'fout'; }, toonVraag)); };
      tekenNav();
      const na = (goed, nieuwAntwoord) => {
        if (nieuwAntwoord) fris.delete(nr);
        const laatste = k === it.vragen.length - 1, volg = daarna(k);
        tekenNav(); balk();
        const opnieuw = goed ? null : App.opnieuwKnop(() => { stand.antwoorden[nr] = null; bewaar(); balk(); toonVraag(k); });
        onder.textContent = '';
        onder.append(el('p', { class: 'uitslag ' + (goed ? 'goed' : 'fout'), en: goed ? 'right' : v.typ ? 'not right' : 'Not right. The right answer is green.' }, goed ? '✔ Goed!' : '✘ Niet goed. ' + (v.typ ? 'Het goede antwoord: ' + v.typ : 'Het goede antwoord is groen.')));
        // waarom: wat u hoorde (met een knop om die zin nog een keer te horen) en wat dat met de vraag te maken heeft
        // goed geantwoord en gaat de pagina vanzelf verder (Instellingen)? Dan geen uitleg: er is geen tijd om hem te lezen
        const waarom = v.w && !(goed && nieuwAntwoord && App.instellingen().door) ? App.waarom({ hoor: true, zin: (v.regel || []).map((r) => it.regels[r].t).join(' '), speel: () => Luister.speel((v.regel || []).map((r) => it.regels[r])), w: v.w, wEn: v.w_en, nieuw }) : null;
        if (waarom) onder.append(waarom);
        // na de laatste vraag staat de tekst er meteen onder, met één knop Verder die echt verder gaat (en Probeer opnieuw blijft staan).
        // Vroeger bracht de eerste Verder alleen de tekst, op dezelfde vraag, en was "Niet goed" weg (Selam, 24 december 2026).
        if (laatste && !(stand.geteld && volg >= it.vragen.length)) {
          onder.append(el('div', { class: 'knoppen' }, knopVerder(), opnieuw)); // Verder staat meteen bij de uitslag; de tekst eronder is om na te lezen
          toonKijk();
          if (nieuwAntwoord) { Lezen.inBeeld(onder); if (goed) App.goed(); }
          return;
        }
        // was de les al klaar, dan verbeterde u een vraag: na de laatste vraag terug naar de uitslag
        const knop = stand.geteld && volg >= it.vragen.length ? el('button', { class: 'knop', en: 'back to the result', onclick: () => ga(stappen.length - 1) }, 'Naar de uitslag')
          : el('button', { class: 'knop', en: 'next', onclick: () => toonVraag(volg) }, 'Verder');
        onder.append(el('div', { class: 'knoppen' }, knop, opnieuw));
        if (nieuwAntwoord) Lezen.inBeeld(onder); // op een telefoon stonden Goed en Verder onder het scherm
        if (nieuwAntwoord && goed) App.goed(knop);
      };
      if (v.typ) { // typ wat u hoort (een getal, een tijd)
        const invoer = el('input', { class: 'typ', autocomplete: 'off', inputmode: 'text' });
        const knop = el('button', { class: 'knop', en: 'check', disabled: true, onclick: () => klaar() }, 'Controleer');
        const zetKnop = () => { knop.disabled = invoer.disabled || !invoer.value.trim(); }; // Controleer pas als er iets staat: een lege tik is geen fout antwoord
        const klaar = () => { if (invoer.disabled || !invoer.value.trim()) return; invoer.disabled = true; zetKnop(); const goed = schoon(invoer.value) === schoon(v.typ); stand.antwoorden[nr] = goed ? 0 : 1; bewaar(); na(goed, true); };
        invoer.addEventListener('input', zetKnop);
        invoer.addEventListener('keydown', (e) => { if (e.key === 'Enter') klaar(); });
        vraagDoel.textContent = '';
        vraagDoel.append(el('div', { class: 'vraag' }, el('p', { class: 'v', en: v.en || 'Type digits (1, 2, 3). Which number do you hear?' }, v.v || 'Typ cijfers (1, 2, 3). Welk getal hoort u?'), el('div', { class: 'typ-rij' }, invoer, knop)));
        if (al != null) { invoer.value = al === 0 ? v.typ : ''; invoer.disabled = true; na(al === 0); } else invoer.focus();
        return;
      }
      const blok = Lezen.vraag(vraagDoel, v, { nieuw, gekozen: al == null ? undefined : al, toonGoed: al != null,
        op: (keuze) => { stand.antwoorden[nr] = keuze; bewaar(); blok.teken(keuze, true); na(keuze === 0, true); } });
      if (al != null) na(al === 0);
    }
    const schoon = (s) => String(s).toLowerCase().replace(/[\s€-]/g, '').replace(/,/g, '.').replace(/^0+(?=\d)/, '').replace(/[:.]/g, '.').replace(/uur$/, '');
    const open = it.vragen.findIndex((_, i) => antwoord(eersteNr + i) == null);
    toonVraag(open < 0 ? it.vragen.length - 1 : open);
    if (open >= 0) Luister.speel(it.regels).catch(() => {}); // begint meteen (kan door de browser geblokkeerd zijn: dan ▶)
  }

  // ---------- dictee ----------
  function toonDictee() {
    pagina.append(el('h2', { en: 'dictation' }, 'Dictee'),
      el('p', { class: 'zacht', en: 'Listen and type what you hear. Capital letters and full stops do not count. You may write a number in digits.' }, 'Luister en typ wat u hoort. Hoofdletters en punten tellen niet. Een getal mag in cijfers.'));
    dictee.forEach((zin, i) => {
      const regels = [{ s: 'A', v: 1, t: zin }];
      const invoer = el('input', { class: 'dictee', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
      const uit = el('div');
      // niet alles goed? Dan mag het nog een keer: de tekst blijft staan, de leerling verbetert hem
      const toonUitslag = (r) => { uit.textContent = ''; uit.append(Luister.dicteeRegel(r)); if (r.procent < 100) uit.append(el('div', { class: 'knoppen' }, App.opnieuwKnop(() => { uit.textContent = ''; invoer.disabled = false; zetKnop(); invoer.focus(); }))); };
      const knop = el('button', { class: 'knop licht', en: 'check', disabled: true, onclick: () => controleer() }, 'Controleer');
      const zetKnop = () => { knop.disabled = invoer.disabled || !invoer.value.trim(); }; // Controleer pas als er iets staat
      const controleer = () => { if (invoer.disabled || !invoer.value.trim()) return; const r = Luister.vergelijk(zin, invoer.value); invoer.disabled = true; zetKnop(); stand.dictee[i] = { tekst: invoer.value, procent: r.procent }; bewaar(); toonUitslag(r); };
      invoer.addEventListener('input', zetKnop);
      invoer.addEventListener('keydown', (e) => { if (e.key === 'Enter') controleer(); });
      pagina.append(el('div', { class: 'kaart' }, el('b', {}, `Zin ${i + 1}`), Luister.speler(regels), invoer, el('div', { class: 'knoppen' }, knop), uit));
      if (stand.dictee[i]) { invoer.value = stand.dictee[i].tekst; invoer.disabled = true; toonUitslag(Luister.vergelijk(zin, invoer.value)); }
    });
    pagina.append(el('div', { class: 'knoppen los' }, knopVerder())); // los: niet vast onder in beeld, daar lag hij over Controleer
  }

  // ---------- zeg na ----------
  function toonZegNa() {
    pagina.append(el('h2', { en: 'repeat aloud' }, 'Zeg na'),
      el('p', { class: 'zacht', en: 'Listen, then say the sentence aloud. You can record yourself and compare.' }, 'Luister en zeg de zin hardop na. U kunt uzelf opnemen en vergelijken.'));
    dictee.forEach((zin) => {
      const regels = [{ s: 'A', v: 1, t: zin }];
      const terug = el('span');
      let rec = null;
      const knop = el('button', { class: 'knop licht', en: 'record / stop', onclick: async () => {
        if (rec) { rec.stop(); return; }
        try {
          App.geluidStand('opnemen'); // iPhone: zie App.geluidStand
          const stroom = await navigator.mediaDevices.getUserMedia({ audio: true });
          const stukken = [];
          rec = new MediaRecorder(stroom);
          rec.ondataavailable = (e) => stukken.push(e.data);
          rec.onstop = () => { stroom.getTracks().forEach((t) => t.stop()); App.geluidStand('afspelen'); rec = null; knop.textContent = ''; knop.append(App.teken('microfoon'), 'Neem op');
            terug.textContent = ''; terug.append(el('audio', { controls: true, src: URL.createObjectURL(new Blob(stukken)) })); };
          rec.start(); knop.textContent = ''; knop.append(App.teken('stop'), 'Stop');
        } catch (e) { App.tel('mic.fout', App.micFout(e)); App.geluidStand('afspelen'); terug.textContent = 'Geen microfoon. Zeg de zin gewoon hardop.'; }
      } }, App.teken('microfoon'), 'Neem op');
      pagina.append(el('div', { class: 'kaart' }, el('p', { style: 'font-size:var(--t-22);margin:0' }, App.woorden(zin, nieuw)), Luister.speler(regels), el('div', { class: 'knoppen' }, knop, terug)));
      SRS.voegToe(`z:${les.id}:${zin}`, { soort: 'z', zin: gatZin(zin), les: les.id });
    });
    pagina.append(el('div', { class: 'knoppen los' }, knopVerder('Klaar', 'done')));
  }
  // zin met een gat voor de herhaal-pagina van Lezen: het langste woord wordt het gat
  function gatZin(zin) {
    const ws = zin.match(/[A-Za-zÀ-ÿ]+/g) || [];
    const lang = ws.slice().sort((a, b) => b.length - a.length)[0];
    return lang ? zin.replace(lang, `{${lang}}`) : zin;
  }

  // ---------- klaar ----------
  function toonKlaar() {
    const goed = vragen.filter((_, i) => stand.antwoorden[i] === 0).length, totaal = vragen.length;
    const oud = Luister.P.lessen[les.id] || { beste: 0, keer: 0 };
    const dict = stand.dictee.filter(Boolean);
    const dictProcent = dict.length ? Math.round(dict.reduce((n, d) => n + d.procent, 0) / dict.length) : null;
    // rondgekeken in een les die al gehaald is, en niet alle vragen gemaakt: geen nieuwe score
    if (App.bladert(stand, oud) && vragen.some((_, i) => stand.antwoorden[i] == null)) {
      const volgende = index[index.findIndex((l) => l.id === les.id) + 1], weg = () => App.schrijf('luisteren-bezig', null);
      return pagina.append(App.alGehaald(oud, [
      volgende ? el('a', { class: 'knop', href: `les.html?les=${volgende.id}`, en: 'next lesson', onclick: weg }, `Volgende les: ${volgende.id}`) : null,
      el('button', { class: 'knop licht', en: 'do the lesson again', onclick: () => { weg(); location.reload(); } }, 'Doe de les opnieuw'),
      el('a', { class: 'knop licht', href: 'index.html', en: 'all lessons', onclick: weg }, 'Alle lessen')]));
    }
    // stappen overgeslagen: eerst de open vragen
    const open = vragen.findIndex((_, i) => stand.antwoorden[i] == null);
    if (open >= 0 && !stand.geteld && !stand.toch) stand.stap = stappen.findIndex((s) => s.soort === 'item' && s.ii === vragen[open].ii), bewaar(); // "Ga verder" gaat dan naar de eerste open vraag
    if (open >= 0 && !stand.geteld && !stand.toch) return pagina.append(App.nogOpen(vragen.filter((_, i) => stand.antwoorden[i] != null).length, totaal, () => ga(stappen.findIndex((s) => s.soort === 'item' && s.ii === vragen[open].ii)), () => { stand.toch = true; stand.stap = stappen.length - 1; bewaar(); toon(); }));
    if (!stand.geteld) {
      App.tel('les.klaar', goed / totaal >= 0.8 ? 'gehaald' : 'niet'); // de eerste uitslag van deze poging
      Luister.P.lessen[les.id] = { score: goed, beste: Math.max(oud.beste, goed), totaal, keer: oud.keer + 1, dictee: dictProcent, datum: new Date().toISOString().slice(0, 10), sec: Math.round((Date.now() - stand.start) / 1000) };
      Luister.bewaar(); stand.geteld = true; bewaar();
    } else if (Luister.P.lessen[les.id] && goed > Luister.P.lessen[les.id].score) { // een foute vraag verbeterd: de score gaat omhoog, het is geen nieuwe poging
      Object.assign(Luister.P.lessen[les.id], { score: goed, beste: Math.max(oud.beste, goed) });
      Luister.bewaar();
    }
    const gehaald = goed / totaal >= 0.8;
    // elke foute vraag een knop "Vraag 3: Hoe laat begint de les?". Zonder vraagtekst (kies het plaatje): de drie plaatjes, op een vaste
    // volgorde, zodat het goede er niet aan te zien is. Nooit wat u hoorde: dan hoeft u niet meer te luisteren.
    const kortVan = (v) => v.v || (v.typ ? '' : v.o.slice().sort().join(' '));
    const fout = vragen.map((q, nr) => ({ q, nr })).filter((x) => stand.antwoorden[x.nr] != null && stand.antwoorden[x.nr] !== 0).map(({ q, nr }) => ({
      naam: `Vraag ${nr + 1}`, kort: kortVan(q.v),
      ga: () => { vers = new Set([nr]); ga(stappen.findIndex((s) => s.soort === 'item' && s.ii === q.ii)); } }));
    const volgende = index[index.findIndex((l) => l.id === les.id) + 1];
    const weg = () => App.schrijf('luisteren-bezig', null);
    pagina.append(el('div', { class: 'kaart midden' },
      el('div', { class: 'groot' }, `${goed} / ${totaal}`),
      // niet gehaald: eerst wat goed ging, dan hoeveel er nog bij moeten en hoe (rustig, geen rood alarm)
      gehaald ? el('p', { class: 'uitslag goed', en: 'Passed. Well done!' }, '✔ Gehaald. Goed gedaan!')
        : [/* geen groene regel met een vinkje: die leek op "Gehaald", en het getal staat er al */
          fout.length ? App.nogNodig(Math.ceil(totaal * 4 / 5) - goed)
            : el('p', { class: 'uitslag', en: 'That many right answers is enough to pass. Try again!' }, `${Math.ceil(totaal * 4 / 5)} goed is genoeg. Probeer het nog een keer!`)],
      App.lesVoortgang('luisteren', index.length, gehaald),
      App.foutKnoppen(fout, gehaald),
      dictProcent != null ? el('p', { class: 'zacht', en: 'dictation: words right' }, `Dictee: ${dictProcent}% van de woorden goed`) : null,
      el('div', { class: 'knoppen', style: 'justify-content:center' },
        gehaald && volgende ? el('a', { class: 'knop', href: `les.html?les=${volgende.id}`, en: 'next lesson', onclick: weg }, `Volgende les: ${volgende.id}`) : null,
        el('button', { class: 'knop licht', en: 'again', onclick: () => { weg(); location.reload(); } }, 'Nog een keer'),
        el('a', { class: 'knop licht', href: 'index.html', en: 'all lessons', onclick: weg }, 'Alle lessen'))));
  }

  function toon() {
    App.sluitPop(); Luister.stop();
    pagina.textContent = '';
    stand.stap = Math.max(0, Math.min(stand.stap, stappen.length - 1));
    stand.max = Math.max(stand.max || 0, stand.stap, App.vrijTot(Luister.P.lessen[les.id], stappen.length)); // een les die u al haalde is helemaal open
    stand.ver = Math.max(stand.ver || 0, stand.stap);
    (stand.was = stand.was || Object.fromEntries(Array.from({ length: stand.ver }, (_, i) => [i, 1])))[stand.stap] = 1;
    balk();
    const s = stappen[stand.stap];
    if (s.soort === 'woorden') toonWoorden(); else if (s.soort === 'item') toonItem(s.ii);
    else if (s.soort === 'dictee') toonDictee(); else if (s.soort === 'zegna') toonZegNa(); else toonKlaar();
    window.scrollTo(0, 0);
  }
  toon();
})();
