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
  const sleutel = (regel, langzaam) => (regel.v ? VERTELLER : STEM[regel.s || 'A']) + (langzaam ? '|langzaam|' : '|') + regel.t;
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

  // speelt de regels na elkaar. opties: { langzaam, knop, opRegel(i), opTijd(i, deel 0..1), opEinde() }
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
    const delen = [];
    for (const r of regels) {
      const vast2 = { vast: !r.v }; // v = de verteller (de gekozen stem); anders een rol in een gesprek: altijd dezelfde stem
      let url = await Spraak.adres(sleutel(r, o.langzaam), vast2), tempo = 1;
      if (!url && o.langzaam) { url = await Spraak.adres(sleutel(r, false), vast2); tempo = 0.75; }
      delen.push({ url, tempo });
    }
    if (mijn !== loopNr) return;
    for (const d of delen) if (d.url) Spraak.laad(d.url).catch(() => {}); // alles alvast ophalen
    for (let i = 0; i < n; i++) {
      if (mijn !== loopNr) return;
      const { url, tempo } = delen[i];
      const bron = url ? await Spraak.laad(url, (d) => { if (mijn === loopNr) ring.laadt(d); }).catch(() => url) : null;
      if (mijn !== loopNr) return;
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

  // De speler bij een fragment: een grote ronde knop (spelen; tijdens het spelen: stop) en een schildpad (langzaam).
  // Om de knop loopt een ring: eerst het laden, dan hoe ver het geluid is. Nog een keer luisteren = nog een keer tikken.
  // opties: { langzaam: false = geen schildpad, opRegel, opTijd }
  function speler(regels, opties) {
    const o = opties || {};
    const start = (langzaam) => speel(regels, Object.assign({}, o, { langzaam }));
    const knop = el('button', { type: 'button', class: 'rond groot-speel', title: 'luister', 'aria-label': 'luister', onclick: () => start(false) }, App.teken('speel'));
    knopVoor.set(regels, knop);
    return el('div', { class: 'speler' }, knop,
      o.langzaam === false ? null : el('button', { type: 'button', class: 'rond', title: 'langzaam', 'aria-label': 'langzaam', onclick: () => start(true) }, App.teken('langzaam')));
  }

  // ---------- de speler van het oefenexamen, zoals bij DUO (App.reeksSpeler) ----------
  // delen = [{ tekst } (de verteller) | { regels } (het fragment)]. Een fragment zonder eigen mp3: de regels een voor een.
  const INSTRUCTIE = 'Lees eerst de vraag. Luister daarna naar de tekst.';
  const reeksDelen = (delen) => delen.map((d) => (d.regels
    ? { sleutel: fragmentSleutel(d.regels), vast: true, anders: d.regels.map((r) => ({ sleutel: sleutel(r, false), vast: true })) }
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

  // woorden vergelijken voor het dictee: geeft [{ w, goed }] voor de goede zin en het percentage
  const kaalWoorden = (s) => App.kaal(s).replace(/[^a-z0-9' -]/g, ' ').split(/\s+/).filter(Boolean);
  function vergelijk(goedeZin, getypt) {
    const typ = kaalWoorden(getypt);
    const over = typ.slice();
    const uit = goedeZin.split(/\s+/).map((w) => {
      const k = kaalWoorden(w)[0];
      const plek = k == null ? -1 : over.indexOf(k);
      if (plek >= 0) over.splice(plek, 1);
      return { w, goed: k == null || plek >= 0 };
    });
    const telt = uit.filter((x) => kaalWoorden(x.w).length);
    return { woorden: uit, procent: telt.length ? Math.round(100 * telt.filter((x) => x.goed).length / telt.length) : 100 };
  }


  // ---------- trainers: een ronde van n vragen ----------
  // opties: { id, titel, na, items, n, uitleg, uitlegEn, teken(doel, item, klaar(goed, uitleg)) }
  function ronde(o) {
    App.kop(o.titel, '../index.html');
    const doel = document.getElementById('pagina');
    if (!naLes(o.na)) { doel.append(el('p', { class: 'kaart' }, `Deze trainer gaat open na les ${o.na}.`)); return; }
    let rij, goed, nr;
    const begin = () => { rij = App.schud(o.items).slice(0, o.n); goed = 0; nr = 0; volgende(); };
    function volgende() {
      stop();
      doel.textContent = '';
      if (nr >= rij.length) {
        const oud = P.trainers[o.id] || { beste: 0, keer: 0 };
        P.trainers[o.id] = { beste: Math.max(oud.beste, goed), totaal: rij.length, keer: oud.keer + 1, datum: new Date().toISOString().slice(0, 10) };
        App.tel('trainer.klaar');
        bewaar();
        doel.append(el('div', { class: 'kaart midden' }, el('div', { class: 'groot' }, `${goed} / ${rij.length}`),
          el('p', { class: 'zacht' }, `Beste score: ${P.trainers[o.id].beste} / ${rij.length}`),
          el('div', { class: 'knoppen', style: 'justify-content:center' },
            el('button', { class: 'knop', en: 'again', onclick: begin }, 'Nog een keer'), el('a', { class: 'knop licht', href: '../index.html' }, 'Naar de lessen'))));
        return;
      }
      doel.append(el('p', { class: 'zacht klein' }, `${nr + 1} / ${rij.length}`));
      const vak = el('div');
      doel.append(vak);
      let af = false;
      o.teken(vak, rij[nr], (ok, uitleg) => {
        if (af) return;
        af = true;
        if (ok) goed++;
        nr++;
        const knop = el('button', { class: 'knop', en: 'next', onclick: volgende }, 'Verder');
        vak.append(el('p', { class: 'uitslag ' + (ok ? 'goed' : 'fout') }, ok ? '✔ Goed!' : '✘ Niet goed.'), uitleg || '', el('div', { class: 'knoppen' }, knop));
        if (ok) App.goed(knop);
      });
    }
    doel.append(el('div', { class: 'kaart' }, el('p', { en: o.uitlegEn }, o.uitleg), el('div', { class: 'knoppen' }, el('button', { class: 'knop', onclick: begin }, 'Start'))));
  }

  return { P, bewaar, gehaald, isOpen, naLes, speel, stop, speler, examenSpeler, voorLaad, INSTRUCTIE, transcript, vergelijk, ronde, STEM, NAAM };
})();
