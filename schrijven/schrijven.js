// Gedeeld door alle pagina's van schrijven: voortgang, oefeningen (typen, tegels, gat, formulier) en de controle van een tekst.
window.Schrijven = (() => {
  const { el } = App;

  // ---------- voortgang ----------
  const P = Object.assign({ lessen: {}, toets: {}, trainers: {}, open: false }, App.lees('schrijven', {}));
  const bewaar = () => App.schrijf('schrijven', P);
  const gehaald = (id) => { const r = P.lessen[id]; return !!r && r.beste / r.totaal >= 0.8; };
  const isOpen = (lijst, i) => P.open || i === 0 || gehaald(lijst[i - 1].id);
  const naLes = (id) => P.open || !id || gehaald(id);
  const json = (pad) => App.json(pad); // een les, een toets of een lijst

  const strak = (s) => s.trim().replace(/\s+/g, ' ').replace(/[’‘]/g, "'");
  const los = (s) => App.kaal(strak(s)).replace(/[.,!?;:]/g, '');
  const MAANDEN = 'januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december';

  const losWoord = (s) => /^[a-zà-ÿ]/.test(s) && !/[.!?]$/.test(s); // geen zin: geen hoofdletter en geen punt
  // één regel typen en vergelijken. geeft { invoer, kijk() -> 'goed' | 'bijna' | 'fout' }
  function vergelijk(invoer, goed) {
    const a = strak(invoer), b = strak(goed);
    if (a === b) return 'goed';
    if (losWoord(b) && los(a) === los(b)) return 'goed'; // "de winkel": geen zin, dus een hoofdletter of een punt erbij is niet fout
    // een komma midden in de zin ("..., omdat ik ziek ben") mag ontbreken: dat is ook goed Nederlands. Na een aanhef ("Hallo Eva,") niet.
    const zonder = (s) => s.replace(/,(?= [a-z])/g, '');
    if (zonder(a) === zonder(b)) return 'goed';
    return los(a) === los(b) ? 'bijna' : 'fout';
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
      el('p', { class: 'zacht', en: o.vraag ? '' : (o.geheugen ? 'Read the sentence. It disappears when you start typing. Type it from memory.' : losWoord(goed) ? 'Copy the words exactly.' : 'Copy the sentence exactly: capital letter and full stop.') },
        o.vraag || (o.geheugen ? 'Lees de zin. De zin gaat weg als u begint. Typ de zin uit het hoofd.' : losWoord(goed) ? 'Schrijf de woorden precies over.' : 'Schrijf de zin precies over. Let op de hoofdletter en de punt.')),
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
      const ander = (o.ook || []).find((z) => vergelijk(invoer.value, z) === 'goed'); // een andere goede volgorde
      const r = ander ? 'goed' : vergelijk(invoer.value, goed);
      if (r === 'goed') {
        opgelost();
        toonUitslag(uit.firstChild);
        klaar(pogingen === 1);
      } else {
        misMeld(doel);
        invoer.classList.remove('goed'); invoer.classList.add('fout');
        uit.textContent = '';
        // bijna: zeg wat er mis is, niet drie dingen waarvan er twee goed zijn
        const a = strak(invoer.value), b = strak(goed), slot = (s) => (s.match(/[.!?,]$/) || [''])[0];
        const mis = r !== 'bijna' ? null : a[0] !== b[0] ? ['de hoofdletter aan het begin', 'Almost. Check the capital letter at the start.'] : slot(a) !== slot(b) ? (slot(b) === '?' ? ['het vraagteken aan het einde', 'Almost. Check the question mark at the end.'] : slot(b) === ',' ? ['de komma aan het einde', 'Almost. Check the comma at the end.'] : ['de punt aan het einde', 'Almost. Check the full stop at the end.'])
          : a.toLowerCase() === b.toLowerCase() ? ['de hoofdletters', 'Almost. Check the capital letters.'] : ['de hoofdletters en de leestekens', 'Almost. Check the capital letters and the punctuation.'];
        const waar = mis ? null : waarFout(invoer.value, goed);
        uit.append(el('p', { class: 'uitslag fout', en: mis ? mis[1] : waar.en }, mis ? `✘ Bijna goed. Kijk naar ${mis[0]}.` : `✘ Nog niet goed. ${waar.nl}`));
        if (waar) uit.append(waar.zin);
        if (pogingen >= 3) { voorbeeld.classList.remove('dicht'); voorbeeld.textContent = goed; }
        toonUitslag(uit.firstChild);
      }
    }
  }

  // de les hoort dat er een fout antwoord was (schrijven/les.js bewaart dat meteen)
  const misMeld = (doel) => doel.dispatchEvent(new CustomEvent('mis'));
  // Waar zit de eerste fout in wat de leerling overtypte? Geeft de eigen zin met het rode woord, en in één regel wat eraan mis is.
  // Wie het verschil tussen winkil en winkel niet hoort, vindt het anders niet.
  function waarFout(getypt, goed) {
    const T = getypt.trim().split(/\s+/), G = goed.trim().split(/\s+/), k = (w) => String(w || '').toLowerCase().replace(/[.,!?;:]+$/, '');
    let i = 0;
    while (i < T.length && i < G.length && k(T[i]) === k(G[i])) i++;
    const rood = new Set([i]);
    let nl = 'Kijk naar het rode woord.', en = 'Not right yet. Look at the red word.', gat = false;
    if (T[i] && /^[.,!?;:]+$/.test(T[i])) { nl = 'Zet het rode teken vast aan het woord ervoor.'; en = 'Not right yet. Put the red mark right after the word, without a space.'; }
    else if (i >= T.length || (T.length < G.length && k(T[i]) === k(G[i + 1]))) { gat = true; rood.clear(); nl = 'Er mist een woord bij de rode streep.'; en = 'Not right yet. A word is missing at the red line.'; }
    else if (G[i + 1] && k(T[i]) === k(G[i]) + k(G[i + 1])) { nl = 'Het rode stuk is twee woorden.'; en = 'Not right yet. The red part is two words.'; }
    else if (T[i + 1] && k(T[i]) + k(T[i + 1]) === k(G[i])) { rood.add(i + 1); nl = 'Het rode stuk is één woord.'; en = 'Not right yet. The red part is one word.'; }
    else if (i >= G.length || (T.length > G.length && k(T[i + 1]) === k(G[i]))) { nl = 'Het rode woord is te veel.'; en = 'Not right yet. The red word is one too many.'; }
    const zin = el('p', { class: 'waar-fout', lang: 'nl' }), streep = () => el('b', { class: 'mis', 'aria-label': 'hier mist een woord' }, '___');
    T.forEach((w, j) => { if (gat && j === i) zin.append(streep(), ' '); zin.append(rood.has(j) ? el('b', { class: 'mis' }, w) : w, ' '); });
    if (gat && i >= T.length) zin.append(streep());
    return { nl, en, zin };
  }

  // ---------- oefening: bouw de zin met tegels ----------
  // zin = "Morgen werk ik niet."   klaar(eersteKeerGoed)
  // al: de leerling bouwde deze zin al. Hij staat er af: de tegels in de goede volgorde, zonder Controleer.
  // Controleer is pas aan als alle tegels in de zin staan. ook (mag weg) = zinnen met dezelfde woorden in een andere volgorde die ook goed is.
  function tegels(doel, zin, klaar, uitleg, al, ook) {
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
      const goed = [zin, ...(ook || [])].map(strak).includes(gekozen.map((nr) => woorden[nr]).join(' '));
      uit.textContent = '';
      if (goed) {
        const rij = gekozen.map((nr) => woorden[nr]).join(' ');
        opgelost();
        klaar(pogingen === 1, [zin, ...(ook || [])].find((z) => strak(z) === rij)); // de zin die de leerling zelf maakte: die typt zij straks uit het hoofd
      } else {
        misMeld(doel);
        // het eerste woord dat niet op zijn plek staat, krijgt een rode rand: zo weet de leerling waar de fout begint
        const mis = gekozen.findIndex((nr, plek) => woorden[nr] !== woorden[plek]);
        if (boven.children[mis]) boven.children[mis].classList.add('fout');
        uit.append(el('p', { class: 'uitslag fout', en: 'Not right yet. The red word is in the wrong place. Tap it to take it away.' }, '✘ Nog niet goed. Het rode woord staat verkeerd. Tik erop: dan gaat het weg.'));
        if (pogingen >= 3) uit.append(el('p', { class: 'zacht' }, 'De goede zin: ', el('b', {}, woorden.join(' '))));
        toonUitslag(uit, true);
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
      else { eerste = false; misMeld(doel); uit.textContent = ''; uit.append(el('p', { class: 'uitslag fout', en: 'Not right. Choose another word.' }, '✘ Niet goed. Kies een ander woord.')); }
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
  // Bestaat de dag? 30-02 niet. Een geboortedatum ligt niet in de toekomst en niet meer dan 120 jaar terug. Geeft een melding, of ''.
  function datumFout(w, soort) {
    const m = String(w).trim().toLowerCase().match(/^(\d{1,2})[-/. ]([a-z]+|\d{1,2})[-/. ](\d{2,4})$/);
    if (!m) return '';
    const dag = +m[1], maand = /^\d/.test(m[2]) ? +m[2] : MAANDEN.split('|').indexOf(m[2]) + 1, nu = new Date();
    let jaar = +m[3];
    if (m[3].length === 2) jaar += soort === 'geboortedatum' && 2000 + jaar > nu.getFullYear() ? 1900 : 2000;
    const d = new Date(jaar, maand - 1, dag);
    if (maand < 1 || maand > 12 || d.getMonth() !== maand - 1 || d.getDate() !== dag) return 'Deze dag bestaat niet. Kijk naar de dag en de maand.';
    if (soort === 'geboortedatum' && (d > nu || jaar < nu.getFullYear() - 120)) return 'Kijk naar het jaar. Schrijf uw geboortedatum.';
    return '';
  }
  const vandaagTekst = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`; };
  // Dezelfde gegevens, anders geschreven: 06 12345678 = 0612345678 = +31 6 12345678, 1234 AB = 1234ab, 12-03-1982 = 12 maart 1982 = 12-03-82
  function gelijkeVorm(soort, w) {
    const s = strak(String(w)).toLowerCase();
    if (soort === 'telefoon') return s.replace(/\D/g, '').replace(/^(?:0031|31)0?/, '0');
    if (soort === 'postcode' || soort === 'email') return s.replace(/\s/g, '');
    if (/datum$/.test(soort)) {
      const m = s.match(/^(\d{1,2})[-/. ]([a-z]+|\d{1,2})[-/. ](\d{2,4})$/); if (!m) return s;
      const maand = /^\d/.test(m[2]) ? +m[2] : MAANDEN.split('|').indexOf(m[2]) + 1, nu = new Date().getFullYear() % 100;
      return `${+m[1]}-${maand}-${m[3].length === 2 ? (soort === 'geboortedatum' && +m[3] > nu ? 1900 : 2000) + +m[3] : +m[3]}`;
    }
    return los(s);
  }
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
        vak = el('input', { class: 'regel', autocomplete: 'off', spellcheck: 'false', placeholder: v.vb ? 'zoals ' + v.vb : null }); // vb: een voorbeeld in het lege vak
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
    const knop = el('button', { class: 'knop', en: f.knop ? f.knop_en : 'check', disabled: true, onclick: () => {
      if (!vol()) return;
      uitVak(...rijen.map((r) => r.vak));
      pogingen++;
      let fout = 0;
      rijen.forEach((r) => {
        const w = r.lees();
        let melding = '';
        if (!w) melding = r.v.soort === 'keuze' ? 'Kies één antwoord.' : 'Dit vak is nog leeg.';
        else if (r.v.soort === 'open') { if (!zinOk(w)) melding = 'Schrijf een hele zin, met een hoofdletter en een punt.'; else if (r.v.val && !r.v.val.some((x) => new RegExp(x, 'i').test(w))) melding = 'Geef antwoord op de vraag.'; else if (window.SchrijfTips && window.SchrijfTips.werkwoord(w) === 'vreemd') melding = 'Schrijf een hele zin in het Nederlands.'; }
        else if (VELD[r.v.soort] && !VELD[r.v.soort][0].test(w)) melding = VELD[r.v.soort][1];
        else if (/datum$/.test(r.v.soort) && datumFout(w, r.v.soort)) melding = datumFout(w, r.v.soort);
        else if (/^datum$/.test(r.v.soort) && /\bvandaag\b/i.test(r.v.label) && gelijkeVorm('datum', w) !== gelijkeVorm('datum', vandaagTekst())) melding = `Vandaag is het ${vandaagTekst()}.`;
        else if (eigen && eigen[r.v.soort] && gelijkeVorm(r.v.soort, eigen[r.v.soort]) !== gelijkeVorm(r.v.soort, w)) melding = 'Dit is anders dan uw eigen gegevens: ' + eigen[r.v.soort];
        r.hint.textContent = melding;
        if (r.vak.classList) { r.vak.classList.toggle('fout', !!melding && r.v.soort !== 'keuze'); r.vak.classList.toggle('goed', !melding && r.v.soort !== 'keuze'); }
        if (melding) fout++;
      });
      uit.textContent = '';
      if (!fout) { opgelost(); klaar(pogingen === 1, rijen.map((r) => r.lees())); }
      else { misMeld(doel); uit.append(el('p', { class: 'uitslag fout' }, `✘ ${fout} ${fout === 1 ? 'vak is' : 'vakken zijn'} nog niet goed.`)); }
      toonUitslag(uit.firstChild);
    } }, f.knop || 'Controleer');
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
  // Een plaatje is een emoji, en wat het betekent ziet een leerling niet altijd (🔑: een sleutel, maar wat moet Viktor doen?).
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
  // p.samen: het punt mag in een zin staan die al voor een ander punt telt.
  // p.zelf: de leerling bedenkt de inhoud zelf (een reden, wat u doet). Dan telt elke echte zin die geen ander punt nodig heeft.
  const GROET = /^(?:beste|lieve|hallo|hoi|hey|hi|dag|geachte|goedemorgen|goedemiddag|goedenavond)\b/i;
  const SLOT = /^(?:(?:met )?(?:vriendelijke |hartelijke |lieve |veel |warme )?groet(?:en|jes)?|mvg|liefs)\b\s*[,.!]?\s*(.*)$/i;
  const NAAM = /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’. -]{0,40}$/;
  // de groet achter de laatste zin op dezelfde regel: "Geef de sleutel aan de baas. Groetjes, Ana". Erachter alleen een naam (met een
  // hoofdletter), of niets: "Doe de groeten aan Eva." en "Groetjes aan je moeder." zijn gewone zinnen.
  const SLOT_ACHTER = /^(.*[.!?])\s+((?:[Mm]et )?(?:[Vv]riendelijke |[Hh]artelijke |[Ll]ieve |[Vv]eel |[Ww]arme )?[Gg]roet(?:en|jes)?|[Mm]vg|MVG|[Ll]iefs)\s*[,.!]?(?:\s+([A-ZÀ-Ý][A-Za-zÀ-ÿ'’-]*(?: [A-Za-zÀ-ÿ'’-]+){0,2}))?[.!]?$/;
  // "Tot morgen," met een naam eronder: een gewone groet in een briefje aan iemand die u kent. Niet in een e-mail met Beste of Geachte.
  const SLOT_LOS = /^(?:tot (?:morgen|straks|snel|dan|later|ziens|gauw|(?:maan|dins|woens|donder|vrij|zater|zon)dag|volgende week)|alvast bedankt|bedankt|dank je(?: wel)?|veel succes|fijne dag|doei|dag|kus(?:jes)?)\s*[,.!]?$/i;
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
        // een los stuk alleen na want of omdat: "..., want ik heb een examen en Marco kan voor mij werken."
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
    return { keuze: beste.keuze, tip, woord };
  }

  // tekst: wat de leerling schreef. opties.voorgedrukt: de aanhef en de afsluiting staan al op het papier (de oefenexamens):
  // de controle noemt ze niet, maar typt de leerling ze toch over, dan tellen ze niet als zin.
  // Geeft de lijst van de controle [{ naam, ok, punt?, tip? }]; uit.tips zijn de gele tips over veelgemaakte fouten (schrijven/tips.js), los van de lijst.
  function controleer(tekst, t, opties) {
    const o = opties || {};
    const uit = [];
    let regels = tekst.split('\n').map((r) => r.trim()).filter(Boolean), achter = '';
    if (t.aanhef) {
      // "Beste mevrouw Smit," of "Hoi Nina!"; staat er tekst achter op dezelfde regel, dan telt die als tekst.
      // Kort (de groet en een naam): "Dag 20 december wil ik vrij zijn." is een zin, geen aanhef.
      let ok = false;
      const m = regels.length && GROET.test(regels[0]) && regels[0].match(/^([^,.!?]*)([,.!?]?)\s*(.*)$/);
      if (m && telWoorden(m[1]) <= 5) {
        ok = m[2] === ',' || m[2] === '!';
        if (m[3]) regels[0] = m[3]; else regels.shift();
      }
      if (!o.voorgedrukt) uit.push({ naam: 'aanhef (Beste ... , / Hallo ... ,)', en: 'the greeting', ok });
    }
    if (t.afsluiting) {
      // de laatste regel met de groet; de naam staat eronder of op dezelfde regel ("Groetjes, Ario")
      let i = -1, naam = false;
      achter = '';
      for (let k = regels.length - 1; k >= 0; k--) {
        const m = regels[k].match(SLOT);
        if (m && (!m[1] || NAAM.test(m[1]))) { i = k; naam = !!m[1] || k < regels.length - 1; break; }
      }
      const n = regels.length;
      if (i < 0 && n > 2 && SLOT_LOS.test(regels[n - 2]) && /^[A-ZÀ-Ý][A-Za-zÀ-ÿ'’-]*(?: [A-Za-zÀ-ÿ'’-]+){0,2}[.!]?$/.test(regels[n - 1])) {
        if (!/^(?:beste|geachte)\b/i.test(t.aanhef || '')) { i = n - 2; naam = true; }
        else { naam = true; regels = regels.slice(0, n - 2); } // formeel: de naam staat er, de groet hoort anders
      }
      if (i < 0 && !naam) {
        // achter de laatste zin: dat telt, met een tip om er nieuwe regels van te maken
        for (let k = regels.length - 1; k >= 0 && k >= regels.length - 2; k--) {
          const m = regels[k].match(SLOT_ACHTER);
          if (!m || (k < regels.length - 1 && (m[3] || !NAAM.test(regels[k + 1])))) continue;
          i = k + 1; naam = !!m[3] || k < regels.length - 1; achter = m[2];
          regels = [...regels.slice(0, k), m[1]];
          break;
        }
      }
      if (!o.voorgedrukt) {
        uit.push({ naam: 'afsluiting (Met vriendelijke groet, / Groetjes,)', en: 'the closing', ok: i >= 0 });
        uit.push({ naam: 'uw naam onder de afsluiting', en: 'your name under the closing', ok: naam });
      }
      if (i >= 0) regels = regels.slice(0, i);
    }
    // de eerste regel van een tekst ("Dit is mijn tekst over ...:") is geen zin
    regels = regels.filter((r) => !/:$/.test(r) && !(t.begin && los(r) === los(t.begin)));
    // overgeschreven uit de opdracht ("Schrijf dat u een cadeau wilt kopen voor Lisa."): geen eigen zin, telt nergens voor
    const opdracht = new Set([...t.punten.map((p) => p.p), t.opdracht, ...String(t.situatie || '').split(/(?<=[.!?])\s+/)].filter(Boolean).map(los));
    const alle = zinnenVan(regels), overgeschreven = alle.filter((z) => opdracht.has(los(z)));
    const zinnen = alle.filter((z) => !opdracht.has(los(z)));
    const echte = zinnen.filter((z) => z.split(/\s+/).length >= 2);
    const delen = delenVan(zinnen.slice(0, 40)); // een heel lange tekst: de punten staan in de eerste 40 zinnen
    const { keuze, tip, woord } = verdeel(t.punten, delen);
    // Een punt is pas goed met een echte zin. Geen werkwoord ("Ik brood.") of bijna alleen woorden die niet bestaan ("bla bla bla")? Dan rood,
    // met wat er mist. SchrijfTips.werkwoord zegt bij twijfel (een woord dat het niet kent) dat het goed is.
    // p.samen: dit punt mag in dezelfde zin staan als een ander punt ("Wil jij ook tien euro betalen?": doe je mee, en hoeveel). Een beoordelaar telt ze allebei.
    t.punten.forEach((p, i) => { if (p.samen && keuze[i] < 0) { keuze[i] = woord[i].findIndex((x) => x); if (keuze[i] >= 0) tip[i] = null; } });
    // Vindt de computer geen bekend woord, maar staat er nog een zin die voor geen punt telt? Dan is het punt niet rood: de leerling ziet die zin
    // en kijkt zelf ("In de zomer eten wij dit." is een antwoord op "Wanneer eet u dit?", ook als de lijst zomer niet kent).
    const over = delen.map((d, k) => k).filter((k) => delen[k].vrij && delen[k].a === 0 && !delen.some((e) => e.zin === delen[k].zin && e.b > delen[k].b) && !keuze.some((c) => c >= 0 && delen[c].zin === delen[k].zin));
    t.punten.forEach((p, i) => { if (keuze[i] < 0 && over.length) keuze[i] = over.shift(); });
    // de zinnen zonder bekend woord in de volgorde van de tekst bij de punten: de eerste zin hoort bij het eerste open punt
    const los1 = t.punten.map((_, i) => i).filter((i) => keuze[i] >= 0 && !woord[i][keuze[i]]);
    los1.map((i) => keuze[i]).sort((x, y) => delen[x].zin - delen[y].zin || delen[x].a - delen[y].a).forEach((k, n) => { keuze[los1[n]] = k; });
    const zegt = zinnen.slice(0, 40).map((z) => (window.SchrijfTips && window.SchrijfTips.werkwoord ? window.SchrijfTips.werkwoord(z) : 'ja'));
    const wat = keuze.map((c) => (c < 0 ? 'ja' : zegt[delen[c].zin]));
    t.punten.forEach((p, i) => uit.push({ naam: `punt ${i + 1}: ${p.p || 'een zin over het plaatje'}`, en: p.p ? p.p_en || '' : 'a sentence about the picture', ok: keuze[i] >= 0 && wat[i] === 'ja', punt: true,
      // geen woorden om op te letten (een reden, wat u doet): de computer weet niet of de zin antwoord geeft. Dan ziet de leerling welke zin telt en kijkt zelf.
      zelf: keuze[i] >= 0 && wat[i] === 'ja' && !woord[i][keuze[i]] ? delen[keuze[i]].tekst : null,
      tip: overgeschreven.length && keuze[i] < 0 && opdracht.has(los(p.p || '')) && overgeschreven.some((z) => los(z) === los(p.p)) ? 'Dit is de tekst van de opdracht. Schrijf uw eigen zin.' : wat[i] === 'geen' ? `Hier mist een werkwoord: "${delen[keuze[i]].tekst}"` : wat[i] === 'vreemd' ? `Deze zin is niet goed te lezen: "${delen[keuze[i]].tekst}"` : tip[i] }));
    // "Ik kan niet komen, want ik ben ziek." telt als twee zinnen; heeft elk punt een eigen deel, dan zijn er genoeg zinnen
    const telt = Math.max(delen.filter((d) => d.deel && d.n >= 2 && zegt[d.zin] === 'ja' && !delen.some((e) => e !== d && e.deel && e.zin === d.zin && e.a >= d.a && e.b <= d.b)).length, keuze.filter((c, i) => c >= 0 && wat[i] === 'ja').length);
    uit.push({ naam: `minimaal ${t.min || t.punten.length} zinnen`, en: 'at least this many sentences', ok: telt >= (t.min || t.punten.length) });
    if (echte.length || !overgeschreven.length) { // alleen regels van de opdracht: over hoofdletters en punten valt niets te zeggen
    uit.push({ naam: 'elke zin begint met een hoofdletter', en: 'every sentence starts with a capital letter', ok: echte.length > 0 && echte.every((z) => HOOFDLETTER.test(z)) });
    uit.push({ naam: 'elke zin eindigt met een punt of een vraagteken', en: 'every sentence ends with a full stop or a question mark', ok: echte.length > 0 && echte.every((z) => /[.!?]["'’”)]*$/.test(z)) });
    }
    uit.tips = window.SchrijfTips ? window.SchrijfTips.van(zinnen) : [];
    if (achter && !o.voorgedrukt) uit.tips.unshift({ soort: 'regel', nl: ['Zet ', { b: `${achter[0].toUpperCase()}${achter.slice(1)},` }, ' en uw naam elk op een nieuwe regel.'], en: 'Put the closing and your name each on a new line.' });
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
      r.forEach((x) => lijst.append(x.zelf ? el('li', { class: 'kijk' }, el('b', { 'aria-hidden': 'true' }, '? '), x.naam, el('span', { class: 'tip' }, `Uw zin: "${x.zelf}" `, el('span', { en: 'Is this an answer? The computer cannot see that.' }, 'Is dit een antwoord? Kijk zelf.')))
        : el('li', { class: x.ok ? 'ok' : 'nee' }, x.ok ? '✔ ' : '✘ ', x.en && !x.ok ? el('span', { en: x.en }, x.naam) : x.naam, x.tip ? el('span', { class: 'tip' }, x.tip) : null)));
      // de gele tips na de groene en rode regels: ze tellen niet mee voor goed
      r.tips.forEach((x) => lijst.append(el('li', { class: 'let', en: x.en }, '💡 ', x.nl.map((s) => (typeof s === 'string' ? s : el('b', {}, s.b))))));
      if (r.tips.meer) lijst.append(el('li', { class: 'zacht klein', en: 'There are more tips. First correct these, then check again.' }, 'Er zijn nog meer tips. Verbeter eerst deze en controleer opnieuw.'));
      na.textContent = '';
      na.append(el('p', { class: 'uitslag ' + (goed ? 'goed' : 'fout'), en: goed ? (r.some((x) => x.zelf) ? 'Every point has a sentence. Check yourself at the question mark.' : 'All points are there.') : 'Look at the red lines, change your text and check again.' }, goed ? (r.some((x) => x.zelf) ? '✔ Elk punt heeft een zin. Kijk zelf bij het vraagteken.' : '✔ Alle punten staan erin.') : 'Kijk naar de rode regels. Verander uw tekst en controleer opnieuw.'),
        el('p', { class: 'zacht klein', en: 'The computer does not check all grammar.' }, 'De computer controleert niet alle grammatica.'));
      return goed;
    }
    const knop = el('button', { class: 'knop', en: 'check', disabled: !eigen(), onclick: () => {
      if (!eigen()) return;
      uitVak(vak);
      const goed = toon();
      if (eerste == null) eerste = goed;
      toonUitslag(na); // ook de regel dat de computer niet alles controleert
      if (klaar) klaar(goed, eerste, vak.value);
    } }, 'Controleer');
    const groei = groeiVak(vak);
    const kopie = App.kopieerKnop(() => vak.value, 'eigen', 'Kopieer', 'copy the text');
    const zetKopie = () => { kopie.hidden = !eigen(); }; // pas als er eigen tekst staat
    zetKopie();
    vak.addEventListener('input', () => { knop.disabled = !eigen(); zetKopie(); if (o.opInvoer) o.opInvoer(vak.value); });
    doel.append(vak, el('div', { class: 'knoppen' }, knop, kopie), lijst, na);
    groei();
    if (o.nagekeken && eigen()) {
      toon();
      if (!window.SchrijfTips) addEventListener('load', toon, { once: true }); // tips.js laadt op de achtergrond (defer)
    } else setTimeout(() => window.SchrijfTips && window.SchrijfTips.warm(), 1500);
    return vak;
  }

  const VINKEN = [['alle punten staan erin', 'all bullet points are answered'], ['aanhef (als het een e-mail of een briefje is)', 'greeting'], ['afsluiting en mijn naam', 'closing and my name'], ['hele zinnen: wie + werkwoord + rest', 'whole sentences'], ['hoofdletter en punt bij elke zin', 'capital and full stop']];
  function vinklijst(opVerandering) {
    const d = el('div', { class: 'vinklijst' }, VINKEN.map(([nl, en]) => el('label', { en }, el('input', { type: 'checkbox' }), ' ', nl)));
    d.addEventListener('change', () => opVerandering && opVerandering(d.querySelectorAll('input:checked').length, VINKEN.length));
    return d;
  }

  return { P, bewaar, gehaald, isOpen, naLes, json, regels, typ, tegels, gat, formulier, taakKaart, plaatjes, plaatjeWoord, beeldVan, modelKaart, modelTekst, controleer, schrijfvak, groeiVak, vinklijst, kleur, VELD, los, inBeeld: (e) => toonUitslag(e, true) };
})();
