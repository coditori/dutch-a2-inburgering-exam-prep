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
        uit.append(el('p', { class: 'uitslag fout', en: 'Not right yet. Click a word in your sentence to take it away.' }, '✘ Nog niet goed. Klik op een woord in uw zin: dan gaat het weg.'));
        if (pogingen >= 3) uit.append(el('p', { class: 'zacht' }, 'De goede zin: ', el('b', {}, woorden.join(' '))));
      }
    }
    doel.append(al ? '' : el('p', { class: 'zacht', en: 'Put the words in the right order. Click the words.' }, uitleg || 'Zet de woorden in de goede volgorde. Klik op de woorden.'), boven, onder, el('div', { class: 'knoppen' }, knop), uit);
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
      return { v, hint, lees, zet, vak, rij: el('div', { class: 'veld' }, el('label', {}, App.woorden(v.label)), vak, hint) };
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
    const taak = el('div', { class: 'taak' }, el('h3', {}, App.woorden(f.kop)), f.situatie ? el('p', {}, App.woorden(f.situatie)) : null,
      f.plaatjes ? el('div', { class: 'plaatjes' }, f.plaatjes.map((p) => el('span', {}, p))) : null, rijen.map((r) => r.rij));
    const zetKnop = () => { knop.disabled = !vol(); };
    taak.addEventListener('input', zetKnop);
    taak.addEventListener('change', zetKnop);
    doel.append(taak, el('div', { class: 'knoppen' }, knop), uit);
    if (waarden) { rijen.forEach((r, i) => r.zet(waarden[i] || '')); opgelost(); }
  }

  // ---------- een schrijftaak (e-mail, tekst, briefje) ----------
  // t = { soort, kop, situatie, opdracht, punten: [{ p, model, val: [regex] }], aanhef, afsluiting, begin, plaatjes }
  const kleur = (i) => 'k' + ((i % 4) + 1);
  function taakKaart(t, opties) {
    const o = opties || {};
    return el('div', { class: 'taak' },
      el('h3', {}, App.woorden(t.kop)),
      el('p', {}, App.woorden(t.situatie)),
      t.plaatjes ? el('div', { class: 'plaatjes' }, t.plaatjes.map((p) => el('span', {}, p))) : null,
      t.punten[0].p ? el('ul', {}, t.punten.map((p, i) => el('li', {}, o.kleur ? el('span', { class: kleur(i) }, App.woorden(p.p)) : App.woorden(p.p)))) : null,
      el('p', {}, el('b', {}, App.woorden(t.opdracht || 'Schrijf in hele zinnen.'))));
  }
  function modelTekst(t) {
    return [t.aanhef, t.aanhef ? '' : null, t.begin || null, ...t.punten.map((p) => p.model), t.extra || null, t.afsluiting ? '' : null, t.afsluiting, t.afsluiting ? '[uw naam]' : null].filter((x) => x != null).join('\n');
  }
  function modelKaart(t, metKleur) {
    const vak = el('div', { class: 'brief modelvak' });
    if (t.aanhef) vak.append(t.aanhef + '\n\n');
    if (t.begin) vak.append(t.begin + '\n');
    t.punten.forEach((p, i) => { vak.append(metKleur ? el('span', { class: kleur(i) }, p.model) : p.model, '\n'); });
    if (t.extra) vak.append(t.extra + '\n');
    if (t.afsluiting) vak.append('\n' + t.afsluiting + '\n', el('i', {}, '[uw naam]'));
    return vak;
  }

  // de controle zonder computer-intelligentie: vaste regels per punt + hoofdletters, punten, aanhef, afsluiting
  function controleer(tekst, t, opties) {
    const o = opties || {};
    const uit = [];
    let midden = tekst;
    const regels = tekst.split('\n').map((r) => r.trim()).filter(Boolean);
    if (t.aanhef && !o.voorgedrukt) {
      const ok = regels.length > 0 && /^(beste|hallo|hoi|dag|geachte)\b.*,$/i.test(regels[0]);
      uit.push({ naam: 'aanhef (Beste ... , / Hallo ... ,)', ok });
      if (ok) midden = midden.replace(regels[0], '');
    }
    if (t.afsluiting && !o.voorgedrukt) {
      const i = regels.findIndex((r) => /^(met vriendelijke groet|vriendelijke groet|groetjes|groeten|groet)\s*,?$/i.test(r));
      uit.push({ naam: 'afsluiting (Met vriendelijke groet, / Groetjes,)', ok: i >= 0 });
      uit.push({ naam: 'uw naam onder de afsluiting', ok: i >= 0 && i < regels.length - 1 });
      if (i >= 0) midden = regels.slice(regels[0] && /,$/.test(regels[0]) ? 1 : 0, i).join('\n');
    }
    const zinnen = midden.replace(/\n+/g, ' ').match(/[^.!?]+[.!?]*/g) || [];
    const echte = zinnen.map((z) => z.trim()).filter((z) => z.split(/\s+/).length >= 2);
    // elk punt heeft een eigen zin nodig: één zin telt niet voor twee punten
    const past = t.punten.map((p) => echte.map((z) => (p.val || ['\\w+ \\w+ \\w+']).some((x) => new RegExp(x, 'i').test(z))));
    let beste = [];
    (function zoek(i, gebruikt, gevonden) {
      if (gevonden.filter((x) => x >= 0).length > beste.filter((x) => x >= 0).length || !beste.length) beste = gevonden.slice();
      if (i >= t.punten.length) return;
      echte.forEach((_, z) => { if (past[i][z] && !gebruikt.has(z)) { gebruikt.add(z); zoek(i + 1, gebruikt, gevonden.concat(z)); gebruikt.delete(z); } });
      zoek(i + 1, gebruikt, gevonden.concat(-1));
    })(0, new Set(), []);
    t.punten.forEach((p, i) => uit.push({ naam: `punt ${i + 1}: ${p.p || 'een zin over het plaatje'}`, ok: beste[i] >= 0, punt: true }));
    uit.push({ naam: `minimaal ${t.min || t.punten.length} zinnen`, ok: echte.length >= (t.min || t.punten.length) });
    uit.push({ naam: 'elke zin begint met een hoofdletter', ok: echte.length > 0 && echte.every((z) => /^["'‘(]?[A-ZÀ-Ý0-9]/.test(z)) });
    uit.push({ naam: 'elke zin eindigt met een punt of een vraagteken', ok: echte.length > 0 && echte.every((z) => /[.!?]$/.test(z)) });
    return uit;
  }

  // Een tekstvak dat meegroeit met de tekst: zo hoog als de tekst, nooit lager dan de min-height uit de css (.schrijfvak).
  // Zo blijft de hele e-mail te zien en schuift het vak niet zelf. Geeft groei() terug: roep die aan na een verandering van buiten.
  function groeiVak(vak) {
    const groei = () => {
      if (!vak.getClientRects().length) return; // nog niet te zien (verborgen, of in een dichte <details>): dan bij focus
      const y = window.scrollY; // 'auto' maakt het vak even klein: de pagina mag daardoor niet verspringen
      vak.style.height = 'auto';
      vak.style.height = (vak.scrollHeight + vak.offsetHeight - vak.clientHeight) + 'px';
      if (window.scrollY !== y) window.scrollTo(0, y);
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
    const vak = el('textarea', { class: 'schrijfvak', spellcheck: 'false', autocapitalize: 'sentences' });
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
      r.forEach((x) => lijst.append(el('li', { class: x.ok ? 'ok' : 'nee' }, (x.ok ? '✔ ' : '✘ ') + x.naam)));
      na.textContent = '';
      na.append(el('p', { class: 'uitslag ' + (goed ? 'goed' : 'fout'), en: goed ? 'All points are there.' : 'Look at the red lines, change your text and check again.' }, goed ? '✔ Alle punten staan erin.' : 'Kijk naar de rode regels. Verander uw tekst en controleer opnieuw.'),
        el('p', { class: 'zacht klein', en: 'The computer only checks fixed rules. It does not see every mistake.' }, 'De computer kijkt alleen naar vaste regels. De computer ziet niet alle fouten.'));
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
    vak.addEventListener('input', () => { knop.disabled = !eigen(); if (o.opInvoer) o.opInvoer(vak.value); });
    doel.append(vak, el('div', { class: 'knoppen' }, knop), lijst, na);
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

  return { P, bewaar, gehaald, isOpen, naLes, json, typ, tegels, gat, formulier, taakKaart, modelKaart, modelTekst, controleer, schrijfvak, groeiVak, vinklijst, kleur, VELD, los, inBeeld: (e) => toonUitslag(e, true) };
})();
