// Gedeeld door alle pagina's van lezen: voortgang, een tekst tonen, een vraag tonen.
window.Lezen = (() => {
  const { el } = App;
  const LETTERS = 'ABCD';

  // ---------- voortgang ----------
  const P = Object.assign({ lessen: {}, toets: {}, trainers: {}, open: false }, App.lees('lezen', {}));
  const bewaar = () => App.schrijf('lezen', P);
  const gehaald = (id) => { const r = P.lessen[id]; return !!r && r.beste / r.totaal >= 0.8; };
  // les i is open als de les ervoor 80% heeft
  const isOpen = (lijst, i) => P.open || i === 0 || gehaald(lijst[i - 1].id);
  const naLes = (id) => P.open || !id || gehaald(id);

  const json = (pad) => App.json(pad); // een les, een toets of een lijst

  // ---------- tekst ----------
  // t = { intro, kop, soort, tekst: [regels] }
  // regel: "# kopje" | "- punt" | "cel | cel" (tabel) | "" (witregel) | gewone zin(nen)
  function tekst(doel, t, opties) {
    const o = opties || {};
    doel.textContent = '';
    if (t.intro) doel.append(el('p', { class: 'intro' }, App.woorden(t.intro, o.nieuw)));
    if (o.leesEerst) doel.append(el('p', { class: 'lees-eerst' }, 'Lees eerst de vraag.', el('br'), ' Lees daarna de tekst.'));
    const vak = el('div', { class: 'tekstvak soort-' + (t.soort || 'tekst') });
    if (t.kop) vak.append(el('h3', {}, App.woorden(t.kop, o.nieuw)));
    let tabel = null, lijst = null;
    const zin = (tag, ruw, inhoud) => { const z = el(tag, { class: 'zin' }, inhoud); z.dataset.ruw = ruw; return z; };
    (t.tekst || []).forEach((regel) => {
      if (regel.includes(' | ')) {
        if (!tabel) { tabel = el('table'); vak.append(tabel); }
        tabel.append(zin('tr', regel, regel.split(' | ').map((c) => el('td', {}, App.woorden(c, o.nieuw)))));
        lijst = null;
        return;
      }
      tabel = null;
      if (regel.startsWith('- ')) {
        if (!lijst) { lijst = el('ul'); vak.append(lijst); }
        lijst.append(el('li', {}, zin('span', regel, App.woorden(regel.slice(2), o.nieuw))));
        return;
      }
      lijst = null;
      if (regel === '') { vak.append(el('div', { class: 'wit' })); return; }
      if (regel.startsWith('# ')) { vak.append(el('h4', {}, zin('span', regel, App.woorden(regel.slice(2), o.nieuw)))); return; }
      const p = el('p');
      regel.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý0-9'‘"])/).forEach((s, i) => { if (i) p.append(' '); p.append(zin('span', s, App.woorden(s, o.nieuw))); });
      p.dataset.regel = regel;
      vak.append(p);
    });
    doel.append(vak);
    return vak;
  }

  // de zin met het antwoord laten oplichten. stil: niet naar de zin scrollen (de les toont dan de uitslag met inBeeld)
  // ook (mag weg) = nog meer plekken: bij een som staat de helft van het antwoord ergens anders (v.b2: de prijs, en "€ 15 extra")
  function markeer(doel, bewijs, stil, ook) {
    doel.querySelectorAll('.zin.hl').forEach((z) => z.classList.remove('hl'));
    if (!bewijs) return;
    const plek = (tekst) => {
      const zinnen = [...doel.querySelectorAll('.zin')].filter((z) => z.dataset.ruw.includes(tekst));
      if (zinnen.length) return zinnen;
      const p = [...doel.querySelectorAll('p[data-regel]')].find((x) => x.dataset.regel.includes(tekst)); // loopt over twee zinnen: de hele regel
      return p ? [...p.querySelectorAll('.zin')] : [];
    };
    const raak = [bewijs, ...(ook || [])].flatMap(plek);
    raak.forEach((z) => z.classList.add('hl'));
    if (raak[0] && !stil) raak[0].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // het bewijs bij een vraag, als een tekst voor App.waarom: v.b2 (nog meer plekken) en v.b, in de volgorde waarin ze in de tekst staan
  function bewijs(t, v) {
    const hele = [t.kop || '', ...(t.tekst || [])].join('\n');
    return [...(v.b2 || []), v.b].filter(Boolean).sort((a, b) => hele.indexOf(a) - hele.indexOf(b)).join('\n');
  }

  // Na een antwoord: de uitslag en de knop Verder in beeld (op een telefoon stonden ze onder het scherm).
  // Telt de kop bovenaan en een vaste knoppenbalk onderaan mee, net als toonUitslag in schrijven/schrijven.js.
  // ook (mag weg): iets erboven dat er liefst ook op staat (de gele zin), als het samen op het scherm past; anders wint e.
  // Staat er een toetsenbord open (een getal getypt), dan eerst wachten tot het weg is.
  function inBeeld(e, ook) {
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
        if (!b.height || b.height > innerHeight / (x.classList.contains('knoppen') ? 2 : 3)) continue; // twee knoppen met hulp en de grootste tekst: meer dan een derde
        if (b.top <= 4) boven = Math.max(boven, b.bottom); else if (b.bottom >= innerHeight - 4) onder = Math.max(onder, innerHeight - b.top);
      }
      const rand = 12, top = boven + rand, bodem = innerHeight - onder - rand;
      const r = e.getBoundingClientRect();
      let a = r.top;
      if (ook && ook.isConnected) { const t = ook.getBoundingClientRect().top; if (r.bottom - t <= bodem - top) a = Math.min(a, t); }
      let dy = r.bottom > bodem ? r.bottom - bodem : 0; // omlaag tot de onderkant (de knop) in beeld is
      if (a - dy < top) dy = a - top; // maar de bovenkant (Niet goed, of de gele zin) blijft onder de kop
      if (Math.abs(dy) > 2) window.scrollBy({ top: dy, behavior: 'smooth' });
    };
    const toetsenbord = vv && matchMedia('(pointer: coarse)').matches && vv.height < innerHeight - 120;
    if (toetsenbord) { vv.addEventListener('resize', doe); setTimeout(doe, 600); } else setTimeout(doe, 30);
  }

  // ---------- vraag ----------
  // v = { sit, v, o: [antwoorden; het EERSTE is goed], b: bewijs }. De volgorde op het scherm wordt geschud.
  // opties: { volgorde, gekozen, toonGoed, op(keuze) }  keuze = nummer in v.o (0 = goed)
  function vraag(doel, v, opties) {
    const o = opties || {};
    const volgorde = o.volgorde || App.schud(v.o.map((_, i) => i));
    const plaatjes = v.o.every((x) => !/[A-Za-z]/.test(x.replace(/\[\[[a-z-]+\]\]/g, ''))); // [[kamer]] is een eigen tekening (App.el), geen tekst
    doel.textContent = '';
    const blok = el('div', { class: 'vraag' });
    if (v.sit) blok.append(el('p', { class: 'sit' }, App.woorden(v.sit, o.nieuw)));
    blok.append(v.v ? el('p', { class: 'v' }, App.woorden(v.v, o.nieuw)) : el('p', { class: 'v', en: 'Choose the picture.' }, 'Kies het plaatje.'));
    const rij = el('div', { class: 'opties' + (plaatjes ? ' beelden' : '') });
    const knoppen = volgorde.map((nr, plek) => {
      // een antwoord zonder letters maar ook zonder plaatje (een telefoonnummer, een prijs, een tijd): groot, maar niet zo groot als een emoji
      const getal = plaatjes && !/\p{Extended_Pictographic}|\[\[/u.test(v.o[nr]);
      const vier = plaatjes && !getal && [...v.o[nr].replace(/\[\[[a-z-]+\]\]/g, 'x').replace(/[\s\u200D\uFE0F]/g, '')].length >= 4; // vier plaatjes passen op een smalle telefoon alleen als ze kleiner zijn
      const k = el('button', { class: 'optie' + (plaatjes ? ' beeld' : '') + (getal ? ' getal' : '') + (vier ? ' vier' : ''), type: 'button' },
        plaatjes ? v.o[nr] : [el('span', { class: 'l' }, LETTERS[plek]), el('span', {}, v.o[nr])]);
      k.addEventListener('click', () => kies(nr));
      rij.append(k);
      return k;
    });
    blok.append(rij);
    doel.append(blok);

    function teken(gekozen, toonGoed) {
      knoppen.forEach((k, plek) => {
        const nr = volgorde[plek];
        k.classList.toggle('gekozen', !toonGoed && gekozen === nr);
        k.classList.toggle('goed', !!toonGoed && nr === 0);
        k.classList.toggle('fout', !!toonGoed && gekozen === nr && nr !== 0);
        k.disabled = !!toonGoed;
      });
    }
    function kies(nr) { if (o.op) o.op(nr); }
    teken(o.gekozen, o.toonGoed);
    return { volgorde, teken };
  }


  // ---------- trainers: een ronde van n vragen (ook de trainers van Luisteren, via Luister.ronde) ----------
  // opties: { id, titel, na, items, n, uitleg, uitlegEn, groen, kort(item), teken(doel, item, klaar(goed, uitleg, kort)) }
  //   groen: het goede antwoord wordt groen (knoppen); dan zegt "Niet goed" dat er ook bij
  //   klaar(goed, uitleg, kort): uitleg = waarom (onder de uitslag), kort = [vraag, goed antwoord] voor de lijst met fouten aan het eind
  //   kort(item) (mag weg): hetzelfde, als teken het niet aan klaar meegeeft
  // eigen (mag weg): { P, bewaar, naLes, stop } van een ander examen (Luisteren bewaart in zijn eigen voortgang en stopt het geluid)
  function ronde(o, eigen) {
    const { el } = App;
    const x = Object.assign({ P, bewaar, naLes, stop: () => {} }, eigen);
    App.kop(o.titel, '../index.html');
    const doel = document.getElementById('pagina');
    if (!x.naLes(o.na)) { doel.append(el('p', { class: 'kaart', en: 'This trainer opens after that lesson.' }, `Deze trainer gaat open na les ${o.na}.`)); return; }
    let rij, goed, nr, fouten;
    const begin = () => { rij = App.schud(o.items).slice(0, o.n); goed = 0; nr = 0; fouten = []; volgende(); };
    function volgende() {
      x.stop();
      doel.textContent = '';
      if (nr >= rij.length) {
        const oud = x.P.trainers[o.id] || { beste: 0, keer: 0 };
        x.P.trainers[o.id] = { beste: Math.max(oud.beste, goed), totaal: rij.length, keer: oud.keer + 1, datum: new Date().toISOString().slice(0, 10) };
        App.tel('trainer.klaar');
        x.bewaar();
        // de fouten van deze ronde met het goede antwoord: zo ziet u wat u nog moet leren
        const lijst = fouten.length ? el('div', { class: 'foutlijst gehaald', style: 'text-align:start' },
          el('p', { class: 'klein', en: 'These were wrong. The right answer is green.' }, 'Deze waren fout. Het goede antwoord is groen.'),
          fouten.map(([v, a]) => el('p', { style: 'margin:var(--s-12) 0 0' }, el('span', {}, v), el('br'), el('b', { style: 'color:var(--goed)' }, '✔ ', a)))) : null;
        doel.append(el('div', { class: 'kaart midden' }, el('div', { class: 'groot' }, `${goed} / ${rij.length}`),
          el('p', { class: 'zacht', en: 'best score' }, `Beste score: ${x.P.trainers[o.id].beste} / ${rij.length}`),
          lijst,
          el('div', { class: 'knoppen', style: 'justify-content:center' },
            el('button', { class: 'knop', en: 'again', onclick: begin }, 'Nog een keer'), el('a', { class: 'knop licht', href: '../index.html', en: 'to the lessons' }, 'Naar de lessen'))));
        window.scrollTo(0, 0);
        return;
      }
      doel.append(el('p', { class: 'zacht klein' }, `${nr + 1} / ${rij.length}`));
      const vak = el('div');
      doel.append(vak);
      let af = false;
      const item = rij[nr];
      o.teken(vak, item, (ok, uitleg, kort) => {
        if (af) return;
        af = true;
        const mis = ok ? null : kort || (o.kort && o.kort(item));
        if (ok) goed++; else if (mis) fouten.push(mis);
        nr++;
        const knop = el('button', { class: 'knop', en: 'next', onclick: volgende }, 'Verder');
        const uitslag = ok ? el('p', { class: 'uitslag goed', en: 'right' }, '✔ Goed!')
          : o.groen ? el('p', { class: 'uitslag fout', en: 'Not right. The right answer is green.' }, '✘ Niet goed. Het goede antwoord is groen.')
            : el('p', { class: 'uitslag fout', en: 'not right' }, '✘ Niet goed.');
        const blok = el('div', {}, uitslag, uitleg || '', el('div', { class: 'knoppen' }, knop));
        vak.append(blok);
        inBeeld(blok);
        if (ok) App.goed(knop);
      });
      window.scrollTo(0, 0);
    }
    doel.append(el('div', { class: 'kaart' }, el('p', { en: o.uitlegEn }, o.uitleg),
      el('div', { class: 'knoppen' }, el('button', { class: 'knop', en: 'start', onclick: begin }, 'Start'))));
  }

  return { P, bewaar, gehaald, isOpen, naLes, json, tekst, markeer, bewijs, inBeeld, vraag, ronde, LETTERS };
})();
