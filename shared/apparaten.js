// Inloggen zonder Google (inloggen.html): een ander apparaat zegt ja, of u hebt een herstelcode. Nodig: app.js en account.js.
// De regels bij Firebase bepalen wie er bij een account mag (docs/inloggen.md); dit bestand vraagt het alleen netjes.
//
//   een nieuw apparaat vraagt      koppel/{code van 8}: wie (het apparaat), naam, nummer (van twee cijfers, ter controle). Werkt 5 minuten.
//   een ingelogd apparaat zegt ja  zet het nieuwe apparaat op de lijst gebruikers/{account}/apparaten, en het account in de vraag
//   de herstelcode                 herstel/{code van 16} -> het account. Wie de code heeft, komt erin: voor als alle apparaten weg zijn
// Geen van beide codes gaat ooit naar een andere site: ze staan achter # in een link, en dat deel stuurt een browser niet mee.
window.Apparaten = (() => {
  const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // zonder I, O, 0 en 1: die lijken op elkaar
  const MINUTEN = 5;
  const geheim = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => LETTERS[x % 32]).join('');
  const inGroepen = (c) => (c.match(/.{1,4}/g) || []).join(' '); // K7QM 2XRT
  // wat de leerling typt of plakt: kleine letters, spaties en streepjes mogen, en ook de hele link
  const schoon = (s) => String(s || '').replace(/^.*#[kh]=/, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const isCode = (c, n) => c.length === n && [...c].every((x) => LETTERS.includes(x));
  const link = (soort, code) => new URL(`inloggen.html#${soort}=${code}`, window.App.WORTEL).href;

  // de naam in de lijst: iPhone, Safari
  function naam() {
    const u = navigator.userAgent, i = (r) => r.test(u);
    const wat = i(/iPhone|iPod/) ? 'iPhone' : i(/iPad/) || (i(/Macintosh/) && navigator.maxTouchPoints > 1) ? 'iPad' : i(/Android/) ? 'Android' : i(/CrOS/) ? 'Chromebook' : i(/Windows/) ? 'Windows' : i(/Macintosh/) ? 'Mac' : i(/Linux/) ? 'Linux' : 'Apparaat';
    const met = i(/Edg/) ? 'Edge' : i(/OPR|Opera/) ? 'Opera' : i(/SamsungBrowser/) ? 'Samsung Internet' : i(/Firefox|FxiOS/) ? 'Firefox' : i(/Chrome|CriOS/) ? 'Chrome' : i(/Safari/) ? 'Safari' : '';
    return met ? `${wat}, ${met}` : wat;
  }
  const ditApparaat = (extra) => Object.assign({ v: 1, naam: naam(), sinds: Date.now() }, extra);
  const wolk = async () => { const w = await window.Account.wolk(); if (!w) throw new Error('geen account op deze site'); return w; };
  const account = () => window.Account.staat.gebruiker;

  // ---------- een nieuw account zonder Google: dit apparaat is het eerste op de lijst ----------
  async function maak() {
    const w = await wolk(), ik = await w.wie(), id = 'a_' + ik, d = await w.db();
    await d.doc(`gebruikers/${id}/apparaten/${ik}`).set(ditApparaat());
    if (!await window.Account.hoortBij(id)) throw new Error('niet bewaard');
    await code();
  }

  // ---------- dit apparaat wil inloggen. meld(wat): 'ja', 'nee', 'tijd' (5 minuten voorbij) of 'fout' ----------
  async function vraag(meld) {
    const w = await wolk(), ik = await w.wie(), d = await w.db(), fb = await w.laad();
    const c = geheim(8), nummer = 10 + crypto.getRandomValues(new Uint32Array(1))[0] % 90, doc = d.doc('koppel/' + c);
    await doc.set({ v: 1, wie: ik, naam: naam(), nummer, sinds: fb.firestore.FieldValue.serverTimestamp() });
    let af = false, los = () => {}, klok = 0;
    const klaar = (wat, opruimen) => {
      if (af) return;
      af = true; clearTimeout(klok); los();
      if (opruimen) doc.delete().catch(() => { /* na 5 minuten werkt de code toch niet meer */ });
      if (wat) meld(wat);
    };
    los = doc.onSnapshot((s) => {
      if (af || s.metadata.fromCache || s.metadata.hasPendingWrites) return;
      if (!s.exists) return klaar('nee');
      const id = s.data().account;
      if (!id) return;
      af = true; clearTimeout(klok); los();
      window.Account.hoortBij(id).then((goed) => { doc.delete().catch(() => {}); meld(goed ? 'ja' : 'fout'); }, () => meld('fout'));
    }, () => klaar('fout'));
    klok = setTimeout(() => klaar('tijd', true), MINUTEN * 60000);
    return { code: c, nummer, link: link('k', c), stop: () => klaar(null, true) };
  }

  // ---------- een ander apparaat vraagt iets aan dit apparaat ----------
  // null = de code bestaat niet, of is ouder dan 5 minuten. zelf = de vraag komt van dit apparaat.
  async function lees(c) {
    if (!isCode(c, 8)) return null;
    const w = await wolk(), ik = await w.wie(), d = await w.db();
    let s; try { s = await d.doc('koppel/' + c).get({ source: 'server' }); } catch (e) { if (e.code === 'permission-denied') return null; throw e; }
    if (!s.exists || s.data().account) return null;
    const v = s.data();
    return { code: c, wie: v.wie, naam: String(v.naam).slice(0, 40), nummer: Number(v.nummer), zelf: v.wie === ik };
  }
  // Ja. Heeft dit apparaat nog geen account, dan maakt het er eerst een (maak). Geeft false als de vraag intussen te oud is.
  async function ja(v) {
    if (!account()) await maak();
    const d = await (await wolk()).db(), id = account().uid, b = d.batch();
    b.set(d.doc(`gebruikers/${id}/apparaten/${v.wie}`), ditApparaat({ naam: v.naam }));
    b.update(d.doc('koppel/' + v.code), { account: id });
    try { await b.commit(); return true; } catch (e) { if (e.code === 'permission-denied' || e.code === 'not-found') return false; throw e; }
  }
  const nee = async (v) => { await (await (await wolk()).db()).doc('koppel/' + v.code).delete(); };

  // ---------- de herstelcode ----------
  const prive = (d) => d.doc(`gebruikers/${account().uid}/prive/herstel`);
  async function code(nieuw) { // de code van dit account; is er nog geen (of nieuw = true), dan een nieuwe, en de oude werkt niet meer
    const d = await (await wolk()).db(), s = await prive(d).get(), oud = s.exists ? s.data().code : null;
    if (oud && !nieuw) return oud;
    const c = geheim(16), b = d.batch();
    if (oud) b.delete(d.doc('herstel/' + oud));
    b.set(d.doc('herstel/' + c), { v: 1, account: account().uid });
    b.set(prive(d), { code: c });
    await b.commit();
    return c;
  }
  async function herstel(c) { // inloggen met de code. false = die code is er niet
    if (!isCode(c, 16)) return false;
    const w = await wolk(), ik = await w.wie(), d = await w.db(), s = await d.doc('herstel/' + c).get({ source: 'server' });
    if (!s.exists) return false;
    const id = s.data().account;
    await d.doc(`gebruikers/${id}/apparaten/${ik}`).set(ditApparaat({ via: c }));
    if (!await window.Account.hoortBij(id)) throw new Error('niet bewaard');
    return true;
  }

  // ---------- de lijst van apparaten ----------
  async function lijst() {
    const g = account(), d = await (await wolk()).db(), uit = [];
    (await d.collection(`gebruikers/${g.uid}/apparaten`).get()).forEach((x) => uit.push({ id: x.id, naam: String(x.data().naam), sinds: Number(x.data().sinds) || 0, dit: x.id === g.ik }));
    return uit.sort((a, b) => b.dit - a.dit || b.sinds - a.sinds);
  }
  // Een apparaat van de lijst: het logt zelf uit bij de volgende keer gelijk maken. Het kende de herstelcode, dus die wordt ook nieuw.
  async function weg(id) {
    const d = await (await wolk()).db();
    await d.doc(`gebruikers/${account().uid}/apparaten/${id}`).delete();
    if ((await prive(d).get()).exists) await code(true);
  }

  return { maak, vraag, lees, ja, nee, code, herstel, lijst, weg, schoon, isCode, inGroepen, link, naam, MINUTEN };
})();
