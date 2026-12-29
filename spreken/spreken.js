// Gedeeld door alle pagina's van spreken: voortgang, vragen die terugkomen, opnemen, spraak -> tekst, controle.
window.Spreken = (() => {
  const { el } = App;
  // Spraak -> tekst met tools/stt_server.py (faster-whisper, op uw eigen computer). Twee wegen naar die server:
  //   1. via de testserver van de site (tools/dienst.py stuurt /_stt/ door): zo werkt het ook op een telefoon, op hetzelfde https-adres
  //   2. rechtstreeks: http://127.0.0.1:8787 (de site op deze computer)
  // Antwoordt geen van beide: de spraakherkenning van de browser, anders controleert de leerling zelf.
  // Alleen als de site zelf op een eigen computer draait (App.LOKAAL). De echte site zoekt geen spraakserver: anders ging een opname
  // naar elk programma dat op dit apparaat op dat adres antwoordt.
  const STT_ADRESSEN = [App.WORTEL + '_stt', 'http://127.0.0.1:8787'];
  let STT = STT_ADRESSEN[1]; // het adres dat antwoordde (server() zet het)
  const DAGEN = [1, 2, 4, 8, 16];

  // ---------- voortgang ----------
  const P = Object.assign({ lessen: {}, toets: {}, open: false }, App.lees('spreken', {}));
  const bewaar = () => App.schrijf('spreken', P);
  const gehaald = (id) => { const r = P.lessen[id]; return !!r && r.beste / r.totaal >= 0.8; };
  const isOpen = (lijst, i) => P.open || i === 0 || gehaald(lijst[i - 1].id);
  const json = (pad) => App.json(pad); // een les, een toets of een lijst

  // ---------- vragen die fout gingen komen terug (zelfde dagen als de woorddozen) ----------
  // Ze gaan mee naar het account (shared/account.js). t = de laatste verandering: per vraag wint de nieuwste. Een vraag die vijf keer
  // goed was, blijft staan als { weg: 1, t }: zo komt zij niet terug van een ander apparaat.
  const terug = {
    alle: () => App.lees('spreken-terug', {}),
    t: (oud) => Math.max(Date.now(), (Number((oud || {}).t) || 0) + 1), // altijd nieuwer dan wat er stond, ook als een andere klok voorliep
    fout(id) { const k = terug.alle(); k[id] = { box: 0, due: SRS.vandaag() + 1, t: terug.t(k[id]) }; App.schrijf('spreken-terug', k); },
    goed(id) {
      const k = terug.alle();
      if (!k[id] || k[id].weg) return;
      const box = k[id].box + 1, t = terug.t(k[id]);
      k[id] = box >= DAGEN.length ? { weg: 1, t } : { box, due: SRS.vandaag() + DAGEN[box], t };
      App.schrijf('spreken-terug', k);
    },
    nu() { const k = terug.alle(), t = SRS.vandaag(); return Object.keys(k).filter((id) => !k[id].weg && k[id].due <= t); },
  };

  // ---------- geluid ----------
  const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
  // speelt zinnen na elkaar, met één ring om de knop waarop de leerling tikte (Spraak.ring): eerst het laden, dan hoe ver het is.
  // Nog een tik op die knop = stop. Spraak.stop() (een andere stap) stopt ook de rest van de zinnen.
  // snelheid: zonder = de snelheid uit Instellingen (Spraak.tempo)
  async function speel(zinnen, snelheid) {
    const lijst = [].concat(zinnen), knop = Spraak.knopNu();
    if (Spraak.speeltOp(knop)) { Spraak.stop(); return; }
    Spraak.stop();
    const nr = Spraak.stopNr(), ring = Spraak.ring(knop);
    lijst.slice(1).forEach((z) => Spraak.voorLaad(z)); // de volgende zinnen alvast ophalen
    for (const [i, z] of lijst.entries()) {
      if (nr !== Spraak.stopNr()) return;
      const tempo = snelheid || Spraak.tempo();
      const a = await Spraak.zeg(z, { snelheid: tempo, ring, knop, stuk: [i, lijst.length] });
      if (nr !== Spraak.stopNr()) return;
      if (a) await new Promise((r) => { a.addEventListener('ended', r); a.addEventListener('error', r); a.addEventListener('pause', r); setTimeout(r, (1500 + z.length * 95) / tempo + (a.duration || 0) * 1000 / tempo); });
      else await wacht(900 + z.length * 75);
    }
    if (nr === Spraak.stopNr()) ring.klaar();
  }

  // ---------- spraak -> tekst ----------
  // ?stt=uit in het adres (om te testen): doe alsof er geen spraakserver is, dan luistert de herkenning van de browser.
  let serverAan = !App.LOKAAL || /[?&]stt=uit(&|$)/.test(location.search) ? Promise.resolve(false) : null;
  function server() {
    if (serverAan === null) {
      serverAan = (async () => {
        for (const adres of STT_ADRESSEN) {
          const c = new AbortController(), klok = setTimeout(() => c.abort(), 900);
          try {
            const r = await fetch(adres + '/ping', { signal: c.signal, cache: 'no-store' });
            if (r.ok && (await r.text()).trim() === 'ok') { STT = adres; return true; } // een 404-pagina van de echte site telt niet
          } catch (e) { /* niet bereikbaar: de volgende */ } finally { clearTimeout(klok); }
        }
        return false;
      })();
    }
    return serverAan;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  // ---------- de microfoon ----------
  // Een telefoon (Android, iPhone, iPad) geeft de microfoon aan één luisteraar tegelijk: de opname van de pagina óf de
  // spraakherkenning van de browser. Liepen ze samen, dan hoorde de herkenning pas iets als de opname klaar was, en hield
  // hij daarna de microfoon vast: de volgende opname bleef stil (gezien op Android: alleen de eerste opname werkte).
  // Daarom:
  //   met spraakserver (Whisper)       de pagina neemt op; de server maakt er tekst van.
  //   computer, zonder server          de pagina neemt op én de herkenning luistert mee (een computer kan dat).
  //   telefoon, zonder server          opnemer({ herkenning: true }) (de les): alleen de herkenning luistert. Er is dan
  //                                    geen eigen opname om terug te horen, wel de uitslag met de medaille.
  //                                    opnemer() (het oefenexamen): alleen de opname, om terug te luisteren.
  // De herkenning gaat na elke opname altijd helemaal dicht, en een vorige die nog loopt eerst ook.
  // Een opnemer geeft { stroom, stop(opties) }; bij alleen de herkenning: stroom = null en stand() (zie herkenner).
  // stop() geeft { url, tekst, bron }, of null na stop({ weg: true }) (Annuleer).   bron: 'whisper' | 'browser' | ''
  const EEN_LUISTERAAR = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const IPHONE_SESSIE = EEN_LUISTERAAR && !!navigator.audioSession; // een iPhone of iPad (alleen Safari heeft navigator.audioSession)
  // Luistert alleen de herkenning (een telefoon zonder spraakserver), dan is er geen geluid te meten en dus geen AudioContext
  // nodig. We maken hem dan ook niet: op een iPhone is elk ding dat het geluid vasthoudt er een te veel.
  let alleenHerkenning = false;
  const klikContext = () => (alleenHerkenning ? null : Stilte.context());
  async function opnemer(opties) {
    const metServer = await server();
    const herkennen = !metServer && !!SR;
    App.tel('spraak.soort', metServer ? 'whisper' : herkennen ? 'browser' : 'opname'); // eens per pagina: welke weg deze browser neemt
    if (herkennen && EEN_LUISTERAAR && opties && opties.herkenning) return herkenner();
    App.geluidStand('opnemen'); // iPhone: de stand voor de microfoon (App.geluidStand)
    let stroom;
    try { stroom = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { App.tel('mic.fout', App.micFout(e)); App.geluidStand('afspelen'); throw e; }
    const rec = new MediaRecorder(stroom);
    const stukken = [];
    rec.addEventListener('dataavailable', (e) => stukken.push(e.data));
    for (const spoor of stroom.getAudioTracks()) {
      App.log('opname: microfoon', JSON.stringify(spoor.label), spoor.muted ? '(gedempt)' : '');
      for (const ev of ['mute', 'unmute', 'ended']) spoor.addEventListener(ev, () => App.log('opname: microfoon', ev));
    }
    const mee = herkennen && !EEN_LUISTERAAR ? await herkenner().catch(() => null) : null; // de herkenning luistert mee
    App.geluidStand('opnemen'); // (een herkenning die niet startte, zette hem terug)
    rec.start();
    return {
      stroom,
      async stop(o) {
        const klaar = new Promise((r) => rec.addEventListener('stop', r));
        rec.stop();
        await klaar;
        stroom.getTracks().forEach((x) => x.stop());
        if (o && o.weg) { if (mee) await mee.stop({ weg: true }); App.geluidStand('afspelen'); return null; }
        const blob = new Blob(stukken, { type: rec.mimeType });
        App.log('opname: klaar,', blob.size, 'bytes', rec.mimeType);
        const uit = { url: URL.createObjectURL(blob), tekst: '', bron: '' };
        if (!mee) App.geluidStand('afspelen');
        const v = (o && o.voortgang) || (() => {});
        if (metServer) {
          try {
            uit.tekst = await stuur(blob, v);
            uit.bron = 'whisper';
            App.log('opname: de spraakserver hoort', JSON.stringify(uit.tekst));
          } catch (e) { /* server weg: zelf controleren */ }
        } else if (mee) {
          const k = tijdBalk(v, 2500);
          Object.assign(uit, await mee.stop());
          k();
          uit.url = URL.createObjectURL(blob);
        }
        v(1);
        App.geluidStand('afspelen'); // de microfoon is dicht: het geluid weer uit de luidspreker
        return uit;
      },
    };
  }

  // De opname naar de spraakserver, met voortgang: het versturen is de eerste 60% (echt gemeten), het luisteren van de server
  // de rest (loopt rustig op tot 95%, de echte duur weet niemand). v(deel) 0..1.
  function stuur(blob, v) {
    return new Promise((af, fout) => {
      const x = new XMLHttpRequest();
      let k = () => {};
      x.open('POST', STT + '/stt');
      x.timeout = 120000;
      v(0);
      x.upload.onprogress = (e) => { if (e.lengthComputable) v(0.6 * e.loaded / e.total); };
      x.upload.onload = () => { k = tijdBalk((d) => v(0.6 + 0.4 * d), 4000); };
      x.onload = () => { k(); try { af(JSON.parse(x.responseText).tekst || ''); } catch (e) { fout(e); } };
      x.onerror = x.ontimeout = () => { k(); fout(new Error('spraakserver')); };
      x.send(blob);
    });
  }
  // een voortgang die met de tijd oploopt (snel, dan langzamer, nooit verder dan 95%): voor wachten waarvan niemand de duur weet.
  // Geeft een functie terug die hem stopt.
  function tijdBalk(v, ms) {
    const t0 = performance.now();
    const tik = setInterval(() => v(0.95 * (1 - Math.exp(-2.5 * (performance.now() - t0) / ms))), 100);
    return () => clearInterval(tik);
  }

  // De spraakherkenning van de browser. Ook de woorden die nog niet af zijn tellen mee: Safari maakt een korte zin
  // soms niet af ("het" wel, "huis" niet).
  // Stopt hij vanzelf binnen 3 s zonder iets te horen, met of zonder fout (een iPhone gaf de microfoon dan nog niet vrij), dan
  // start hij één keer opnieuw: de leerling merkt er niets van. Lukt het dan weer niet, of mag het niet van de leerling
  // (geen toestemming), dan is er geen microfoon: herkenner() geeft een fout. Er blijft nooit een herkenning open die niemand stopt.
  // stand() -> { tekst (wat hij tot nu toe hoorde), stilMs (ms sinds het laatste nieuwe woord; 0 zolang er niets is),
  //   spraak (hij hoort nu geluid dat op spraak lijkt), klaar (de herkenning stopte zelf, bijvoorbeeld na een lange stilte) }
  let vorigeHerkenning = null;
  async function herkenner() {
    if (vorigeHerkenning) { try { vorigeHerkenning.abort(); } catch (e) { /* al dicht */ } await wacht(300); }
    let h = null, einde = Promise.resolve(), finaal = '', tussen = '', laatste = 0, spraak = false, klaar = false, gestopt = false, pogingen = 0, gestart = false, snelle = 0;
    let begonnen, mislukt;
    const begin = new Promise((af, fout) => { begonnen = af; mislukt = fout; }); // de eerste start-melding, of: het lukt niet
    const tekst = () => [finaal, tussen].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    function maak() {
      const deze = new SR();
      h = deze; vorigeHerkenning = deze; pogingen++;
      deze.lang = 'nl-NL';
      deze.continuous = true;
      deze.interimResults = true;
      const begon = performance.now();
      let fout = '', doof = false;
      deze.addEventListener('result', (e) => {
        const r = [...e.results];
        finaal = r.filter((x) => x.isFinal).map((x) => x[0].transcript).join(' ');
        tussen = r.filter((x) => !x.isFinal).map((x) => x[0].transcript).join(' ');
        laatste = performance.now();
        App.log('herkenning: hoort', JSON.stringify(tekst()));
      });
      deze.addEventListener('start', () => {
        const na = performance.now() - begon;
        App.log('herkenning: start na', Math.round(na), 'ms');
        // iPhone: komt de start-melding meteen (binnen 0,3 s), dan hoort deze herkenning niets; een echte start duurt daar
        // 0,6 s of langer (gezien op iOS 27: 9 van 9 keer doof na een snelle start, 6 van 6 goed na een trage). Dan meteen
        // dicht en opnieuw, hooguit twee keer: de leerling wacht een of twee seconden langer en praat niet tegen een dove microfoon.
        if (IPHONE_SESSIE && na < 300 && snelle < 2 && !gestopt) { doof = true; snelle++; App.log('herkenning: te snel gestart, deze hoort niets: opnieuw', snelle); try { deze.abort(); } catch (e) { /* al dicht */ } return; }
        gestart = true; begonnen();
      });
      deze.addEventListener('speechstart', () => { spraak = true; });
      deze.addEventListener('speechend', () => { spraak = false; });
      for (const ev of ['start', 'audiostart', 'soundstart', 'speechstart', 'speechend', 'soundend', 'audioend', 'nomatch']) deze.addEventListener(ev, () => App.log('herkenning:', ev));
      deze.addEventListener('error', (e) => { fout = e.error || 'fout'; App.log('herkenning: fout', fout, e.message || ''); if (fout !== 'aborted') App.tel('spraak.fout', fout); }); // aborted: wij stopten hem zelf
      einde = new Promise((r) => deze.addEventListener('end', () => {
        App.log('herkenning: einde na', ((performance.now() - begon) / 1000).toFixed(1), 's, tekst', JSON.stringify(tekst()));
        if (vorigeHerkenning === deze) vorigeHerkenning = null;
        const magNiet = fout === 'not-allowed' || fout === 'service-not-allowed'; // de leerling of de browser zegt nee: opnieuw proberen helpt niet
        if (doof && !gestopt) {
          // de tweede keer eerst het geluid van de telefoon een duw geven ('playback', dan weer 'auto'), en langer wachten
          const duw = snelle > 1;
          if (duw) { try { navigator.audioSession.type = 'playback'; } catch (e) { /* kan niet */ } }
          setTimeout(() => { if (duw) { try { navigator.audioSession.type = 'auto'; } catch (e) { /* kan niet */ } } }, 300);
          setTimeout(() => { if (gestopt) return; try { maak(); } catch (e) { klaar = true; mislukt(e); } }, duw ? 1200 : 700);
        } else if (!gestopt && !tekst() && pogingen < 2 && !magNiet && performance.now() - begon < 3000) {
          App.log('herkenning: meteen gestopt zonder iets te horen: opnieuw');
          setTimeout(() => { if (gestopt) return; try { maak(); } catch (e) { klaar = true; mislukt(e); } }, 400);
        } else { klaar = true; spraak = false; if (!gestart) mislukt(new Error(fout || 'geen start')); }
        r();
      }));
      deze.start();
    }
    App.geluidStand('opnemen');
    try {
      maak();
      await Promise.race([begin, wacht(5000)]); // geen start-melding na 5 s: toch verder (stop() ruimt hem op)
    } catch (e) {
      gestopt = true;
      try { h.abort(); } catch (e2) { /* al dicht */ }
      App.geluidStand('afspelen');
      throw e;
    }
    return {
      stroom: null,
      stand: () => ({ tekst: tekst(), stilMs: laatste ? performance.now() - laatste : 0, spraak, klaar }),
      async stop(o) {
        gestopt = true;
        if (o && o.weg) { try { h.abort(); } catch (e) { /* al dicht */ } await Promise.race([einde, wacht(1000)]); App.geluidStand('afspelen'); return null; }
        if (!klaar) { try { h.stop(); } catch (e) { /* al dicht */ } }
        const k = tijdBalk((o && o.voortgang) || (() => {}), 2500); // de ring om de bol: de computer luistert nog
        await Promise.race([einde, wacht(2500)]); // de laatste woorden komen nog binnen
        if (vorigeHerkenning === h) { try { h.abort(); } catch (e) { /* al dicht */ } await Promise.race([einde, wacht(500)]); } // nooit de microfoon vasthouden
        k();
        App.geluidStand('afspelen');
        const t = tekst();
        return { url: null, tekst: t, bron: t ? 'browser' : '' };
      },
    };
  }

  // Het opnamescherm zonder geluidsmeting (alleen de herkenning luistert): de bol en de golf bewegen met de woorden die
  // binnenkomen, en de stilte telt vanaf het laatste nieuwe woord. Geeft dezelfde meldingen als Stilte.meet.
  function herkenMeting(rec, o) {
    const t0 = performance.now();
    let vorig = '', puls = 0;
    const tik = setInterval(() => {
      const s = rec.stand(), nu = performance.now(), tijd = nu - t0, gehoord = !!s.tekst;
      if (s.tekst !== vorig) { puls = 1; vorig = s.tekst; }
      puls *= 0.8;
      const praat = gehoord && s.stilMs < 700;
      const niveau = praat ? Math.min(1, 0.3 + 0.12 * Math.sin(nu / 80) + 0.5 * puls) : s.spraak ? 0.12 + 0.06 * Math.sin(nu / 60) : 0;
      const staat = !gehoord ? 'wacht' : praat ? 'praat' : 'stil';
      o.elk({ staat, niveau: Math.max(0, niveau), tijd, deel: staat === 'stil' ? Math.min(1, s.stilMs / o.stil) : 0, tekst: s.tekst,
        nietsGehoord: !gehoord && tijd >= 8000, klaar: s.klaar || (gehoord && s.stilMs >= o.stil) || tijd >= o.max });
    }, 100);
    return { stop: () => clearInterval(tik) };
  }

  // ---------- controle ----------
  const woordenVan = (s) => App.kaal(s).replace(/[^a-z' -]/g, ' ').split(/\s+/).filter(Boolean);
  const isWerkwoord = (w) => App.zoek(w).some((r) => r.thema.startsWith('werkwoord'));
  // item.sleutel = [[woorden voor deel 1], [woorden voor deel 2], ...]: een deel is goed als één van de woorden gezegd is
  function controle(item, tekst) {
    const t = ' ' + woordenVan(tekst).join(' ') + ' ';
    const delen = (item.sleutel || []).map((alts) => alts.some((a) => t.includes(App.kaal(a))));
    const werkwoorden = woordenVan(tekst).filter(isWerkwoord).length;
    return { delen, werkwoorden };
  }
  // nazeggen: welk deel van de woorden van de zin is gehoord
  function gelijk(doel, tekst) {
    const a = woordenVan(doel), b = new Set(woordenVan(tekst));
    return a.length ? a.filter((w) => b.has(w)).length / a.length : 0;
  }

  // ---------- plaatjes ----------
  // fotos = de beschrijvingen van de foto's (tools/plaatjes.py); is er een foto, dan staat die er in plaats van de emoji
  function scene(beelden, fotos) {
    if (!beelden || !beelden.length) return null;
    return el('div', { class: 'scene' }, beelden.map((b, i) => el('div', { class: 'plaat' }, App.foto((fotos || [])[i], b), beelden.length > 1 ? el('small', {}, `plaatje ${i + 1}`) : null)));
  }

  // ---------- het opnamescherm ----------
  // Onder in beeld, zodat de vraag te zien blijft (net als het kaartje bij een woord op een telefoon).
  // Een rode bol die meebeweegt met de stem, een golf van de laatste seconden, de tijd, en wat er gebeurt:
  //   "Spreek maar." -> "Ik luister." -> "Klaar? De opname stopt zo." Een ring om de bol loopt vol tijdens de stilte;
  //   weer praten zet hem terug. Stilte aan het begin telt nooit (spreken/stilte.js). Na 1 minuut stopt het altijd.
  // Drie sterren lopen vol met de spreektijd (o.doel ms): zo ziet u dat u genoeg zegt.
  // Na Stop luistert de computer; dan staat de uitslag hier, waar u kijkt: de medaille, "Goed gezegd!", de woorden die
  // oplichten (o.uitslag(res) maakt die). Met "Opnieuw" neemt u meteen opnieuw op, met "Verder" gaat u naar de volgende oefening.
  // Stop en een kruisje (annuleer); Esc = annuleer (en bij de uitslag: sluit het scherm). Zonder Web Audio: de bol klopt rustig, de leerling klikt op Stop.
  // opnameScherm(rec, ctx, o) -> Promise { res, opnieuw, alles }: res = de opname (null na Annuleer), opnieuw = een nieuwe
  //   AudioContext als de leerling "Opnieuw" koos, alles = alles goed (voor de melding "goed op rij").
  const MAX_MS = 60000;
  let schermOpen = null; // het opnamescherm dat nu open is: { weg() }
  const sluitScherm = () => { if (schermOpen) schermOpen.weg(); };
  const tijdTekst = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function opnameScherm(rec, ctx, o) {
    return new Promise((af) => {
      const STREPEN = 36;
      const bol = el('div', { class: 'opn-bol gr-zelf', 'aria-hidden': 'true' }, el('i', {}, App.teken('microfoon')));
      const strepen = Array.from({ length: STREPEN }, () => el('i'));
      const golf = el('div', { class: 'opn-golf', 'aria-hidden': 'true' }, strepen);
      const sterren = [0, 1, 2].map(() => el('span', { class: 'opn-ster' }, App.teken('ster')));
      const sterRij = el('div', { class: 'opn-sterren', 'aria-hidden': 'true' }, sterren);
      const status = el('p', { class: 'opn-status', 'aria-live': 'polite' });
      const live = el('p', { class: 'opn-live', hidden: true }); // alleen de herkenning: wat hij nu hoort (bij een vraag)
      // wat u moet zeggen, bovenin het scherm: het scherm ligt over de les heen, en op een telefoon is de zin dan weg.
      // Zeg na: de woorden lichten op zodra de herkenning ze hoort.
      const doelWoorden = o.zin ? o.zin.split(/\s+/).filter(Boolean).map((w) => el('span', { class: 'w' }, w)) : [];
      const doel = o.zin ? el('p', { class: 'opn-doel' }, el('span', { class: 'zacht', en: 'say after me' }, 'Zeg na: '), doelWoorden.flatMap((w, i) => [i ? ' ' : null, w]))
        : o.vraag ? el('p', { class: 'opn-doel opn-vraag' }, o.vraag) : null;
      const tijd = el('span', { class: 'opn-tijd' });
      const stop = el('button', { type: 'button', class: 'knop rood', en: 'stop recording', onclick: () => klaar(true) }, App.teken('stop'), 'Stop');
      // Annuleer: een klein kruisje in de hoek (gooi weg). De grote knop is Stop: ik ben klaar, controleer nu (zonder op de stilte te wachten).
      const weg = el('button', { type: 'button', class: 'opn-x', title: 'Annuleer', 'aria-label': 'Annuleer', onclick: () => klaar(false) }, '✕');
      const knoppen = el('div', { class: 'opn-knoppen' }, stop);
      const onder = el('div', { class: 'opn-onder' }, tijd, knoppen);
      const scherm = el('div', { class: 'opn-scherm', role: 'dialog', 'aria-modal': 'false', 'aria-label': 'opname' },
        weg, doel, bol, el('div', { class: 'opn-midden' }, status, live, golf, sterRij), onder);
      let staat = '', begin = performance.now(), dicht = false, gesloten = false;
      const toonStaat = (s) => {
        if (s === staat) return;
        staat = s;
        scherm.dataset.staat = s;
        App.log('scherm:', s);
        const tekst = {
          wacht: { nl: 'Spreek maar.', en: 'speak now' },
          praat: { nl: 'Ik luister.', en: 'listening' },
          stil: { nl: 'Klaar? De opname stopt zo.', en: 'done? the recording stops soon' },
          niets: { nl: 'Ik hoor nog niets. Spreek wat harder, of dichter bij de microfoon.', en: 'I cannot hear you yet. Speak a bit louder, or closer to the microphone.' },
          los: { nl: 'De opname loopt. Tik op Stop als u klaar bent.', en: 'recording: tap Stop when you are done' },
          bezig: { nl: 'Even wachten ...', en: 'one moment: the computer checks your recording' },
        }[s];
        status.textContent = tekst.nl;
        App.zetHulp(status, tekst.en); // de hulp (EN of FA) bij de tekst
      };
      const zetTijd = () => { tijd.textContent = `${tijdTekst(Math.min(MAX_MS, performance.now() - begin))} / ${tijdTekst(MAX_MS)}`; };
      // het geluid: de bol, de golf, de ring en de sterren. Zonder Web Audio: alleen de tijd (en Stop).
      // Een korte stilte tussen twee woorden is nog praten: pas na RUST ms stilte zegt het scherm "Klaar? ..." en loopt de ring.
      const niveaus = new Array(STREPEN).fill(0), STIL = o.stil || 3000, RUST = 700, DOEL = o.doel || 4000;
      let gesproken = 0, vorigeTijd = 0, aan = 0;
      const meting = (rec.stand ? herkenMeting : (r, x) => Stilte.meet(r.stroom, ctx, x))(rec, {
        stil: STIL, max: MAX_MS,
        elk: (u) => {
          if (dicht) return;
          if (u.tekst !== undefined && o.zin) {
            const gehoord = new Set(woordenVan(u.tekst));
            doelWoorden.forEach((w) => w.classList.toggle('raak', woordenVan(w.textContent).every((x) => gehoord.has(x))));
          } else if (u.tekst !== undefined) { live.hidden = !u.tekst; live.textContent = u.tekst; }
          const stilMs = u.deel * STIL, echtStil = u.staat === 'stil' && stilMs >= RUST;
          bol.style.setProperty('--niveau', u.niveau.toFixed(3));
          bol.style.setProperty('--stil', echtStil ? ((stilMs - RUST) / (STIL - RUST)).toFixed(3) : '0');
          niveaus.shift(); niveaus.push(u.niveau);
          strepen.forEach((s, i) => s.style.setProperty('--h', niveaus[i].toFixed(3)));
          // de sterren: elke derde van de spreektijd licht er een op (met een kleine sprong). Spreektijd = praten, met de
          // korte stiltes tussen de woorden erbij (minder dan RUST ms), niet de stilte voor of na het antwoord.
          if (u.staat === 'praat' || (u.staat === 'stil' && !echtStil)) gesproken += u.tijd - vorigeTijd;
          vorigeTijd = u.tijd;
          while (aan < 3 && gesproken >= DOEL * (aan + 1) / 3) sterren[aan++].classList.add('aan');
          toonStaat(u.nietsGehoord ? 'niets' : u.staat === 'stil' && !echtStil ? 'praat' : u.staat);
          if (u.klaar) klaar(true);
        },
      });
      if (!meting) { scherm.classList.add('zonder-meter'); sterRij.hidden = true; toonStaat('los'); } else toonStaat('wacht');
      zetTijd();
      const klok = setInterval(() => { zetTijd(); if (performance.now() - begin >= MAX_MS) klaar(true); }, 250);
      let naEsc = () => klaar(false);
      const toets = (e) => { if (e.key === 'Escape') { e.preventDefault(); naEsc(); } };
      function sluit(uitkomst) {
        if (gesloten) return;
        gesloten = true;
        if (schermOpen === dit) schermOpen = null;
        document.removeEventListener('keydown', toets);
        if (ctx) ctx.close().catch(() => {});
        scherm.remove();
        document.body.classList.remove('opname-open');
        af(uitkomst);
      }
      async function klaar(bewaar) {
        if (dicht) return;
        dicht = true;
        clearInterval(klok);
        if (meting) meting.stop();
        stop.disabled = true; weg.disabled = true;
        if (!bewaar) { await rec.stop({ weg: true }); return sluit({ res: null }); }
        toonStaat('bezig'); scherm.classList.add('bezig');
        const ring = Spraak.ring(bol);
        ring.laadt(null);
        const res = await rec.stop({ voortgang: (d) => ring.laadt(d) });
        ring.klaar();
        const u = res && o.uitslag ? o.uitslag(res) : null;
        if (!u) return sluit({ res }); // de computer kon niets lezen: zelf controleren, in de les
        // de uitslag, hier waar de leerling kijkt
        scherm.classList.remove('bezig');
        scherm.classList.add('met-uitslag');
        // Twee knoppen: Opnieuw (meteen nog een keer opnemen) en Verder (meteen de volgende oefening: niet eerst sluiten, naar
        // beneden schuiven en daar op Verder klikken). De knop die het meest voor de hand ligt is de volle: Verder als alles goed
        // is, anders Opnieuw. Het kruisje sluit alleen het scherm: de leerling blijft bij deze oefening (het model, de vakjes).
        const opnieuw = el('button', { type: 'button', class: u.alles ? 'knop licht' : 'knop', en: 'record again', onclick: () => sluit({ res, opnieuw: klikContext() || true, alles: u.alles }) }, '↻ Opnieuw');
        const ok = el('button', { type: 'button', class: u.alles ? 'knop' : 'knop licht', en: 'next', onclick: () => sluit({ res, alles: u.alles, verder: true }) }, 'Verder');
        const kruis = el('button', { type: 'button', class: 'opn-x', title: 'Sluit', 'aria-label': 'Sluit', onclick: () => sluit({ res, alles: u.alles }) }, '✕');
        naEsc = () => sluit({ res, alles: u.alles });
        naWeg = () => sluit({ res, alles: u.alles });
        scherm.textContent = '';
        scherm.append(kruis, u.kaart, el('div', { class: 'opn-onder' }, el('span'), el('div', { class: 'opn-knoppen' }, opnieuw, ok)));
        if (u.medaille === 'goud') App.confetti(18);
        (u.alles ? ok : opnieuw).focus();
      }
      // gaat de les verder terwijl het scherm nog open is (Verder, een andere stap), dan gaat het dicht: zoals Klaar, of Annuleer
      let naWeg = () => klaar(false);
      const dit = { weg: () => naWeg() };
      if (schermOpen) schermOpen.weg();
      schermOpen = dit;
      document.addEventListener('keydown', toets);
      document.body.classList.add('opname-open');
      document.body.append(scherm);
      stop.focus();
    });
  }

  // ---------- de uitslag van een opname ----------
  // Zoals bij de oefenexamens: brons vanaf 60%, zilver vanaf 75%, goud vanaf 90% (App.medaille). Minder: een lege medaille.
  // u = { deel, sub, subEn, record, beste, woorden: [{ w, raak }] of null, gehoord: [{ w, raak }] of null }
  const KOPPEN = [[0.9, 'Goed gezegd!', 'well said!'], [0.75, 'Goed zo!', 'well done!'], [0.6, 'Bijna!', 'almost!'], [0, 'Nog een keer?', 'try again?']];
  function uitslagKaart(u) {
    const [, kop, kopEn] = KOPPEN.find(([d]) => u.deel + 1e-9 >= d);
    const m = App.medaille(u.deel);
    return el('div', { class: 'opn-uitslag m-' + (m || 'geen'), role: 'status' },
      el('div', { class: 'opn-medaille' }, App.medailleTeken(m)),
      el('div', { class: 'opn-uitslag-tekst' },
        el('b', { class: 'opn-kop', en: kopEn }, kop),
        el('span', { class: 'opn-sub' }, el('span', { en: u.subEn }, u.sub),
          u.record ? el('b', { class: 'opn-record', en: 'new personal best!' }, 'Nieuw record!') : null,
          !u.record && u.beste ? el('span', { class: 'zacht', en: 'your best' }, `Uw beste: ${u.beste}`) : null)),
      // Zeg na: de woorden van de zin lichten op (groen = gehoord). Een vraag: wat de computer hoorde, de sleutelwoorden groen.
      u.woorden ? el('div', { class: 'opn-woorden' }, u.woorden.map((x, i) => el('span', { class: x.raak ? 'raak' : 'mis', style: `--i:${i}` }, x.w))) : null,
      u.gehoord ? el('p', { class: 'opn-gehoord' }, el('span', { class: 'zacht klein', en: 'the computer heard' }, 'De computer hoorde: '),
        u.gehoord.flatMap((x, i) => [i ? ' ' : null, x.raak ? el('span', { class: 'raak', style: `--i:${i}` }, x.w) : x.w])) : null);
  }

  // ---------- het opname-blok ----------
  // punten: [{ tekst, en }] de vakjes;  auto(tekst) -> [true/false per vakje];  model: zinnen;  klaar(allesGoed)
  function opnameBlok(doel, o) {
    sluitScherm(); // een scherm van de vorige oefening: dicht
    server().then((aan) => { alleenHerkenning = !aan && !!SR && EEN_LUISTERAAR; }); // voor de klik op Opnemen al bekend
    doel.textContent = '';
    let rec = null, laatste = null;
    const knop = el('button', { class: 'knop', en: 'record' }, App.teken('microfoon'), 'Opnemen');
    const uit = el('div');
    const vakjes = o.punten.map((p) => { const i = el('input', { type: 'checkbox' }); return { i, rij: el('label', { en: p.en }, i, p.tekst) }; });
    // "De computer heeft al gekeken" staat er alleen als de computer de vinkjes echt zette (zie toonCheck)
    const lijstKop = el('p', { class: 'zacht klein', en: 'Tick what you did. The computer already ticked what it heard.' }, 'Zet een vinkje bij wat goed ging. De computer heeft al gekeken.');
    const lijst = el('div', { class: 'lijstje', hidden: true }, lijstKop, vakjes.map((v) => v.rij));
    const modelVak = el('div', { class: 'model', hidden: true }, o.model.map((z) => el('p', {}, App.woorden(z))),
      el('button', { class: 'knop licht klein', en: 'listen to the model', onclick: () => speel(o.model) }, App.teken('luid'), 'Luister'));
    // Zeg na: het voorbeeld is de zin die al boven staat, met zijn eigen knop Luister. Dan niet nog een keer (twee knoppen Luister).
    const zelfdeZin = !!o.zin && o.model.length === 1 && o.model[0] === o.zin;
    const verder = el('button', { class: 'knop', hidden: true, en: 'next', onclick: () => { Spraak.stop(); o.klaar(vakjes.every((v) => v.i.checked), laatste); } }, 'Verder');
    // één vakje en geen computer die keek (zonder microfoon): twee knoppen in plaats van een vakje. Wie het vakje vergat, kreeg 0 van 10.
    const kies = (ok) => { Spraak.stop(); o.klaar(ok, laatste); };
    const zelfKies = el('div', { class: 'knoppen zelf-kies', hidden: true }, el('button', { type: 'button', class: 'knop licht', en: 'not right yet', onclick: () => kies(false) }, '✘ Niet goed'), el('button', { type: 'button', class: 'knop', en: 'I said it right', onclick: () => kies(true) }, '✔ Goed'));
    const zelf = el('button', { class: 'knop licht klein', en: 'no microphone: say it aloud and check yourself', onclick: () => toonCheck(null, null) }, 'Zonder microfoon');

    // de uitslag in de les: de kaart met de medaille (als de computer iets hoorde), uw opname, de vakjes.
    // Elke stand zegt één ding dat klopt:
    //   u (de computer keek)          de kaart; boven de vakjes "De computer heeft al gekeken"
    //   opname, geen tekst            "De computer kan uw opname nu niet lezen. Luister zelf ..."
    //   herkenning, niets gehoord     "De computer hoorde niets. ..."
    //   res = null (Zonder microfoon, of geenMic: de microfoon deed het niet)   zelf hardop zeggen; de knop blijft "Opnemen"
    function toonCheck(res, u, geenMic) {
      const zelfEen = !u && vakjes.length === 1;
      lijst.hidden = zelfEen; modelVak.hidden = zelfdeZin; verder.hidden = zelfEen; zelfKies.hidden = !zelfEen; zelf.hidden = true;
      lijstKop.hidden = !u;
      uit.textContent = '';
      if (u) { const k = uitslagKaart(u); k.classList.add('in-les'); k.removeAttribute('role'); uit.append(k); } // role=status alleen in het scherm: één keer voorlezen
      if (res && res.url) uit.append(el('p', {}, el('span', { en: 'your recording' }, 'Uw opname: '), el('audio', { controls: true, src: res.url })));
      if (!res) {
        uit.append(geenMic ? zelfEen ? el('p', { class: 'tip', en: 'No microphone. Listen, then say it. Was it right?' }, 'Geen microfoon. Luister en zeg het. Was het goed?') : el('p', { class: 'tip', en: 'No microphone. Say it aloud and tick the boxes yourself.' }, 'Geen microfoon. Zeg het hardop en zet zelf de vinkjes.')
          : zelfEen ? el('p', { class: 'tip', en: 'Listen, then say it. Was it right?' }, 'Luister en zeg het. Was het goed?') : el('p', { class: 'tip', en: 'Say it aloud. Then tick the boxes yourself.' }, 'Zeg het hardop. Zet dan zelf de vinkjes.'));
      } else if (res.tekst && !u) uit.append(el('div', { class: 'gehoord' }, el('span', { class: 'zacht klein', en: 'the computer heard' }, 'De computer hoorde: '), res.tekst));
      else if (!res.url && !res.tekst) {
        uit.append(el('p', { class: 'tip', en: 'The computer heard nothing. Record again, a bit louder, or tick the boxes yourself.' }, 'De computer hoorde niets. Neem nog een keer op, wat harder, of zet zelf de vinkjes.'));
      } else if (res.url && !res.tekst) {
        uit.append(el('p', { class: 'tip', en: 'No speech-to-text available: listen to your recording and check yourself.' }, 'De computer kan uw opname nu niet lezen. Luister zelf en zet de vinkjes.'));
      }
      // "Nog een keer" alleen als er al een opname was. Zonder opname (Zonder microfoon, of de microfoon deed het niet) zegt u het
      // hardop en is Verder de grote knop: Opnemen wordt dan een kleine lichte knop, voor wie het toch nog wil proberen.
      knop.textContent = ''; knop.append(App.teken('microfoon'), res ? 'Nog een keer opnemen' : 'Opnemen');
      knop.className = res ? 'knop' : 'knop licht klein kalm';
      App.zetHulp(knop, res ? 'record again' : 'record');
    }

    // Na Stop: hoe goed was het? Zet de vakjes, houd uw beste bij (Spreken.P.beste, per oefening) en maak de uitslag.
    // Geeft { kaart, alles, medaille } voor het opnamescherm, of null als de computer niets kon lezen.
    function beoordeel(res) {
      if (!res || !res.tekst) { laatste = res; toonCheck(res, null); return null; }
      laatste = res;
      const ok = o.auto(res.tekst);
      ok.forEach((v, i) => { vakjes[i].i.checked = v; });
      const gehoord = new Set(woordenVan(res.tekst));
      let deel, sub, subEn, n, woorden = null, gehoordRij = null;
      if (o.zin) { // zeg na: welke woorden van de zin hoorde de computer?
        woorden = o.zin.split(/\s+/).filter(Boolean).map((w) => ({ w, raak: woordenVan(w).every((x) => gehoord.has(x)) }));
        n = woorden.length; deel = gelijk(o.zin, res.tekst);
        sub = `${woorden.filter((x) => x.raak).length} van ${n} woorden`; subEn = 'words heard';
      } else { // een vraag: de vakjes; de sleutelwoorden licht op in wat de computer hoorde
        n = ok.length; deel = ok.filter(Boolean).length / n;
        sub = `${ok.filter(Boolean).length} van ${n} punten`; subEn = 'points';
        const sleutel = new Set((o.sleutels || []).flatMap((a) => woordenVan(a)));
        gehoordRij = res.tekst.split(/\s+/).filter(Boolean).map((w) => ({ w, raak: woordenVan(w).some((x) => sleutel.has(x)) }));
      }
      P.beste = P.beste || {};
      const oud = o.id != null ? P.beste[o.id] : undefined;
      const record = oud != null && deel > oud + 1e-9;
      if (o.id != null && (oud == null || deel > oud)) { P.beste[o.id] = deel; bewaar(); }
      const u = { deel, sub, subEn, record, beste: oud != null ? `${Math.round(oud * n)} van ${n}` : null, woorden, gehoord: gehoordRij };
      toonCheck(res, u);
      return { kaart: uitslagKaart(u), alles: ok.every(Boolean), medaille: App.medaille(deel) };
    }

    // Opnemen opent het opnamescherm onder in beeld. Stop (of vanzelf, na de stilte): de uitslag staat in het scherm en hier.
    // Annuleer: er verandert niets. De AudioContext tijdens de klik (ook bij "Opnieuw"): anders blijft hij op een iPhone stil.
    async function neemOp(ctx) {
      knop.disabled = true;
      try {
        rec = await opnemer({ herkenning: true });
      } catch (e) {
        if (ctx) ctx.close().catch(() => {});
        knop.disabled = false;
        toonCheck(null, null, true); // geen microfoon: zelf hardop zeggen en de vinkjes zetten
        return;
      }
      if (rec.stand && ctx) { ctx.close().catch(() => {}); ctx = null; } // alleen de herkenning luistert: er is niets te meten
      const r = await opnameScherm(rec, ctx, { stil: o.stil, doel: o.doel, zin: o.zin, vraag: o.vraag, uitslag: beoordeel });
      rec = null; knop.disabled = false;
      if (r.alles) App.goed(); // de melding "Goed antwoord!", of "3 goed op rij!"
      if (r.opnieuw) return neemOp(r.opnieuw === true ? null : r.opnieuw);
      if (r.verder) { Spraak.stop(); return o.klaar(vakjes.every((v) => v.i.checked), laatste); } // Verder in het scherm = Verder in de les
      knop.focus(); // terug waar u was: de knop (nu "Nog een keer opnemen"), de uitslag staat eronder
      if (r.res) uit.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    knop.addEventListener('click', () => { if (rec || knop.disabled) return; Spraak.stop(); neemOp(klikContext()); });
    doel.append(el('div', { class: 'opname' }, knop, zelf), uit, lijst, modelVak, zelfKies, el('div', { class: 'knoppen' }, verder));
  }

  // de vakjes en de automatische controle bij een item
  function punten(item) {
    if (item.soort === 'zegna') {
      // na een korte zin is 2 s stilte genoeg; bij een eigen antwoord denkt de leerling langer na: 3 s (zie opnameScherm)
      // doel = de spreektijd voor drie sterren: ongeveer 0,33 s per woord (de zin zoals de stem hem zegt)
      return { punten: [{ tekst: 'Ik zeg de zin goed na.', en: 'I repeat the sentence correctly.' }], auto: (t) => [gelijk(item.tekst, t) >= 0.7], model: [item.tekst],
        stil: 2000, doel: Math.max(1000, woordenVan(item.tekst).length * 330), zin: item.tekst };
    }
    if (item.drie) { // "Noem drie dingen": drie zinnen = drie werkwoorden
      return {
        punten: [1, 2, 3].map((k) => ({ tekst: `Ik noem ding ${k}.`, en: `I mention thing ${k}.` })),
        auto: (t) => { const w = controle(item, t).werkwoorden; return [w >= 1, w >= 2, w >= 3]; },
        model: item.model, stil: 3000, doel: 5000, sleutels: (item.sleutel || []).flat(), vraag: vraagTekst(item), // drie zinnen
      };
    }
    const n = (item.sleutel || [[], []]).length;
    const namen = n === 3 && item.deel === 4
      ? ['plaatje 1', 'plaatje 2', 'plaatje 3'].map((p) => ({ tekst: `Ik zeg iets over ${p}.`, en: 'I say something about this picture.' }))
      : Array.from({ length: n }, (_, i) => ({ tekst: `Deel ${i + 1} van de vraag: antwoord gegeven.`, en: `Part ${i + 1} of the question answered.` }));
    namen.push({ tekst: 'Een werkwoord in elke zin.', en: 'A verb in every sentence.' });
    return {
      punten: namen,
      auto: (t) => { const c = controle(item, t); return [...c.delen, c.werkwoorden >= c.delen.length]; },
      model: item.model, stil: 3000, doel: Math.min(6000, 1800 * n), sleutels: (item.sleutel || []).flat(), vraag: vraagTekst(item), // ongeveer een korte zin per deel
    };
  }

  // tekst van de vraag zoals de stem hem zegt
  const vraagTekst = (item) => [item.sit, item.vraag].filter(Boolean).join(' ');

  return { P, bewaar, gehaald, isOpen, json, terug, speel, opnemer, opnameScherm, sluitScherm, controle, gelijk, scene, opnameBlok, punten, vraagTekst, server, STT, heeftSR: !!SR };
})();
