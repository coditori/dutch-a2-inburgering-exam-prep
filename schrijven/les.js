// Eén sjabloon voor alle lessen: les.html?les=S01 laadt lessons/S01.json
// Een les = woorden + een rij oefeningen. Soorten: typ, tegels, gat, formulier, opdracht (voorbeeld, bouw, schrijf, papier), set.
(async () => {
  const { el } = App;
  const id = new URLSearchParams(location.search).get('les') || 'S01';
  const pagina = document.getElementById('pagina');
  let les, index;
  try { [les, index] = await Promise.all([Schrijven.json(`lessons/${id}.json`), Schrijven.json('lessons/index.json')]); }
  catch (e) { App.tel('les.laadfout'); App.bestaatNiet(pagina, false, 'index.html'); return; }
  document.title = `Schrijven: ${les.id} ${les.titel}`;
  App.kop(`${les.id}: ${les.titel}`, 'index.html'); // maakt ook elk woord op de pagina klikbaar
  const nieuw = new Set((les.woorden || []).map((w) => App.lemmaNr(w.nl)).filter((n) => n >= 0));

  // stappen maken
  const stappen = [];
  if ((les.woorden || []).length || les.uitleg) stappen.push({ soort: 'begin' });
  les.oefeningen.forEach((o, nr) => {
    if (o.soort === 'opdracht') (o.stappen || ['voorbeeld', 'bouw', 'schrijf', 'papier']).forEach((s) => stappen.push({ soort: s, o, nr }));
    else stappen.push({ soort: o.soort, o, nr });
  });
  stappen.push({ soort: 'klaar' });
  const telt = les.oefeningen.map((o, nr) => nr).filter((nr) => les.oefeningen[nr].soort !== 'set');

  let stand = App.lees('schrijven-bezig', null);
  if (!stand || stand.les !== id) stand = { les: id, stap: 0, uitslag: {}, tekst: {}, start: Date.now() };
  const bewaar = () => App.schrijf('schrijven-bezig', stand);
  // "Oefen de foute": een ronde met alleen de oefeningen die niet de eerste keer goed waren. stand.ronde (mag weg) = { nrs, uitslag, stap, max }:
  // de nummers van die oefeningen, het eerste antwoord in de ronde, en waar de leerling in de ronde is. stand.stap, max, ver en sprong
  // blijven van de hele les; in een ronde lopen de balk, Vorige / Volgende en Verder over de stappen van de ronde (een schrijfopdracht: alleen Schrijf).
  const fout = () => telt.filter((nr) => stand.uitslag[nr] !== true);
  const rondeStappen = (nrs) => [...stappen.filter((s) => nrs.includes(s.nr) && (s.o.soort !== 'opdracht' || s.soort === 'schrijf')), { soort: 'klaar' }];
  const actief = () => (stand.ronde ? rondeStappen(stand.ronde.nrs) : stappen);
  const plek = () => stand.ronde || stand;
  const verder = () => { plek().stap++; bewaar(); toon(); };
  // Wat al af is, staat er af als de leerling terugkomt (Vorige, de balk, de pagina opnieuw laden). Per oefening nr:
  //   uitslag[nr]  de oefening is af (true = de eerste keer goed: de score)
  //   deel[nr]     een deel is al af: { g1 } de tegels of het gat vóór "Typ de zin" (g1 = de eerste keer goed),
  //                { bouw } het aantal gebouwde zinnen van een schrijfopdracht, { waarden } het goed ingevulde formulier
  // In een ronde van "Oefen de foute" staan ze in stand.ronde: daar beginnen ze leeg, dus de oefening begint opnieuw.
  // Een lesstand van vóór stand.deel heeft geen deel: dan telt alleen uitslag.
  const uitslagen = () => (stand.ronde ? stand.ronde.uitslag : stand.uitslag);
  const deelVan = (nr) => (plek().deel || {})[nr] || {};
  const zetDeel = (nr, x) => { const p = plek(); p.deel = p.deel || {}; p.deel[nr] = Object.assign({}, p.deel[nr], x); bewaar(); };
  // "Opnieuw" bij een oefening die af is: dezelfde oefening nog een keer, leeg. De score blijft zoals hij is (metVerder telt alleen de eerste keer).
  const opnieuwKnop = () => el('button', { class: 'knop licht', en: 'again', onclick: () => toon(true) }, App.teken('opnieuw'), 'Opnieuw');

  // de balk is klikbaar: terug naar elke stap waar u al was (stand.max)
  const NAAM = { begin: [(les.woorden || []).length ? 'Woorden' : 'De regel', (les.woorden || []).length ? 'words' : 'the rule'], typ: ['Typ de zin', 'type the sentence'], tegels: ['Maak de zin', 'make the sentence'], gat: ['Kies het woord', 'choose the word'],
    formulier: ['Vul het formulier in', 'fill in the form'], voorbeeld: ['Voorbeeld', 'example'], bouw: ['Maak de zinnen', 'make the sentences'], schrijf: ['Schrijf', 'write your own text'], papier: ['Papier', 'write it by hand'], set: ['Oefenexamen', 'practice exam'], klaar: ['Uitslag', 'result'] };
  const balk = () => {
    const lijst = actief(), p = plek();
    const gedaan = (i) => { const s = lijst[i]; return s.nr != null && telt.includes(s.nr) && !['voorbeeld', 'papier'].includes(s.soort) ? (s.soort === 'bouw' ? uitslagen()[s.nr] != null || (deelVan(s.nr).bouw || 0) >= s.o.taak.punten.length : uitslagen()[s.nr] != null) : (p.was ? !!p.was[i] : i <= (p.ver || 0)); };
    App.balk({ gedaan, n: lijst.length, nu: p.stap, max: p.max, // de uitslag gaat open bij de laatste oefening: wie daar vastloopt, moet niet eerst foutloos typen
      open: lijst.length - (lijst[lijst.length - 1].soort === 'klaar' && p.stap < lijst.length - 2 && !(p.max >= lijst.length - 1) ? 2 : 1), namen: lijst.map((s) => NAAM[s.soort]), ga: (i) => { if (!stand.ronde) App.sprong(stand, i); p.stap = i; bewaar(); toon(); },
      opnieuw: telt.length && lijst[p.stap].soort !== 'klaar' ? opnieuw : null });
  };
  // het teken "Begin opnieuw" in de balk: een schone poging vanaf de eerste oefening. Al iets gedaan? Dan eerst één vraag.
  // De bewaarde uitslag van de les (Schrijven.P) blijft zoals hij is; de nieuwe poging telt pas bij het eindscherm.
  async function opnieuw() {
    const iets = Object.keys(stand.uitslag || {}).length || Object.keys(stand.deel || {}).length || Object.values(stand.tekst || {}).some((t) => String(t || '').trim()) || stand.ronde;
    if (iets && !(await App.bevestig({ titel: 'Opnieuw beginnen?', titelEn: 'start over', tekst: 'Uw antwoorden in deze les gaan weg. Uw beste score blijft.',
      en: 'Your answers in this lesson are removed. Your best score stays.', ja: 'Opnieuw', jaEn: 'start over' }))) return;
    App.tel('les.opnieuw');
    stand = { les: id, stap: Math.max(0, stappen.findIndex((s) => s.soort !== 'begin')), uitslag: {}, tekst: {}, start: Date.now() };
    bewaar(); toon();
  }
  const knopVerder = (uit) => el('div', { class: 'knoppen' }, el('button', { class: 'knop', en: 'next', disabled: !!uit, onclick: verder }, 'Verder'));
  function metVerder(nr) {
    const uit = stand.ronde ? stand.ronde.uitslag : stand.uitslag; // in een ronde telt het eerste antwoord in de ronde; goed is dan ook goed voor de les
    const rij = knopVerder(uit[nr] == null);
    // deel.mis = de eerste keer was fout, ook als de leerling daarna de pagina sloot: dan telt het goede antwoord niet als "de eerste keer goed"
    return { rij, af: (ok) => { const goed = ok && !deelVan(nr).mis; if (uit[nr] == null) { uit[nr] = !!goed; if (goed) stand.uitslag[nr] = true; bewaar(); } rij.firstChild.disabled = false; } };
  }
  const kopje = (s) => pagina.append(el('p', { class: 'zacht klein oefening-nr' }, `Oefening ${s.nr + 1} van ${les.oefeningen.length}`));

  function toonBegin() {
    // les.kop (mag weg) = een andere kop dan "De regel"; les.zinnen = de zinnen waar de uitleg over gaat, elk met een luisterknop
    if (les.uitleg) pagina.append(el('div', { class: 'kaart' }, el('h3', { en: les.kop ? les.kop.en : 'the rule' }, les.kop ? les.kop.nl : 'De regel'), les.uitleg.map((u) => el('p', { en: u.en || '' }, App.woorden(u.nl, nieuw))),
      les.zinnen ? el('ul', { class: 'les-zinnen' }, les.zinnen.map((z) => el('li', {}, el('span', { class: 'zin' }, App.woorden(z, nieuw)), App.luisterKnop(() => Spraak.zeg(z), 'luister naar de zin')))) : null, App.gramLinks(les.id)));
    if ((les.woorden || []).length) {
      pagina.append(el('h2', { en: 'new words' }, 'Nieuwe woorden'),
        el('p', { class: 'zacht', en: 'Click a card for a sentence.' }, 'Tik op een kaart: u ziet een zin.'),
        el('div', { class: 'wkaarten' }, les.woorden.map((w) => {
          SRS.voegToe('w:' + w.nl, { soort: 'w', nl: w.nl, en: w.en, beeld: w.beeld || '' });
          const zin = el('div', { class: 'zin', hidden: true }, App.woorden(w.zin || '', nieuw));
          const en = App.kaartBetekenis(w);
          const kaart = el('div', { class: 'wkaart' }, App.kaartBeeld(w), el('div', { class: 'nl' }, App.afbreek(w.nl), Woordspel.stipjesVan(w.nl)), zin, en,
            el('div', { class: 'knoppen', style: 'justify-content:center' },
              el('button', { class: 'rond', title: 'luister', onclick: (e) => { e.stopPropagation(); Spraak.zeg(w.nl); } }, App.teken('luid')),
              el('button', { class: 'rond', title: 'vertaling', 'aria-label': 'vertaling', onclick: (e) => { e.stopPropagation(); en.hidden = !en.hidden; } }, App.teken('vertaal')), App.bewaarKnop(w.nl)));
          kaart.addEventListener('click', (e) => { if (e.target.closest('.w')) return; zin.hidden = !zin.hidden; kaart.classList.toggle('om', !zin.hidden); });
          return kaart;
        })), Woordspel.lesSpel(les.woorden));
    }
    pagina.append(knopVerder(false));
  }

  // fris: via "Opnieuw": de oefening leeg, ook als hij al af is
  function toonOefening(s, fris) {
    kopje(s);
    const o = s.o, nr = s.nr;
    const m = metVerder(nr);
    const rij = m.rij;
    const af = (goed) => { m.af(goed); App.goed(rij.firstChild); }; // af komt na elk goed antwoord: melding en vanzelf verder, ook na een fout. goed = de eerste keer goed (de score)
    const telt = () => uitslagen()[nr] == null; // nog niet af: wat de leerling doet, wordt bewaard
    const deel = fris ? {} : deelVan(nr);
    let al = !fris && !telt(); // al af: alles staat er opgelost
    if (al && s.soort === 'formulier' && !deel.waarden) al = false; // af in een oude stand, zonder de waarden: een leeg formulier (Verder is aan)
    const vak = el('div');
    vak.addEventListener('mis', () => { if (telt() && !deelVan(nr).mis) zetDeel(nr, { mis: true }); }); // Schrijven.typ, tegels, gat en formulier melden een fout antwoord
    pagina.append(vak);
    if (o.uitleg) vak.append(el('p', { en: o.en || '' }, el('b', {}, App.woorden(o.uitleg, nieuw))));
    if (s.soort === 'typ') Schrijven.typ(vak, Object.assign({}, o, { opgelost: al }), af);
    else if (s.soort === 'gat' || s.soort === 'tegels') {
      // twee delen: eerst het gat of de tegels, dan de hele zin typen (o.typ === false: alleen het eerste deel)
      const tweede = (g1, nu, eigen) => { // eigen = de zin die de leerling met de tegels maakte (een andere goede volgorde mag)
        if (o.typ === false) { if (nu) af(g1); return; }
        const d = el('div', { style: 'margin-top:var(--s-16)' });
        vak.append(d);
        Schrijven.typ(d, s.soort === 'gat' ? { toon: o.zin.replace(/[{}]/g, ''), vraag: 'Typ nu de hele zin.', opgelost: al } : { toon: eigen || o.zin, ook: [o.zin, ...(o.ook || [])], geheugen: true, opgelost: al }, (g2) => af(g1 && g2));
        if (nu) Schrijven.inBeeld(d); // het nieuwe deel in beeld, onder de vaste balk met Verder
      };
      const eerste = al || deel.g1 != null; // het eerste deel is al af
      const na1 = (g1, eigen) => { if (telt() && o.typ !== false) zetDeel(nr, eigen && eigen !== o.zin ? { g1, eigen } : { g1 }); tweede(g1, true, eigen); };
      if (s.soort === 'gat') Schrijven.gat(vak, o, na1, eerste);
      else Schrijven.tegels(vak, o.zin, na1, null, eerste, o.ook);
      if (eerste) tweede(al || deel.g1, false, deel.eigen);
    } else if (s.soort === 'formulier') Schrijven.formulier(vak, o, (goed, waarden) => { if (telt()) zetDeel(nr, { waarden }); af(goed); }, null, al ? deel.waarden : null);
    if (al) rij.append(opnieuwKnop());
    pagina.append(rij);
  }

  const gezien = (o) => !o.stappen || o.stappen.includes('voorbeeld'); // de hele opdracht stond al bij het voorbeeld
  function toonVoorbeeld(s) {
    kopje(s);
    const t = s.o.taak;
    pagina.append(el('h2', { en: 'example: task and model answer' }, 'Voorbeeld'),
      el('p', { class: 'zacht', en: 'Look at the colours: each colour is one sentence.' }, 'Kijk naar de kleuren: elke kleur is één zin.'),
      Schrijven.taakKaart(t, { kleur: true }), el('h3', { class: 'deelkop', en: 'a good answer' }, 'Een goed antwoord'), Schrijven.modelKaart(t, true), knopVerder(false));
  }
  // Bouw: de zinnen van het voorbeeld één voor één met tegels. Een gebouwde zin blijft staan, de volgende komt eronder.
  function toonBouw(s, fris) {
    kopje(s);
    const t = s.o.taak, n = t.punten.length;
    pagina.append(el('h2', { en: 'make the sentences' }, 'Maak de zinnen'), Schrijven.taakKaart(t, { kleur: true, gezien: gezien(s.o) && 'dicht' }));
    // al gebouwd: deel.bouw, of alles als de opdracht al af is (ook in een oude stand zonder deel). Opnieuw (fris): leeg, Verder blijft aan.
    const al = fris ? 0 : stand.uitslag[s.nr] != null ? n : Math.min(n, deelVan(s.nr).bouw || 0);
    const vak = el('div');
    const rij = knopVerder(!fris && al < n);
    pagina.append(vak, rij);
    // een briefje met een plaatje per zin: "🧹 Zin 1", in de kleur van dat plaatje
    const beeld = (k) => (t.plaatjes && t.plaatjes.length === n ? Schrijven.beeldVan(t.plaatjes[k]) + ' ' : '');
    const woord = (k) => (t.plaatjes && t.plaatjes.length === n && t.plaatjes[k].woord ? Schrijven.plaatjeWoord(t.plaatjes[k].woord) : null); // de opdracht is dicht: het woord van het plaatje staat bij de zin
    const zin = (k, gedaan) => {
      const d = el('div', { class: 'bouwzin' }, el('p', { en: t.punten[k].p_en }, el('span', { class: Schrijven.kleur(k) }, t.punten[k].p || `${beeld(k)}Zin ${k + 1}`)), woord(k));
      vak.append(d);
      Schrijven.tegels(d, t.punten[k].model, () => { if (!fris) zetDeel(s.nr, { bouw: Math.max(k + 1, deelVan(s.nr).bouw || 0) }); setTimeout(() => volgende(k + 1, true), 700); }, null, gedaan, t.punten[k].ook);
      return d;
    };
    const volgende = (k, nu) => {
      if (!vak.isConnected) return; // de leerling ging al verder
      if (k >= n) {
        const klaar = el('p', { class: 'uitslag goed', en: 'All sentences are done.' }, '✔ Alle zinnen zijn klaar.');
        vak.append(klaar);
        rij.firstChild.disabled = false;
        if (!nu && !fris) rij.append(opnieuwKnop());
        if (nu) Schrijven.inBeeld(klaar);
        return;
      }
      const d = zin(k, false);
      if (nu) Schrijven.inBeeld(d);
    };
    for (let k = 0; k < al; k++) zin(k, true);
    volgende(al, false);
  }
  function toonSchrijf(s) {
    kopje(s);
    const t = s.o.taak;
    const { rij, af } = metVerder(s.nr);
    const al = uitslagen()[s.nr] != null; // al af: het voorbeeld en de controle van uw tekst staan er meteen
    const model = el('div', { hidden: !al }, el('p', { class: 'zacht', en: 'A model answer. Yours may be different.' }, 'Een voorbeeld. Uw antwoord mag anders zijn.'), Schrijven.modelKaart(t, true));
    pagina.append(el('h2', { en: 'now write your own answer' }, 'Schrijf'), Schrijven.taakKaart(t, { kleur: true, gezien: gezien(s.o) && 'kort' }));
    const vak = el('div');
    pagina.append(vak);
    Schrijven.schrijfvak(vak, t, { kader: s.o.kader, bewaard: stand.tekst[s.nr], nagekeken: al, opInvoer: (v) => { stand.tekst[s.nr] = v; bewaar(); } }, (goed) => { if (goed) { af(true); model.hidden = false; const knop = pagina.querySelector('.toon-voorbeeld'); if (knop) knop.remove(); } }); // het voorbeeld staat er nu: de knop met "dan telt deze oefening niet" gaat weg. // verbeteren mag: de oefening telt als goed als de controle goed is zonder het voorbeeld
    pagina.append(al ? '' : el('div', { class: 'toon-voorbeeld' }, el('div', { class: 'knoppen' }, el('button', { class: 'knop licht', en: 'show the model answer', onclick: (e) => { model.hidden = false; e.currentTarget.closest('.toon-voorbeeld').remove(); af(false); } }, 'Toon het voorbeeld')),
      el('p', { class: 'zacht klein', en: 'If you look at the example, this exercise does not count.' }, 'Kijkt u naar het voorbeeld? Dan telt deze oefening niet.')), model, rij);
  }
  function toonPapier(s) {
    kopje(s);
    const t = s.o.taak, tekst = stand.tekst[s.nr];
    const VRAAG = 'Corrigeer deze tekst op A2-niveau. Leg elke fout kort uit in simpel Nederlands.';
    // voor de chatbot: de vraag, de opdracht (met wat er bij elk punt of plaatje moet gebeuren) en de eigen tekst, in één keer
    const voorAI = () => [VRAAG, '', `Opdracht: ${t.kop}. ${t.situatie}`, ...t.punten.map((p, i) => p.p || ((t.plaatjes || [])[i] || {}).nl).filter(Boolean).map((r) => '- ' + r), '', 'Mijn tekst:', tekst].join('\n');
    pagina.append(...[el('h2', { en: 'the exam is on paper: write it by hand' }, 'Papier'),
      el('p', { en: 'Take pen and paper. Write your answer again by hand. Then tick the list.' }, 'Pak een pen en papier. Schrijf uw antwoord nog een keer met de hand. Kijk daarna naar de lijst.'),
      Schrijven.taakKaart(t, { gezien: 'kort' }), tekst ? el('div', { class: 'brief' }, App.kopieerKnop(() => tekst, 'eigen'), Schrijven.regels(tekst)) : null, Schrijven.vinklijst(),
      el('details', { class: 'kaart' }, el('summary', { en: 'optional: real feedback from an AI chatbot' }, 'Wilt u echte feedback?'),
        el('p', { class: 'klein', en: 'Copy this line and your text into Claude or ChatGPT.' }, 'Kopieer deze regel en uw tekst naar Claude of ChatGPT:'),
        el('p', { class: 'klein' }, el('code', {}, VRAAG)),
        tekst ? App.kopieerKnop(voorAI, 'ai', 'Kopieer alles', 'the line, the task and your text') : null),
      knopVerder(false)].filter(Boolean)); // append(null) zou het woord "null" tonen
  }
  function toonSet(s) {
    const r = (Schrijven.P.toets[s.o.goed] || []).slice(-1)[0];
    pagina.append(el('div', { class: 'kaart' },
      el('h3', {}, App.woorden(s.o.uitleg)),
      el('p', { en: 'Four tasks, 40 minutes, with pen and paper. Like the real exam.' }, 'Vier opdrachten, 40 minuten, met pen en papier. Net als het echte examen.'),
      r ? el('p', { class: 'uitslag goed' }, `✔ Gedaan op ${r.datum}: ${r.score} van ${r.totaal} punten van de lijst.`) : null,
      el('div', { class: 'knoppen' }, el('a', { class: 'knop', href: `toets/toets.html?t=${s.o.goed}&les=${les.id}` }, `Naar ${s.o.goed === 'A' ? 'set A' : 'set ' + s.o.goed}`), el('a', { class: 'knop licht', href: 'index.html' }, 'Alle lessen'))));
  }

  function toonKlaar() {
    const goed = telt.filter((nr) => stand.uitslag[nr]).length;
    const totaal = telt.length;
    const oud = Schrijven.P.lessen[les.id] || { beste: 0, keer: 0 };
    // rondgekeken in een les die al gehaald is (stappen overgeslagen in de balk): geen nieuwe score
    if (App.bladert(stand, oud)) {
      const volgende = index[index.findIndex((l) => l.id === les.id) + 1], weg = () => App.schrijf('schrijven-bezig', null);
      return pagina.append(App.alGehaald(oud, [
      volgende ? el('a', { class: 'knop', href: `les.html?les=${volgende.id}`, en: 'next lesson', onclick: weg }, `Volgende les: ${volgende.id}`) : null,
      el('button', { class: 'knop licht', en: 'do the lesson again', onclick: () => { weg(); location.reload(); } }, 'Doe de les opnieuw'),
      el('a', { class: 'knop licht', href: 'index.html', en: 'all lessons', onclick: weg }, 'Alle lessen')]));
    }
    // stappen overgeslagen: eerst de open oefeningen
    const open = telt.filter((nr) => stand.uitslag[nr] == null);
    if (open.length && !stand.ronde && !stand.geteld && !stand.toch) stand.stap = stappen.findIndex((s) => s.nr === open[0]), bewaar(); // "Ga verder" gaat dan naar de eerste open oefening
    if (open.length && !stand.ronde && !stand.geteld && !stand.toch) return pagina.append(App.nogOpen(totaal - open.length, totaal, () => { stand.stap = stappen.findIndex((s) => s.nr === open[0]); bewaar(); toon(); }, () => { stand.toch = true; stand.stap = stappen.length - 1; bewaar(); toon(); }));
    if (!stand.geteld) {
      App.tel('les.klaar', goed / totaal >= 0.8 ? 'gehaald' : 'niet'); // de eerste uitslag van deze poging
      Schrijven.P.lessen[les.id] = { score: goed, beste: Math.max(oud.beste, goed), totaal, keer: oud.keer + 1, datum: new Date().toISOString().slice(0, 10) };
      Schrijven.bewaar(); stand.geteld = true; bewaar();
    } else if (Schrijven.P.lessen[les.id] && goed > Schrijven.P.lessen[les.id].score) { // na "Oefen de foute": de score gaat omhoog, het is geen nieuwe poging
      Object.assign(Schrijven.P.lessen[les.id], { score: goed, beste: Math.max(Schrijven.P.lessen[les.id].beste, goed) });
      Schrijven.bewaar();
    }
    const ok = goed / totaal >= 0.8;
    const volgende = index[index.findIndex((l) => l.id === les.id) + 1];
    const weg = () => App.schrijf('schrijven-bezig', null);
    const rest = fout();
    const oefen = () => { // een nieuwe ronde met wat nog fout is; een schrijfopdracht begint leeg
      App.tel('les.fouten', ok ? 'gehaald' : 'niet');
      stand.ronde = { nrs: rest, uitslag: {}, deel: {}, stap: 0, max: 0 };
      rest.forEach((nr) => { if (les.oefeningen[nr].soort === 'opdracht') delete stand.tekst[nr]; });
      if (stand.eerst == null) stand.eerst = goed; // de score van de eerste keer
      bewaar(); toon();
    };
    pagina.append(el('div', { class: 'kaart midden' },
      el('div', { class: 'groot' }, `${goed} / ${totaal}`),
      stand.eerst != null && goed > stand.eerst ? el('p', { class: 'zacht', en: 'right the first time, and corrected' }, `${stand.eerst} de eerste keer goed, ${goed - stand.eerst} verbeterd.`)
        : el('p', { class: 'zacht', en: 'An answer counts when it is right the first time.' }, 'Een antwoord telt als het de eerste keer goed is.'),
      les.oefeningen.some((o) => o.soort === 'opdracht') ? el('p', { class: 'zacht', en: 'Your own text counts when you do not look at the example.' }, 'Uw eigen tekst telt als u niet naar het voorbeeld kijkt.') : null,
      // niet gehaald: eerst wat goed ging, dan hoeveel er nog bij moeten en hoe (rustig, geen rood alarm)
      ok ? el('p', { class: 'uitslag goed', en: 'Passed. Well done!' }, '✔ Gehaald. Goed gedaan!')
        : [/* geen groene regel met een vinkje: die leek op "Gehaald", en het getal staat er al */
          rest.length ? App.nogNodig(Math.ceil(totaal * 4 / 5) - goed)
            : el('p', { class: 'uitslag', en: 'That many right answers is enough to pass. Try again!' }, `${Math.ceil(totaal * 4 / 5)} goed is genoeg. Probeer het nog een keer!`)],
      App.lesVoortgang('schrijven', index.length, ok),
      el('div', { class: 'knoppen', style: 'justify-content:center' },
        ok && volgende ? el('a', { class: 'knop', href: `les.html?les=${volgende.id}`, en: 'next lesson', onclick: weg }, `Volgende les: ${volgende.id}`) : null,
        rest.length ? el('button', { class: 'knop oefen-fout' + (ok ? ' licht' : ''), en: 'practise the wrong ones', onclick: oefen }, 'Oefen uw fouten') : null,
        el('button', { class: 'knop licht', en: 'again', onclick: () => { weg(); location.reload(); } }, 'Nog een keer'),
        el('a', { class: 'knop licht', href: 'index.html', en: 'all lessons', onclick: weg }, 'Alle lessen'))));
  }

  function toon(fris) {
    App.sluitPop();
    pagina.textContent = '';
    const lijst = actief(), p = plek();
    p.stap = Math.max(0, Math.min(p.stap, lijst.length - 1));
    if (stand.ronde) p.max = Math.max(p.max || 0, p.stap); // een ronde heeft haar eigen balk
    else {
      stand.max = Math.max(stand.max || 0, stand.stap, App.vrijTot(Schrijven.P.lessen[les.id], stappen.length)); // een les die u al haalde is helemaal open
      stand.ver = Math.max(stand.ver || 0, stand.stap);
    }
    (p.was = p.was || Object.fromEntries(Array.from({ length: p.ver || 0 }, (_, i) => [i, 1])))[p.stap] = 1;
    balk();
    const s = lijst[p.stap];
    if (s.soort === 'begin') toonBegin();
    else if (s.soort === 'voorbeeld') toonVoorbeeld(s);
    else if (s.soort === 'bouw') toonBouw(s, fris === true);
    else if (s.soort === 'schrijf') toonSchrijf(s);
    else if (s.soort === 'papier') toonPapier(s);
    else if (s.soort === 'set') toonSet(s);
    else if (s.soort === 'klaar') toonKlaar();
    else toonOefening(s, fris === true);
    window.scrollTo(0, 0);
  }
  // een les met alleen een set (S23, S24): geen eindscherm, de toets schrijft de uitslag
  if (les.oefeningen.every((o) => o.soort === 'set')) { stappen.pop(); stand.stap = Math.min(stand.stap, stappen.length - 1); }
  toon();
})();
