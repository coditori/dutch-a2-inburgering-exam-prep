// Inloggen met Google, en de voortgang bewaren bij het account. Nodig: app.js staat vóór dit bestand (App.kop laadt het zelf).
//
// Zonder shared/config.json gebeurt hier niets: de site werkt dan als altijd, met de voortgang alleen in de browser.
// shared/config.json staat NIET in git (.gitignore). Het voorbeeld is shared/config.voorbeeld.json; de uitleg staat in docs/inloggen.md.
//   { "firebase": { ...de gegevens van uw Firebase-project... } }   -> echt inloggen met Google
//   { "demo": true }                                                -> alleen om de schermen te bekijken: een nep-account in deze browser
//   "apparaten": true erbij                                         -> de knoppen voor inloggen zonder Google staan op de site (inloggen.html)
//
// Bezoekers die niet inloggen, halen niets op bij Google: de code van Firebase laadt pas bij "Log in", bij iemand die al ingelogd was,
// of bij het openen van een profiel-link met #u=.
//
// Zonder Google (shared/apparaten.js, inloggen.html): elk apparaat krijgt een eigen nummer bij Firebase, zonder naam of e-mailadres. Een
// account heeft een lijst van apparaten die erbij mogen. account-bij = bij welk account dit apparaat hoort (a_...).
window.Account = (() => {
  const VOOR = 'dutch-exam:';
  // Dit gaat naar het account, ook de les en het oefenexamen waar u mee bezig bent (BEZIG): zo gaat u op een ander apparaat verder waar u was.
  // Niet: de andere instellingen, en uw eigen gegevens voor het formulier (naam, adres).
  const EXAMENS = ['lezen', 'luisteren', 'schrijven', 'spreken', 'knm'];
  const BEZIG = EXAMENS.flatMap((x) => [x + '-bezig', x + '-toets-bezig']); // per examen de les (bij KNM het thema) en het oefenexamen
  const SLEUTELS = [...EXAMENS, 'srs', 'knm-kaarten', 'profiel', 'mijn-woorden', 'mijn-vragen', 'spreken-terug', 'stem', 'tempo', 'dagen', 'grammatica', ...BEZIG]; // stem en tempo = de gekozen verteller en zijn snelheid (shared/audio.js)
  const FIREBASE = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const lees = (k) => { try { return localStorage.getItem(VOOR + k); } catch (e) { return null; } };
  const zet = (k, v) => { try { if (v == null) localStorage.removeItem(VOOR + k); else localStorage.setItem(VOOR + k, v); } catch (e) { /* geen opslag */ } };
  const json = (s, d) => { try { const v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } };

  // status: 'uit' (niet ingelogd) | 'bezig' | 'bewaard' | 'fout'
  // geladen: false zolang we nog niet weten of er een account is en of de leerling is ingelogd (de pagina toont dan een grijs vak)
  const staat = { geladen: false, beschikbaar: false, demo: false, gebruiker: null, status: 'uit', fout: '', apparaten: false };
  const meld = () => document.dispatchEvent(new CustomEvent('account'));
  const zetStatus = (status, fout) => { staat.status = status; staat.fout = fout || ''; meld(); };

  // ---------- samenvoegen: wat in de browser staat en wat bij het account staat. Niemand verliest werk: het beste blijft. ----------
  const deel = (r) => (r && r.totaal ? r.beste / r.totaal : -1);
  const besteVan = (a, b) => { // lessen en trainers: per les het beste resultaat
    const uit = Object.assign({}, b, a);
    for (const id of Object.keys(b || {})) if (deel(b[id]) > deel((a || {})[id])) uit[id] = b[id];
    return uit;
  };
  const toetsenSamen = (a, b) => { // toetsen: alle pogingen van beide kanten, elke poging één keer
    const uit = {};
    for (const id of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
      const gezien = new Set();
      uit[id] = [...((a || {})[id] || []), ...((b || {})[id] || [])].filter((r) => { const s = JSON.stringify(r); if (gezien.has(s)) return false; gezien.add(s); return true; })
        .sort((x, y) => String(x.datum || '').localeCompare(String(y.datum || '')));
    }
    return uit;
  };
  const kaartenSamen = (a, b) => { // woordkaarten: per kaart het hoogste vak; gelijk? dan de kaart die het laatst terugkomt
    const uit = Object.assign({}, b, a);
    for (const id of Object.keys(b || {})) {
      const x = (a || {})[id], y = b[id];
      if (x && y && (y.box > x.box || (y.box === x.box && y.due > x.due))) uit[id] = y;
      // gekend (k, de vroegste dag) en beantwoord (a) blijven, ook als de kaart van het andere apparaat wint (plan 6)
      if (x && y) {
        const k = [x.k, y.k].filter((d) => d != null), a1 = x.a || y.a;
        if (k.length || a1) uit[id] = Object.assign({}, uit[id], k.length ? { k: Math.min(...k) } : {}, a1 ? { a: 1 } : {});
      }
    }
    return uit;
  };
  // het herstel na een oefenexamen (App.herstelKaart): per toets. Dezelfde poging: wat op één van de twee klaar is, is klaar.
  // Een andere poging: de nieuwste (t). Zo verdwijnt geen taak die de leerling op de telefoon deed.
  const herstelSamen = (a, b) => {
    const uit = Object.assign({}, b, a);
    for (const id of Object.keys(b || {})) {
      const x = (a || {})[id], y = b[id];
      if (!x || !y || typeof x !== 'object' || typeof y !== 'object') continue;
      if (x.p !== y.p) { uit[id] = (Number(y.t) || 0) > (Number(x.t) || 0) ? y : x; continue; }
      const ts = [x.t, y.t].map(Number).filter((n) => n > 0), z = Object.assign({}, y, x, ts.length ? { t: Math.min(...ts) } : {});
      for (const k of ['a', 'b', 'c']) if (x[k] || y[k]) z[k] = 1;
      for (const k of ['av', 'bv']) { const v = [x[k], y[k]].filter((n) => n != null); if (v.length) z[k] = Math.min(...v); }
      if (x.cn || y.cn) z.cn = Math.max(x.cn || 0, y.cn || 0);
      for (const k of ['ag', 'bg', 'cg']) if (Array.isArray(x[k]) && Array.isArray(y[k])) z[k] = [...new Set([...x[k], ...y[k]])]; // wat al een keer goed was, op welk apparaat ook
      if (x.u || y.u) z.u = Math.max(x.u || 0, y.u || 0);
      uit[id] = z;
    }
    return uit;
  };
  const nieuwste = (x, y) => ((y && Number(y.d)) || 0) > ((x && Number(x.d)) || 0) ? y : x; // de zwakste soort van het laatste oefenexamen
  // De oefenexamens die nog lopen of ingeleverd zijn, per toets (A, B, C): een halve A hier en een halve B daar blijven allebei.
  // Dezelfde toets op dezelfde tijd begonnen: de antwoorden van beide kanten samen. Anders de nieuwste, of (houd) die van hier.
  // Een stand van vóór versie 1.40 ({ id, start, ... }) wordt eerst { id, toetsen }.
  const toetsenVan = (v) => (v && v.toetsen && typeof v.toetsen === 'object' ? v.toetsen : v && typeof v.id === 'string' && v.start ? { [v.id]: v } : {});
  const bezigSamen = (a, b, houd) => {
    const x = toetsenVan(a), y = toetsenVan(b), uit = Object.assign({}, y, x), t = (s) => Number((s || {}).t) || 0;
    for (const id of Object.keys(y)) {
      if (!x[id]) continue;
      const [oud, nieuw] = t(y[id]) > t(x[id]) ? [x[id], y[id]] : [y[id], x[id]];
      if (!oud.weg && !nieuw.weg && oud.start && Math.abs(oud.start - nieuw.start) < 1000 && !oud.klaar === !nieuw.klaar) {
        uit[id] = Object.assign({}, oud, nieuw);
        for (const k of ['antwoorden', 'vlag', 'gedaan', 'punten', 'tekst']) if (oud[k] || nieuw[k]) uit[id][k] = Object.assign({}, oud[k], nieuw[k]);
      } else uit[id] = houd && !x[id].weg ? x[id] : nieuw;
    }
    return Object.assign({}, a, { id: t(a) >= t(b) ? a.id : b.id, toetsen: uit, t: Math.max(t(a), t(b)) });
  };
  // Mijn vragen (App.MijnVragen) en de vragen van Spreken die terugkomen (Spreken.terug): is y nieuwer dan x? Eerst t (de laatste
  // verandering; een vraag van vóór 1.66.2, bij Spreken 1.66.3, heeft er geen), dan d (de dag).
  // Helemaal gelijk: op de tekst. Zo kiezen twee apparaten altijd dezelfde, en schrijven ze niet om de beurt hun eigen versie terug.
  const vraagNieuwer = (y, x) => {
    const n = (v, k) => Number((v || {})[k]) || 0;
    return (n(y, 't') - n(x, 't') || n(y, 'd') - n(x, 'd') || (JSON.stringify(y) > JSON.stringify(x) ? 1 : -1)) > 0;
  };
  // bestand = true: "Lees uit een bestand". Dan gaat wat hier staat altijd voor, en komt het bestand erbij: de pagina belooft dat.
  function voegSamen(sleutel, hier, daar, bestand) { // twee teksten (JSON) -> één tekst
    if (daar == null) return hier;
    // Wat hier op de lijst staat, blijft, en de vragen van het bestand komen erbij. Die krijgen de tijd van nu: anders haalt een latere
    // { weg } bij het account ze er bij het volgende gelijk maken weer af.
    if (bestand && sleutel === 'mijn-vragen') {
      const a = json(hier, {}), b = json(daar, {}), uit = Object.assign({}, b, a);
      for (const k of Object.keys(b)) {
        const x = a[k], y = b[k];
        if (y && !y.weg && (!x || x.weg)) uit[k] = Object.assign({}, y, { t: Math.max(Date.now(), (Number((x || {}).t) || 0) + 1, Number(y.t) || 0) });
      }
      return JSON.stringify(uit);
    }
    if (hier == null) return daar;
    const a = json(hier, {}), b = json(daar, {});
    if (/-toets-bezig$/.test(sleutel) && Object.keys(toetsenVan(a)).length && Object.keys(toetsenVan(b)).length) return JSON.stringify(bezigSamen(a, b, bestand));
    if (bestand && BEZIG.includes(sleutel) && !a.weg && (a.les || a.id || a.toetsen)) return hier; // een halve les van hier blijft
    if (bestand && sleutel === 'mijn-woorden') { // twee notities bij één woord: allebei, die van hier eerst
      const uit = Object.assign({}, b, a);
      for (const nl of Object.keys(b)) {
        const x = a[nl], y = b[nl];
        if (!x || !y) continue;
        if (x.weg) { uit[nl] = y.weg ? x : y; continue; }
        const nx = x.n || '', ny = y.weg ? '' : y.n || '';
        uit[nl] = Object.assign({}, x, { n: !ny || nx.includes(ny) ? nx : ny.includes(nx) ? ny : `${nx}\n${ny}`.slice(0, 500) }, !x.z && y.z ? { z: y.z, v: y.v, b: y.b } : {});
      }
      return JSON.stringify(uit);
    }
    if (EXAMENS.includes(sleutel)) {
      const uit = Object.assign({}, b, a, { lessen: besteVan(a.lessen, b.lessen), trainers: besteVan(a.trainers, b.trainers), toets: toetsenSamen(a.toets, b.toets) });
      if (a.herstel || b.herstel) uit.herstel = herstelSamen(a.herstel, b.herstel);
      if (a.zwak || b.zwak) uit.zwak = nieuwste(a.zwak, b.zwak);
      return JSON.stringify(uit);
    }
    if (sleutel === 'grammatica') return JSON.stringify(Object.assign({}, b, a, { regels: besteVan(a.regels, b.regels), trainers: besteVan(a.trainers, b.trainers) })); // per regel het beste
    if (sleutel === 'profiel') { // een naam die de leerling zelf typte (zelf) gaat voor een naam van het account; twee getypte namen: de nieuwste
      const rang = (x) => (x.naam ? (x.zelf ? 2 : 1) : 0);
      return JSON.stringify(rang(b) > rang(a) || (rang(b) === 2 && rang(a) === 2 && (b.t || 0) > (a.t || 0)) ? b : a);
    }
    if (sleutel === 'mijn-woorden') { // per woord de regel die het laatst veranderd is (bewaard, notitie, of van de lijst gehaald)
      const uit = Object.assign({}, b, a);
      for (const nl of Object.keys(b)) if (a[nl] && ((b[nl] && b[nl].t) || 0) > ((a[nl] && a[nl].t) || 0)) uit[nl] = b[nl];
      // de zin waar het woord bewaard werd (z, v, b) gaat niet verloren als het andere apparaat een oudere versie van de site had
      for (const nl of Object.keys(uit)) {
        const ander = uit[nl] === a[nl] ? b[nl] : a[nl];
        if (uit[nl] && ander && !uit[nl].z && ander.z) uit[nl] = Object.assign({}, uit[nl], { z: ander.z, v: ander.v, b: ander.b });
      }
      return JSON.stringify(uit);
    }
    if (sleutel === 'mijn-vragen' || sleutel === 'spreken-terug') { // per vraag de regel die het laatst veranderd is (bewaard, of van de lijst gehaald: { weg: 1, t })
      const uit = Object.assign({}, b, a);
      if (bestand) return JSON.stringify(uit); // alleen spreken-terug komt hier: wat hier staat gaat voor, ook een vraag die al klaar is
      for (const k of Object.keys(b)) if (!a[k] || vraagNieuwer(b[k], a[k])) uit[k] = b[k];
      return JSON.stringify(uit);
    }
    // de les of het examen waar u mee bezig bent: de nieuwste stand (t, gezet door App.schrijf; zonder t = de oudste). Ook "weg"
    // ({ weg: 1, t }) telt: een les die u afmaakte of opnieuw begon, komt zo niet terug van een apparaat met een oudere kopie.
    if (BEZIG.includes(sleutel)) return (Number(b.t) || 0) > (Number(a.t) || 0) ? daar : hier;
    if (sleutel === 'dagen') return JSON.stringify([...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])].sort((x, y) => x - y).slice(-400)); // de dagen waarop u oefende: van beide apparaten
    if (sleutel === 'stem' || sleutel === 'tempo') return JSON.stringify((b.t || 0) > (a.t || 0) ? b : a); // de keuze die het laatst gemaakt is
    return JSON.stringify(kaartenSamen(a, b));
  }
  const alles = () => { const o = {}; for (const k of SLEUTELS) { const v = lees(k); if (v != null) o[k] = v; } return o; };
  const afdruk = (o) => JSON.stringify(SLEUTELS.map((k) => o[k] || '')); // om te zien of er iets veranderd is

  // ---------- waar het account staat: Firebase, of (demo) deze browser ----------
  // Elke soort heeft: start(cb), aan(), login(), loguit(), haal(uid), bewaar(uid, gegevens, kaart), wis(uid), kaart(uid)
  // aan() = is deze browser nog ingelogd? Dat staat in de opslag, dus elk tabblad weet het meteen als u in een ander tabblad uitlogt.
  const demoWolk = () => ({
    start(cb) { this.cb = cb; cb(lees('demo-in') ? { uid: 'demo', naam: 'Sara Demo', email: 'sara@voorbeeld.nl' } : null); },
    aan: () => !!lees('demo-in'),
    async login() { zet('demo-in', '1'); this.start(this.cb); },
    async loguit() { zet('demo-in', null); this.start(this.cb); },
    async opLijst() { return true; },
    async haal() { return json(lees('demo-wolk'), null); },
    async bewaar(uid, gegevens, kaart) { zet('demo-wolk', JSON.stringify(gegevens)); zet('demo-kaart', JSON.stringify(kaart)); },
    async wis() { zet('demo-wolk', null); zet('demo-kaart', null); },
    async kaart(uid) { return uid === 'demo' ? json(lees('demo-kaart'), null) : null; },
  });
  const script = (src) => new Promise((goed, fout) => { const s = document.createElement('script'); s.src = src; s.onload = goed; s.onerror = () => fout(new Error('laden mislukt: ' + src)); document.head.append(s); });
  const firebaseWolk = (config, emulator) => {
    let geladen = null;
    const laad = () => (geladen = geladen || (async () => {
      for (const deel of ['app', 'auth', 'firestore']) await script(`${FIREBASE}firebase-${deel}-compat.js`);
      window.firebase.initializeApp(config);
      if (emulator && window.App.LOKAAL) { // testen zonder echt Firebase: { "firebase": {...}, "emulator": { "auth": "http://127.0.0.1:9099", "firestore": 8080 } }
        window.firebase.auth().useEmulator(emulator.auth, { disableWarnings: true });
        window.firebase.firestore().useEmulator('127.0.0.1', emulator.firestore);
      }
      return window.firebase;
    })());
    const db = async () => (await laad()).firestore();
    return {
      // De code van Firebase laadt alleen als dat nodig is: was deze browser ingelogd (lees('account-in')), dan nu; anders pas bij login().
      start(cb) { this.cb = cb; if (lees('account-in')) this.luister().catch(() => cb(null)); else cb(null); },
      aan: () => !!lees('account-in'),
      async luister() {
        if (this.luistert) return; this.luistert = true;
        (await laad()).auth().onAuthStateChanged((u) => this.meld(u));
      },
      // Een apparaat zonder Google telt pas als ingelogd als het bij een account hoort. los = zonder Google, ik = het nummer van dit apparaat.
      meld(u) {
        const bij = u && u.isAnonymous ? lees('account-bij') : null, in_ = !!u && (!u.isAnonymous || !!bij);
        zet('account-in', in_ ? '1' : null);
        this.cb(in_ ? { uid: bij || u.uid, los: !!bij, ik: u.uid, naam: u.displayName || '', email: u.email || '' } : null);
      },
      db, laad,
      async wie() { // het nummer van dit apparaat bij Firebase; is het er nog niet, dan krijgt het er een
        const auth = (await laad()).auth();
        await new Promise((af) => { const stop = auth.onAuthStateChanged(() => { af(); setTimeout(() => stop()); }); }); // tot Firebase weet of u ingelogd was
        await this.luister();
        if (!auth.currentUser) { zet('account-bij', null); await auth.signInAnonymously(); }
        return auth.currentUser.uid;
      },
      async hoortBij(id) { zet('account-bij', id); this.meld((await laad()).auth().currentUser); },
      async opLijst(g) { return (await (await db()).doc(`gebruikers/${g.uid}/apparaten/${g.ik}`).get()).exists; },
      async login() {
        const fb = await laad();
        await this.luister();
        zet('account-bij', null);
        await fb.auth().signInWithPopup(new fb.auth.GoogleAuthProvider());
      },
      async loguit() {
        const auth = (await laad()).auth(), u = auth.currentUser, bij = lees('account-bij');
        if (u && u.isAnonymous && bij) await (await db()).doc(`gebruikers/${bij}/apparaten/${u.uid}`).delete().catch(() => { /* geen verbinding: het blijft op de lijst staan */ });
        await auth.signOut();
        zet('account-bij', null);
      },
      // gebruikers/{uid}: alleen voor de leerling zelf. profielen/{uid}: de kaart, voor iedereen met de link. Zie docs/inloggen.md voor de regels.
      async haal(uid) { const d = await (await db()).doc('gebruikers/' + uid).get(); return d.exists ? (d.data().gegevens || {}) : null; },
      async bewaar(uid, gegevens, kaart) {
        const d = await db(), nu = Date.now();
        await Promise.all([d.doc('gebruikers/' + uid).set({ v: 1, gegevens, bijgewerkt: nu }), d.doc('profielen/' + uid).set({ v: 1, kaart: JSON.stringify(kaart), bijgewerkt: nu })]);
      },
      async wis(uid) { // alles in één keer: de voortgang, de kaart, de lijst van apparaten en de herstelcode
        const d = await db(), acc = d.doc('gebruikers/' + uid), weg = d.batch();
        const [lijst, code] = await Promise.all([acc.collection('apparaten').get(), acc.collection('prive').doc('herstel').get()]).catch(() => [null, null]); // de regels bij Firebase zijn nog van vóór 1.67.0
        if (lijst) lijst.forEach((x) => weg.delete(x.ref));
        if (code && code.exists) { weg.delete(d.doc('herstel/' + code.data().code)); weg.delete(code.ref); }
        weg.delete(d.doc('profielen/' + uid)); weg.delete(acc);
        await weg.commit();
      },
      async kaart(uid) { const d = await (await db()).doc('profielen/' + uid).get(); return d.exists ? json(d.data().kaart, null) : null; },
    };
  };

  // ---------- gelijk maken: ophalen, samenvoegen, in de browser zetten, terugsturen ----------
  let wolk = null, bezig = null;
  let dicht = false; // het account wordt nu verwijderd: niet gelijk maken, want dat zet alles er weer neer
  const vergeet = () => { for (const k of ['account-afdruk', 'account-kaart']) zet(k, null); }; // wat deze browser het laatst bij het account zag
  // hier uitloggen omdat het op een ander apparaat zo besloten is. Wat in de browser staat, blijft.
  const hierUit = async () => { vergeet(); await wolk.loguit(); staat.gebruiker = null; zetStatus('uit'); };
  let tik = 0, eerste = 0, laatste = 0; // de wachttijd na nieuwe voortgang (verderop), en wanneer het laatst gelijk gemaakt
  async function maakGelijk() {
    const g = staat.gebruiker;
    if (!g || !wolk || dicht) return;
    // Uitgelogd in een ander tabblad: de browser is dan al leeg. Dit tabblad haalt de voortgang niet meer op, anders stond zij er weer.
    const uitgelogd = () => { if (wolk.aan()) return false; staat.gebruiker = null; zetStatus('uit'); return true; };
    if (uitgelogd()) return;
    zetStatus('bezig');
    try {
      // Na "Wis alle voortgang" (App.wis) telt alleen wat in de browser staat: anders komt het gewiste terug van het account.
      const wissen = !!lees('account-wis'), bijAccount = wissen ? null : await wolk.haal(g.uid);
      if (uitgelogd()) return; // terwijl we wachtten
      // Deze browser bewaarde al bij dit account (account-afdruk), en nu is daar niets meer: de leerling heeft het op een ander apparaat
      // verwijderd. Dan niet alles er weer neerzetten, ook de kaart met de link niet, maar hier ook uitloggen. Wat in de browser staat, blijft.
      if (!wissen && !bijAccount && lees('account-afdruk') != null) { await hierUit(); return; }
      const daar = bijAccount || {};
      const hier = alles(); // pas na het ophalen: een antwoord dat u gaf terwijl we wachtten, gaat zo niet verloren
      const samen = {};
      for (const k of SLEUTELS) {
        let v = voegSamen(k, hier[k], daar[k]);
        const ruim = (window.App.opruimen || {})[k]; // ruimt deze pagina de sleutel op (KNM: de weetjeskaarten)? Dan ook wat samenkwam
        if (v != null && ruim) { try { v = ruim(v); } catch (e) { /* laat het samengevoegde staan */ } }
        if (v != null) samen[k] = v;
      }
      // De naam op de kaart is de voornaam van het account; zonder Google is er geen naam. "van" onthoudt van welk account de naam kwam: een
      // naam van een ander account wordt dus vervangen. Zelf een naam typen kon tot 1.69.0 (zelf: true). Stond die al bij dit account, dan
      // blijft hij: misschien koos de leerling hem omdat vrienden de echte naam niet hoeven te zien.
      const pr = json(samen.profiel, {}), oud = json(daar.profiel, {});
      if (!(oud.naam && oud.zelf) && (g.naam ? pr.van !== g.uid : pr.naam)) samen.profiel = JSON.stringify(g.naam ? { naam: g.naam.split(' ')[0].slice(0, 30), van: g.uid } : {});
      const anders = afdruk(samen) !== afdruk(hier);
      for (const k of SLEUTELS) if (samen[k] !== hier[k]) zet(k, samen[k]);
      const kaart = window.App.profielRij(await window.App.profielNu());
      if (afdruk(samen) !== afdruk(daar) || lees('account-kaart') !== JSON.stringify(kaart)) await wolk.bewaar(g.uid, samen, kaart);
      zet('account-wis', null); zet('account-naam', null); zet('account-afdruk', afdruk(samen)); zet('account-kaart', JSON.stringify(kaart));
      zetStatus('bewaard');
      if (anders) document.dispatchEvent(new CustomEvent('account-gegevens')); // de pagina kan zich opnieuw tekenen
    } catch (e) {
      // Zonder Google en de toegang geweigerd: staat dit apparaat nog op de lijst? Zo niet, dan haalde een ander apparaat het eraf.
      if (g.los && e && e.code === 'permission-denied' && !(await wolk.opLijst(g).catch(() => true))) await hierUit();
      else zetStatus('fout', String((e && e.message) || e));
    }
    laatste = Date.now();
  }
  const sync = () => { clearTimeout(tik); eerste = 0; laatste = Date.now(); return (bezig = (bezig || Promise.resolve()).then(maakGelijk)); };

  // ---------- begin ----------
  const klaar = (async () => {
    // Niet onthouden tussen pagina's: een oude kopie (bijvoorbeeld het demo-account) zou dan blijven hangen.
    const tekst = await fetch(window.App.WORTEL + 'shared/config.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : '')).catch(() => '');
    const config = json(tekst, null);
    if (!config || !(config.demo || (config.firebase && config.firebase.apiKey))) return;
    staat.beschikbaar = true; staat.demo = !!config.demo; staat.apparaten = !!config.apparaten && !config.demo;
    zet('account-apparaten', staat.apparaten ? '1' : null); // voor de volgende pagina: staan de knoppen er meteen?
    // Resten van het demo-account horen niet bij een echte site: weg ermee, ook de naam die het demo-account op de kaart zette.
    if (!config.demo && (lees('demo-wolk') != null || lees('demo-kaart') != null || lees('demo-in') != null)) {
      // De demo-naam kan ook al bij het echte account bewaard zijn: 'account-naam' zegt tegen maakGelijk dat de naam van het account moet komen.
      if (json(lees('profiel'), {}).naam === 'Sara') { zet('profiel', null); zet('account-naam', '1'); }
      for (const k of ['demo-wolk', 'demo-kaart', 'demo-in', 'account-afdruk', 'account-kaart']) zet(k, null);
    }
    wolk = config.demo ? demoWolk() : firebaseWolk(config.firebase, config.emulator);
    await new Promise((af) => wolk.start((g) => {
      const was = staat.gebruiker && staat.gebruiker.uid;
      staat.gebruiker = g;
      if (!g) zetStatus('uit'); else if (g.uid !== was) sync(); else meld();
      af();
    }));
  })().catch(() => { /* geen config, geen account */ }).then(() => {
    staat.geladen = true;
    zet('account-kan', staat.beschikbaar ? '1' : null); // voor de volgende pagina: is er een vak "account" om plek voor te houden?
    meld();
  });

  // Nieuwe voortgang (App.schrijf en SRS melden 'opgeslagen', de dagen 'dagen')? Na een korte pauze naar het account, ook als de pagina
  // open blijft: zo gaat u op een ander apparaat verder waar u was. Wie blijft typen, wacht hoogstens 30 seconden.
  // Eén keer gelijk maken = bij Firebase één keer lezen, en twee keer schrijven als er iets veranderde.
  const PAUZE = 4000, HOOGSTENS = 30000;
  const straks = (e) => {
    if (!staat.gebruiker || (e.type === 'opgeslagen' && !SLEUTELS.includes(e.detail))) return;
    const nu = Date.now();
    if (!eerste) eerste = nu;
    clearTimeout(tik);
    tik = setTimeout(sync, Math.max(0, Math.min(PAUZE, eerste + HOOGSTENS - nu)));
  };
  document.addEventListener('opgeslagen', straks);
  document.addEventListener('dagen', straks);
  // Verliet de leerling de pagina met nieuwe voortgang? Dan meteen bewaren.
  // Kwam de leerling terug (ander tabblad, ander venster, telefoon weer aan)? Dan kijken of een ander apparaat verder is.
  // Blijft de pagina open en in beeld, dan elke minuut, tot een half uur na de laatste tik of toets: zo loopt een laptop die open
  // bleef niet achter op de telefoon (en schrijft hij bij de volgende tik geen oude stand over de nieuwe heen).
  const kijk = (na) => { if (staat.gebruiker && document.visibilityState === 'visible' && Date.now() - laatste > na) sync(); };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (staat.gebruiker && lees('account-afdruk') !== afdruk(alles())) sync(); } else kijk(5000);
  });
  window.addEventListener('focus', () => kijk(5000));
  window.addEventListener('pageshow', (e) => { if (e.persisted) kijk(0); }); // terug met de knop Terug, uit het geheugen van de browser
  let invoer = Date.now();
  for (const s of ['pointerdown', 'keydown']) window.addEventListener(s, () => { invoer = Date.now(); }, { capture: true, passive: true });
  setInterval(() => { if (Date.now() - invoer < 30 * 60000) kijk(60000); }, 15000);
  let uitloggen = false; // bij uitloggen wissen we de browser, niet het account
  document.addEventListener('gewist', () => { if (staat.gebruiker && !uitloggen) { zet('account-wis', '1'); sync(); } });

  const UID = /^[A-Za-z0-9_-]{4,128}$/;
  return {
    staat, klaar, sync,
    async login() {
      if (!wolk) return;
      zetStatus('bezig');
      vergeet(); // zelf ingelogd: een leeg account is dan een nieuw account, en geen verwijderd account (maakGelijk)
      const tel = (naam, code) => { if (window.App && window.App.tel) window.App.tel(naam, code); };
      try { await wolk.login(); tel('account.in'); } catch (e) {
        const code = (e && e.code) || '';
        if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') tel('account.fout', code === 'auth/popup-blocked' ? 'venster' : 'anders');
        zetStatus('uit', code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' ? '' : code === 'auth/popup-blocked' ? 'venster' : String((e && e.message) || e));
      }
    },
    // voor shared/apparaten.js: de weg naar Firebase (null = die is er niet), en "dit apparaat hoort nu bij account id": meteen gelijk maken
    async wolk() { await klaar; return staat.demo ? null : wolk; },
    async hoortBij(id) { vergeet(); await wolk.hoortBij(id); await sync(); return staat.status === 'bewaard'; },
    // Uitloggen: eerst alles bewaren bij het account, dan de browser leeg (voortgang én naam).
    // Zo ziet de volgende persoon op deze computer niets van u, en komt uw voortgang niet in het account van een ander.
    // Lukt het bewaren niet (geen verbinding), dan gebeurt er niets en is het antwoord false; met loguit(true) gaat het toch door.
    async loguit(toch) {
      if (!wolk || !staat.gebruiker) return true;
      await sync();
      if (!staat.gebruiker) return true; // intussen al uitgelogd, in een ander tabblad
      if (staat.status !== 'bewaard' && !toch) return false;
      uitloggen = true;
      try {
        await wolk.loguit();
        staat.gebruiker = null;
        window.App.wis(); // alle voortgang in deze browser; de instellingen blijven
        for (const k of ['profiel', 'mijn-woorden', 'account-afdruk', 'account-kaart', 'account-wis', 'account-naam']) zet(k, null);
      } finally { uitloggen = false; }
      zetStatus('uit');
      document.dispatchEvent(new CustomEvent('account-gegevens'));
      return true;
    },
    // alles weg bij het account (niet in deze browser), en uitloggen
    // Eerst een ronde die nog loopt laten eindigen; daarna geen nieuwe. Een ander apparaat, of een ander tabblad, dat nog ingelogd is, merkt
    // het bij de volgende keer gelijk maken en logt zelf uit (maakGelijk). Daarom gaat account-afdruk hier pas na het uitloggen weg.
    async verwijder() {
      const g = staat.gebruiker;
      if (!g || !wolk) return;
      dicht = true;
      try {
        await bezig;
        await wolk.wis(g.uid);
        await wolk.loguit();
        staat.gebruiker = null;
        vergeet();
      } finally { dicht = false; }
      zetStatus('uit');
    },
    // samenvoegen van twee kopieën van een sleutel, ook voor "Lees uit een bestand" (instellingen.html). null = deze sleutel hoort niet bij de voortgang
    // ouder = het bestand is van een eerdere dag dan wat hier staat: dan blijft elke kaart zoals hij hier is (een fout van vandaag blijft een fout)
    voegSamen: (k, hier, daar, ouder) => {
      if (!SLEUTELS.includes(k)) return null;
      if (ouder && (k === 'srs' || k === 'knm-kaarten') && hier != null && daar != null) return JSON.stringify(Object.assign({}, json(daar, {}), json(hier, {})));
      return voegSamen(k, hier, daar, true);
    },
    // de kaart van iemand anders, voor de link profiel.html#u=...
    async kaartVan(uid) { await klaar; if (!wolk || !UID.test(uid)) return null; return wolk.kaart(uid); },
  };
})();
