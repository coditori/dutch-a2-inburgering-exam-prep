// Gedeeld door de pagina's van KNM: voortgang, slot, eigen Leitner-dozen voor de weetjes.
// De vraag met drie antwoorden komt uit ../lezen/lezen.js (Lezen.vraag): niet twee keer maken.
window.KNM = (() => {
  const STAPPEN = [['a', 'Woorden', 'words'], ['b', 'Weetjes', 'facts'], ['c', 'Situaties', 'situations'], ['d', 'Meer weetjes', 'more facts']];
  const P = Object.assign({ lessen: {}, toets: {}, trainers: {}, open: false }, App.lees('knm', {}));
  const bewaar = () => App.schrijf('knm', P);
  const gehaald = (id) => { const r = P.lessen[id]; return !!r && r.beste / r.totaal >= 0.8; };
  // beste/totaal: de beste keer. Het totaal kan veranderen (vragen erbij; stap d telt nu alleen de situaties):
  // dan blijft de beste keer de keer met het hoogste deel goed, met zijn eigen totaal. Zo komt er nooit "20 / 5" te staan.
  const sla = (id, goed, totaal) => {
    const oud = P.lessen[id] || { beste: 0, keer: 0 };
    const nieuw = !oud.totaal || goed / totaal >= oud.beste / oud.totaal;
    P.lessen[id] = { score: goed, beste: nieuw ? goed : oud.beste, totaal: nieuw ? totaal : oud.totaal, keer: (oud.keer || 0) + 1, datum: new Date().toISOString().slice(0, 10) };
    bewaar();
  };
  // alle stappen op volgorde: thema 1 a, b, c, thema 2 a, ...
  const rij = (themas) => themas.flatMap((t) => STAPPEN.map(([s]) => `${t.id}-${s}`));
  const isOpen = (themas, id) => { const r = rij(themas); const i = r.indexOf(id); return P.open || i <= 0 || gehaald(r[i - 1]); };
  const allesKlaar = (themas) => P.open || rij(themas).every(gehaald);

  // Leitner-dozen voor de weetjes (eigen opslag, zelfde regels als shared/srs.js).
  // Een kaart heet '<thema>:<id>': de vaste id van het weetje (knm/themes/*.json), in stap b en in stap d. Zo blijft de doos
  // bij het feit, ook als de weetjes van plaats veranderen of herschreven worden. Een id wordt nooit opnieuw gebruikt.
  //
  // Tot versie 1.38.0 heette een kaart naar de plaats van het weetje: '<thema>:3' = weetje 4 van stap b, '<thema>:m3' = weetje 4
  // van stap d. OUD_KAARTEN is de kaart van versie 1.38.0: per thema [ids van stap b, ids van stap d] op hun plaats van toen.
  // VERANDER DEZE LIJST NOOIT, ook niet als de lessen veranderen: een leerling die terugkomt met oude kaarten (of een account dat
  // oude kaarten terugbrengt) moet zijn doos bij hetzelfde feit vinden als in 1.38.0.
  const bevries = (o) => { Object.values(o).forEach((x) => { if (typeof x === 'object') bevries(x); }); return Object.freeze(o); };
  const OUD_KAARTEN = bevries({
    '1-gezondheid': [
      ['huisarts-eerst', 'alarmnummer-112', 'basisverzekering-verplicht', 'eigen-risico', 'verwijsbrief-specialist', 'apotheek-recept', 'huisartsenpost', 'consultatiebureau', 'kind-gratis-verzekerd', 'beroepsgeheim-huisarts'],
      ['tandarts-niet-in-basis', 'afspraak-afzeggen', 'huisarts-telefoon', 'weinig-medicijnen', 'huisarts-zelf-kiezen', 'polikliniek-meenemen', 'spoedeisende-hulp', 'soa-test-ggd', 'psycholoog-via-huisarts', 'kraamhulp', 'bevalling-ziekenhuis', 'mantelzorg', 'wmo-hulp-thuis', 'hoger-eigen-risico', 'zorgverzekering-wisselen']],
    '2-wonen': [
      ['woningcorporatie', 'huurtoeslag', 'energiecontract', 'storingsnummer', 'glas-container', 'verhuizing-melden', 'hypotheek', 'aansprakelijkheidsverzekering', 'huurcontract', 'statiegeld'],
      ['kleine-reparatie-huurder', 'afval-verkeerde-dag', 'chemisch-afval', 'afvalbelasting', 'energie-afgesloten', 'termijnbedrag', 'gaslek', 'woonhuisverzekering', 'hypotheekrente-belasting', 'huurcommissie', 'inschrijfgeld-corporatie', 'meterstanden-verhuizing', 'energiebedrijf-wisselen', 'publieke-omroep', 'beltegoed-of-contract']],
    '3-werk': [
      ['ww-aanvragen-uwv', 'ww-uitkering', 'bijstand-gemeente', 'aow', 'bruto-netto', 'kvk-inschrijven', 'idw-diploma', 'uitzendbureau', 'gelijk-loon', 'loon-bij-ziekte'],
      ['ww-binnen-een-week', 'ww-voorwaarde', 'veranderingen-melden', 'niet-melden-boete', 'werk-accepteren', 'wia-uitkering', 'arbowet', 'bruto-inhoudingen', 'hoog-loon-meer-belasting', 'arbeidscontract', 'cao', 're-integratie', 'evc-certificaat', 'uitkering-eigen-bedrijf', 'zzp-ziek']],
    '4-onderwijs': [
      ['leerplicht-vanaf-5', 'leerplicht-tot-16', 'acht-groepen', 'vmbo-havo-vwo', 'vwo-universiteit', 'kinderbijslag-svb', 'kinderopvangtoeslag-aanvragen', 'studiefinanciering-duo', 'basisschool-gratis', 'leerplichtambtenaar'],
      ['groep-8', 'vrije-dag-toestemming', 'eigen-school-beginnen', 'speciaal-onderwijs', 'kinderopvangtoeslag-wanneer', 'gastouder', 'voorschool', 'seksuele-voorlichting', 'schoolboeken-gratis', 'stichting-leergeld', 'studiefinanciering-wat', 'aanmelden-basisschool', 'kinderbijslag-leeftijd', 'ouderavond', 'hulp-opvoeding', 'ouderlijk-gezag']],
    '5-instanties': [
      ['paspoort-gemeente', 'digid', 'bsn', 'id-plicht-14', 'aangifte-diefstal', 'politie-geen-spoed', 'bezwaar-belastingdienst', 'juridisch-loket', 'toeslagen', 'autoverzekering-wa'],
      ['inschrijven-brp', 'veranderingen-melden', 'paspoort-geldig', 'paspoort-id-rijbewijs', 'geen-id-boete', 'meld-misdaad-anoniem', 'verblijfsvergunning', 'naturalisatie', 'belastingaangifte', 'btw', 'gemeentebelastingen', 'sociaal-raadslieden', 'discriminatie-melden', 'bankpas-gestolen', 'schulden-hulp', 'id-plicht-ov']],
    '6-omgangsvormen': [
      ['gefeliciteerd', 'gecondoleerd', 'koningsdag', 'sinterklaas', 'homohuwelijk', 'geweld-thuis', 'afspraak-afzeggen', 'beschuit-met-muisjes', 'vrijheid-van-geloof', 'eten-bij-iemand'],
      ['ambtenaar-geen-cadeau', 'wachten-op-uw-beurt', 'samenwonen', 'geregistreerd-partnerschap', 'eerwraak', 'slachtofferhulp', 'wapen-verboden', 'eigen-kleren-kiezen', 'vrouwen-blijven-werken', 'kerst', 'sinterklaas-geen-vrij', 'koningsdag-vrijmarkt', 'oudejaarsavond', 'carnaval', 'trouwen-gemeente']],
    '7-staatsinrichting': [
      ['koning', 'tweede-kamer-150', 'stemrecht-18', 'verkiezingen-tweede-kamer', 'wetten-maken', 'grondwet-artikel-1', 'rechter-straf', 'regering-den-haag', 'stemmen-gemeenteraad', 'minister-president'],
      ['drie-machten', 'kerk-en-staat', 'actief-passief-kiesrecht', 'coalitie-oppositie', 'kabinet', 'prinsjesdag', 'koning-geen-wetten', 'kamers-gekozen', 'premier-niet-gekozen', 'andere-verkiezingen', 'commissaris-van-de-koning', 'links-en-rechts', 'eigen-leven-kiezen', 'kind-trouwen-verboden', 'hoe-stemmen']],
    '8-geschiedenis': [
      ['hoofdstad-amsterdam', 'twaalf-provincies', 'buurlanden', 'tweede-wereldoorlog', 'bevrijdingsdag', 'watersnood-1953', 'willem-van-oranje', 'voc', 'koninkrijk-landen', 'wilhelmus'],
      ['holocaust', 'bevrijders-1945', 'indonesie-suriname', 'gastarbeiders', 'rembrandt', 'slavernij', 'oranje-vermoord', 'oorlog-spanje-geloof', 'navo-vn-eu', 'euro-2002', 'na-1960', 'caribisch-nederland', 'fries', 'waddeneilanden-veluwe', 'ov-betalen']]
  });
  const OUDE_PLAATS = /^m?[0-9]+$/;
  // de kaart die blijft als twee kaarten hetzelfde weetje zijn: de hoogste box, bij gelijke box de latere due
  const beste = (a, b) => ((a.box || 0) !== (b.box || 0) ? ((a.box || 0) > (b.box || 0) ? a : b) : ((a.due || 0) > (b.due || 0) ? a : b));
  // een oude kaart-id ('<thema>:3' of '<thema>:m3') -> de nieuwe ('<thema>:<id>'); null als hij geen plaats had in 1.38.0
  const nieuweId = (id) => {
    const i = id.indexOf(':'), t = id.slice(0, i), plek = id.slice(i + 1);
    if (i < 0 || !OUDE_PLAATS.test(plek) || !Object.prototype.hasOwnProperty.call(OUD_KAARTEN, t)) return null;
    const vast = OUD_KAARTEN[t][plek[0] === 'm' ? 1 : 0][+plek.replace('m', '')];
    return vast ? `${t}:${vast}` : null;
  };
  const DAGEN = [1, 2, 4, 8, 16];
  // De ids van alle weetjes van nu (een Set), zodra ruim() een volle index zag. Daarna gooit netjes() ook kaarten weg van weetjes
  // die er niet meer zijn.
  let bestaand = null;
  // oude ids naar de nieuwe, en weg met kaarten die niet (meer) bestaan. null = er verandert niets (dan ook niets schrijven).
  const netjes = (k) => {
    const weg = (id) => !!bestaand && !bestaand.has(id);
    if (!Object.keys(k).some((id) => nieuweId(id) || weg(id))) return null;
    const uit = {};
    for (const [id, c] of Object.entries(k)) {
      const nieuw = nieuweId(id) || id;
      if (weg(nieuw)) continue;
      uit[nieuw] = uit[nieuw] ? beste(uit[nieuw], c) : c;
    }
    return uit;
  };
  // Het account voegt de kaarten van twee apparaten samen (shared/account.js): daar kwamen opgeruimde kaarten steeds terug, en de
  // pagina laadde dan opnieuw en ruimde ze weer op, zonder einde (1.43.0). Daarom ruimt het samenvoegen hier ook op.
  if (window.App && App.opruimen) App.opruimen['knm-kaarten'] = (tekst) => {
    let k = null;
    try { k = JSON.parse(tekst); } catch (e) { return tekst; }
    const uit = k && typeof k === 'object' && !Array.isArray(k) ? netjes(k) : null;
    return uit ? JSON.stringify(uit) : tekst;
  };
  const Kaarten = {
    // alle kaarten. Een oude kaart-id gaat hier naar de nieuwe, bij elke keer lezen (geen vlag "al gedaan"): een account kan oude
    // ids terugbrengen terwijl de pagina open is. Geschreven wordt alleen als er iets verhuisde, dus twee keer verandert niets.
    alle() {
      const ruwe = App.lees('knm-kaarten', {});
      const k = ruwe && typeof ruwe === 'object' && !Array.isArray(ruwe) ? ruwe : {};
      const uit = netjes(k);
      if (!uit) return k;
      App.schrijf('knm-kaarten', uit);
      return uit;
    },
    // gooi de kaarten weg van weetjes die er niet meer zijn (en oude ids zonder plaats). themas = knm/themes/index.json.
    // Alleen als elk thema een lijst kaarten heeft: een index die niet laadde, of een oude zonder kaarten, gooit niets weg.
    ruim(themas) {
      if (!Array.isArray(themas) || !themas.length || !themas.every((t) => t && Array.isArray(t.kaarten) && t.kaarten.length)) return 0;
      bestaand = new Set(themas.flatMap((t) => t.kaarten.map((id) => `${t.id}:${id}`)));
      const ruwe = App.lees('knm-kaarten', {}), voor = ruwe && typeof ruwe === 'object' ? Object.keys(ruwe).length : 0;
      return Math.max(0, voor - Object.keys(this.alle()).length);
    },
    voegToe(id) { const k = this.alle(); if (!k[id]) { k[id] = { box: 0, due: SRS.vandaag() + 1 }; App.schrijf('knm-kaarten', k); } },
    antwoord(id, goed) {
      const k = this.alle(); const c = k[id] || { box: 0 };
      c.box = goed ? Math.min(c.box + 1, DAGEN.length - 1) : 0;
      c.due = SRS.vandaag() + (goed ? DAGEN[c.box] : 1);
      k[id] = c; App.schrijf('knm-kaarten', k);
    },
    aanDeBeurt() { const k = this.alle(), t = SRS.vandaag(); return Object.keys(k).filter((id) => k[id].due <= t); },
    bekend() { const k = this.alle(); return Object.keys(k).filter((id) => k[id].box >= SRS.BEKEND).length; },
    // wanneer de volgende weetjes terugkomen: { dag, n }, dag 0 = vandaag (aan de beurt), 1 = morgen ...; n = zoveel op die dag. Geen kaarten: null.
    volgende() {
      const k = this.alle(), t = SRS.vandaag();
      const over = Object.values(k).map((c) => Math.max(0, ((c && c.due) || 0) - t));
      if (!over.length) return null;
      const dag = Math.min(...over);
      return { dag, n: over.filter((d) => d === dag).length };
    },
  };
  const wanneer = (dag) => (dag <= 0 ? 'vandaag' : dag === 1 ? 'morgen' : `over ${dag} dagen`);
  // De knop naar Weetjes herhalen, er altijd als er weetjes zijn (ook op de eerste dag): "Weetjes herhalen: 4" als er vandaag 4 aan de
  // beurt zijn, anders wanneer de volgende komen ("Weetjes herhalen: morgen"). href = knm/herhaal.html vanaf deze pagina.
  const herhaalKnop = (href, klasse) => {
    const v = Kaarten.volgende();
    if (!v) return null;
    return App.el('a', { class: klasse || 'knop licht', href, en: v.dag ? 'review facts: none due today' : 'review facts' }, `Weetjes herhalen: ${v.dag ? wanneer(v.dag) : v.n}`);
  };

  // ---------- de weetjes bij de fouten van een oefenexamen ----------
  // Tot versie 1.62.0 wees de uitslag naar de tien weetjes van het zwakste thema: die leerden ongeveer 1 op de 14 fouten. Nu heeft elke
  // examenvraag een lijst "weet" (knm/toets/*.json): de weetjes uit de lessen waar het antwoord in staat ('<thema>:<id>', zoals een kaart).
  // Staat het antwoord in geen weetje, dan is de lijst leeg en maakt herhaal.html een kaart van de vraag zelf, met zijn uitleg: '#<nummer>'.
  // Zo hoort bij elke fout minstens een kaart. thema (mag weg) = alleen de fouten van dat thema van de toets.
  // Het thema met de meeste fouten komt eerst; een weetje dat bij twee fouten hoort, staat er een keer.
  function weetjesBij(toets, stand, thema) {
    const fout = toets.vragen.map((v, nr) => ({ v, nr })).filter((x) => (!thema || x.v.thema === thema) && ((stand || {}).antwoorden || {})[x.nr] !== 0);
    const n = {};
    for (const x of fout) n[x.v.thema] = (n[x.v.thema] || 0) + 1;
    fout.sort((a, b) => n[b.v.thema] - n[a.v.thema] || a.nr - b.nr);
    return [...new Set(fout.flatMap((x) => ((x.v.weet || []).length ? x.v.weet : [`#${x.nr}`])))];
  }

  return { STAPPEN, P, weetjesBij, bewaar, gehaald, sla, rij, isOpen, allesKlaar, Kaarten, OUD_KAARTEN, wanneer, herhaalKnop };
})();
