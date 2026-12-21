// Gedeeld door alle pagina's van schrijven: voortgang, oefeningen (typen, tegels, gat, formulier) en de controle van een tekst.
window.Schrijven = (() => {
  const { el } = App;

  // ---------- voortgang ----------
  const P = Object.assign({ lessen: {}, toets: {}, trainers: {}, open: false }, App.lees('schrijven', {}));
  const bewaar = () => App.schrijf('schrijven', P);
  const gehaald = (id) => { const r = P.lessen[id]; return !!r && r.beste / r.totaal >= 0.8; };
  const isOpen = (lijst, i) => P.open || i === 0 || gehaald(lijst[i - 1].id);
  const naLes = (id) => P.open || !id || gehaald(id);
  async function json(pad) {
    const r = await fetch(pad, { cache: 'no-cache' });
    if (!r.ok) throw new Error(pad + ' niet gevonden');
    return r.json();
  }

  const strak = (s) => s.trim().replace(/\s+/g, ' ').replace(/[’‘]/g, "'");
  const los = (s) => App.kaal(strak(s)).replace(/[.,!?;:]/g, '');
  const MAANDEN = 'januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december';

  // één regel typen en vergelijken. geeft { invoer, kijk() -> 'goed' | 'bijna' | 'fout' }
  function vergelijk(invoer, goed) {
    const a = strak(invoer), b = strak(goed);
    if (a === b) return 'goed';
    return los(a) === los(b) ? 'bijna' : 'fout';
  }

  // ---------- elk woord op de pagina is klikbaar ----------
  // Een tik op een woord opent het kaartje (geluid, vertaling, Bewaar). Niet alleen in de opdracht, ook in de uitleg erboven, de voorbeelden
  // en de uitslag. klikbaar(vak) maakt alle woorden in het vak klikbaar en kijkt daarna mee: tekst die er later bij komt, doet vanzelf mee.
  // Niet: wat zelf al iets doet bij een tik (knop, link, vakje, woordkaart), een vertaling, de vraag voor de chatbot (code),
  // en het papier van het oefenexamen (.blad): op het examen is er ook geen woordenboek.
  const NIET_KLIKBAAR = 'button, a, label, input, textarea, select, summary, svg, code, .w, .wkaart, .blad, [data-hulp]';
  function klikbaar(vak) {
    const doe = (n) => {
      const e = n.nodeType === 3 ? n.parentElement : n;
      if (!e || !e.closest || e.closest(NIET_KLIKBAAR)) return;
      if (n.nodeType !== 3) { [...n.childNodes].forEach(doe); return; }
      const f = App.woorden(n.data);
      if (f.querySelector('.w')) n.replaceWith(f);
    };
    doe(vak);
    const kijker = new MutationObserver((lijst) => {
      lijst.forEach((m) => m.addedNodes.forEach((n) => { if (vak.contains(n)) doe(n); }));
      kijker.takeRecords(); // de eigen veranderingen niet nog een keer
    });
    kijker.observe(vak, { childList: true, subtree: true });
    return vak;
  }
  // Een brief of een lijst in regels: elke regel is een eigen zin (.zin). Zo hoort "Hallo Eva," niet bij de zin eronder als de leerling een woord bewaart.
  const regels = (tekst, klas) => tekst.split('\n').flatMap((r, i) => [i ? '\n' : null, r ? el('span', { class: 'zin' + (klas ? ' ' + klas : '') }, r) : null]);

  // ---------- na Controleer ----------
  // De cursor uit het vak van deze oefening: op een telefoon gaat het toetsenbord dan dicht en ziet de leerling de uitslag.
  // Een tik op het vak brengt de cursor terug.
  const uitVak = (...vakken) => { const a = document.activeElement; if (a && vakken.some((v) => v.contains(a))) a.blur(); };
  // Daarna de uitslag helemaal in beeld, met zo weinig mogelijk schuiven: niet onder de kop bovenaan of de balk met Verder
  // onderaan (telefoon); scrollIntoView ziet die balken niet. Staat hij al helemaal in beeld, dan schuift er niets.
  // Op een aanraakscherm eerst wachten tot het toetsenbord dicht is (visualViewport wordt groter), of hoogstens 0,6 s.
  // meteen: er was geen toetsenbord (tegels): niet wachten. Zo ook Schrijven.inBeeld, voor een nieuw deel van een oefening.
  function toonUitslag(e, meteen) {
    const vv = window.visualViewport;
    let gedaan = false;
    const doe = () => {
      if (gedaan) return;
      gedaan = true;
      if (vv) vv.removeEventListener('resize', doe);
      if (!e || !e.isConnected) return;
      let boven = 0, onder = 0;
      for (const x of document.querySelectorAll('body > *, body > header > *, #pagina > .knoppen')) {
        const pos = getComputedStyle(x).position;
        if ((pos !== 'fixed' && pos !== 'sticky') || x.contains(e)) continue;
        const b = x.getBoundingClientRect();
        if (!b.height || b.height > innerHeight / 3) continue;
        if (b.top <= 4) boven = Math.max(boven, b.bottom); else if (b.bottom >= innerHeight - 4) onder = Math.max(onder, innerHeight - b.top);
      }
      const r = e.getBoundingClientRect(), rand = 12;
      let dy = 0;
      if (r.top < boven) dy = r.top - boven - rand;
      else if (r.bottom > innerHeight - onder) dy = Math.min(r.bottom - innerHeight + onder + rand, r.top - boven - rand);
      if (dy) window.scrollBy({ top: dy, behavior: 'smooth' });
    };
    if (meteen) return setTimeout(doe, 0);
    if (vv) vv.addEventListener('resize', doe);
    setTimeout(doe, matchMedia('(pointer: coarse)').matches ? 600 : 100);
  }

  // ---------- oefening: typ de zin (overschrijven, uit het hoofd, of verbeteren) ----------
  // o = { toon, goed?, geheugen?, vraag?, opgelost? }   klaar(eersteKeerGoed)
  // o.opgelost: de leerling deed deze zin al. Hij staat er af: de goede zin in het vak, groen, zonder Controleer.
  // Controleer is pas aan als er iets in het vak staat: een lege tik (of Enter) kost geen poging.
  function typ(doel, o, klaar) {
    const goed = o.goed || o.toon;
    let pogingen = 0;
    const voorbeeld = el('div', { class: 'voorbeeld' }, App.woorden(o.toon));
    const invoer = el('input', { class: 'regel', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    const uit = el('div');
    const knop = el('button', { class: 'knop', en: 'check', disabled: true, onclick: kijk }, 'Controleer');
    const zetKnop = () => { knop.disabled = !invoer.value.trim(); };
    const kijkKnop = el('button', { class: 'knop licht', en: 'look again', hidden: !o.geheugen, onclick: () => { voorbeeld.classList.remove('dicht'); invoer.value = ''; zetKnop(); setTimeout(() => voorbeeld.classList.add('dicht'), 3000); } }, 'Nog een keer kijken');
    doel.append(
      el('p', { class: 'zacht', en: o.vraag ? '' : (o.geheugen ? 'Read the sentence. It disappears when you start typing. Type it from memory.' : 'Copy the sentence exactly: capital letter and full stop.') },
        o.vraag || (o.geheugen ? 'Lees de zin. De zin gaat weg als u begint. Typ de zin uit het hoofd.' : 'Schrijf de zin precies over. Let op de hoofdletter en de punt.')),
      voorbeeld, invoer, el('div', { class: 'knoppen' }, knop, kijkKnop), uit);
    if (o.opgelost) { invoer.value = goed; return opgelost(); }
    if (o.geheugen) invoer.addEventListener('focus', () => voorbeeld.classList.add('dicht'));
    invoer.addEventListener('input', zetKnop);
    invoer.addEventListener('keydown', (e) => { if (e.key === 'Enter') kijk(); });
    function opgelost() {
      invoer.disabled = true; invoer.classList.remove('fout'); invoer.classList.add('goed');
      knop.remove(); kijkKnop.remove(); voorbeeld.classList.remove('dicht');
      if (goed !== o.toon) { voorbeeld.textContent = goed; }
      uit.textContent = '';
      uit.append(el('p', { class: 'uitslag goed', en: 'right' }, '✔ Goed!'));
    }
    function kijk() {
      if (invoer.disabled || !invoer.value.trim()) return;
      uitVak(invoer); // vóór disabled: anders houdt Safari een uitgeschakeld vak met de cursor
      pogingen++;
      const r = vergelijk(invoer.value, goed);
      if (r === 'goed') {
        opgelost();
        toonUitslag(uit.firstChild);
        klaar(pogingen === 1);
      } else {
        invoer.classList.remove('goed'); invoer.classList.add('fout');
        uit.textContent = '';
        uit.append(el('p', { class: 'uitslag fout', en: r === 'bijna' ? 'Almost. Check the capital letter, the full stop or the question mark.' : 'Not right yet. Look at the sentence and try again.' },
          r === 'bijna' ? '✘ Bijna goed. Kijk naar de hoofdletter, de punt of het vraagteken.' : '✘ Nog niet goed. Kijk naar de zin en probeer het nog een keer.'));
        if (pogingen >= 3) { voorbeeld.classList.remove('dicht'); voorbeeld.textContent = goed; }
        toonUitslag(uit.firstChild);
      }
    }
  }

  // ---------- oefening: bouw de zin met tegels ----------
  // zin = "Morgen werk ik niet."   klaar(eersteKeerGoed)
  // al: de leerling bouwde deze zin al. Hij staat er af: de tegels in de goede volgorde, zonder Controleer.
  // Controleer is pas aan als alle tegels in de zin staan.
  function tegels(doel, zin, klaar, uitleg, al) {
    const woorden = strak(zin).split(' ');
    let volgorde = App.schud(woorden.map((_, i) => i));
    if (woorden.length > 1 && volgorde.every((v, i) => v === i)) volgorde.reverse();
    const gekozen = [];
    let pogingen = 0, af = false;
    const boven = el('div', { class: 'tegelrij antwoord' });
    const onder = el('div', { class: 'tegelrij' });
    const uit = el('div');
    const knop = el('button', { class: 'knop', en: 'check', disabled: true, onclick: kijk }, 'Controleer');
    const bron = volgorde.map((nr) => { const k = el('button', { class: 'woordtegel', type: 'button' }, woorden[nr]); k.addEventListener('click', () => { if (af) return; gekozen.push(nr); teken(); }); onder.append(k); return k; });
    function teken() {
      boven.textContent = '';
      gekozen.forEach((nr, plek) => { const k = el('button', { class: 'woordtegel', type: 'button' }, woorden[nr]); k.addEventListener('click', () => { if (af) return; gekozen.splice(plek, 1); teken(); }); boven.append(k); });
      bron.forEach((k, i) => k.classList.toggle('weg', gekozen.includes(volgorde[i])));
      knop.disabled = gekozen.length < woorden.length;
    }
    function opgelost() {
      af = true; knop.remove(); onder.hidden = true; // de rij eronder is nu leeg
      uit.textContent = '';
      uit.append(el('p', { class: 'uitslag goed', en: 'right' }, '✔ Goed!'));
    }
    function kijk() {
      if (af || gekozen.length < woorden.length) return;
      pogingen++;
      const goed = gekozen.map((nr) => woorden[nr]).join(' ') === woorden.join(' ');
      uit.textContent = '';
      if (goed) {
        opgelost();
        klaar(pogingen === 1);
      } else {
        uit.append(el('p', { class: 'uitslag fout', en: 'Not right yet. Click a word in your sentence to take it away.' }, '✘ Nog niet goed. Tik op een woord in uw zin: dan gaat het weg.'));
        if (pogingen >= 3) uit.append(el('p', { class: 'zacht' }, 'De goede zin: ', el('b', {}, woorden.join(' '))));
      }
    }
    doel.append(al ? '' : el('p', { class: 'zacht', en: 'Make a good sentence. Tap the words.' }, uitleg || 'Maak een goede zin. Tik op de woorden.'), boven, onder, el('div', { class: 'knoppen' }, knop), uit);
    if (al) { woorden.forEach((_, i) => gekozen.push(i)); teken(); opgelost(); }
  }

  // ---------- oefening: kies het woord in het gat ----------
  // o = { zin: "Ik heb {geen} auto.", opties: ["geen","niet"] }   al: al gedaan, het goede woord staat in het gat
  function gat(doel, o, klaar, al) {
    const [voor, woord, na] = o.zin.split(/[{}]/);
    let eerste = true;
    const plek = el('span', { class: 'gatwoord' }, ' ___ ');
    const uit = el('div');
    const opgelost = () => { plek.textContent = woord; knoppen.forEach((k) => { k.disabled = true; }); uit.textContent = ''; uit.append(el('p', { class: 'uitslag goed', en: 'right' }, '✔ Goed!')); };
    const knoppen = App.schud(o.opties).map((x) => el('button', { class: 'knop licht', type: 'button', onclick: () => {
      if (x === woord) { opgelost(); klaar(eerste); }
      else { eerste = false; uit.textContent = ''; uit.append(el('p', { class: 'uitslag fout', en: 'Not right. Choose another word.' }, '✘ Niet goed. Kies een ander woord.')); }
    } }, x));
    doel.append(el('p', { class: 'zacht', en: 'Choose the right word.' }, 'Kies het goede woord.'),
      el('div', { class: 'voorbeeld' }, App.woorden(voor), plek, App.woorden(na)), el('div', { class: 'knoppen' }, knoppen), uit);
    if (al) opgelost();
  }

  // ---------- formulier ----------
  const VELD = {
    voornaam: [/^[A-ZÀ-Ý][\wÀ-ÿ'-]+$/, 'Schrijf alleen uw voornaam, met een hoofdletter.'],
    achternaam: [/^(?:[a-z]+ ){0,2}[A-ZÀ-Ý][\wÀ-ÿ' -]+$/, 'Schrijf uw achternaam, met een hoofdletter.'],
    naam: [/^[A-ZÀ-Ý][\wÀ-ÿ'-]+ .*[A-ZÀ-Ý][\wÀ-ÿ'-]+$/, 'Schrijf uw voornaam en uw achternaam, met hoofdletters.'],
    adres: [/^[A-ZÀ-Ý0-9][^\d]*\D \d+ ?[A-Za-z]{0,3}$/, 'Schrijf de straat en het huisnummer, bijvoorbeeld: Parkstraat 12.'],
    postcode: [/^\d{4} ?[A-Za-z]{2}$/, 'Een postcode heeft vier cijfers en twee letters: 1234 AB.'],
    woonplaats: [/^[A-ZÀ-Ý'][\wÀ-ÿ' -]+$/, 'Schrijf de naam van uw stad of dorp, met een hoofdletter.'],
    telefoon: [/^(?:\+31|0)[\d -]{8,13}$/, 'Schrijf het nummer met cijfers: 06 12345678.'],
    email: [/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i, 'Een e-mailadres heeft @ en een punt: naam@mail.nl.'],
    datum: [new RegExp(`^(?:\\d{1,2}[-/. ]\\d{1,2}[-/. ]\\d{2,4}|\\d{1,2} (?:${MAANDEN}) \\d{4})$`, 'i'), 'Schrijf dag, maand en jaar: 14-03-1990 of 14 maart 1990.'],
  };
  VELD.geboortedatum = VELD.datum;
  const zinOk = (s) => /^[A-ZÀ-Ý0-9]/.test(s.trim()) && /[.!?]$/.test(s.trim()) && s.trim().split(/\s+/).length >= 3;

  // f = { kop, velden: [{ label, soort, opties?, val? }] }   klaar(alles goed bij de eerste keer, waarden)
  // waarden (mag weg): wat de leerling eerder goed invulde. Het formulier staat er dan af: ingevuld, groen, zonder Controleer.
  // Controleer is pas aan als elk vak is ingevuld en bij elke keuze iets gekozen is. Vult een pagina de vakken zelf,
  // dan stuurt zij daarna een 'input' (bubbles) zodat de knop het ziet (schrijven/formulier.html).
  function formulier(doel, f, klaar, eigen, waarden) {
    let pogingen = 0;
    const rijen = f.velden.map((v) => {
      const hint = el('div', { class: 'hint' });
      let lees, zet, vak;
      if (v.soort === 'keuze') {
        const naam = 'k' + Math.random().toString(36).slice(2);
        vak = el('div', {}, v.opties.map((o) => el('label', { style: 'display:block' }, el('input', { type: 'radio', name: naam, value: o }), ' ', o)));
        lees = () => { const c = vak.querySelector('input:checked'); return c ? c.value : ''; };
        zet = (w) => { vak.querySelectorAll('input').forEach((i) => { i.checked = i.value === w; }); };
      } else {
        vak = el('input', { class: 'regel', autocomplete: 'off', spellcheck: 'false' });
        lees = () => vak.value.trim();
        zet = (w) => { vak.value = w; };
      }
      return { v, hint, lees, zet, vak, rij: el('div', { class: 'veld' }, el('label', { en: v.label_en }, App.woorden(v.label)), vak, hint) };
    });
    const uit = el('div');
    const vol = () => rijen.every((r) => r.lees());
    const opgelost = () => {
      knop.remove();
      rijen.forEach((r) => { r.hint.textContent = ''; if (r.vak.classList && r.v.soort !== 'keuze') { r.vak.classList.remove('fout'); r.vak.classList.add('goed'); } r.rij.querySelectorAll('input').forEach((i) => { i.disabled = true; }); });
      uit.textContent = '';
      uit.append(el('p', { class: 'uitslag goed' }, '✔ Het formulier is goed ingevuld.'));
    };
    const knop = el('button', { class: 'knop', en: 'check', disabled: true, onclick: () => {
      if (!vol()) return;
      uitVak(...rijen.map((r) => r.vak));
      pogingen++;
      let fout = 0;
      rijen.forEach((r) => {
        const w = r.lees();
        let melding = '';
        if (!w) melding = r.v.soort === 'keuze' ? 'Kies één antwoord.' : 'Dit vak is nog leeg.';
        else if (r.v.soort === 'open') { if (!zinOk(w)) melding = 'Schrijf een hele zin, met een hoofdletter en een punt.'; else if (r.v.val && !r.v.val.some((x) => new RegExp(x, 'i').test(w))) melding = 'Geef antwoord op de vraag.'; }
        else if (VELD[r.v.soort] && !VELD[r.v.soort][0].test(w)) melding = VELD[r.v.soort][1];
        else if (eigen && eigen[r.v.soort] && los(eigen[r.v.soort]) !== los(w)) melding = 'Dit is anders dan uw eigen gegevens: ' + eigen[r.v.soort];
        r.hint.textContent = melding;
        if (r.vak.classList) { r.vak.classList.toggle('fout', !!melding && r.v.soort !== 'keuze'); r.vak.classList.toggle('goed', !melding && r.v.soort !== 'keuze'); }
        if (melding) fout++;
      });
      uit.textContent = '';
      if (!fout) { opgelost(); klaar(pogingen === 1, rijen.map((r) => r.lees())); }
      else uit.append(el('p', { class: 'uitslag fout' }, `✘ ${fout} ${fout === 1 ? 'vak is' : 'vakken zijn'} nog niet goed.`));
      toonUitslag(uit.firstChild);
    } }, 'Controleer');
    const taak = el('div', { class: 'taak' }, el('h3', { en: f.kop_en }, App.woorden(f.kop)), f.situatie ? el('p', {}, App.woorden(f.situatie)) : null, App.vertaling(f.situatie_en),
      f.plaatjes ? plaatjes(f.plaatjes) : null, rijen.map((r) => r.rij));
    const zetKnop = () => { knop.disabled = !vol(); };
    taak.addEventListener('input', zetKnop);
    taak.addEventListener('change', zetKnop);
    doel.append(taak, el('div', { class: 'knoppen' }, knop), uit);
    if (waarden) { rijen.forEach((r, i) => r.zet(waarden[i] || '')); opgelost(); }
  }

  // ---------- een schrijftaak (e-mail, tekst, briefje) ----------
  // t = { soort, kop, situatie, opdracht, punten: [{ p, model, val: [regex] }], aanhef, afsluiting, begin, plaatjes }
  const kleur = (i) => 'k' + ((i % 4) + 1);

  // ---------- de plaatjes bij een opdracht ----------
  // Een plaatje is een emoji, en wat het betekent ziet een leerling niet altijd (🔑: een sleutel, maar wat moet Yusuf doen?).
  // Een plaatje met uitleg { beeld, nl, en } is daarom een knop met een vraagteken. Een tik zet eronder wat het betekent, nog een tik haalt het weg.
  //   nl: wat er moet gebeuren, in woorden uit de woordenlijst. Elk woord is klikbaar (het kaartje met geluid), de vertaling (en) staat eronder.
  //   Zonder nl (het oefenexamen): alleen de vertaling. Bij DUO is het plaatje een duidelijke tekening, maar er staan geen woorden bij.
  // metKleur: elk plaatje de kleur van zijn zin in het voorbeeld (de Bouw-zinnen hebben dezelfde kleur). Alleen als elk punt een plaatje heeft.
  // Een plaatje als los teken ("🧹") blijft een plaatje zonder knop.
  const beeldVan = (p) => (typeof p === 'string' ? p : p.beeld);
  // woord: het woord van het plaatje, altijd onder het plaatje ("de sleutel" onder 🔑; bij 💧🌳 twee woorden). Daarmee maakt de leerling de zin.
  // Klikbaar (het kaartje met geluid); met de hulp aan staat de vertaling eronder. Het oefenexamen heeft geen woord: bij DUO staat er ook geen.
  const plaatjeWoord = (w) => el('div', { class: 'plaatje-woord' }, [].concat(w).map((x) => {
    const nr = App.lemmaNr(x);
    return el('span', { lang: 'nl', en: nr >= 0 ? App.W.lijst[nr][2] : '' }, App.woorden(x));
  }));
  function plaatjes(lijst, metKleur) {
    const uitleg = el('div', { class: 'plaatje-uitleg' });
    const rij = el('div', { class: 'plaatjes' + (lijst.some((p) => p && p.woord) ? ' met-woord' : '') }, lijst.map((p, i) => {
      if (typeof p === 'string' || !p.en) return el('span', {}, beeldVan(p));
      const k = metKleur ? ' ' + kleur(i) : '';
      const regel = el('div', { class: 'plaatje-regel', hidden: true }, el('span', { class: 'beeld' + k, 'aria-hidden': 'true' }, p.beeld),
        el('div', { class: 'plaatje-tekst' }, p.nl ? [el('p', { lang: 'nl' }, App.woorden(p.nl)), App.vertaling(p.en)] : el('p', { class: 'vertaling', hulp: p.en })));
      uitleg.append(regel);
      const knop = el('button', { type: 'button', class: 'plaatje-knop' + k, 'aria-expanded': 'false', title: 'wat betekent dit plaatje?', 'aria-label': 'wat betekent dit plaatje?', onclick: () => {
        regel.hidden = !regel.hidden;
        knop.setAttribute('aria-expanded', String(!regel.hidden));
        if (!regel.hidden) { App.tel('plaatje.open', p.nl ? 'les' : 'toets'); toonUitslag(regel, true); } // onder het scherm? Dan schuift hij in beeld
      } }, el('span', { class: 'beeld', 'aria-hidden': 'true' }, p.beeld), App.teken('vraag'));
      return p.woord ? el('div', { class: 'plaatje-vak' }, knop, plaatjeWoord(p.woord)) : knop;
    }));
    return [rij, uitleg];
  }

  const laatsteZin = (s) => ((String(s).match(/.*?[.!?؟]+(?=\s|$)/g) || [s]).pop()).trim(); // "9.00 uur" is geen einde
  // De opdracht met de vertaling eronder (kop_en, situatie_en, opdracht_en, p_en): met de hulp aan staat ze er, anders na een tik op de knop.
  // opties.kleur: elk punt in de kleur van zijn zin in het voorbeeld.
  // opties.gezien: de leerling las deze opdracht al in een stap ervoor. Dan staat de oefening bovenaan en niet weer de hele tekst:
  //   'kort' (Schrijf, Papier) de punten of de plaatjes blijven staan, met de laatste zin van het verhaal: aan wie u schrijft.
  //     De rest zit achter "Lees de opdracht nog een keer"
  //   'dicht' (Maak de zinnen) alles zit erachter
  function taakKaart(t, opties) {
    const o = opties || {};
    const verhaal = [el('p', {}, App.woorden(t.situatie)), App.vertaling(t.situatie_en)];
    const doen = [t.plaatjes ? plaatjes(t.plaatjes, o.kleur && t.plaatjes.length === t.punten.length) : null,
      t.punten[0].p ? el('ul', {}, t.punten.map((p, i) => el('li', { en: p.p_en }, o.kleur ? el('span', { class: kleur(i) }, App.woorden(p.p)) : App.woorden(p.p)))) : null,
      el('p', { en: t.opdracht_en }, el('b', {}, App.woorden(t.opdracht || 'Schrijf in hele zinnen.')))].flat();
    const kop = el('h3', { en: t.kop_en }, App.woorden(t.kop));
    const nogEens = (...inhoud) => el('details', { class: 'nog-eens' }, el('summary', { en: 'read the task again' }, 'Lees de opdracht nog een keer'), ...inhoud);
    if (o.gezien === 'dicht') return el('div', { class: 'taak smal' }, nogEens(kop, ...verhaal, ...doen));
    // "U schrijft hem een e-mail." zegt niet wie: dan blijft het hele verhaal staan
    const slot = laatsteZin(t.situatie);
    if (o.gezien === 'kort' && slot !== t.situatie && !/\b(?:hem|haar)\b/.test(slot)) {
      const wie = el('p', { en: t.situatie_en }, App.woorden(slot));
      ['en', 'fa'].forEach((x) => { if (wie.dataset[x]) wie.dataset[x] = laatsteZin(wie.dataset[x]); });
      return el('div', { class: 'taak' }, kop, wie, ...doen, nogEens(...verhaal));
    }
    return el('div', { class: 'taak' }, kop, ...verhaal, ...doen);
  }
  function modelTekst(t) {
    return [t.aanhef, t.aanhef ? '' : null, t.begin || null, ...t.punten.map((p) => p.model), t.extra || null, t.afsluiting ? '' : null, t.afsluiting, t.afsluiting ? '[uw naam]' : null].filter((x) => x != null).join('\n');
  }
  function modelKaart(t, metKleur) {
    const vak = el('div', { class: 'brief modelvak' }, App.kopieerKnop(() => modelTekst(t), 'voorbeeld'));
    const zet = (tekst, wit, klas) => vak.append(...regels(tekst, klas).filter(Boolean), wit);
    if (t.aanhef) zet(t.aanhef, '\n\n');
    if (t.begin) zet(t.begin, '\n');
    t.punten.forEach((p, i) => zet(p.model, '\n', metKleur ? kleur(i) : ''));
    if (t.extra) zet(t.extra, '\n');
    if (t.afsluiting) { vak.append('\n'); zet(t.afsluiting, '\n'); vak.append(el('i', { class: 'zin' }, '[uw naam]')); }
    return vak;
  }

  // ---------- de controle van een schrijftaak ----------
  // Zonder computer-intelligentie: vaste regels per punt + hoofdletters, punten, aanhef, afsluiting. Test: node tools/test_schrijven_controle.js
  // Elk punt heeft een eigen zin nodig, of een eigen deel van een zin: "Ik kan morgen niet komen, want ik ben ziek." telt voor twee punten.
  // p.val: woorden die bij het punt horen (reguliere expressies, hoofdletters tellen niet).
  // p.zelf: de leerling bedenkt de inhoud zelf (een reden, wat u doet). Dan telt elke echte zin die geen ander punt nodig heeft.
  const GROET = /^(?:beste|lieve|hallo|hoi|hey|hi|dag|geachte|goedemorgen|goedemiddag|goedenavond)\b/i;
  const SLOT = /^(?:(?:met )?(?:vriendelijke |hartelijke |lieve |veel |warme )?groet(?:en|jes)?|mvg|liefs)\b\s*[,.!]?\s*(.*)$/i;
  const NAAM = /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’. -]{0,40}$/;
  // zinnen die in elke e-mail kunnen staan: geen antwoord op een punt dat de leerling zelf bedenkt
  const VAST = /^(?:(?:heel |hartelijk |alvast )*(?:bedankt|dank (?:u|je|jullie)(?: wel)?)\b.*|ik schrijf (?:u|je|jou|jullie)(?: (?:een|deze) (?:e-?mail|mail|brief|briefje))?(?: omdat ik een vraag heb)?|ik (?:heb )?een vraag(?: heb)?|tot (?:ziens|snel|dan|straks|later)|hoe gaat het(?: met (?:u|je|jou))?|met mij gaat (?:het )?goed|ik hoop (?:dat (?:het|dit) (?:kan|goed is|lukt)|op (?:een )?(?:snel )?antwoord|dat (?:u|je|jij) mij (?:kunt|kan|kunnen) helpen)|ik wacht op (?:uw|je|jouw) (?:antwoord|reactie)|(?:een )?fijne dag(?: nog)?)$/;
  const VOEGWOORD = /^(?:want|omdat|maar|dus|daarom|zodat|en|of)\s+/i;
  // een nieuw zinsdeel: na en / of met een eigen onderwerp ("en ik ..."), na een komma met een onderwerp of want, omdat, ...
  const NA_EN = /^(?:en|of)\s+(?:ik|je|jij|u|hij|zij|ze|wij|we|jullie|er|het (?:is|was|wordt))\b/i;
  const NA_KOMMA = /^(?:ik|je|jij|u|hij|zij|ze|wij|we|jullie|het|er|dan|daarna|daar|en|of)\b/i;
  const BIJZIN = /^(?:omdat|als|toen|wanneer|nadat|voordat|terwijl|zodra|want)\b/i;
  // een zinsdeel met eigen inhoud: na want, omdat, zodat, doordat, of met een eigen onderwerp ("en ik ...", ", ik ...");
  // vooraan met omdat ("Omdat ..., ..."); vóór dus of daarom. Niet na maar of daarna: dat hoort bij het eerste deel.
  const EIGEN = /^(?:want|omdat|zodat|doordat)\b|^(?:(?:en|of)\s+)?(?:ik|je|jij|u|hij|zij|ze|wij|we|jullie)\b|^en het (?:is|was|wordt)\b/i;
  const HOOFDLETTER = /^(?:['’]s )?["'‘(]?[A-ZÀ-Ý0-9]/;
  const telWoorden = (s) => s.split(/\s+/).filter((w) => /[A-Za-zÀ-ÿ0-9]/.test(w)).length;

  // De tekst in zinnen: na . ! of ? met een spatie of het einde erachter (9.00 uur blijft heel), en bij een nieuwe regel
  // die met een hoofdletter begint (een zin zonder punt aan het eind van de regel). Een regel met een kleine letter loopt door.
  function zinnenVan(regels) {
    const blokken = [];
    regels.forEach((r) => { if (!blokken.length || HOOFDLETTER.test(r)) blokken.push(r); else blokken[blokken.length - 1] += ' ' + r; });
    const uit = [];
    for (const b of blokken) {
      let begin = 0;
      for (let i = 0; i < b.length; i++) {
        if (!/[.!?]/.test(b[i])) continue;
        let j = i;
        while (j + 1 < b.length && /[.!?"'’”)]/.test(b[j + 1])) j++;
        if (j + 1 === b.length || /\s/.test(b[j + 1])) { uit.push(b.slice(begin, j + 1).trim()); begin = j + 1; }
        i = j;
      }
      if (b.slice(begin).trim()) uit.push(b.slice(begin).trim());
    }
    return uit.filter(Boolean);
  }

  // Elke zin in stukken: bij een komma en vóór want, omdat, maar, dus, daarom, zodat, en, of. Een stuk na want of omdat,
  // of met een eigen onderwerp ("en ik ...", ", ik ..."), begint een nieuw zinsdeel.
  // Een punt met woorden (val) kan de hele zin krijgen, een zinsdeel, of een los stuk ("Maak de keuken schoon en leg het brood op tafel.").
  // Een punt dat de leerling zelf bedenkt (zelf) krijgt een hele zin, of een zinsdeel met eigen inhoud ("..., want ik ben ziek.").
  // Nooit een vraag of een vaste zin (Alvast bedankt.).
  function delenVan(zinnen) {
    const delen = [];
    zinnen.forEach((z, s) => {
      const stukken = [{ van: 0, nieuw: true }];
      const re = /,\s+|\s+(?=(?:want|omdat|maar|dus|daarom|zodat|en|of)\s)/gi;
      let m, deelBegin = 0;
      while ((m = re.exec(z))) {
        const na = z.slice(m.index + m[0].length);
        const nieuw = /^(?:want|omdat|maar|dus|daarom|zodat)\s/i.test(na) || NA_EN.test(na) || (m[0][0] === ',' && (NA_KOMMA.test(na) || BIJZIN.test(z.slice(deelBegin))));
        stukken[stukken.length - 1].tot = m.index;
        stukken.push({ van: m.index + m[0].length, nieuw });
        if (nieuw) deelBegin = m.index + m[0].length;
      }
      stukken[stukken.length - 1].tot = z.length;
      const zinsdelen = [];
      stukken.forEach((x, k) => { if (x.nieuw) zinsdelen.push([k, k]); else zinsdelen[zinsdelen.length - 1][1] = k; });
      const stuk = (a, b) => z.slice(stukken[a].van, stukken[b].tot).trim();
      const gezien = new Set();
      const voeg = (a, b, soort, reden) => {
        if (gezien.has(a + ':' + b)) return;
        gezien.add(a + ':' + b);
        const tekst = stuk(a, b);
        const n = telWoorden(tekst);
        const vraag = /\?\s*$/.test(tekst) && !VOEGWOORD.test(tekst);
        const kaal = tekst.toLowerCase().replace(/[’‘]/g, "'").replace(VOEGWOORD, '').replace(/[.!?"'”)]+$/, '').trim();
        // een los stuk alleen na want of omdat: "..., want ik heb een examen en Karim kan voor mij werken."
        const vrij = !vraag && !VAST.test(kaal) && (soort === 'zin' ? n >= 2 : n >= 3 && (soort === 'deel' ? reden : /^(?:want|omdat|zodat|doordat)\s/i.test(tekst)));
        delen.push({ zin: s, a, b, tekst, n, vrij, deel: soort !== 'stuk' });
      };
      voeg(0, stukken.length - 1, 'zin');
      if (zinsdelen.length > 1) {
        zinsdelen.forEach(([a, b], k) => {
          const tekst = stuk(a, b), volgende = zinsdelen[k + 1] ? stuk(zinsdelen[k + 1][0], zinsdelen[k + 1][1]) : '';
          voeg(a, b, 'deel', (k > 0 && EIGEN.test(tekst)) || (k === 0 && BIJZIN.test(tekst)) || /^(?:dus|daarom)\b/i.test(volgende));
        });
      }
      if (stukken.length > 1) stukken.forEach((_, k) => voeg(k, k, 'stuk'));
    });
    return delen;
  }

  // Welk deel hoort bij welk punt? Alle verdelingen worden geprobeerd; de beste:
  // 1. de meeste punten met een eigen deel; 2. in de volgorde van de opdracht (zo schrijven leerlingen);
  // 3. liever een deel met de woorden van het punt dan een willekeurige zin; 4. het punt met de minste keus eerst.
  // Zo noemt de controle het punt dat echt geen zin heeft.
  function verdeel(punten, delen) {
    const n = punten.length;
    const zelf = punten.map((p) => !!p.zelf || !p.val);
    const res = punten.map((p) => (p.val || []).map((x) => new RegExp(x, 'i')));
    const woord = punten.map((_, i) => delen.map((d) => res[i].some((r) => r.test(d.tekst))));
    const kan = punten.map((_, i) => delen.map((d, k) => (woord[i][k] ? 2 : zelf[i] && d.vrij ? 1 : 0)));
    // per punt de delen die het kan krijgen; bij een heel lange tekst alleen de eerste (anders duurt het zoeken te lang)
    const max = Math.floor(Math.pow(50000, 1 / n)) - 1;
    const lijst = kan.map((r) => r.map((g, d) => (g ? d : -1)).filter((d) => d >= 0));
    const keus = lijst.map((l) => l.length);
    if (keus.reduce((x, k) => x * (k + 1), 1) > 50000) lijst.forEach((l) => l.splice(max));
    const volgorde = punten.map((_, i) => i).sort((a, b) => keus[a] - keus[b] || a - b);
    const botst = (x, y) => x.zin === y.zin && x.a <= y.b && y.a <= x.b;
    const plek = (d) => d.zin * 1000 + d.a;
    const keuze = new Array(n).fill(-1);
    let beste = null;
    (function zoek(k, aantal) {
      if (beste && aantal + (n - k) < beste.aantal) return;
      if (k === n) {
        let terug = 0, gewicht = 0;
        for (let i = 0; i < n; i++) {
          if (keuze[i] < 0) continue;
          gewicht += kan[i][keuze[i]];
          for (let j = i + 1; j < n; j++) if (keuze[j] >= 0 && plek(delen[keuze[i]]) > plek(delen[keuze[j]])) terug++;
        }
        if (!beste || aantal > beste.aantal || (aantal === beste.aantal && (terug < beste.terug || (terug === beste.terug && gewicht > beste.gewicht)))) beste = { aantal, terug, gewicht, keuze: keuze.slice() };
        return;
      }
      const i = volgorde[k];
      for (const d of lijst[i]) {
        if (keuze.some((c) => c >= 0 && botst(delen[c], delen[d]))) continue;
        keuze[i] = d; zoek(k + 1, aantal + 1); keuze[i] = -1;
      }
      zoek(k + 1, aantal);
    })(0, 0);
    // een punt zonder eigen zin, maar wel met een zin met zijn woorden: die zin telt al voor een ander punt
    const tip = punten.map((_, i) => {
      if (beste.keuze[i] >= 0) return null;
      for (let d = 0; d < delen.length; d++) {
        if (!woord[i][d]) continue;
        const j = beste.keuze.findIndex((c) => c >= 0 && botst(delen[c], delen[d]));
        if (j >= 0) return `Uw zin telt al voor punt ${j + 1}. Schrijf nog een zin.`;
      }
      return null;
    });
    return { keuze: beste.keuze, tip };
  }

  // ---------- tips: fouten die veel leerlingen op A2 maken (geel) ----------
  // Een tip maakt niets rood en verandert de uitslag niet. Weinig regels, en alleen als de fout zeker is: liever een fout
  // missen dan een goede zin een tip geven. De woorden komen uit de woordenlijst (window.WOORDEN): de of het bij een
  // zelfstandig naamwoord, en welke vormen een werkwoord zijn. Test: node tools/test_schrijven_controle.js (geen tip bij de
  // voorbeelden, de goede zinnen van de test en alle Nederlandse zinnen van de site).
  // een tijd of plaats vooraan, in één woord ("Morgen ik kom")
  const VOOR1 = /^(?:morgen|vandaag|gisteren|eergisteren|overmorgen|straks|daarna|dan|nu|later|eerst|vroeger|soms|vaak|meestal|altijd|nooit|daarom|misschien|helaas|toch|hier|daar|thuis|van(?:avond|middag|ochtend|morgen|nacht)|morgen(?:ochtend|middag|avond)|(?:maan|dins|woens|donder|vrij|zater|zon)dag(?:ochtend|middag|avond)?)$/;
  // nu en daar zijn ook een voegwoord ("Nu ik hier woon, werk ik veel."): alleen in een zin zonder komma
  const OOK_VOEGWOORD = /^(?:nu|daar)$/;
  // of een groep woorden die zo begint ("Op maandag ik werk", "In het weekend wij gaan"): het woord en 1 tot 4 woorden erna
  const VOOR_GROEP = /^(?:op|om|in|na|vanaf|rond|tijdens|bij|elke|elk|iedere|ieder|volgende|vorige|deze|dit|afgelopen|komende)$/;
  // in die groep geen bijzin of vraagwoord ("In de stad waar ik woon is het druk.")
  const BIJZIN_WOORD = /^(?:waar|die|dat|wat|wie|welke|welk|hoe|wanneer|als|omdat|want|toen|of|en|maar|dus|nadat|voordat|terwijl|zodat|hoeveel|ook)$/;
  const PERSOON = /^(?:ik|je|jij|u|hij|zij|ze|wij|we|jullie)$/;
  const MEERVOUD = /^(?:wij|we|jullie|zij|ze)$/;
  const ZIJN = /^(?:is|was|wordt|werd|blijft|bleef|zijn|waren|worden|werden)$/;
  const MODAAL = /^(?:kan|wil|mag|moet|zal|kon|wou|wilde|mocht|moest|zou)$/;
  // woorden met de én het (het soort, de soort), of die met dit lidwoord ook iets anders zijn ("in de weer")
  const TWEE_LIDWOORDEN = new Set(['idee', 'soort', 'punt', 'voetbal', 'cv', 'mobiel', 'rooster', 'kilo', 'cao', 'gym', 'set', 'weer', 'liefst', 'pak', 'lid']);
  // mensen: "Ik collega kan werken." (bij kan, wil, moet ... alleen een mens: "Ik auto kan rijden" is een andere fout)
  const MENS = new Set(['man', 'vrouw', 'kind', 'kinderen', 'vader', 'moeder', 'ouders', 'zoon', 'dochter', 'broer', 'zus', 'opa', 'oma', 'vriend', 'vriendin', 'buurman', 'buurvrouw', 'buren', 'familie', 'baby', 'collega', 'baas', 'chef', 'docent', 'juf', 'meester', 'dokter', 'huisarts', 'tandarts', 'leidinggevende', 'hond', 'kat']);
  let lijstInfo = null;
  function woordInfo() {
    if (lijstInfo) return lijstInfo;
    const W = window.WOORDEN;
    lijstInfo = { lidwoord: new Map(), ww: new Set(), anders: new Set(), vd: new Set() };
    if (!W || !W.lijst || !W.vormen) return lijstInfo;
    const isWw = (r) => /^werkwoord/.test(r[3]);
    const delen = (r) => r[1].split(/\s*[/,]\s*/).map((d) => d.trim());
    W.lijst.forEach((r) => {
      if (isWw(r)) return;
      for (const d of delen(r)) {
        const m = d.match(/^(de|het) ([a-zà-ÿ'-]+)$/);
        if (m) lijstInfo.lidwoord.set(m[2], m[1]);
      }
    });
    // ww: een vorm van een werkwoord. anders: de vorm is in een regel van de lijst geen zelfstandig naamwoord en geen werkwoord
    // ("dag / doei", "weer", "pas"), of het losse deel van een werkwoord ("Ik gooi het weg.")
    for (const [vorm, rijen] of Object.entries(W.vormen)) {
      for (const x of rijen) {
        const [nr, soort] = Array.isArray(x) ? x : [x, ''];
        if (soort === 'd') continue; // een deel van een samengesteld woord
        const r = W.lijst[nr];
        if (soort === 'q') lijstInfo.anders.add(vorm);
        else if (isWw(r)) lijstInfo.ww.add(vorm);
        else if (!delen(r).some((d) => /^(?:de|het) /.test(d) && d.split(' ').pop() === vorm)) lijstInfo.anders.add(vorm);
      }
    }
    for (const [vorm, v] of Object.entries(W.vorm || {})) if (v.some((x) => x[1] === 'vd')) lijstInfo.vd.add(vorm);
    return lijstInfo;
  }
  const meervoudVorm = (w) => (/en$/.test(w) && w !== 'ben') || /^(?:zijn|gaan|staan|slaan)$/.test(w);
  // een werkwoord na het onderwerp: een persoonsvorm die bij het onderwerp past
  function persoonsvorm(w, onderwerp, info) {
    if (!w || !info.ww.has(w) || info.vd.has(w)) return false;
    if (meervoudVorm(w) && !MEERVOUD.test(onderwerp)) return false; // "Morgen ik werken": een andere fout
    if (/^(?:je|jullie)$/.test(onderwerp) && info.lidwoord.has(w)) return false; // "Op je werk kun je ...": je is hier jouw
    return true;
  }
  // de persoonsvorm vóór je / jij: zonder t ("Morgen kom jij")
  function voorJij(w, info) {
    if (!/t$/.test(w)) return w;
    if (info.ww.has(w.slice(0, -1))) return w.slice(0, -1);
    const kort = w.replace(/([aeou])\1t$/, '$1');
    return kort !== w && info.ww.has(kort) ? kort : w;
  }
  // duidelijk hij of zij (geen ik-vorm): "is", "heeft", "komt" (kom is ook een vorm), "gaat"
  const derdeVorm = (w, info) => /^(?:is|heeft|gaat|staat|slaat)$/.test(w) || (/t$/.test(w) && info.ww.has(w) && info.ww.has(w.slice(0, -1)));

  // de tips bij de zinnen van de leerling: [{ soort, nl: [tekst of { b: tekst }], en, tekst }], hoogstens 3, in de volgorde van de tekst
  function tipsVan(zinnen) {
    const info = woordInfo();
    if (!info.ww.size) return [];
    const tips = [], gezien = new Set();
    const voeg = (tip) => {
      tip.tekst = tip.nl.map((x) => (typeof x === 'string' ? x : x.b)).join('');
      if (gezien.has(tip.tekst) || tips.length >= 3) return;
      gezien.add(tip.tekst);
      tips.push(tip);
    };
    for (const z of zinnen) {
      const ruw = z.split(/\s+/).filter(Boolean);
      const w = ruw.map((x) => x.replace(/^["'‘“(]+|[.,!?;:"'’”)]+$/g, ''));
      const laag = w.map((x) => x.toLowerCase());
      const los = (i) => i < ruw.length && ruw[i] === w[i]; // geen leesteken eraan vast
      // 1. de persoonsvorm na een tijd of plaats vooraan
      const begin = [];
      if (/^['’]s$/i.test(ruw[0]) && /^(?:morgens|ochtends|middags|avonds|nachts)$/.test(laag[1])) begin.push(2);
      else if (!los(0)) { /* "Morgen, ik ...": een komma, dan niet */ }
      else if (VOOR1.test(laag[0]) && !(OOK_VOEGWOORD.test(laag[0]) && z.includes(','))) begin.push(1);
      else if (VOOR_GROEP.test(laag[0])) {
        for (let g = 1; g <= 4 && g < w.length; g++) {
          const x = laag[g];
          const aanwijzend = g === 1 && /^(?:die|dat)$/.test(x) && info.lidwoord.has(laag[2]); // "Op die dag", "Op dat moment"
          if (!los(g) || (BIJZIN_WOORD.test(x) && !aanwijzend) || (info.ww.has(x) && !info.lidwoord.has(x))) break;
          if (!info.ww.has(x)) begin.push(g + 1); // "In het weekend fiets ik ...": fiets is hier het werkwoord
        }
      }
      for (const b of begin) {
        if (!los(b - 1) || !los(b) || b + 1 >= w.length) continue;
        const ond = laag[b], ww = laag[b + 1];
        if (!PERSOON.test(ond) || !persoonsvorm(ww, ond, info) || /,$/.test(ruw[b + 1])) continue;
        const voor = ruw.slice(0, b).join(' ');
        voeg({ soort: 'v2', en: 'If a sentence does not start with the subject, the verb comes first, then the subject.',
          nl: ['Na ', { b: voor }, ' komt eerst het werkwoord: ', { b: `${voor} ${/^(?:je|jij)$/.test(ond) ? voorJij(ww, info) : ww} ${ond}` }, '.'] });
        break;
      }
      // 2. "Ik collega kan werken.", "Ik collega Stephen kan ...": mijn
      if (laag[0] === 'ik' && los(0) && los(1) && w.length > 2) {
        const n = w[1];
        const naam = MENS.has(n) && /^[A-ZÀ-Ý][a-zà-ÿ]+$/.test(w[2]) && !info.ww.has(laag[2]) && los(2) ? 1 : 0;
        const ww = laag[2 + naam];
        const ok = n === n.toLowerCase() && info.lidwoord.has(n) && !info.ww.has(n) && !info.anders.has(n) && info.ww.has(ww) && (
          derdeVorm(ww, info) || (MENS.has(n) && (MODAAL.test(ww) || (meervoudVorm(ww) && /^(?:kinderen|ouders|buren)$/.test(n)))));
        if (ok) voeg({ soort: 'mijn', en: 'my = mijn, I = ik.', nl: ['Schrijf ', { b: `mijn ${n}` }, ', niet ', { b: `ik ${n}` }, '.'] });
      }
      // 3. de of het
      for (let i = 0; i + 1 < w.length; i++) {
        const lw = laag[i];
        if ((lw !== 'de' && lw !== 'het') || !los(i)) continue;
        const n = w[i + 1];
        const goed = info.lidwoord.get(n);
        if (!goed || goed === lw || TWEE_LIDWOORDEN.has(n)) continue;
        if (info.anders.has(n) || (lw === 'het' && info.ww.has(n))) continue; // "Het spijt me", "Ik doe het morgen"
        // het als onderwerp bij een tijd: "Morgen is het vakantie.", "Ik denk dat het avond is." (niet "Het school is groot.")
        if (lw === 'het' && (ZIJN.test(laag[i - 1] || '') || (i > 0 && !/^(?:en|maar|want|dus)$/.test(laag[i - 1]) && ZIJN.test(laag[i + 2] || '')))) continue;
        if (los(i + 1) && i + 2 < w.length && info.lidwoord.has(laag[i + 2])) continue; // een samengesteld woord in twee delen
        voeg({ soort: 'lidwoord', en: 'This word takes the other article (de or het).', nl: ['Schrijf ', { b: `${goed} ${n}` }, ', niet ', { b: `${lw} ${n}` }, '.'] });
      }
    }
    return tips;
  }

  // tekst: wat de leerling schreef. opties.voorgedrukt: de aanhef en de afsluiting staan al op het papier (de oefenexamens):
  // de controle noemt ze niet, maar typt de leerling ze toch over, dan tellen ze niet als zin.
  // Geeft de lijst van de controle [{ naam, ok, punt?, tip? }]; uit.tips zijn de gele tips (tipsVan), los van de lijst.
  function controleer(tekst, t, opties) {
    const o = opties || {};
    const uit = [];
    let regels = tekst.split('\n').map((r) => r.trim()).filter(Boolean);
    if (t.aanhef) {
      // "Beste mevrouw Smit," of "Hoi Noor!"; staat er tekst achter op dezelfde regel, dan telt die als tekst.
      // Kort (de groet en een naam): "Dag 20 december wil ik vrij zijn." is een zin, geen aanhef.
      let ok = false;
      const m = regels.length && GROET.test(regels[0]) && regels[0].match(/^([^,.!?]*)([,.!?]?)\s*(.*)$/);
      if (m && telWoorden(m[1]) <= 5) {
        ok = m[2] === ',' || m[2] === '!';
        if (m[3]) regels[0] = m[3]; else regels.shift();
      }
      if (!o.voorgedrukt) uit.push({ naam: 'aanhef (Beste ... , / Hallo ... ,)', ok });
    }
    if (t.afsluiting) {
      // de laatste regel met de groet; de naam staat eronder of op dezelfde regel ("Groetjes, Ario")
      let i = -1, naam = false;
      for (let k = regels.length - 1; k >= 0; k--) {
        const m = regels[k].match(SLOT);
        if (m && (!m[1] || NAAM.test(m[1]))) { i = k; naam = !!m[1] || k < regels.length - 1; break; }
      }
      if (!o.voorgedrukt) {
        uit.push({ naam: 'afsluiting (Met vriendelijke groet, / Groetjes,)', ok: i >= 0 });
        uit.push({ naam: 'uw naam onder de afsluiting', ok: naam });
      }
      if (i >= 0) regels = regels.slice(0, i);
    }
    // de eerste regel van een tekst ("Dit is mijn tekst over ...:") is geen zin
    regels = regels.filter((r) => !/:$/.test(r) && !(t.begin && los(r) === los(t.begin)));
    const zinnen = zinnenVan(regels);
    const echte = zinnen.filter((z) => z.split(/\s+/).length >= 2);
    const delen = delenVan(zinnen.slice(0, 40)); // een heel lange tekst: de punten staan in de eerste 40 zinnen
    const { keuze, tip } = verdeel(t.punten, delen);
    t.punten.forEach((p, i) => uit.push({ naam: `punt ${i + 1}: ${p.p || 'een zin over het plaatje'}`, ok: keuze[i] >= 0, punt: true, tip: tip[i] }));
    // "Ik kan niet komen, want ik ben ziek." telt als twee zinnen; heeft elk punt een eigen deel, dan zijn er genoeg zinnen
    const telt = Math.max(delen.filter((d) => d.deel && d.n >= 2 && !delen.some((e) => e !== d && e.deel && e.zin === d.zin && e.a >= d.a && e.b <= d.b)).length, keuze.filter((c) => c >= 0).length);
    uit.push({ naam: `minimaal ${t.min || t.punten.length} zinnen`, ok: telt >= (t.min || t.punten.length) });
    uit.push({ naam: 'elke zin begint met een hoofdletter', ok: echte.length > 0 && echte.every((z) => HOOFDLETTER.test(z)) });
    uit.push({ naam: 'elke zin eindigt met een punt of een vraagteken', ok: echte.length > 0 && echte.every((z) => /[.!?]["'’”)]*$/.test(z)) });
    uit.tips = tipsVan(zinnen);
    return uit;
  }

  // Een tekstvak dat meegroeit met de tekst: zo hoog als de tekst, nooit lager dan de min-height uit de css (.schrijfvak).
  // Zo blijft de hele e-mail te zien en schuift het vak niet zelf. Geeft groei() terug: roep die aan na een verandering van buiten.
  // De hoogte komt van een onzichtbare kopie. Nooit het vak zelf even klein maken om te meten (height: auto): de pagina wordt dan korter en
  // springt omhoog, en schuift zichtbaar terug (html { scroll-behavior: smooth }). Dat gebeurde bij elke letter en elke tik in een lange tekst,
  // en tekst kiezen om te kopieren ging bijna niet (tot 1.45.0).
  function groeiVak(vak) {
    const groei = () => {
      if (!vak.getClientRects().length) return; // nog niet te zien (verborgen, of in een dichte <details>): dan bij focus
      const meet = el('textarea', { class: vak.className, 'aria-hidden': 'true', tabindex: '-1', rows: '1',
        style: `position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;width:${vak.getBoundingClientRect().width}px;height:0;min-height:0` });
      meet.value = vak.value;
      vak.after(meet);
      const hoog = (meet.scrollHeight + vak.offsetHeight - vak.clientHeight) + 'px';
      meet.remove();
      if (vak.style.height !== hoog) vak.style.height = hoog;
    };
    vak.addEventListener('input', groei);
    vak.addEventListener('focus', groei);
    return groei;
  }

  // schrijfvak + knop; klaar(goed, eersteKeerGoed, tekst)
  // opties: { kader, bewaard, opInvoer(tekst), voorgedrukt, nagekeken }. nagekeken: de opdracht is al af; de lijst van de controle
  // staat er meteen (zonder klaar). Controleer is pas aan als er eigen tekst staat: meer dan de aanhef en de afsluiting van het kader.
  // Het vak groeit mee met de tekst: de hele e-mail blijft te zien, zonder een klein vak dat zelf schuift.
  function schrijfvak(doel, t, opties, klaar) {
    const o = opties || {};
    let eerste = null;
    const vak = el('textarea', { class: 'schrijfvak', spellcheck: 'false', autocapitalize: 'sentences', placeholder: 'Typ hier uw tekst', 'aria-label': 'uw tekst' });
    const kader = o.kader && t.aanhef ? [t.aanhef, t.afsluiting].filter(Boolean).map(strak) : [];
    if (kader.length) vak.value = `${t.aanhef}\n\n\n\n${t.afsluiting}\n`;
    if (o.bewaard) vak.value = o.bewaard;
    const eigen = () => vak.value.split('\n').some((r) => r.trim() && !kader.includes(strak(r)));
    const lijst = el('ul', { class: 'controle' });
    const na = el('div');
    function toon() {
      const r = controleer(vak.value, t, o);
      const ok = r.filter((x) => x.ok).length;
      const punten = r.filter((x) => x.punt);
      const goed = punten.every((x) => x.ok) && ok >= r.length - 1;
      lijst.textContent = '';
      r.forEach((x) => lijst.append(el('li', { class: x.ok ? 'ok' : 'nee' }, (x.ok ? '✔ ' : '✘ ') + x.naam, x.tip ? el('span', { class: 'tip' }, x.tip) : null)));
      // de gele tips na de groene en rode regels: ze tellen niet mee voor goed
      r.tips.forEach((x) => lijst.append(el('li', { class: 'let', en: x.en }, '💡 ', x.nl.map((s) => (typeof s === 'string' ? s : el('b', {}, s.b))))));
      na.textContent = '';
      na.append(el('p', { class: 'uitslag ' + (goed ? 'goed' : 'fout'), en: goed ? 'All points are there.' : 'Look at the red lines, change your text and check again.' }, goed ? '✔ Alle punten staan erin.' : 'Kijk naar de rode regels. Verander uw tekst en controleer opnieuw.'),
        el('p', { class: 'zacht klein', en: 'The computer does not check all grammar.' }, 'De computer controleert niet alle grammatica.'));
      return goed;
    }
    const knop = el('button', { class: 'knop', en: 'check', disabled: !eigen(), onclick: () => {
      if (!eigen()) return;
      uitVak(vak);
      const goed = toon();
      if (eerste == null) eerste = goed;
      toonUitslag(na.firstChild);
      if (klaar) klaar(goed, eerste, vak.value);
    } }, 'Controleer');
    const groei = groeiVak(vak);
    const kopie = App.kopieerKnop(() => vak.value, 'eigen', 'Kopieer', 'copy the text');
    const zetKopie = () => { kopie.hidden = !eigen(); }; // pas als er eigen tekst staat
    zetKopie();
    vak.addEventListener('input', () => { knop.disabled = !eigen(); zetKopie(); if (o.opInvoer) o.opInvoer(vak.value); });
    doel.append(vak, el('div', { class: 'knoppen' }, knop, kopie), lijst, na);
    groei();
    if (o.nagekeken && eigen()) toon();
    return vak;
  }

  const VINKEN = [['alle punten staan erin', 'all bullet points are answered'], ['aanhef (als het een e-mail of een briefje is)', 'greeting'], ['afsluiting en mijn naam', 'closing and my name'], ['hele zinnen: wie + werkwoord + rest', 'whole sentences'], ['hoofdletter en punt bij elke zin', 'capital and full stop']];
  function vinklijst(opVerandering) {
    const d = el('div', { class: 'vinklijst' }, VINKEN.map(([nl, en]) => el('label', { en }, el('input', { type: 'checkbox' }), ' ', nl)));
    d.addEventListener('change', () => opVerandering && opVerandering(d.querySelectorAll('input:checked').length, VINKEN.length));
    return d;
  }

  return { P, bewaar, gehaald, isOpen, naLes, json, klikbaar, regels, typ, tegels, gat, formulier, taakKaart, plaatjes, plaatjeWoord, beeldVan, modelKaart, modelTekst, controleer, schrijfvak, groeiVak, vinklijst, kleur, VELD, los, inBeeld: (e) => toonUitslag(e, true) };
})();
