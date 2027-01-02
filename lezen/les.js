// Eén sjabloon voor alle lessen: les.html?les=L01 laadt lessons/L01.json
// Stappen: Woorden -> (Lees + Vraag per tekst) -> Onthoud -> Klaar
(async () => {
  const { el } = App;
  const id = new URLSearchParams(location.search).get('les') || 'L01';
  const pagina = document.getElementById('pagina');
  let les, index;
  try {
    [les, index] = await Promise.all([Lezen.json(`lessons/${id}.json`), Lezen.json('lessons/index.json')]);
  } catch (e) {
    App.tel('les.laadfout');
    App.bestaatNiet(pagina, false, 'index.html');
    return;
  }
  document.title = `Lezen: ${les.id} ${les.titel}`;
  App.kop(`${les.id}: ${les.titel}`, 'index.html');

  const nieuw = new Set(les.woorden.map((w) => App.lemmaNr(w.nl)).filter((n) => n >= 0));
  const vragen = les.teksten.flatMap((t, ti) => t.vragen.map((v, vi) => ({ ti, vi, v })));
  const stappen = [{ soort: 'woorden' }, ...les.teksten.map((_, ti) => ({ soort: 'tekst', ti })), { soort: 'onthoud' }, { soort: 'klaar' }];

  // waar was ik? (blijft bewaard als de pagina opnieuw laadt)
  let stand = App.lees('lezen-bezig', null);
  if (!stand || stand.les !== id) stand = { les: id, stap: 0, antwoorden: [], start: Date.now() };
  const bewaar = () => App.schrijf('lezen-bezig', stand);

  // de balk is klikbaar: terug naar elke stap waar u al was (stand.max)
  // Een stap met een foute vraag is rood: een klik brengt u terug, en met "Probeer opnieuw" maakt u de vraag nog een keer.
  const foutInTekst = (ti) => vragen.some((q, nr) => q.ti === ti && stand.antwoorden[nr] != null && stand.antwoorden[nr] !== 0);
  const ga = (i) => { App.sprong(stand, i); stand.stap = i; bewaar(); toon(); };
  const nTekst = les.teksten.length;
  const namen = stappen.map((s) => (s.soort === 'woorden' ? ['Woorden', 'words'] : s.soort === 'tekst' ? [nTekst > 1 ? `Lees en kies ${s.ti + 1}` : 'Lees en kies', 'read, then answer'] : s.soort === 'onthoud' ? ['Onthoud', 'remember'] : ['Uitslag', 'result']));
  const bezocht = (i) => (stand.was ? !!stand.was[i] : i <= (stand.ver || 0));
  const gedaan = (i) => (stappen[i].soort === 'tekst' ? vragen.every((q, nr) => q.ti !== stappen[i].ti || stand.antwoorden[nr] != null) : bezocht(i));
  const balk = () => App.balk({ gedaan, n: stappen.length, nu: stand.stap, max: stand.max, open: stappen.length - 2, namen, ga, staat: (i) => (stappen[i].soort === 'tekst' && foutInTekst(stappen[i].ti) ? 'fout' : null) });
  const naarUitslag = () => ga(stappen.length - 1);
  // Een knop "Tekst 4" op de uitslag opent de foute vragen van die tekst opnieuw, zonder het groene antwoord: dit zijn hun nummers.
  // Alleen in het geheugen: wie weggaat zonder te antwoorden, houdt zijn oude antwoord (en de stap blijft rood).
  let vers = null;
  function verder() { stand.stap++; bewaar(); toon(); }
  const knopVerder = (tekst, en) => el('button', { class: 'knop', en: en || 'next', onclick: verder }, tekst || 'Verder');

  // ---------- stap 1: woorden ----------
  function toonWoorden() {
    const kaarten = les.woorden.map((w) => {
      SRS.voegToe('w:' + w.nl, { soort: 'w', nl: w.nl, en: w.en, beeld: w.beeld || '' });
      const zin = el('div', { class: 'zin', hidden: true }, App.woorden(w.zin, nieuw));
      const en = App.kaartBetekenis(w);
      const kaart = el('div', { class: 'wkaart' },
        App.kaartBeeld(w),
        el('div', { class: 'nl' }, App.afbreek(w.nl), Woordspel.stipjesVan(w.nl)),
        zin, en,
        el('div', { class: 'knoppen', style: 'justify-content:center' },
          el('button', { class: 'rond', title: 'luister', onclick: (e) => { e.stopPropagation(); Spraak.zeg(zin.hidden ? w.nl : w.zin); } }, App.teken('luid')),
          el('button', { class: 'rond', title: 'vertaling', 'aria-label': 'vertaling', onclick: (e) => { e.stopPropagation(); en.hidden = !en.hidden; } }, App.teken('vertaal')), App.bewaarKnop(w.nl)));
      kaart.addEventListener('click', (e) => { if (e.target.closest('.w')) return; zin.hidden = !zin.hidden; kaart.classList.toggle('om', !zin.hidden); });
      return kaart;
    });
    pagina.append(
      el('h2', { en: 'words' }, '1. Woorden'),
      el('p', { class: 'zacht', en: 'Tap a card for a sentence.' }, 'Tik op een kaart: u ziet een zin.'),
      el('div', { class: 'wkaarten' }, kaarten),
      Woordspel.lesSpel(les.woorden),
      el('div', { class: 'knoppen' }, knopVerder()));
  }

  // ---------- stap 2: lees + vraag ----------
  function toonTekst(ti) {
    const t = les.teksten[ti];
    const eigen = vragen.filter((q) => q.ti === ti);
    const eersteNr = vragen.findIndex((q) => q.ti === ti);
    const fris = vers || new Set();
    vers = null;
    const antwoord = (nr) => (fris.has(nr) ? null : stand.antwoorden[nr]);
    // na een vraag: de volgende; bij opnieuw proberen alleen de foute (daarna de uitslag)
    const herkans = fris.size > 0;
    const daarna = (k) => { if (!herkans) return k + 1; const j = eigen.findIndex((_, i) => i > k && fris.has(eersteNr + i)); return j < 0 ? eigen.length : j; };
    const tekstDoel = el('div');
    const vraagDoel = el('div');
    const onder = el('div');
    const nav = el('div');
    pagina.append(...[
      el('h2', { en: 'read, then answer' }, 'Lees en kies'),
      les.trede >= 4 ? el('p', { class: 'zacht klein', en: 'Read the question first. Then the text.' }, 'Lees eerst de vraag. Lees daarna de tekst.') : null,
      tekstDoel, nav, vraagDoel, onder].filter(Boolean)); // append(null) zou het woord "null" tonen
    Lezen.tekst(tekstDoel, t, { nieuw });

    function toonVraag(k) {
      onder.textContent = '';
      if (k >= eigen.length) return stand.geteld ? naarUitslag() : verder(); // de les was al klaar: u verbeterde een vraag, terug naar de uitslag
      const nr = eersteNr + k;
      const v = eigen[k].v;
      const al = antwoord(nr);
      // bij meer vragen over één tekst: 1 2 3, tik om een vorige vraag terug te zien
      const tekenNav = () => { nav.textContent = ''; if (eigen.length > 1) nav.append(App.vraagKnoppen(eigen.length, k, (i) => { const a = antwoord(eersteNr + i); return a == null ? null : a === 0 ? 'goed' : 'fout'; }, toonVraag)); };
      tekenNav();
      const blok = Lezen.vraag(vraagDoel, v, {
        nieuw,
        gekozen: al == null ? undefined : al,
        toonGoed: al != null,
        op: (keuze) => { stand.antwoorden[nr] = keuze; fris.delete(nr); bewaar(); blok.teken(keuze, true); tekenNav(); balk(); na(keuze, true); },
      });
      Lezen.markeer(tekstDoel, null);
      if (al != null) na(al);
      function na(keuze, nieuwAntwoord) {
        Lezen.markeer(tekstDoel, v.b, nieuwAntwoord, v.b2); // een nieuw antwoord: niet naar de gele zin springen, de uitslag komt in beeld (hieronder)
        onder.textContent = '';
        const knop = el('button', { class: 'knop', en: 'next', onclick: () => toonVraag(daarna(k)) }, 'Verder');
        onder.append(...[
          el('p', { class: 'uitslag ' + (keuze === 0 ? 'goed' : 'fout'), en: keuze === 0 ? 'right' : 'Not right. The right answer is green.' }, keuze === 0 ? '✔ Goed!' : '✘ Niet goed. Het goede antwoord is groen.'),
          // waarom: de gele zin nog een keer, hier bij de antwoorden, en wat die met de vraag te maken heeft
          // goed geantwoord en gaat de pagina vanzelf verder (Instellingen)? Dan geen uitleg: er is geen tijd om hem te lezen
          keuze === 0 && nieuwAntwoord && App.instellingen().door ? null : App.waarom({ zin: Lezen.bewijs(t, v), zinEn: v.b_en, w: v.w, wEn: v.w_en, nieuw }),
          v.b ? null : App.vertaling((t.tekst_en || []).filter(Boolean).join(' ')), // een plaatje kiezen bij een zin: wat de zin betekent
          el('div', { class: 'knoppen' }, knop,
            keuze === 0 ? null : App.opnieuwKnop(() => { stand.antwoorden[nr] = null; bewaar(); balk(); toonVraag(k); }))].filter(Boolean));
        if (nieuwAntwoord) Lezen.inBeeld(onder, tekstDoel.querySelector('.zin.hl')); // op een telefoon stonden Niet goed en Verder onder het scherm
        if (nieuwAntwoord && keuze === 0) App.goed(knop);
      }
    }
    // eerste vraag van deze tekst die nog niet beantwoord is (of opnieuw open is)
    let k = eigen.findIndex((_, i) => antwoord(eersteNr + i) == null);
    toonVraag(k < 0 ? eigen.length - 1 : k);
  }

  // ---------- stap 3: onthoud ----------
  function toonOnthoud() {
    les.onthoud.forEach((z, i) => SRS.voegToe(`z:${les.id}:${i}`, { soort: 'z', zin: z, les: les.id }));
    pagina.append(
      el('h2', { en: 'remember' }, '3. Onthoud'),
      el('p', { class: 'zacht', en: 'These three sentences come back tomorrow with a gap. Read them aloud once.' }, 'Deze drie zinnen komen morgen terug met een gat. Lees ze één keer hardop.'),
      el('div', { class: 'kaart' }, les.onthoud.map((z, i) => {
        const [voor, woord, na] = z.split(/[{}]/);
        const hele = voor + woord + na;
        // het gele woord is ook een gewoon woord: een klik geeft het kaartje met luister, vertaling en bewaar
        // met de vertaling eronder: met de hulp aan meteen, anders achter de knop (les.onthoud_en)
        return el('div', { class: 'onthoud-zin' }, el('p', {}, App.woorden(voor, nieuw), el('span', { class: 'gatwoord' }, App.woorden(woord, nieuw)), App.woorden(na, nieuw), ' ',
          el('button', { class: 'rond', title: 'luister', onclick: () => Spraak.zeg(hele) }, App.teken('luid'))),
          App.vertaling((les.onthoud_en || [])[i]));
      })),
      el('div', { class: 'knoppen' }, knopVerder('Klaar', 'done')));
  }

  // ---------- stap 4: klaar ----------
  function toonKlaar() {
    const goed = vragen.filter((_, i) => stand.antwoorden[i] === 0).length;
    const totaal = vragen.length;
    const oud = Lezen.P.lessen[les.id] || { beste: 0, keer: 0 };
    // rondgekeken in een les die al gehaald is, en niet alle vragen gemaakt: geen nieuwe score
    if (App.bladert(stand, oud) && vragen.some((_, i) => stand.antwoorden[i] == null)) {
      const volgende = index[index.findIndex((l) => l.id === les.id) + 1], weg = () => App.schrijf('lezen-bezig', null);
      return pagina.append(App.alGehaald(oud, [
      volgende ? el('a', { class: 'knop', href: `les.html?les=${volgende.id}`, en: 'next lesson', onclick: weg }, `Volgende les: ${volgende.id}`) : null,
      el('button', { class: 'knop licht', en: 'do the lesson again', onclick: () => { weg(); location.reload(); } }, 'Doe de les opnieuw'),
      el('a', { class: 'knop licht', href: 'index.html', en: 'all lessons', onclick: weg }, 'Alle lessen')]));
    }
    // stappen overgeslagen: eerst de open vragen
    const open = vragen.findIndex((_, i) => stand.antwoorden[i] == null);
    if (open >= 0 && !stand.geteld && !stand.toch) stand.stap = vragen[open].ti + 1, bewaar(); // "Ga verder" gaat dan naar de eerste open vraag
    if (open >= 0 && !stand.geteld && !stand.toch) return pagina.append(App.nogOpen(vragen.filter((_, i) => stand.antwoorden[i] != null).length, totaal, () => ga(vragen[open].ti + 1), () => { stand.toch = true; stand.stap = stappen.length - 1; bewaar(); toon(); }));
    if (!stand.geteld) {
      App.tel('les.klaar', goed / totaal >= 0.8 ? 'gehaald' : 'niet'); // de eerste uitslag van deze poging
      Lezen.P.lessen[les.id] = { score: goed, beste: Math.max(oud.beste, goed), totaal, keer: oud.keer + 1, datum: new Date().toISOString().slice(0, 10), sec: Math.round((Date.now() - stand.start) / 1000) };
      Lezen.bewaar();
      stand.geteld = true;
      bewaar();
    } else if (Lezen.P.lessen[les.id] && goed > Lezen.P.lessen[les.id].score) { // een foute vraag verbeterd: de score gaat omhoog, het is geen nieuwe poging
      Object.assign(Lezen.P.lessen[les.id], { score: goed, beste: Math.max(oud.beste, goed) });
      Lezen.bewaar();
    }
    const gehaald = goed / totaal >= 0.8;
    // elke foute vraag een knop "Vraag 3: Zij gaat met de fiets…" (de vraag, of de tekst als de vraag een plaatje is). Een tik opent
    // die vraag opnieuw, zonder het groene antwoord, en daarna komt u hier terug.
    const fout = vragen.map((q, nr) => ({ q, nr })).filter((x) => stand.antwoorden[x.nr] != null && stand.antwoorden[x.nr] !== 0).map(({ q, nr }) => ({
      naam: `Vraag ${nr + 1}`, kort: q.v.v || ((les.teksten[q.ti].tekst || []).find((r) => r.trim()) || '').replace(/^[#-] /, '').replace(/ \| /g, ', '),
      ga: () => { vers = new Set([nr]); ga(q.ti + 1); } }));
    const plek = index.findIndex((l) => l.id === les.id);
    const volgende = index[plek + 1];
    const opnieuw = el('button', { class: 'knop licht', en: 'again', onclick: () => { App.schrijf('lezen-bezig', null); location.reload(); } }, 'Nog een keer');
    pagina.append(
      el('div', { class: 'kaart midden' },
        el('div', { class: 'groot' }, `${goed} / ${totaal}`),
        // niet gehaald: eerst wat goed ging, dan hoeveel er nog bij moeten en hoe (rustig, geen rood alarm)
        gehaald ? el('p', { class: 'uitslag goed', en: 'Passed. Well done!' }, '✔ Gehaald. Goed gedaan!')
          : [/* geen groene regel met een vinkje: die leek op "Gehaald", en het getal staat er al */
            fout.length ? App.nogNodig(Math.ceil(totaal * 4 / 5) - goed)
              : el('p', { class: 'uitslag', en: 'That many right answers is enough to pass. Try again!' }, `${Math.ceil(totaal * 4 / 5)} goed is genoeg. Probeer het nog een keer!`)],
          App.lesVoortgang('lezen', index.length, gehaald),
        App.foutKnoppen(fout, gehaald),
        les.trede >= 4 ? el('p', { class: 'zacht klein', en: 'time' }, `Tijd: ${Math.floor(Lezen.P.lessen[les.id].sec / 60)} min ${Lezen.P.lessen[les.id].sec % 60} s`) : null,
        el('p', { class: 'zacht klein les-morgen', en: 'Tomorrow: review the words and sentences.' }, 'Morgen: herhaal de woorden en de zinnen.'),
        el('div', { class: 'knoppen', style: 'justify-content:center' },
          gehaald && volgende ? el('a', { class: 'knop', href: `les.html?les=${volgende.id}`, en: 'next lesson', onclick: () => App.schrijf('lezen-bezig', null) }, `Volgende les: ${volgende.id}`) : null,
          opnieuw,
          el('a', { class: 'knop licht', href: 'index.html', en: 'all lessons', onclick: () => App.schrijf('lezen-bezig', null) }, 'Alle lessen'))));
  }

  function toon() {
    App.sluitPop();
    pagina.textContent = '';
    stand.stap = Math.max(0, Math.min(stand.stap, stappen.length - 1));
    stand.max = Math.max(stand.max || 0, stand.stap, App.vrijTot(Lezen.P.lessen[les.id], stappen.length)); // een les die u al haalde is helemaal open
    stand.ver = Math.max(stand.ver || 0, stand.stap);
    (stand.was = stand.was || Object.fromEntries(Array.from({ length: stand.ver }, (_, i) => [i, 1])))[stand.stap] = 1;
    balk();
    const s = stappen[stand.stap];
    if (s.soort === 'woorden') toonWoorden();
    else if (s.soort === 'tekst') toonTekst(s.ti);
    else if (s.soort === 'onthoud') toonOnthoud();
    else toonKlaar();
    window.scrollTo(0, 0);
  }
  toon();
})();
