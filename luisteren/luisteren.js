// Gedeeld door alle pagina's van luisteren: voortgang, audio afspelen (regel voor regel), transcript met karaoke.
// De vraag-knoppen en het laden van JSON komen uit ../lezen/lezen.js (Lezen.vraag, Lezen.json).
window.Luister = (() => {
  const { el } = App;
  // spreker -> stem van Google (tools/tts_luisteren.py gebruikt dezelfde tabel). VERTELLER: de sleutel van wat de verteller voorleest.
  const STEM = { A: 'nl-NL-Chirp3-HD-Charon', B: 'nl-NL-Chirp3-HD-Kore', C: 'nl-NL-Chirp3-HD-Iapetus', D: 'nl-NL-Chirp3-HD-Aoede' };
  const VERTELLER = 'nl_NL-ronnie-medium';
  const NAAM = { A: 'man', B: 'vrouw', C: 'man 2', D: 'vrouw 2' };

  const P = Object.assign({ lessen: {}, toets: {}, trainers: {} }, App.lees('luisteren', {}));
  const bewaar = () => App.schrijf('luisteren', P);
  const gehaald = (id) => { const r = P.lessen[id]; return !!r && r.beste / r.totaal >= 0.8; };
  const alles = () => !!App.lees('lezen', {}).open; // "alle lessen open" van Lezen geldt ook hier
  const isOpen = (lijst, i) => alles() || P.open || i === 0 || gehaald(lijst[i - 1].id);
  const naLes = (id) => alles() || P.open || !id || gehaald(id);

  const klaar = Spraak.map(new URL('audio/', document.currentScript.src).href);
  const sleutel = (regel) => (regel.v ? VERTELLER : STEM[regel.s || 'A']) + '|' + regel.t;
  // een heel fragment van een toets in één mp3 (tools/tts_luisteren.py maakt dezelfde sleutel)
  const fragmentSleutel = (regels) => 'fragment|' + regels.map((r) => `${r.s || 'A'}:${r.t}`).join('\n');

  let loopNr = 0, audio = null, nuKnop = null, nuRing = null;
  function stop() {
    loopNr++; if (audio) audio.pause(); audio = null;
    if (nuRing) nuRing.klaar();
    nuRing = null; nuKnop = null;
    App.stopReeks();
  }
  // de knop van een speler bij zijn regels: begint het geluid vanzelf (Luister.speel(regels) bij een nieuwe stap), dan krijgt die knop de ring
  const knopVoor = new WeakMap();

  // speelt de regels na elkaar, op de snelheid uit Instellingen (Spraak.tempo). opties: { knop, opRegel(i), opTijd(i, deel 0..1), opEinde() }
  // De knop (waarop de leerling tikte) krijgt de ring: vol tijdens het laden, daarna hoe ver het geluid is. Nog een tik = stop.
  // Alle regels worden meteen samen opgehaald; de eerste speelt zodra hij binnen is.
  async function speel(regels, opties) {
    const o = opties || {};
    const getikt = Spraak.knopNu(), vast = knopVoor.get(regels);
    const knop = o.knop || getikt || (vast && vast.isConnected ? vast : null);
    if (getikt && nuKnop === getikt) { stop(); if (o.opEinde) o.opEinde(); return; } // nog een tik op de knop die speelt: stop
    stop();
    if (!Spraak.magSpelen()) { if (o.opEinde) o.opEinde(); return; } // de pagina is net geopend: geen geluid tot de leerling zelf klikt
    const mijn = loopNr, ring = Spraak.ring(knop), n = regels.length;
    nuKnop = knop; nuRing = ring;
    ring.laadt(null);
    await klaar;
    const delen = [], tempo = Spraak.tempo();
    for (const r of regels) {
      const vast2 = { vast: !r.v }; // v = de verteller (de gekozen stem); anders een rol in een gesprek: altijd dezelfde stem
      delen.push({ url: await Spraak.adres(sleutel(r), vast2), tempo });
    }
    if (mijn !== loopNr) return;
    for (const d of delen) if (d.url) Spraak.laad(d.url).catch(() => {}); // alles alvast ophalen
    for (let i = 0; i < n; i++) {
      if (mijn !== loopNr) return;
      const { url, tempo } = delen[i];
      const bron = url ? await Spraak.laad(url, (d) => { if (mijn === loopNr) ring.laadt(d); }).catch(() => null) : null;
      if (mijn !== loopNr) return;
      if (!bron && (url || navigator.onLine === false)) { ring.klaar(); nuRing = null; nuKnop = null; Spraak.geenGeluid(); if (o.opRegel) o.opRegel(-1); if (o.opEinde) o.opEinde(); return; } // geen internet: zeg het, de volgende tik probeert het opnieuw
      if (o.opRegel) o.opRegel(i);
      ring.speelt(i / n);
      await new Promise((af) => {
        if (!bron) return af(); // geen opname: stil (nooit de stem van de browser)
        const a = audio = new Audio(bron);
        a.playbackRate = tempo;
        a.ontimeupdate = () => {
          if (!a.duration || mijn !== loopNr) return;
          if (o.opTijd) o.opTijd(i, a.currentTime / a.duration);
          ring.speelt((i + a.currentTime / a.duration) / n);
        };
        a.onended = af; a.onerror = af;
        a.play().catch(af);
      });
      if (mijn !== loopNr) return;
      await new Promise((r) => setTimeout(r, n > 1 ? 350 : 0));
    }
    if (mijn === loopNr) {
      ring.klaar(); nuRing = null; nuKnop = null;
      if (o.opRegel) o.opRegel(-1);
      if (o.opEinde) o.opEinde();
    }
  }

  // De speler bij een fragment: een grote ronde knop (spelen; tijdens het spelen: stop). De snelheid staat bij Instellingen.
  // Om de knop loopt een ring: eerst het laden, dan hoe ver het geluid is. Nog een keer luisteren = nog een keer tikken.
  // opties: { opRegel, opTijd }
  function speler(regels, opties) {
    const o = opties || {};
    const knop = el('button', { type: 'button', class: 'rond groot-speel', title: 'luister', 'aria-label': 'luister', onclick: () => speel(regels, o) }, App.teken('speel'));
    knopVoor.set(regels, knop);
    return el('div', { class: 'speler' }, knop);
  }

  // ---------- de speler van het oefenexamen, zoals bij DUO (App.reeksSpeler) ----------
  // delen = [{ tekst } (de verteller) | { regels } (het fragment)]. Een fragment zonder eigen mp3: de regels een voor een.
  const INSTRUCTIE = 'Lees eerst de vraag. Luister daarna naar de tekst.';
  const reeksDelen = (delen) => delen.map((d) => (d.regels
    ? { sleutel: fragmentSleutel(d.regels), vast: true, anders: d.regels.map((r) => ({ sleutel: sleutel(r), vast: true })) }
    : { sleutel: `${VERTELLER}|${d.tekst}` }));
  function examenSpeler(delen, o) { return App.reeksSpeler(reeksDelen(delen), Object.assign({ klaar }, o)); }
  const voorLaad = (delen) => App.voorLaad(reeksDelen(delen), { klaar }); // de volgende vraag alvast ophalen

  // transcript: elke regel een alinea; woorden lichten op tijdens het afspelen. Klik op een woord: pop-up (hoor het woord met de knop Luister).
  function transcript(regels, nieuw) {
    const meer = new Set(regels.map((r) => r.s || 'A')).size > 1;
    const rijen = regels.map((r) => {
      const tekst = el('span', {}, App.woorden(r.t, nieuw));
      return el('p', {}, meer ? el('span', { class: 'wie' }, NAAM[r.s || 'A'] + ':') : null, tekst);
    });
    const vak = el('div', { class: 'transcript' }, rijen);
    const opRegel = (i) => rijen.forEach((p, j) => { p.classList.toggle('nu', i === j); if (i !== j) p.querySelectorAll('.w.nu').forEach((w) => w.classList.remove('nu')); });
    const opTijd = (i, deel) => {
      const ws = [...rijen[i].querySelectorAll('.w')];
      const totaal = ws.reduce((n, w) => n + w.textContent.length + 1, 0);
      let som = 0, nu = ws.length - 1;
      for (let k = 0; k < ws.length; k++) { som += ws[k].textContent.length + 1; if (som / totaal >= deel) { nu = k; break; } }
      ws.forEach((w, k) => w.classList.toggle('nu', k === nu));
    };
    return { vak, opRegel, opTijd };
  }

  // na een examenvraag: de regel van het fragment met het antwoord wordt geel, en u kunt alleen die regel nog eens horen.
  // tr = transcript(...), nrs = de nummers van de regels (v.regel in toets/*.json)
  function waarHetStaat(tr, regels, nrs) {
    nrs.forEach((k) => { const p = tr.vak.children[k]; if (p) p.classList.add('antwoord'); });
    return el('p', { class: 'waar-het-staat' }, el('button', { type: 'button', class: 'rond', title: 'luister naar de gele zin', 'aria-label': 'luister naar de gele zin', onclick: () => speel(nrs.map((k) => regels[k])) }, App.teken('luid')),
      el('span', { en: 'The yellow sentence in the text holds the answer.' }, 'Het antwoord staat in de gele zin.'));
  }

  // woorden vergelijken voor het dictee: geeft [{ w, goed, getypt }] voor de goede zin en het percentage
  // getypt (bij een fout woord): wat de leerling op die plek typte, als dat te vinden is: het getypte woord tussen de goede woorden ervoor en erna
  // Een getal mag in letters en in cijfers: "vier euro tien" = "4 euro 10" = "€ 4,10" = "4,10 euro". Beide worden cijfers.
  const inCijfers = (s) => s.replace(/€\s*(\d+)[.,](\d\d)\b(?:\s*euro\b)?/gi, '$1 euro $2').replace(/\b(\d+)[.,](\d\d)\s*euro\b/gi, '$1 euro $2').replace(/€\s*(\d+)/g, '$1 euro');
  const kaalWoorden = (s) => App.kaal(inCijfers(s)).replace(/[^a-z0-9' -]/g, ' ').split(/\s+/).filter(Boolean).map((w) => { const n = w === 'een' ? 1 : App.telwoord(w); return n == null ? w : String(n); });
  function vergelijk(goedeZin, getypt) {
    const typ = kaalWoorden(getypt);
    const vrij = typ.map(() => true);
    const uit = goedeZin.split(/\s+/).map((w) => {
      const k = kaalWoorden(w)[0];
      const plek = k == null ? -1 : typ.findIndex((t, j) => vrij[j] && t === k);
      if (plek >= 0) vrij[plek] = false;
      return { w, goed: k == null || plek >= 0, plek };
    });
    uit.forEach((x, i) => {
      if (x.goed) return;
      const voor = Math.max(-1, ...uit.slice(0, i).map((y) => y.plek));
      const na = Math.min(typ.length, ...uit.slice(i + 1).filter((y) => y.plek >= 0).map((y) => y.plek));
      for (let j = voor + 1; j < na; j++) if (vrij[j]) { x.getypt = typ[j]; x.plek = j; vrij[j] = false; break; }
    });
    const telt = uit.filter((x) => kaalWoorden(x.w).length);
    return { woorden: uit.map(({ w, goed, getypt }) => ({ w, goed, getypt })), procent: telt.length ? Math.round(100 * telt.filter((x) => x.goed).length / telt.length) : 100 };
  }
  // de uitslag van één zin van het dictee: elk woord van de goede zin. Een fout woord: wat u typte doorgestreept, dan het goede woord (geel).
  // Nooit het goede woord doorgestreept.
  const dicteeRegel = (r) => el('p', { class: 'dictee-uit' }, r.woorden.flatMap((x) => [x.goed ? el('span', { class: 'dw goed' }, x.w)
    : el('span', { class: 'dw fout' }, x.getypt ? [el('s', {}, x.getypt), ' '] : null, el('b', {}, x.w)), ' ']), el('b', {}, ` ${r.procent}%`));


  // ---------- trainers: een ronde van n vragen ----------
  // Dezelfde ronde als bij Lezen (Lezen.ronde: de opties staan daar), maar met de voortgang van Luisteren en het geluid stopt bij elke vraag.
  const ronde = (o) => Lezen.ronde(o, { P, bewaar, naLes, stop });

  return { P, bewaar, gehaald, isOpen, naLes, speel, stop, speler, examenSpeler, voorLaad, INSTRUCTIE, transcript, waarHetStaat, vergelijk, dicteeRegel, ronde, STEM, NAAM };
})();
