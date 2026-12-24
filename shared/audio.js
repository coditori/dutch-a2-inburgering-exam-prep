// Spraak: een mp3 per tekst (shared/audio/<stem>/, gemaakt door tools/tts_stemmen.py). Elk woord en elke zin van de site heeft er een.
// De stem van de browser (speechSynthesis) gebruiken we NOOIT: op veel computers leest die het Nederlands met een Engelse stem voor.
// Is er geen mp3, dan blijft het stil. Kan een mp3 niet laden (geen internet), dan zegt een melding dat (geenGeluid).
window.Spraak = (() => {
  const basis = new URL('audio/', document.currentScript.src).href;
  // UITGAVE staat achter het adres van elke mp3 (?v=3). Een browser mag een mp3 lang bewaren; de naam van een mp3 hangt alleen van de
  // tekst af. Zijn de opnamen opnieuw gemaakt of schoongemaakt (tools/tts*.py, tools/schoon_audio.py), verhoog dit getal dan:
  // zo haalt elke browser de nieuwe opnamen op.
  const UITGAVE = '3';
  const vers = (url) => url + '?v=' + UITGAVE;
  // ---------- de stem van de verteller ----------
  // Elke stem heeft een eigen map: audio/<stem>/ met een eigen index.json, met dezelfde sleutels (tools/tts_stemmen.py).
  // Heeft de gekozen stem een tekst (nog) niet, dan hoort u STANDAARD. In audio/ zelf staan alleen de vaste stemmen:
  // de rollen in de gesprekken van Luisteren en de vragen van Spreken.
  // De lijst met stemmen staat ook in shared/stemmen.json, met dezelfde "standaard" (tools/controleer_stemmen.py kijkt of dat klopt).
  const STEMMEN = ['vindemiatrix', 'leda', 'algenib', 'puck'];
  const STANDAARD = 'vindemiatrix';
  const PROEF = 'Goedemorgen. Ik lees de woorden en de zinnen voor.'; // dit zegt elke stem op de pagina Instellingen
  // de bewaarde keuze; een stem die er niet meer is, wordt de standaard
  const leesStem = () => {
    try { const s = JSON.parse(localStorage.getItem('dutch-exam:stem')); return s && STEMMEN.includes(s.id) ? s.id : STANDAARD; } catch (e) { return STANDAARD; }
  };
  let stem = leesStem();
  // ---------- de snelheid van de stem (Instellingen) ----------
  // Geldt voor elk woord, elke zin en elk gesprek buiten het oefenexamen. Het oefenexamen speelt op gewone snelheid, zoals bij DUO
  // (App.reeksSpeler gebruikt deze snelheid niet). Standaard: langzaam. De browser houdt de toonhoogte gelijk, alleen het tempo gaat omlaag.
  const TEMPOS = { gewoon: 1, langzaam: 0.8, 'heel-langzaam': 0.65 };
  const STANDAARD_TEMPO = 'langzaam';
  const leesTempo = () => {
    try { const s = JSON.parse(localStorage.getItem('dutch-exam:tempo')); return s && s.id in TEMPOS ? s.id : STANDAARD_TEMPO; } catch (e) { return STANDAARD_TEMPO; }
  };
  const haal = (url) => fetch(url + 'index.json').then((r) => (r.ok ? r.json() : {}));
  // een map met opnamen: per stem een lijst (pas opgehaald als die stem nodig is). '' = de map zelf: de vaste stemmen.
  const maakMap = (url, vast) => {
    const lijsten = vast ? {} : { '': Promise.resolve({}) };
    // lukt het ophalen niet (geen internet), dan niet onthouden: de volgende tik probeert het opnieuw
    const m = { url, van: (id) => (lijsten[id] = lijsten[id] || haal(id ? url + id + '/' : url).catch(() => { delete lijsten[id]; return {}; })) };
    m.van(''); m.van(stem);
    return m;
  };
  const eigen = maakMap(basis, false); // shared/audio/: alleen de verteller, geen vaste stemmen
  const extra = []; // de map van een examen: Spraak.map('audio/') in luisteren/, spreken/ of knm/
  document.addEventListener('account-gegevens', () => { stem = leesStem(); }); // de keuze kwam van het account (shared/account.js)
  // terug op deze pagina uit de cache van de browser (de pijl terug na Instellingen): misschien is er een andere stem gekozen
  window.addEventListener('pageshow', (e) => { if (e.persisted) stem = leesStem(); });
  let speler = null;

  // ---------- laden, met voortgang ----------
  // Een mp3 komt eerst helemaal binnen (fetch), dan speelt hij. Zo ziet de leerling hoe ver het laden is (de ring om de knop),
  // en hapert het geluid niet halverwege op een trage verbinding. Wat al binnen is, speelt de volgende keer meteen (blob in het geheugen).
  // laad(url, op) -> Promise<adres om te spelen>. op(deel): 0..1, of null zolang de grootte onbekend is.
  const geladen = new Map(); // url -> { p, deel, op }
  const MAX_GELADEN = 400;
  function laad(url, op) {
    let x = geladen.get(url);
    if (!x) {
      x = { deel: null, op: new Set() };
      const meld = (d) => { x.deel = d; x.op.forEach((f) => f(d)); };
      x.p = (async () => {
        const r = await fetch(url);
        if (!r.ok) throw new Error('geen opname: ' + r.status);
        const totaal = Number(r.headers.get('content-length')) || 0, soort = r.headers.get('content-type') || 'audio/mpeg';
        let blob;
        if (r.body && r.body.getReader) {
          const lezer = r.body.getReader(), stukken = [];
          let n = 0;
          meld(totaal ? 0 : null);
          for (;;) {
            const { done, value } = await lezer.read();
            if (done) break;
            stukken.push(value); n += value.length;
            if (totaal) meld(Math.min(1, n / totaal));
          }
          blob = new Blob(stukken, { type: soort });
        } else blob = await r.blob();
        meld(1);
        return URL.createObjectURL(blob);
      })();
      x.p.catch(() => geladen.delete(url)); // de volgende keer opnieuw proberen
      geladen.set(url, x);
      if (geladen.size > MAX_GELADEN) { // de oudste eruit (na een minuut: speelt hij nog, dan mag dat)
        const [oud, y] = geladen.entries().next().value;
        geladen.delete(oud);
        y.p.then((u) => setTimeout(() => URL.revokeObjectURL(u), 60000), () => {});
      }
    }
    if (op) {
      x.op.add(op);
      if (x.deel != null) op(x.deel);
      x.p.then(() => op(1), () => {}).finally(() => x.op.delete(op));
    }
    return x.p;
  }

  // Het geluid kwam niet binnen: zeg het. Een knop die niets doet en niets zegt, lijkt kapot. Niet twee keer achter elkaar.
  let gemeld = 0;
  function geenGeluid() {
    if (Date.now() - gemeld < 1500 || !window.App || !window.App.toast) return;
    gemeld = Date.now();
    window.App.toast('Het geluid laadt niet. Hebt u internet? Tik nog een keer.', 'The sound does not load. Are you online? Tap again.', null, 6000, true);
    if (window.App.tel) window.App.tel('geluid.fout');
  }

  // ---------- de ring om de knop ----------
  // Elke knop die geluid geeft krijgt een ring: tijdens het laden loopt hij vol (of draait, zolang de grootte onbekend is),
  // tijdens het spelen laat hij zien hoe ver het geluid is, en het teken wordt een stop-blokje: nog een tik = stop.
  // Een ronde knop (.rond) krijgt de ring om zich heen; een brede knop met een teken krijgt hem om het teken.
  // Geen knop (het geluid begint vanzelf, na Verder bijvoorbeeld): een dunne balk boven in het scherm, alleen tijdens het laden.
  const NS = 'http://www.w3.org/2000/svg';
  let balkEl = null;
  function balk() {
    if (!balkEl) {
      balkEl = document.createElement('div');
      balkEl.id = 'laadbalk'; balkEl.setAttribute('aria-hidden', 'true');
      balkEl.append(document.createElement('i'));
      document.body.append(balkEl);
    }
    return balkEl;
  }
  const balkRing = {
    laadt(d) { const b = balk(); b.classList.add('aan'); b.classList.toggle('draait', d == null); b.firstChild.style.width = d == null ? '' : Math.round(d * 100) + '%'; },
    speelt() { if (balkEl) balkEl.classList.remove('aan'); },
    klaar() { if (balkEl) balkEl.classList.remove('aan'); },
  };
  // de plek voor de ring: de knop zelf (rond), of het teken in de knop
  function plekVan(knop) {
    if (!knop || !knop.isConnected) return null;
    if (knop.matches('.rond, .gr-zelf')) return knop;
    const ic = knop.querySelector('svg.icoon');
    if (!ic) return null;
    if (ic.parentElement.classList.contains('gr-plek')) return ic.parentElement;
    const plek = document.createElement('span');
    plek.className = 'gr-plek';
    ic.replaceWith(plek); plek.append(ic);
    return plek;
  }
  function ring(knop) {
    const plek = plekVan(knop);
    if (!plek) return balkRing;
    let svg = plek.querySelector(':scope > svg.gr');
    if (!svg) {
      svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'gr'); svg.setAttribute('viewBox', '0 0 36 36'); svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = '<circle class="gr-spoor" cx="18" cy="18" r="16.5" pathLength="100"/><circle class="gr-boog" cx="18" cy="18" r="16.5" pathLength="100"/>';
      plek.append(svg);
    }
    const zet = (stand, d) => {
      plek.classList.toggle('gr-laadt', stand === 'laadt');
      plek.classList.toggle('gr-draait', stand === 'laadt' && d == null);
      plek.classList.toggle('gr-speelt', stand === 'speelt');
      svg.style.setProperty('--p', d == null ? 0 : (Math.max(0, Math.min(1, d)) * 100).toFixed(1));
      if (knop) knop.setAttribute('aria-busy', String(stand === 'laadt'));
    };
    return { knop, laadt: (d) => zet('laadt', d), speelt: (d) => zet('speelt', d), klaar: () => zet('', 0) };
  }
  // De knop waar de leerling nu op tikte: Spraak.zeg() wordt in de klik zelf aangeroepen, dus dan is hij nog bekend.
  let knopNu = null;
  window.addEventListener('click', (e) => { knopNu = e.target.closest ? e.target.closest('button') : null; setTimeout(() => { knopNu = null; }, 0); }, true);
  // wat nu speelt of laadt: { knop, ring }. Nog een tik op dezelfde knop = stop.
  let actief = null, zegNr = 0, stopNr = 0;
  function klaarMet(r) { if (actief && actief.ring === r) actief = null; r.klaar(); }
  function stopIntern() {
    zegNr++; stopNr++;
    if (speler) speler.pause();
    if (actief) { const r = actief.ring; actief = null; r.klaar(); }
  }

  // Geluid begint nooit vanzelf bij het openen of verversen van een pagina: pas nadat de leerling op DEZE pagina heeft geklikt,
  // getikt of een toets heeft ingedrukt. Daarna mag een oefening het volgende woord zelf laten horen (na "Verder" bijvoorbeeld).
  // We houden dit zelf bij: de browser onthoudt een klik soms over een verversing heen, en zou het geluid dan toch starten.
  let geklikt = false;
  for (const soort of ['pointerdown', 'keydown']) window.addEventListener(soort, () => { geklikt = true; }, { capture: true, passive: true });
  const magSpelen = () => geklikt;

  return {
    // een eigen map met mp3's + index.json erbij (pad vanaf de pagina)
    map(pad) {
      const m = maakMap(new URL(pad, location.href).href, true);
      extra.push(m);
      return Promise.all([m.van(''), m.van(stem)]);
    },
    // adres van de mp3 bij een sleutel (tekst, of "stem|tekst"), of null.
    // opties: { vast: true } = een vaste stem (een rol in een gesprek), { stem: 'leda' } = deze stem en geen andere (de proef bij Instellingen)
    async adres(sleutel, opties) {
      const o = opties || {};
      const mappen = [...extra, eigen];
      // de verteller: de gekozen stem, en heeft die de tekst (nog) niet, dan de standaard-stem
      const ids = o.stem ? [o.stem] : o.vast ? [] : [...new Set([stem, STANDAARD])];
      for (const id of ids) {
        for (const m of mappen) {
          const l = await m.van(id);
          if (l[sleutel]) return vers(m.url + id + '/' + l[sleutel]);
        }
      }
      if (o.stem) return null;
      for (const m of mappen) { const l = await m.van(''); if (l[sleutel]) return vers(m.url + l[sleutel]); }
      return null;
    },
    // speelt de mp3 bij de sleutel (of bij de tekst). Geen mp3: stil. snelheid: 1 = gewoon; zonder: de snelheid uit Instellingen. Geeft de Audio terug (of null),
    // pas als hij binnen is en begint. De knop waarop de leerling tikte krijgt de ring; een tik op een knop die al speelt of laadt = stop.
    // opties: { ring, knop, stuk: [i, n] } = een deel van een reeks met één ring (Spreken.speel): de ring loopt over alle n delen.
    async zeg(tekst, opties) {
      const o = opties || {};
      if (!magSpelen()) return null; // de pagina is net geopend: stil, tot de leerling zelf klikt
      const knop = o.ring ? o.knop || null : knopNu;
      if (!o.ring && knop && actief && actief.knop === knop) { stopIntern(); return null; }
      const nr = ++zegNr;
      if (speler) speler.pause();
      if (actief && actief.ring !== o.ring) klaarMet(actief.ring);
      const r = o.ring || ring(knop);
      const [i, n] = o.stuk || [0, 1];
      actief = { knop, ring: r };
      r.laadt(null);
      const url = await this.adres(o.sleutel || tekst, o);
      if (nr !== zegNr) return null;
      if (!url) { klaarMet(r); if (navigator.onLine === false) geenGeluid(); return null; } // geen opname: stil
      const bron = await laad(url, (d) => { if (nr === zegNr) r.laadt(d); }).catch(() => null);
      if (nr !== zegNr) return null;
      if (!bron) { klaarMet(r); if (knop) geenGeluid(); return null; }
      const a = speler = new Audio(bron);
      a.playbackRate = o.snelheid || this.tempo();
      const laatste = i >= n - 1;
      r.speelt(i / n);
      a.addEventListener('timeupdate', () => { if (a.duration && actief && actief.ring === r) r.speelt((i + a.currentTime / a.duration) / n); });
      a.addEventListener('pause', () => { if (!a.ended && speler === a) klaarMet(r); }); // gestopt (niet: aan het einde)
      a.addEventListener('ended', () => { if (laatste) klaarMet(r); });
      a.addEventListener('error', () => klaarMet(r));
      a.play().catch(() => klaarMet(r)); // de browser weigert, of het bestand werkt niet: stil
      return a;
    },
    stop() { stopIntern(); },
    // voor een reeks met één ring: Spraak.ring(knop), Spraak.knopNu() (de knop van de klik die nu loopt)
    ring, laad, geenGeluid, knopNu: () => knopNu,
    speeltOp: (knop) => !!knop && !!actief && actief.knop === knop,
    stopNr: () => stopNr,
    // haalt de mp3 van een tekst alvast op (de volgende zin van een reeks), zonder ring
    async voorLaad(tekst, opties) { const url = await this.adres(tekst, opties); if (url) laad(url).catch(() => {}); },
    // de stem van de verteller: lezen, kiezen (bewaard in deze browser, en bij het account als de leerling is ingelogd), en laten horen
    stem: () => stem,
    kiesStem(id) {
      if (!STEMMEN.includes(id)) return;
      if (window.App && window.App.tel) window.App.tel('stem.kies', id);
      stem = id;
      try { localStorage.setItem('dutch-exam:stem', JSON.stringify({ id, t: Date.now() })); } catch (e) { /* geen opslag */ }
      for (const m of [...extra, eigen]) m.van(id);
      document.dispatchEvent(new CustomEvent('stem'));
      if (window.Account && window.Account.staat.gebruiker) window.Account.sync();
    },
    proef(id) { return this.zeg(PROEF, { stem: id }); },
    // de snelheid: tempo() = het getal voor playbackRate, tempoId() = de keuze (gewoon, langzaam, heel-langzaam)
    tempo: () => TEMPOS[leesTempo()],
    tempoId: leesTempo,
    kiesTempo(id) {
      if (!(id in TEMPOS)) return;
      if (window.App && window.App.tel) window.App.tel('tempo.kies', id);
      try { localStorage.setItem('dutch-exam:tempo', JSON.stringify({ id, t: Date.now() })); } catch (e) { /* geen opslag */ }
      document.dispatchEvent(new CustomEvent('tempo'));
      if (window.Account && window.Account.staat.gebruiker) window.Account.sync();
    },
    TEMPOS, STANDAARD_TEMPO,
    PROEF, STANDAARD,
    magSpelen,
  };
})();
