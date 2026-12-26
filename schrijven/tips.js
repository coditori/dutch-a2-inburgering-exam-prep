// De gele tips bij de tekst van een leerling: fouten die veel leerlingen op A2 maken (Schrijven.controleer, schrijven.js).
// Zonder computer-intelligentie: vaste regels met de woorden van de site (window.WOORDEN) en de lijsten hieronder.
// Een tip maakt niets rood en verandert de uitslag niet. Een regel geeft alleen een tip als de fout zeker is: liever een fout
// missen dan een goede zin een tip geven. Kent de regel een woord in de zin niet, dan zwijgt hij meestal.
// Elke tip laat de goede vorm zien, zo veel mogelijk met de eigen woorden van de leerling.
// Test: node tools/test_schrijven_controle.js (alarm bij goede zinnen telt het zwaarst) en node tools/meetlat_schrijven.js -v
window.SchrijfTips = (() => {
  const set = (s) => new Set(s.trim().split(/\s+/));
  const paren = (s) => new Map(s.trim().split(/\s+/).map((x) => x.split('/')));

  // ---------- woorden ----------
  // zelfstandige naamwoorden die je kunt tellen: enkelvoud/meervoud. Staat er één zonder een, de, mijn ..., dan mist er iets.
  const TELBAAR_DE = paren(`afspraak/afspraken kassa/kassa's gang/gangen zolder/zolders kelder/kelders kantine/kantines sleutel/sleutels dokter/dokters huisarts/huisartsen tandarts/tandartsen docent/docenten juf/juffen
    winkel/winkels supermarkt/supermarkten markt/markten bank/banken bibliotheek/bibliotheken apotheek/apotheken gemeente/gemeenten fabriek/fabrieken
    vraag/vragen brief/brieven kaart/kaarten foto/foto's baan/banen klacht/klachten reden/redenen opleiding/opleidingen
    auto/auto's fiets/fietsen bus/bussen trein/treinen tram/trams metro/metro's taxi/taxi's vrachtwagen/vrachtwagens
    jas/jassen broek/broeken jurk/jurken trui/truien schoen/schoenen tas/tassen telefoon/telefoons computer/computers laptop/laptops
    tafel/tafels stoel/stoelen kast/kasten lamp/lampen koelkast/koelkasten wasmachine/wasmachines sofa/sofa's
    kamer/kamers slaapkamer/slaapkamers woonkamer/woonkamers keuken/keukens badkamer/badkamers tuin/tuinen deur/deuren woning/woningen flat/flats
    straat/straten stad/steden boom/bomen bloem/bloemen plant/planten hond/honden kat/katten vogel/vogels
    vriend/vrienden vriendin/vriendinnen collega/collega's zoon/zonen dochter/dochters broer/broers zus/zussen buurman/buurmannen buurvrouw/buurvrouwen
    man/mannen vrouw/vrouwen jongen/jongens baby/baby's baas/bazen klant/klanten leerling/leerlingen cursist/cursisten student/studenten
    dag/dagen week/weken maand/maanden minuut/minuten avond/avonden ochtend/ochtenden middag/middagen nacht/nachten verjaardag/verjaardagen
    cursus/cursussen toets/toetsen oefening/oefeningen film/films krant/kranten appel/appels taart/taarten fles/flessen banaan/bananen
    aardappel/aardappelen persoon/personen oom/ooms tante/tantes container/containers formulierenmap/formulierenmappen pen/pennen
    halte/haltes brievenbus/brievenbussen schoonmaker/schoonmakers verkoper/verkopers chauffeur/chauffeurs kok/koks bakker/bakkers kapper/kappers
    mens/mensen douche/douches buurt/buurten speeltuin/speeltuinen bioscoop/bioscopen sporthal/sporthallen receptie/recepties wedstrijd/wedstrijden vergadering/vergaderingen mat/matten straatlamp/straatlampen kraan/kranen lift/liften verwarming/verwarmingen klas/klassen les/lessen machine/machines leraar/leraren lerares/leraressen muur/muren vloer/vloeren trap/trappen balie/balies garage/garages hoek/hoeken fout/fouten`);
  const TELBAAR_HET = paren(`kind/kinderen toilet/toiletten bureau/bureaus aanrecht/aanrechten huis/huizen boek/boeken formulier/formulieren probleem/problemen gesprek/gesprekken contract/contracten
    cadeau/cadeaus cadeautje/cadeautjes kaartje/kaartjes pakje/pakjes pakket/pakketten recept/recepten medicijn/medicijnen ziekenhuis/ziekenhuizen
    restaurant/restaurants station/stations park/parken zwembad/zwembaden museum/musea kantoor/kantoren bedrijf/bedrijven raam/ramen hotel/hotels bed/bedden magazijn/magazijnen balkon/balkons
    meisje/meisjes dier/dieren ei/eieren land/landen dorp/dorpen woord/woorden feest/feesten bericht/berichten antwoord/antwoorden
    weekend/weekenden broodje/broodjes kopje/kopjes glas/glazen bord/borden nummer/nummers adres/adressen overhemd/overhemden diploma/diploma's`);
  // na deze woorden kan het enkelvoud: twee uur, drie jaar, tien man
  const MAAT = set('man uur jaar keer euro kilo kwartier maal liter meter procent cent gram');
  // zonder lidwoord ook goed: "Ik heb feest", "op bed", "aan tafel", "in contact", of het woord is ook iets anders
  const LOS_GOED = set('feest bed tafel straat land dag week maand minuut avond ochtend middag nacht verjaardag antwoord bericht woord kaart man vrouw buurt douche les klas fout school hoek trap receptie vergadering bank nummer reden student leerling recept toets medicijn ei glas dorp adres bord weekend cursus');
  // na een voorzetsel: "naar dokter", "met auto". Niet als er een naam achter staat ("bij dokter Smit").
  const PLEK = 'dokter huisarts tandarts winkel supermarkt markt bibliotheek apotheek gemeente ziekenhuis station park zwembad restaurant museum bioscoop speeltuin sporthal sportschool fabriek magazijn';
  const WIE = 'buurman buurvrouw docent juf collega baas vriend vriendin kind baby zoon dochter broer zus';
  const NA_VOORZETSEL = {
    naar: set(`${PLEK} ${WIE} stad strand bos toilet cursus kapper bakker feest gesprek halte bank universiteit centrum crèche`), bij: set(`${PLEK} ${WIE} kassa balie receptie ingang kapper bakker halte bank`),
    in: set('krant trein bus auto metro tram klas les kast tas bos vakantie straat wijk winkel supermarkt keuken woonkamer slaapkamer badkamer kamer park tuin bibliotheek fabriek ziekenhuis restaurant stad zwembad magazijn centrum schuur garage hal lift kelder wachtkamer buurt weekend ochtend avond middag nacht zomer winter lente herfst'),
    met: set(`auto bus trein fiets tram metro taxi dokter huisarts tandarts man vrouw hond ${WIE}`), op: set('markt station strand fiets werk stoel balkon verjaardag computer laptop telefoon kast basisschool sportschool feest dak vloer muur koelkast'), na: set('les cursus examen vakantie weekend feest pauze gesprek'), tijdens: set('les cursus examen vakantie weekend feest pauze gesprek'),
    van: set(`dokter huisarts tandarts gemeente winkel ${WIE}`), voor: set(`les examen dokter huisarts gemeente ${WIE}`), aan: set(`universiteit kassa balie telefoon dokter huisarts ${WIE}`), uit: set('winkel supermarkt keuken kast tas stad'), onder: set('mat tafel stoel kast bank deur'), achter: set('deur kast huis tafel'), naast: set('deur bank supermarkt winkel station ziekenhuis kast'),
  };
  // na in, op en naar: bijna elk telbaar woord heeft een lidwoord. Deze niet altijd: in huis, op school, naar bed
  const RUIM = { in: set('huis bed bad gesprek week school dag maand jaar uur antwoord persoon contact formulier man vrouw kind mens baan klant'),
    naar: set('huis bed school kantoor dag week maand uur werk mens man baan klant antwoord vraag foto kamer') };
  // het lidwoord van woorden die niet in de woordenlijst staan
  const EXTRA_DE = set('sportschool bioscoop kapper bakker kok metro taxi laptop broek jurk oom tante bloem boom plant vogel sporthal buurt wedstrijd slaapkamer brievenbus week lamp stad straat zomer winter lente herfst flat fiets sofa jongen');
  // nog meer gewone woorden met hun lidwoord, die niet in de woordenlijst van de site staan
  const NOG_DE = set(`wc kop omgeving kindertijd jeugd hoofdstad buurjongen buurtwinkel voetballer actrice acteur piloot loterij villa zee kust bewoner natuur vakantieganger rekening aarde stress methode planeet omzet toespraak manier wereld maatschappij liefde natuur vrijheid gezondheid mogelijkheid tand neus arm voet mond vinger knie lepel vork pan bril paraplu sjaal boter suiker koek saus peer sinaasappel tomaat ui wortel koe muis rivier brug kerk hoek vloer muur gang trap zolder lucht wolk maan
    wereld taal cultuur muziek gitaar piano bal envelop postzegel agenda ziekte hoest operatie pil ambulance uitgang ingang lift kraan verwarming klas les wijk buurt school huur post pauze fout oven ladder tegel boon
    presentatie stage begeleider bezorger postbode loodgieter elektricien timmerman agent paprika komkommer sla courgette aubergine knoflook peper citroen aardbei druif meloen pasta pizza worst ham chocola cola limonade wijn melk kaas
    waterkoker magnetron vaatwasser stofzuiger radio afstandsbediening oplader printer tablet app link deken handdoek spiegel klok wekker bel schuur oprit stoep heg schutting sok handschoen muts laars ketting ring armband portemonnee rugzak koffer
    snelweg kruising rotonde parkeerplaats garage benzine motor scooter brommer helm vlucht reis camping tent kust natuur berg heuvel boot haven storm schouder elleboog enkel teen huid tong neef nicht schoonmoeder schoonvader schoonzus
    kleinzoon kleindochter tweeling echtgenoot partner kennis gast hulp steun kans keuze zorg angst liefde vrede droom grap ruzie stilte rust smaak geur vorm maat lengte hoogte plek plaats muzikant leider trainer speler kapster slager groenteboer
    bezoeker reiziger toerist inwoner gids directeur secretaresse manager portier bewaker boer visser schrijver zanger kunstenaar advocaat rechter vertaler tolk oppas gastouder leidster verpleger verzorger dierenarts fysiotherapeut
    buurtgenoot huisgenoot klasgenoot huisbaas verhuurder huurder eigenaar aannemer schade lekkage schimmel geiser ketel stroom rook brand sirene rommel troep vuilnis vuilniszak emmer bezem dweil spons zeep shampoo tandenborstel tandpasta kam
    schaar naald draad verf kwast hamer spijker schroef boor zaag schop hark boomgaard moestuin plantenbak bank sofa stoelleuning kachel gordijnrail lade plank la kapstok mand doos krat zak verpakking bestelling levering bezorging folder reclame
    korting aanbieding uitverkoop kassabon pinpas bankpas rekening spaarrekening lening uitkering toeslag belasting boete verzekering vergunning inschrijving aanmelding toestemming handtekening kopie uitleg oplossing beslissing mening indruk ervaring
    sollicitatie vacature functie ploeg afdeling organisatie vereniging club bijeenkomst voorstelling tentoonstelling wandeling fietstocht zwemles taalles rijles proefles gymles muziekles bruiloft trouwerij begrafenis verhuizing verbouwing`);
  const NOG_HET = set(`klimaat voedsel dialect landschap uitzicht platteland karakter talent deel centrum apparaat verslag doel verdrag artikel onderhoud resultaat gevolg verhaal balkon bos cafe dak dekbed ei fornuis gas geluid gevoel gezicht gras hek hotel ijs journaal konijn kussen laken lichaam lied mes ministerie oog oor plein plezier potlood schilderij schrift snoep speelgoed spel stuur tapijt theater
    toilet touw uniform varken verhaal verlof vuur vliegtuig vliegveld voorjaar najaar zand zout been hart dorp meisje jongetje huisje boekje briefje broodje koekje biertje kopje appartement bad begin bezoek gebied land leven licht slot vak geld
    toetsenbord stoplicht zebrapad onweer eiland kleinkind gewicht moment seizoen rooster bureau concert festival toernooi spelletje liedje filmpje berichtje stukje gerecht recept hoofdgerecht nagerecht toetje drankje flesje pakje doosje zakje
    fietspad voetpad wandelpad schoolplein lokaal klaslokaal instituut buurthuis stadhuis gemeentehuis postkantoor politiebureau winkelcentrum pretpark dierenpark museum monument gebouw kasteel strandhuis vakantiehuis huisje terrein veld bos
    gezin familielid beroep salaris loon werk contract diploma certificaat rapport cijfer examen huiswerk woordenboek schoolboek leesboek tijdschrift raam huisje abonnement formulier document paspoort rijbewijs identiteitsbewijs bewijs adres telefoonnummer
    nummer wachtwoord account netwerk internet scherm ongeluk gevaar lawaai probleem voorstel advies antwoord afval papier plastic glas hout metaal vlees fruit brood ontbijt avondeten middageten water bier sap kind paard schaap dier huisdier`);
  // alleen meervoud
  const ALLEEN_MV = set('delen kinderen ouders grootouders buren mensen boodschappen schoenen kleren kosten openingstijden gegevens spullen excuses werkzaamheden verkiezingen noedels');
  const KLEUR = set('rood blauw groen geel zwart wit bruin grijs roze');
  // bijvoeglijke naamwoorden: zonder e / met e
  const BIJV = paren(`groot/grote klein/kleine mooi/mooie nieuw/nieuwe oud/oude goed/goede leuk/leuke lekker/lekkere duur/dure goedkoop/goedkope warm/warme koud/koude
    druk/drukke rustig/rustige lang/lange kort/korte jong/jonge gezellig/gezellige lief/lieve aardig/aardige vriendelijk/vriendelijke moeilijk/moeilijke makkelijk/makkelijke
    belangrijk/belangrijke slecht/slechte schoon/schone vies/vieze snel/snelle zwaar/zware licht/lichte rood/rode wit/witte zwart/zwarte blauw/blauwe groen/groene geel/gele
    bruin/bruine zoet/zoete vers/verse gezond/gezonde ziek/zieke kapot/kapotte interessant/interessante hoog/hoge laag/lage breed/brede fijn/fijne vrij/vrije volgend/volgende
    vorig/vorige ander/andere klassiek/klassieke modern/moderne favoriet/favoriete bijzonder/bijzondere donker/donkere grijs/grijze simpel/simpele modern/moderne middelbaar/middelbare mobiel/mobiele exotisch/exotische fantastisch/fantastische traditioneel/traditionele prachtig/prachtige speciaal/speciale normaal/normale bekend/bekende beroemd/beroemde rijk/rijke arm/arme sterk/sterke heerlijk/heerlijke spannend/spannende
    historisch/historische internationaal/internationale elektronisch/elektronische sociaal/sociale verschillend/verschillende leeg/lege vol/volle nat/natte droog/droge dik/dikke dun/dunne diep/diepe zacht/zachte hard/harde slim/slimme lelijk/lelijke populair/populaire perfect/perfecte
    streng/strenge eerlijk/eerlijke raar/rare`);
  const MET_E = new Map([...BIJV].map(([a, b]) => [b, a]));
  // na een onderwerp met ben / is: "Ik ben ziek."
  const TOESTAND = set(`ziek blij moe boos bang klaar jarig zwanger verkouden getrouwd gescheiden werkloos gezond verdrietig zenuwachtig thuis kapot dicht open vrij weg tevreden
    trots gelukkig druk laat aardig lief groot klein mooi oud nieuw jong duur goedkoop warm koud leuk lekker lang kort gezellig rustig vriendelijk belangrijk moeilijk makkelijk schoon vies vol leeg nodig gestolen allergisch`);
  const BEROEP = set('student kok dokter docent schoonmaker verkoper chauffeur kapper bakker verpleegkundige monteur kassamedewerker huisvrouw buschauffeur schilder leraar lerares ingenieur');
  const BIJWOORD = set(`heel erg niet nu vandaag morgen gisteren ook zo te nog altijd vaak soms al weer echt helaas meestal nooit eergisteren vanavond vanmiddag vanochtend straks graag misschien overmorgen
    maandag dinsdag woensdag donderdag vrijdag zaterdag zondag samen alleen thuis daar hier wel beetje best veel weinig bijna gewoon gelukkig eerst daarna dan toen toch elke elk ieder iedere binnen buiten`);
  const TIJD = set(`nu vandaag morgen gisteren eergisteren overmorgen altijd vaak soms meestal nooit straks vanavond vanmiddag vanochtend maandag dinsdag woensdag donderdag vrijdag zaterdag zondag
    januari februari maart april mei juni juli augustus september oktober november december elke elk iedere volgende vorige om op`);
  const WEEKDAG = set('maandag dinsdag woensdag donderdag vrijdag zaterdag zondag');
  const MAAND = set('januari februari maart april mei juni juli augustus september oktober november december');
  const VOORZETSEL = set('in op naar van met voor na bij uit om tot over tussen naast zonder onder aan door tijdens vanaf sinds achter tegen boven');
  const BEPALER = set('een geen de het mijn jouw uw zijn haar ons onze hun deze dit die dat elke elk iedere ieder welke welk veel weinig alle');
  const BEZIT = set('mijn jouw uw zijn haar ons onze hun');
  const GETAL = set('twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien twintig dertig veertig vijftig zestig zeventig tachtig negentig honderd');
  const DEEL = set('aan af mee op terug uit in om weg over door toe vast voor na thuis schoon klaar open dicht langs binnen samen');
  const KENT = set(`ja nee we ze je hen die wiens waarmee waarom hoe er ergens nergens iets niets iemand niemand alles wat beide beiden allemaal elkaar mezelf jezelf mij me jou ons hun hem haar
    eergisteren overmorgen vanavond vanmiddag vanochtend vannacht bang boos trots verdrietig zenuwachtig tevreden leeg vies jarig getrouwd gescheiden allergisch gestolen school kerk huis zeker snel lang sinds vlakbij dichtbij
    honger dorst haast zin geduld hoofdpijn buikpijn keelpijn piano gitaar voetbal tennis nederland nederlands engels turks arabisch perzisch pools spaans`);
  // een groep woorden waar een nieuw zinsdeel begint
  const GRENS = set('want maar omdat dus als dat en of zodat toen terwijl waar die wat wie hoe wanneer waarom doordat voordat nadat zodra hoewel waarop waarin waarmee waarvan waarvoor waarbij');
  // de persoonsvorm achteraan
  const OOK_VD = set('geboren getrouwd gescheiden gestolen gesloten gewend verloren bezet beschadigd verplicht verboden verdwaald overleden geopend afgelopen kwijt');
  const BIJZIN = set('omdat als dat zodat doordat voordat nadat terwijl zodra hoewel');

  const kaal = (w) => w.toLowerCase().replace(/’/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // één: een

  // ---------- werkwoorden ----------
  const ONREGELMATIG = { zijn: 'ben is', hebben: 'heb heeft', kunnen: 'kan kan', mogen: 'mag mag', willen: 'wil wil', zullen: 'zal zal', gaan: 'ga gaat', staan: 'sta staat', slaan: 'sla slaat', doen: 'doe doet', zien: 'zie ziet', komen: 'kom komt', houden: 'hou houdt', rijden: 'rijd rijdt', kopiëren: 'kopieer kopieert', douchen: 'douche doucht', appen: 'app appt', voorkomen: 'voorkom voorkomt', waarschuwen: 'waarschuw waarschuwt' };
  const EXTRA_WW = `repareren ruilen solliciteren plannen bezorgen accepteren bespreken trakteren sporten douchen poetsen stofzuigen feliciteren mailen appen vegen knippen naaien bakken schoon-maken strijken tuinieren
    chatten knutselen melden aan-melden af-melden lekken declareren op-zeggen in-leveren over-stappen om-ruilen over-maken door-geven blokkeren in-spreken vermoorden in-checken uit-checken in-schrijven onder-duiken
    klussen timmeren plakken spoelen af-drogen roeren schillen kamperen schaatsen trainen joggen surfen zwaaien kussen over-geven hoesten niezen bloeden ondertekenen uit-printen pinnen af-rekenen uit-rusten op-warmen na-kijken
    terug-bellen terug-brengen terug-sturen terug-geven weg-gooien in-pakken uit-pakken dicht-doen uit-doen aan-zetten uit-zetten langs-komen mee-helpen samen-wonen voor-lezen af-zeggen uit-stellen verdwalen botsen breien fotograferen plukken planten
    graven zaaien voelen verzuimen ontslaan bestraffen begeleiden vertrekken behangen lijmen meten wegen rekenen raden gokken winnen verliezen sluiten vernieuwen verbeteren verminderen verslapen
    communiceren acteren investeren reserveren bereizen klimmen genieten vertonen kloppen informeren noteren betreuren verlangen genezen vergaderen spelen kletsen dweilen af-wassen boeken sparen lusten bezuinigen wensen schelden schrobben ontspannen verven tekenen
    klaar-zetten op-schrijven uit-laten neer-zetten weg-brengen mee-brengen op-hangen open-doen aan-doen klaar-maken op-bellen neer-leggen terug-leggen weg-zetten af-maken open-maken uit-trekken`;
  const LOS_EXTRA = { invullen: 'in' }; // staat in de woordenlijst zonder los deel
  const STERK_VD = { bespreken: 'besproken', bakken: 'gebakken', strijken: 'gestreken', geven: 'gegeven', brengen: 'gebracht', schrijven: 'geschreven', spreken: 'gesproken', duiken: 'gedoken', genezen: 'genezen', kijken: 'gekeken', doen: 'gedaan', komen: 'gekomen', lezen: 'gelezen', verliezen: 'verloren', winnen: 'gewonnen', sluiten: 'gesloten', wegen: 'gewogen', raden: 'geraden', graven: 'gegraven', schelden: 'gescholden', nemen: 'genomen', ontslaan: 'ontslagen', vertrekken: 'vertrokken', meten: 'gemeten', helpen: 'geholpen', behangen: 'behangen', verslapen: 'verslapen', ontspannen: 'ontspannen', wassen: 'gewassen', douchen: 'gedoucht', informeren: 'geïnformeerd' };
  const verledenSlot = (inf) => (/(?:[kfspt]|ch)en$/.test(inf) ? 'te' : 'de'); // werkte, leefde
  const MODAAL = set('kan kun kunt kunnen wil wilt willen mag mogen moet moeten zal zult zullen kon konden wilde wilden mocht mochten moest moesten zou zouden');
  const klinker = /[aeiou]/;
  // de ik-vorm van een regelmatig werkwoord (dezelfde regel als stam() in tools/woordenlib.py)
  function stam(inf, bestaat) {
    if (/aan$/.test(inf)) return inf.slice(0, -2); // verstaan: versta
    if (/(?:doen|zien)$/.test(inf)) return inf.slice(0, -1); // voldoen: voldoe
    let s = inf.slice(0, -2);
    const n = s.length, eind = s[n - 1], voor = s[n - 2];
    if (n > 2 && eind === voor && !klinker.test(eind)) s = s.slice(0, -1);
    else if (n >= 2 && !klinker.test(eind) && /[aeou]/.test(voor) && (n < 3 || !klinker.test(s[n - 3]))) {
      const lang = s.slice(0, -2) + voor + voor + eind;
      const zwak = voor === 'e' && /[rlnm]/.test(eind) && klinker.test(s.slice(0, -2)); // luisteren: luister, maar proberen: probeer
      if (!zwak || bestaat(lang + 'de') || bestaat(lang + 'te') || /(?:iter|eger|arer|oler|icer|kamper|noter|grafer|former|trakter|repar|solliciter|declarer|blokker|accepter)$/.test(s)) s = lang;
    }
    return s.replace(/v$/, 'f').replace(/z$/, 's');
  }

  let bewaard = null;
  function info() {
    if (bewaard) return bewaard;
    const W = window.WOORDEN;
    const uit = { lidwoord: new Map(), ww: new Set(), anders: new Set(), vd: new Set(), enkel: new Map(), meer: new Map(), vorm: new Map(), ik: new Map(), hij: new Map(), vt: new Map(), deel: new Map(), W };
    bewaard = uit;
    uit.fout = new Map(); // gezegt -> gezegd, slaapte -> sliep, parks -> parken
    if (!W || !W.lijst || !W.vormen) return uit;
    const isWw = (r) => /^werkwoord/.test(r[3]);
    const delen = (r) => r[1].split(/\s*[/,]\s*/).map((d) => d.trim());
    W.lijst.forEach((r) => {
      if (isWw(r)) return;
      for (const d of delen(r)) {
        const m = d.match(/^(de|het) ([a-zà-ÿ'-]+)$/);
        if (m) uit.lidwoord.set(m[2], m[1]);
      }
    });
    // ww: een vorm van een werkwoord. anders: de vorm is in een regel van de lijst geen zelfstandig naamwoord en geen werkwoord
    // ("dag / doei", "weer", "pas"), of het losse deel van een werkwoord ("Ik gooi het weg.")
    for (const [vorm, rijen] of Object.entries(W.vormen)) {
      for (const x of rijen) {
        const [nr, soort] = Array.isArray(x) ? x : [x, ''];
        if (soort === 'd') continue; // een deel van een samengesteld woord
        const r = W.lijst[nr];
        if (soort === 'q') uit.anders.add(vorm);
        else if (isWw(r)) uit.ww.add(vorm);
        else if (!delen(r).some((d) => /^(?:de|het) /.test(d) && d.split(' ').pop() === vorm)) uit.anders.add(vorm);
      }
    }
    for (const [vorm, v] of Object.entries(W.vorm || {})) if (v.some((x) => x[1] === 'vd')) uit.vd.add(vorm);
    // vorm: woord -> [{ p, inf, los, kern }], p = ik, hij, jij, mv (ook het hele werkwoord), vt, vtm, vd. ik en hij: heel werkwoord -> vorm
    const zet = (w, p, inf, los, kern) => { if (!uit.vorm.has(w)) uit.vorm.set(w, []); if (!uit.vorm.get(w).some((x) => x.p === p && x.inf === inf && !!x.los === !!los)) uit.vorm.get(w).push({ p, inf, los, kern }); };
    const bestaat = (w) => w in W.vormen;
    const vervoeg = (inf, los) => {
      const kern = inf.slice(los.length);
      const [ik, hij] = ONREGELMATIG[kern] ? ONREGELMATIG[kern].split(' ') : ((s) => [s, /t$/.test(s) ? s : s + 't'])(stam(kern, bestaat));
      for (const [w, p] of [[ik, 'ik'], [hij, 'hij'], [kern, 'mv']]) { zet(w, p, kern); if (los) zet(los + w, p, inf, los, w); }
      uit.ik.set(kern, ik); uit.hij.set(kern, hij);
    };
    for (const [w, p, inf] of [['bent', 'jij', 'zijn'], ['hebt', 'jij', 'hebben'], ['kunt', 'jij', 'kunnen'], ['wilt', 'jij', 'willen'], ['zult', 'jij', 'zullen'], ['houd', 'ik', 'houden'], ['rij', 'ik', 'rijden']]) zet(w, p, inf);
    W.lijst.forEach((r, nr) => {
      if (!isWw(r) || / /.test(r[1])) return;
      const inf = r[1], los = ((W.los || {})[nr] || []).find((d) => inf.startsWith(d) && inf.length > d.length + 2) || LOS_EXTRA[inf] || '';
      vervoeg(inf, los);
      const vd = new Set(String(r[5] || '').split(/[\s/]+/).filter((x) => x && x !== 'heeft' && x !== 'is'));
      vd.forEach((v) => { zet(v, 'vd', inf); uit.vd.add(v); if (!uit.deel.has(inf)) uit.deel.set(inf, v); });
      if (!los) {
        const kern = inf, ik = uit.ik.get(kern);
        const vt = (W.verl || {})[nr] ? W.verl[nr].split(' ') : [ik + verledenSlot(kern), ik + verledenSlot(kern) + 'n'];
        zet(vt[0], 'vt', kern); zet(vt[1], 'vtm', kern);
        if (!uit.vt.has(kern)) uit.vt.set(kern, vt);
      }
    });
    EXTRA_WW.trim().split(/\s+/).forEach((x) => {
      const los = x.includes('-') ? x.split('-')[0] : '', inf = x.replace('-', ''), kern = inf.slice(los.length);
      vervoeg(inf, los);
      const ik = uit.ik.get(kern), slot = /(?:[kfspt]|ch)$/.test(ik) && !/[vz]en$/.test(kern) ? 't' : 'd';
      const vd = STERK_VD[kern] || (/^(?:be|ge|her|ont|ver|onder)/.test(kern) && !/^(?:bellen|verven)$/.test(kern) ? '' : 'ge') + (ik.endsWith(slot) ? ik : ik + slot);
      zet(los + vd, 'vd', inf); uit.vd.add(los + vd);
      if (!uit.deel.has(inf)) uit.deel.set(inf, los + vd);
    });
    // enkel: enkelvoud -> meervoud, meer: meervoud -> enkelvoud
    for (const [t, lw] of [[TELBAAR_DE, 'de'], [TELBAAR_HET, 'het']]) for (const [e, m] of t) { uit.enkel.set(e, m); uit.meer.set(m, e); if (!uit.lidwoord.has(e)) uit.lidwoord.set(e, lw); }
    for (const [lijst, lw] of [[NOG_DE, 'de'], [NOG_HET, 'het']]) lijst.forEach((w) => { if (!uit.lidwoord.has(w)) uit.lidwoord.set(w, lw); });
    // meervoud volgens de regel (kast: kasten, brief: brieven, maan: manen), alleen om het woord te herkennen
    const meervoud = (w) => {
      if (/(?:[^aeiou]e|ie|ee|é|el|er|em|en|erd|aar|je|eur|ier)$/.test(w) && !/^(?:peer|beer|heer|meer|been|teen|steen|ei|deur|geur|kleur|dier|bier|weer)$/.test(w)) return w + 's';
      if (/[^aeiou][aiouy]$/.test(w)) return w + "'s";
      if (/heid$/.test(w)) return w.slice(0, -3) + 'eden';
      let m = w.replace(/([aeou])\1([^aeiou])$/, '$1$2');
      if (m === w && /[^aeiou][aeiou][bdfgklmnprst]$/.test(w) && !/(?:ing|ig|elijk)$/.test(w)) m += w.slice(-1);
      return (m === w || m.length < w.length ? m.replace(/f$/, 'v').replace(/([aeou]|ij|ui|eu|ie|oe|ou)s$/, '$1z') : m) + 'en';
    };
    const enkelvoud = [...uit.lidwoord.keys()];
    EXTRA_DE.forEach((w) => { if (!uit.lidwoord.has(w)) uit.lidwoord.set(w, 'de'); });
    ALLEEN_MV.forEach((w) => uit.meer.set(w, ''));
    for (const [vorm, v] of Object.entries(W.vorm || {})) if (v.some((x) => x[1] === 'mv') && !uit.meer.has(vorm) && !uit.lidwoord.has(vorm)) uit.meer.set(vorm, '');
    for (const w of enkelvoud) { const m = meervoud(w); if (!uit.enkel.has(w) && !uit.meer.has(m) && !uit.lidwoord.has(m) && !uit.vorm.has(m) && !uit.ww.has(m) && !uit.anders.has(m) && !/^(?:houten|metalen|papiers)$/.test(m)) uit.meer.set(m, w); }
    const bekend = (w) => w in W.vormen || uit.vorm.has(w) || uit.meer.has(w) || uit.lidwoord.has(w) || KENT.has(w) || ECHT.has(w);
    const mis = (fout, goed) => { if (fout !== goed && !bekend(fout) && !uit.fout.has(fout)) uit.fout.set(fout, goed); };
    W.lijst.forEach((r, nr) => {
      if (!isWw(r) || / /.test(r[1])) return;
      const inf = r[1], los = ((W.los || {})[nr] || []).find((d) => inf.startsWith(d) && inf.length > d.length + 2) || LOS_EXTRA[inf] || '';
      const kern = inf.slice(los.length), ik = uit.ik.get(kern), vd = String(r[5] || '').split(/[\s/]+/).filter((x) => x && x !== 'heeft' && x !== 'is')[0];
      if (!ik || !vd) return;
      const ge = vd.startsWith(los + 'ge') && !kern.startsWith('ge') ? 'ge' : '';
      for (const e of [ik + 't', ik + 'd', kern]) if ((ge || e !== kern) && !/[dt][dt]$/.test(e)) mis(los + ge + e, vd);
      if (!/[dt]$/.test(ik) && !los) mis(ik + 'd', uit.hij.get(kern)); // organiseerd: organiseert
      if (!los && /f$/.test(ik)) mis(ik.replace(/f$/, 'v'), ik); // schrijv
      if (/d$/.test(vd)) mis(vd + 't', vd); // gezorgdt
      const vt = !los && (W.verl || {})[nr] && W.verl[nr].split(' ')[0];
      if (vt && /d$/.test(vt)) mis(vt + 't', vt); // stondt
      if (vt && !/[td]e$/.test(vt)) for (const e of ['te', 'de']) mis(ik + e, vt);
    });
    for (const e of ['bedrijf', 'brief', 'verblijf', 'vijf', 'zelf', 'half', 'beroep']) if (/f$/.test(e)) mis(e.replace(/f$/, 'v'), e);
    for (const [e, m] of [...TELBAAR_DE, ...TELBAAR_HET]) for (const x of [/s$/.test(e) ? e : e + 's', e + 'en', /(?:ent|ist|ant)$/.test(e) ? e : e + 'e', e + "'s", m + 's']) mis(x, m); // niet docente
    return uit;
  }

  // ---------- spelling ----------
  // Woorden zoals een leerling ze op gehoor schrijft: nar (naar), zik (ziek), bolitie (politie), kome (komen), klien (klein).
  // Van elk gewoon woord maakt fouteVormen() de bekende fouten. Is zo'n vorm zelf een Nederlands woord, dan telt hij niet:
  // de woorden van de site vallen vanzelf af, de andere staan in ECHT.
  function fouteVormen(w) {
    const uit = new Set();
    const zet = (x) => { if (x !== w && x.length > 1) uit.add(x); };
    const wissel = (re, naar) => { for (const m of w.matchAll(re)) zet(w.slice(0, m.index) + naar + w.slice(m.index + m[0].length)); };
    wissel(/aa/g, 'a'); wissel(/ee/g, 'e'); wissel(/oo/g, 'o'); wissel(/uu/g, 'u'); wissel(/ie/g, 'i'); wissel(/oe/g, 'u');
    wissel(/ui/g, 'eu'); wissel(/ui/g, 'ou'); wissel(/ui/g, 'oe'); wissel(/ui/g, 'u'); wissel(/eu/g, 'u'); wissel(/eu/g, 'ui'); wissel(/eu/g, 'o');
    wissel(/ij/g, 'ei'); wissel(/ij/g, 'y'); wissel(/ij/g, 'i'); wissel(/ij/g, 'ai'); wissel(/ei/g, 'ij'); wissel(/ei/g, 'ie'); wissel(/ie/g, 'ei'); wissel(/ie(?=.)/g, 'ee'); wissel(/ou/g, 'au'); wissel(/au/g, 'ou'); wissel(/ou/g, 'o'); wissel(/uw/g, 'w');
    wissel(/sch/g, 'sg'); wissel(/sch/g, 'sk'); wissel(/ch(?=i)/g, 's'); wissel(/ie/g, 'e'); wissel(/^([^aeiou]?)e(?=[^aeiou][aeiou])/g, w.replace(/^([^aeiou]?)e.*$/, '$1') + 'i'); wissel(/sch/g, 'sh'); wissel(/sch/g, 's'); wissel(/ch/g, 'g'); wissel(/ch/g, 'h'); wissel(/^th/g, 't'); wissel(/ng/g, 'n'); wissel(/nk/g, 'nq'); wissel(/^k/g, 'c'); wissel(/^c/g, 'k'); wissel(/x/g, 'ks');
    wissel(/^v/g, 'f'); wissel(/^v/g, 'b'); wissel(/^v/g, 'w'); wissel(/^w/g, 'v'); wissel(/^z/g, 's'); wissel(/^p/g, 'b'); wissel(/^b/g, 'p'); wissel(/^f/g, 'v'); wissel(/^h/g, ''); wissel(/^g/g, 'h'); wissel(/^d/g, 't');
    wissel(/d$/g, 't'); wissel(/b$/g, 'p'); wissel(/g$/g, 'ch'); wissel(/g$/g, 'k'); wissel(/cht/g, 'gt'); wissel(/en$/g, 'e'); wissel(/en$/g, 'n'); wissel(/er$/g, 'r'); wissel(/el$/g, 'l'); wissel(/e$/g, ''); wissel(/t$/g, w.length > 5 ? '' : 't');
    // dubbele letters: mornen, zoma's; één te weinig (hebben: heben) of één te veel (maken: maaken, open: oppen)
    for (const m of w.matchAll(/([bdfgklmnprst])\1/g)) zet(w.slice(0, m.index) + w.slice(m.index + 1));
    for (const m of w.matchAll(/(^|[^aeiou])([aeou])([bdfgklmnprstvz])(?=[aeiou])/g)) {
      const k = m.index + m[1].length;
      zet(w.slice(0, k) + m[2] + w.slice(k)); // speelen
      if (/[bdfgklmnprst]/.test(m[3])) zet(w.slice(0, k + 1) + m[3] + w.slice(k + 1)); // kommen
    }
    // een klinker anders in het begin: bringen (brengen), twalf (twaalf), elke/ilke
    wissel(/^([^aeiou]*)e(?=[^aeiou]{2})/g, w.replace(/^([^aeiou]*)e.*$/, '$1') + 'i');
    // twee letters omgewisseld, een letter vergeten: alleen in een lang woord
    if (w.length >= 7) {
      for (let i = 1; i + 2 < w.length; i++) if (w[i] !== w[i + 1]) zet(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
      for (let i = 1; i + 1 < w.length; i++) zet(w.slice(0, i) + w.slice(i + 1));
    }
    return uit;
  }
  // de gewone woorden: uit de teksten van de site (minstens 12 keer) en wat leerlingen verder vaak schrijven
  const GEWOON = `mogelijk mogelijkheid mogelijkheden moeilijkheden methode niveau apparaat activiteit lokale daardoor onmiddellijk tevreden iedereen individueel resultaat wereld ervaring vergunningen omgeving gemakkelijk nodig belangrijke waarom verschillende gekocht gemaakt gewerkt gegeten gedronken gekregen gebeld geschreven gesproken gewoond geweest bakkerij zwaar een het van met voor schrijf niet bij mijn naar wat uur dan dat kan zijn moet hij zij aan dag werk jaar over kunt heeft komen wil morgen wij ook krijgt zinnen geen tot drie doen gaat doet mag wilt hele komt hoe wanneer waarom
    school zelf schrijft waar werken twee gemeente afspraak dit hebt elke bus wie omdat als haar vraag kinderen week fiets formulier nieuwe goed betaalt vandaag feest zin graag zaterdag alleen vertel les welke winkel maar uit gaan
    huis mevrouw heb die laat eerst per want vind maandag deze meer eten ziek huisarts adres nee mee staat buurt cursus leuk kind buren veel tijd auto beste mensen werkt ben maken tien mij nog tekst betalen wel geld gratis samen
    achternaam krant vier dinsdag nederlands punt vrijdag collega vaak bent kom bellen vragen brief meneer vindt maand verjaardag ouders papier hoofdletter iets woont andere nodig vriendelijke groet kijk woensdag vakantie alle vanaf
    mei hoeveel voornaam postcode naam keuken bel trein euro elk woonplaats daar keer hebben iedereen dicht half daarna eerste dokter groetjes groep kamer dagen zwemmen vraagt weken vrij briefje zondag stad helpt zoon door datum maakt
    weer lenen niets soms later supermarkt buiten maart hallo vijf markt begint bibliotheek kapot zes baas tweede hulp eigen binnen brood eet straat nummer park zonder bedenk set man geeft minuten ons helpen sleutel sport plaatjes
    open koffie negen container toets water telefoon werkwoord vrouw krijgen jij land donderdag liever woon doe juf weekend altijd volgende zit ziekenhuis juni kopen docent politie bedankt hier ochtend zwembad schrijven excuses
    station bericht kunnen maanden vrije boek maak gesprek zegt terug deur dochter belt afval loon bedrijf welk was ziet alvast dingen familie kantoor kiezen woning tandarts liefst punten problemen staan kost neem huur baby lees wordt
    buurthuis grote tas geef geven nemen plaats meteen wijk antwoord sturen extra website restaurant werkgever praat einde nieuw zich tafel acht weinig boodschappen kast muziek twaalf bank duurt heel lang verwarming verboden ruilen
    kiest contract zeven wasmachine verplicht hoeft kies meestal verzekering gegevens wachten hun koopt examen snel jas leest praten zoekt iemand worden drinken vriend onze balie zet betekent cadeau klein weg boeken oude monteur vul
    spullen koud kaartje naast meldt zien paspoort tussen juli zwemles probleem avond kassa meenemen apotheek uiterlijk schoonmaken pas opdracht ligt prijs computer halte centrum misschien melden leren schoon laten nooit wet warm koop
    ander mogen dienst september hoi mail wacht halen ongeveer alles aanmelden minder personen medicijnen hoofd verhuurder moeder gezond ingang lokaal assistente kleren rekening inkomen zeg diploma neemt hoort pen mooi pijn bijna paar
    aanvragen veilig wonen verzetten regering groot heet even meld verhuizen koken moeten januari aanhef afsluiting dorp plaatje vraagteken kookt koning zitten weet lopen spelen gemeentehuis online verdieping minstens anders kook
    huurwoning oud klaar groente stuurt aangifte vader slecht stuur buurvrouw kun medicijn ophalen inschrijven stoppen televisie vroeger lid korte wit wandel stemmen kaas melk fruit pauze huiswerk elkaar gebouw koorts weten douche
    moeilijk avonds zie buurman trouwen schoenen lezen vertrekt lift sporten volgen viert rechter oorlog nacht zon folder parkeren verloren zeggen denk formele minimaal hou uitkering rustig beetje zetten gewerkt geldig willen
    doorgeven persoon overheid drinkt drink fietsen pakje kwartier gebruiken blijf meedoen receptie bewoners kleine brengt beter ouder huurtoeslag boete vult woorden leert toeslagen geweld thee bed vertraging vis bezorgen internet
    volwassenen deel regels april bijvoorbeeld oefenexamen broer fabriek woord duur slaapt druk daarom koelkast gesloten rooster rijst informatie bezoek niveau luisteren hangt sommige strand landen regelt bijstand werknemers straf
    loopt bordje let praktijk sorry pinpas vrouwen basisschool blijven tijdelijk denkt reparatie sportcentrum dus tips haalt brievenbus kijkt zorg goedemiddag tegen meeste middag klant vrijwilliger tijdens zoeken beginnen mening
    abonnement regent kort langer wandelen stopt rijbewijs niemand invullen eens opleiding zomer huisnummer leer stel informele brieven risico bezwaar belasting goedemorgen regen beneden rijdt spoor kip korting baan genoeg werkdagen
    advies luister gisteren zwem nederlandse sociale geloof gemeenteraad oma hond jouw brengen lawaai trap straks begin twintig medewerkers oktober bedrag vergeten gebeurt speeltuin spreekt ochtends breng dezelfde rijden vriendin
    zwanger recept notaris energie gelijk vlag slavernij ministers opa team nachts soep onderwerp krijg verandert verdient toch goedkoop controle reden handtekening naartoe elf bevalling den links klanten kwart cursisten pasje plastic
    zakken kijken product gebruikt hoger nieuws vrienden rustige mooist verwijsbrief bepaalt vakbond onderwijs vrijheid gestolen geboorte parlement blij raam vlees badkamer kleding kopie automatisch direct laatste blijft handig vroeg
    stoelen daarvoor huurcontract oefenen spreken reis slapen fijn opvang vast burgemeester kamers zee loket koophandel zeeland boven chauffeur vergadering glas afdeling verkeer zorgt verdienen lessen controleert bewegen loop gekregen
    feestdagen gezin houden spoedeisende letter formeel bied informeel terugkrijgt opdrachten bedenken geboren langzaam geluid gezellig lekker natuurlijk eigenlijk waarschijnlijk begrijpen ontmoeten interessant appartement schoonmaker
    suiker sinaasappel hoofdpijn verkouden leraar lerares voetbal alsjeblieft alstublieft lelijk verdrietig eindigen bedoelen tuin vinden vegen gordijn makkelijk belangrijk gelukkig vriendelijk allemaal afgelopen meisje jongen ontbijt`.trim().split(/\s+/);
  // een fout van een gewoon woord, maar ook zelf een Nederlands woord
  const ECHT = set(`aar alen allen assistent bader bak bal ban bark bas bast beken bekent bed belle benden bende best bet bevallig biet bier billen bod boden bode boor boren boet boeten bouten braten brij brouw brouwen buk bul bult
    cast contact control dak dar del dor dun dut eind els fan fier gen geloten gild grot grut groene groete haan haat hal halt hark hei heen heer held hel heus hoed hoes hoger hort ier interne interent
    kaatje bakje bakjes kanten kas kin kist kok kommen kop koper koppen koppie kuiken laatst last lat late laten latten leidinggevend ler lest liefs lit lok loper lot luik luster mak mand manden menig meten mie mild milde milt monter
    neet noch nok ode opalen ouden paas pap pas pel pelt pellen pet peter pij pin pinnen plat platje platjes pot prat pus put ram rechte rede reken rest rist rits schift schol schrift sein slappen sommig soppen spellen spoedeisend spoten sporen stal
    teen ten ter tin tocht min toelagen toet toog tor touche touwen trouwe truk tuur tuurt vacht vak vat veer veert verlicht verrekt vet vier vil vilt villen vit vlak voort vouwen vriendelijk vrouwe wan wand war wei wen wier wijf winden windt wis wraak
    zanger zegen zegge zeil zwager schijf hoeven vol wat was ben heb zo op kort sap geslagen geval gevallen gehouden gebaren gebied geloof gelegen gebrand gewond mate dage deels leraars alles all dankt diens onz gewest gewesten wille gekant foute par her lang rijen leden wijs lijst gedraagt gedraagd bedraagt lef ets lever deren sken skelet gebreken gebieden gedenken geluiden gelijken geleiden geraken gevechten gevolgen gevoelen gewennen gelukken gerichten geschenken zegde sleutelen tafelen mans filmen manen vogelen nummeren museums gemeentes computeren weekends penen zoons bede aardappels appelen gewind winde state sop bas pan pen lam lang lijm reis rijp tas tel tol`);
  // fouten die niet uit fouteVormen() komen
  // zonder de puntjes of het streepje: de site kent deze woorden, dus eerst hier kijken
  const PUNTJES = Object.assign(Object.create(null), { geinteresseerd: 'geïnteresseerd', geinformeerd: 'geïnformeerd', ideeen: 'ideeën', ideen: 'ideeën', financien: 'financiën', belgie: 'België', italie: 'Italië', syrie: 'Syrië', oekraine: 'Oekraïne', brazilie: 'Brazilië', indonesie: 'Indonesië', ethiopie: 'Ethiopië', roemenie: 'Roemenië', australie: 'Australië', azie: 'Azië', cafe: 'café', efficient: 'efficiënt', coordinatie: 'coördinatie', geeindigd: 'geëindigd', kopieren: 'kopiëren', beinvloeden: 'beïnvloeden' });
  const VAAK_FOUT = Object.assign(Object.create(null), { adress: 'adres', addres: 'adres', cado: 'cadeau', apartement: 'appartement', appartament: 'appartement', sinasappel: 'sinaasappel', restorant: 'restaurant', interresant: 'interessant', intresant: 'interessant', verassing: 'verrassing', alstublief: 'alstublieft', alsjeblief: 'alsjeblieft', twe: 'twee', dri: 'drie', vacantie: 'vakantie', eigene: 'eigen', center: 'centrum', museen: 'musea', kledingen: 'kleding', karten: 'kaarten', spelde: 'speelde', spelden: 'speelden', second: 'seconde', religion: 'religie', classgenoten: 'klasgenoten', verweg: 'ver weg', dink: 'denk', gehat: 'gehad', bestaad: 'bestaat', kinder: 'kinderen', heef: 'heeft', sorten: 'soorten', sort: 'soort', uwe: 'uw', weiniger: 'minder', veele: 'vele', metode: 'methode', aparaat: 'apparaat', neveau: 'niveau', nivo: 'niveau', hoogtijd: 'hoog tijd', vriendelijken: 'vriendelijke', will: 'wil', gedan: 'gedaan', erste: 'eerste', gelt: 'geldt', antwoorde: 'antwoordde', ontmoete: 'ontmoette', zoekte: 'zocht', lerars: 'leraars' });
  // de goede vorm van een onbekend woord, of ''. Bij twee mogelijke woorden: geen tip.
  function goedGespeld(x, I) {
    if (x.length < 3 || !/^[a-zà-ÿ]+$/.test(x) || ECHT.has(x)) return '';
    if (VAAK_FOUT[x]) return VAAK_FOUT[x];
    if (I.fout.has(x)) return I.fout.get(x);
    return spelkaart(I).get(x) || '';
  }
  // foute vorm -> het goede woord ('' als er twee kunnen); één keer gemaakt, zie ook warm()
  function spelkaart(I) {
    if (I.spel) return I.spel;
    I.spel = new Map();
    for (const d of GEWOON) for (const x of fouteVormen(d)) I.spel.set(x, I.spel.has(x) && I.spel.get(x) !== d ? '' : d);
    return I.spel;
  }

  // ---------- een zin in woorden ----------
  // een woord: ruw (zoals getypt), w (zonder leestekens), l (kleine letters, na de spelling), vast (geen leesteken erachter)
  // staat er een hulpwerkwoord bij? ervoor, of er meteen achter: "gewerkt heb"
  const HULP = set('heb hebt heeft hebben had hadden ben bent is zijn was waren word wordt worden werd werden');
  const hulpBij = (delen, i) => delen.slice(0, i).some((x) => HULP.has(kaal(x))) || (!/[.,!?;:]$/.test(delen[i]) && HULP.has(kaal((delen[i + 1] || '').replace(/[.,!?;:]+$/, ''))));
  function ontleed(zin, I) {
    const delen = zin.replace(/[`´]/g, "'").split(/\s+/).filter(Boolean);
    return delen.map((ruw, i) => {
      let w = ruw.replace(/^["'‘“(]+|[.,!?;:"'’”)]+$/g, ''), fout = '';
      // een fout gespeld woord: de andere regels lezen het goede woord
      let goed = PUNTJES[w.toLowerCase()] || (Zin.bekend(w, I) || w.length < 3 ? '' : goedGespeld(w, I));
      const vorig = i > 0 ? kaal(delen[i - 1]) : '', volgend = kaal((delen[i + 1] || '').replace(/[.,!?;:]+$/, ''));
      // "hij verteldt": vertelt, "ik zegd": zeg
      if (/dt$/.test(w) && PERSOON.test(vorig) && I.vorm.has(w.slice(0, -2) + 't')) goed = w.slice(0, -2) + 't';
      if (/d$/.test(w) && vorig === 'ik' && goed && (I.vorm.get(w.slice(0, -1)) || []).some((x) => x.p === 'ik')) goed = w.slice(0, -1);
      if (goed && I.fout.get(w) === goed && I.vd.has(goed) && /^ge/.test(w) && !hulpBij(delen, i)) goed = '';
      // "heb ... studeerd": gestudeerd
      if (goed && /d$/.test(w) && !/^(?:ge|be|ver|ont|her)/.test(w) && I.vd.has('ge' + w) && /(?:^|\s)(?:heb|hebt|heeft|hebben|had|hadden)\s/i.test(zin)) goed = 'ge' + w;
      if (w === 'tee' && (I.vorm.get(volgend) || []).some((x) => x.p === 'mv')) goed = 'te';
      if (w === 'the') goed = BIJV.has(volgend) || TOESTAND.has(volgend) || volgend === 'heet' ? 'te' : 'de';
      // na een, de of een woord op -e past geen werkwoord: "een boeiende find" is niet vind
      if (goed && BEPALER.has(vorig) && /en$/.test(w) && I.vd.has(goed) && !I.lidwoord.has(goed)) goed = '';
      if (goed && (BEPALER.has(vorig) || MET_E.has(vorig)) && !I.lidwoord.has(goed) && !I.meer.has(goed) && (I.vorm.get(goed) || []).some((x) => x.p === 'ik') && !(goed in BIJV)) goed = '';
      if (goed && goed === w + 'n' && i > 0 && /^(?:ik|hij|je|jij|u)$/i.test(delen[i - 1])) return { ruw, w, l: kaal(w), vast: ruw === w, komma: /[,;:]$/.test(ruw), fout: '' };
      if (goed) { fout = w; ruw = ruw.replace(w, goed); w = goed; }
      const x = { ruw, w, l: kaal(w), vast: ruw === w, komma: /[,;:]$/.test(ruw), fout };
      x.naam = i > 0 && /^[A-ZÀ-Ý]/.test(w);
      return x;
    }).map((x, i, t) => { if (t[i + 1] && /^[(“"'‘\[](?![sS]\b)/.test(t[i + 1].ruw)) x.vast = false; return x; });
  }

  // alles wat de regels over één zin willen weten
  class Zin {
    constructor(zin, I) {
      this.I = I;
      this.t = ontleed(zin, I);
      this.n = this.t.length;
      this.vraag = /\?["'’”)]*$/.test(zin.trim());
      this.eind = /[.!]["'’”)]*$/.test(zin.trim()); // een hele zin, geen kop
    }
    l(i) { return i >= 0 && i < this.n ? this.t[i].l : ''; }
    vast(i) { return i >= 0 && i < this.n && this.t[i].vast; }
    w(i) { return i >= 0 && i < this.n ? this.t[i].w : ''; }
    // de woorden van i tot en met j, zonder leesteken aan het einde
    stuk(i, j) { return this.t.slice(i, j + 1).filter((x) => x.ruw).map((x, k, a) => (k === a.length - 1 ? x.w : x.ruw)).join(' '); }
    isWw(i) {
      const l = this.l(i);
      // "bij zijn ouders", "zijn oude fiets": zijn is hier van hem
      if (l === 'zijn' && i > 0 && this.vast(i) && (VOORZETSEL.has(this.l(i - 1)) || this.isWw(i - 1)) && (this.zn(i + 1) || MET_E.has(this.l(i + 1)))) return false;
      return !!l && (this.I.ww.has(l) || this.I.vorm.has(l)) && !(DEEL.has(l) && !this.I.vorm.has(l));
    }
    // een woord dat in deze zin zeker geen werkwoord is: na een, de, mijn ... staat een zelfstandig of bijvoeglijk naamwoord ("een brief", "geen eten", "een open deur")
    geenWw(i) {
      if (!this.isWw(i)) return true;
      const l = this.l(i), vz = this.l(i - 1);
      if (l === 'nodig') return true;
      if ((BIJV.has(l) || TOESTAND.has(l)) && /^(?:heel|erg|te|zo)$/.test(vz)) return true;
      if (/^(?:vroeg|laat|keer)$/.test(l)) return i > 0 && !PERSOON.test(vz) && !this.zn(i - 1) && !this.t[i - 1].naam;
      if (i === 0 || !this.vast(i - 1) || !BEPALER.has(vz)) return false;
      if (vz === 'het') return this.I.lidwoord.get(l) === 'het';
      if (/^(?:dat|die)$/.test(vz)) return false;
      return this.zn(i) || TOESTAND.has(l) || BIJV.has(l) || (/^(?:een|geen|de|mijn|jouw|uw)$/.test(vz) && (OOK_ZN.has(l) || !!this.vormVan(i, 'mv', 'vd')));
    }
    zn(i) { return this.I.lidwoord.has(this.l(i)) || this.I.meer.has(this.l(i)); }
    mv(i) { return this.I.meer.has(this.l(i)); }
    kent(i) {
      if (!this.l(i)) return false;
      return this.t[i].naam || Zin.bekend(this.l(i), this.I) || this.vreemd(i);
    }
    // een onbekend woord na een, de, mijn ... ("een presentatie", "mijn oude koelbox"): een zelfstandig naamwoord
    vreemd(i) {
      const k = i > 1 && (BIJV.has(this.l(i - 1)) || MET_E.has(this.l(i - 1))) ? i - 2 : i - 1;
      return k >= 0 && this.vast(i - 1) && this.vast(k) && /^(?:een|geen|de|het|mijn|jouw|uw|onze)$/.test(this.l(k)) && /^[a-zà-ÿ-]{4,}$/.test(this.w(i)) && !(this.l(k) === 'het' && /t$/.test(this.l(i))) && !Zin.bekend(this.l(i), this.I);
    }
    static bekend(l, I) {
      if (/s$/.test(l) && BIJV.has(l.slice(0, -1))) return true; // iets moois
      return /^\d/.test(l) || l in I.W.vormen || I.lidwoord.has(l) || I.meer.has(l) || I.vorm.has(l) || KENT.has(l) || BIJV.has(l) || MET_E.has(l)
        || TOESTAND.has(l) || BEROEP.has(l) || BIJWOORD.has(l) || VOORZETSEL.has(l) || BEPALER.has(l) || GETAL.has(l) || MAAND.has(l);
    }
    // de persoonsvormen die bij een onderwerp passen
    past(i, soort) {
      const v = this.I.vorm.get(this.l(i));
      if (!v) return false;
      const p = { ik: 'ik vt', hij: 'hij vt', jij: 'hij jij vt', mv: 'mv vtm', zij: 'hij mv vt vtm' }[soort].split(' ');
      return v.some((x) => p.includes(x.p));
    }
    vormVan(i, ...p) { return (this.I.vorm.get(this.l(i)) || []).find((x) => p.includes(x.p)); }
    // het onderwerp vanaf woord i: { n: hoeveel woorden, soort } of null
    onderwerp(i, ruim, slot) {
      const l = this.l(i);
      const uit = (n, soort) => { for (let k = i; k < i + n - (slot ? 1 : 0); k++) if (!this.vast(k)) return null; return { n, soort }; };
      if (l === 'ik') return uit(1, 'ik');
      if (/^(?:hij|men|iedereen|iemand|niemand)$/.test(l) || (ruim && l === 'er')) return uit(1, 'hij');
      if (l === 'wij' || l === 'we' || l === 'jullie') return uit(1, 'mv');
      if (l === 'zij' || l === 'ze') return uit(1, 'zij');
      if (l === 'jij' || l === 'u' || l === 'je') return uit(1, 'jij');
      if (/^(?:de|het|mijn|onze|ons|zijn|haar|hun|jouw|uw|deze|dit|die|dat)$/.test(l) && i + 1 < this.n) {
        const k = i + 1 + ((BIJV.has(this.l(i + 1)) || MET_E.has(this.l(i + 1))) && this.zn(i + 2) ? 1 : 0);
        if (this.zn(k) && (!this.zn(k + 1) || MENS.has(this.l(k))) && this.l(k) !== 'liefst' && !(ruim && l === 'het' && this.I.lidwoord.get(this.l(k)) === 'de')) {
          const naam = this.l(k) !== 'naam' && this.t[k + 1] && this.t[k + 1].naam && this.vast(k) && !this.mv(k) ? 1 : 0;
          return uit(k - i + 1 + naam, this.mv(k) ? 'mv' : 'hij');
        }
      }
      // "de presentatie": een onbekend woord, enkelvoud of meervoud weten we niet
      if (/^(?:de|het|mijn|onze|jouw|uw)$/.test(l) && this.vreemd(i + 1) && this.vast(i)) { const o = uit(2, /(?:en|s)$/.test(this.l(i + 1)) ? 'zij' : 'hij'); return o && { ...o, vreemd: true }; }
      if (ruim && l === 'het') return uit(1, 'hij');
      if (/^(?:opa|oma|papa|mama)$/.test(l)) return uit(1, 'hij');
      if (ruim && this.t[i] && this.t[i].naam) return uit(this.t[i + 1] && this.t[i + 1].naam && this.vast(i) ? 2 : 1, 'hij');
      return null;
    }
    // tot waar loopt het zinsdeel dat bij woord i begint: een leesteken, of het woord vóór want, maar, omdat, en ...
    // alleen maar, met die mensen: hier begint geen nieuw deel
    grens(k) { const l = this.l(k), vz = this.l(k - 1); return GRENS.has(l) && !(l === 'maar' && /^(?:alleen|nog|ook)$/.test(vz)) && !(/^(?:dat|die)$/.test(l) && VOORZETSEL.has(vz) && this.zn(k + 1)); }
    einde(i) { let j = i; while (j < this.n - 1 && this.vast(j) && !this.grens(j + 1) && !(this.l(j + 1) === 'om' && (this.omTe(j + 1) || !(GETAL.has(this.l(j + 2)) || /^(?:\d.*|half|kwart|de|het|beurten)$/.test(this.l(j + 2)))))) j++; return j; }
    // "om brood te kopen" (niet "om vijf uur")
    omTe(i) { for (let k = i + 1; k < this.n && k < i + 9 && this.vast(k - 1); k++) if (this.l(k) === 'te') return true; return false; }
    // staat er vóór woord i een bijzin (omdat, als ...) in dezelfde zin? Dan kan "en ik morgen werk" goed zijn.
    isBijzin(i) { for (let k = 0; k < i; k++) if ((BIJZIN.has(this.l(k)) && !(this.l(k) === 'als' && BEROEP.has(this.l(k + 1)))) || /^(?:toen|die|waar|wanneer)$/.test(this.l(k))) return true; return false; }
    alleBekend(i, j) { for (let k = i; k <= j; k++) if (!this.kent(k)) return false; return true; }
    heeftWw(i, j) { // staat er een werkwoord in?
      for (let k = i; k <= j; k++) if (!this.geenWw(k)) return true; return false; }
  }
  const tel = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k);

  // ---------- de regels ----------
  // Elke regel krijgt een Zin en geeft een tip { soort, nl: [tekst of { b: vet }], en } of null (of een lijst).
  // schrijf(goed, fout): "Schrijf ..., niet ..."
  const schrijf = (soort, goed, fout, hulp) => ({ soort, ...hulp, nl: ['Schrijf ', { b: goed }, ', niet ', { b: fout }, '.'] });
  const HELP = {
    v2: { en: 'If a sentence does not start with the subject, the verb comes first, then the subject.' },
    plek: { en: 'In a normal sentence the verb comes right after the subject.' },
    bijzin: { en: 'After omdat, dat, als and similar words the verb goes to the end.' },
    geenww: { en: 'This sentence has no verb. A Dutch sentence always needs one, often a form of zijn (to be).' },
    wie: { en: 'Say who does it: a Dutch sentence needs a subject.' },
    vorm: { en: 'The verb must match the person: ik werk, hij werkt, wij werken.' },
    lidwoord: { en: 'This word takes the other article (de or het).' },
    mist: { en: 'This word needs een, de, het or a word like mijn in front of it.' },
    getal: { en: 'After a number or a word like veel, use the plural.' },
    jaar: { en: 'After a number: jaar, uur, euro, keer. No plural.' },
    nee: { en: 'One negative word is enough in Dutch.' },
    bijv: { en: 'With een and a het-word the adjective has no -e. With a de-word it has -e.' },
    hulp: { en: 'Some verbs use zijn in the past, not hebben: ik ben gegaan.' },
    werk: { en: 'This verb uses hebben in the past: ik heb gewerkt.' },
    leeftijd: { en: 'In Dutch you are an age: ik ben 30 jaar.' },
    te: { en: 'After kunnen, willen, moeten and mogen there is no te.' },
    hoeven: { en: 'After hoeven you need te.' },
    tijd: { en: 'op + day, in + month, om + clock time.' },
    huis: { en: 'Going home = naar huis. Being at home = thuis.' },
    mijn: { en: 'my = mijn, I = ik.' },
    dubbel: { en: 'One of these words is enough.' },
    laatste: { en: 'The second verb goes to the end of the sentence.' },
    vraagzin: { en: 'In a question inside a sentence the verb goes to the end.' },
    deelwoord: { en: 'This is not the right form for the past with hebben or zijn.' },
    heel: { en: 'After kunnen, willen, moeten and mogen use the whole verb: werken, not werk.' },
    meette: { en: 'After vergeten and proberen you need te.' },
    geen: { en: 'niet + een = geen. Before a noun without de or het, use geen.' },
    voorzetsel: { en: 'This verb or time needs another small word (preposition).' },
    dan: { en: 'bigger than = groter dan.' },
    omte: { en: 'in order to = om ... te.' },
    het: { en: 'The sentence needs het here.' },
    kleur: { en: 'The adjective goes before the noun.' },
    kennen: { en: 'to be able to = kunnen (ik kan). kennen = to know a person or a thing.' },
    hoofdletter: { en: 'Countries, cities and languages have a capital letter.' },
    een: { en: 'This is one word.' },
    vraagv2: { en: 'In a question the verb comes before the subject.' },
    verleden: { en: 'gisteren and vorige week are in the past: use the past tense.' },
    er: { en: 'there is = er is, there are = er zijn.' },
    meer: { en: 'bigger = groter: one word, not meer groot.' },
    veelheel: { en: 'very = heel, many = veel, the whole = de hele.' },
    dagdeel: { en: 'in the evening = in de avond, at the weekend = in het weekend.' },
    me: { en: 'to feel = zich voelen: ik voel me goed.' },
    bezit: { en: 'my car = mijn auto, for me = voor mij. Your letter = uw brief.' },
    persoon: { en: 'he = hij, she and they = zij.' },
    elkaar: { en: 'each other = elkaar.' },
    dat: { en: 'After a het-word: dat. After a de-word: die.' },
    weten: { en: 'kennen = to know a person or a thing, weten = to know a fact.' },
    maken: { en: 'Fixed words: boodschappen doen, een afspraak maken.' },
    kijken: { en: 'to watch television = televisie kijken.' },
    datmist: { en: 'After ik denk, ik hoop, hij zegt: use dat, and put the verb at the end.' },
    bijvnaw: { en: 'After zijn the adjective has no -e: hij is aardig.' },
    bijvmv: { en: 'Before a plural noun the adjective has -e: mooie huizen.' },
    meest: { en: 'biggest = grootste: one word, not meest grote.' },
    geenlw: { en: 'No de, het or een here.' },
    al: { en: 'for three years (until now) = al drie jaar.' },
    danik: { en: 'better than me = beter dan ik.' },
    zich: { en: 'With je or u: maak je geen zorgen.' },
    ze: { en: 'them (things) = ze: gooi ze weg.' },
    interesse: { en: 'to be interested in = zich interesseren voor.' },
    bezits: { en: 'the birthday of my daughter = de verjaardag van mijn dochter.' },
    sAvonds: { en: 'in the evening = \'s avonds, with \'s in front.' },
    los: { en: 'In a main sentence the small part goes to the end: ik sta om zeven uur op.' },
    iets: { en: 'After iets and niets the adjective gets -s: iets nieuws.' },
    en: { en: 'and = en, a = een.' },
    toen: { en: 'Something in the past, one time: toen ik klein was.' },
    lijdend: { en: 'him = hem, her = haar, me = mij, us = ons.' },
    herinner: { en: 'to remember = zich herinneren: ik herinner me.' },
    zich2: { en: 'myself = me, yourself = je, ourselves = ons.' },
    stof: { en: 'You cannot count this word: er is veel werk.' },
    lerenkennen: { en: 'to get to know = leren kennen.' },
    teplek: { en: 'te stands right before the verb: om beter te worden.' },
    bijvde: { en: 'This adjective needs -e here.' },
    zonderN: { en: 'Before a noun: andere, without -n.' },
    worden: { en: 'to become = worden. werden is the past.' },
    geenvz: { en: 'No preposition here.' },
    tot: { en: 'from Monday to Friday = van maandag tot vrijdag.' },
    vorig: { en: 'last year = vorig jaar, last week = vorige week.' },
    vastvz: { en: 'This word always goes with this preposition. Learn them together.' },
    plaats: { en: 'Here Dutch uses another preposition than your language.' },
    naar: { en: 'You go to a place: naar. Going home = naar huis.' },
    dichtbij: { en: 'close to = dicht bij, two words.' },
    taal: { en: 'in + language: in het Nederlands.' },
    geleden: { en: 'ago = geleden, without voor: twee jaar geleden.' },
    aljaar: { en: 'It started in the past and still goes on: al twee jaar.' },
    want: { en: 'After want the word order stays normal: want ik ben ziek.' },
    nietplek: { en: 'niet comes after the thing you know: ik begrijp dit woord niet.' },
    veelvoor: { en: 'veel comes first: veel grote bergen.' },
    beetje: { en: 'a little = een beetje, a few = een paar.' },
    al2: { en: 'all my things = al mijn dingen (al, not alle).' },
    kleineletter: { en: 'Days and months have a small letter in Dutch.' },
    hen: { en: 'for them = voor hen.' },
    plaatsvinden: { en: 'to take place = plaatsvinden.' },
    spelling: { en: 'Check the spelling of this word.' },
  };

  // begin van een hoofdzin: het eerste woord, of het woord na want / maar
  function starts(z) {
    const uit = [0];
    for (let i = 0; i + 2 < z.n; i++) if (z.vast(i) && (/^(?:want|maar)$/.test(z.l(i)) || (/^(?:en|dus)$/.test(z.l(i)) && !z.isBijzin(i) && z.heeftWw(0, i - 1)))) uit.push(i + 1);
    return uit;
  }

  // "Ik ziek." / "Mijn dochter ziek." / "Ik student." / "Mijn naam Sara." / "omdat ik ziek."
  function geenWerkwoord(z) {
    const kijk = (i, achter) => {
      const o = z.onderwerp(i);
      if (!o || z.l(i) === 'je' || z.vraag) return null;
      const j = z.einde(i), r = i + o.n;
      if (r > j || (j < z.n - 1 && /^(?:of|die|dat|waar|als)$/.test(z.l(j + 1)))) return null;
      if (achter && z.l(j + 1) === 'en') return null;
      if (!z.alleBekend(i, j)) return null;
      for (let k = r; k <= j; k++) if (z.isWw(k) && (!TOESTAND.has(z.l(k)) || (k === r && k < j && z.past(k, o.soort)))) return null;
      // "Hij is moe en ik ziek.", "... en haar tas gestolen": het werkwoord van het eerste deel telt nog
      if (i > 0 && z.l(i - 1) === 'en' && (o.n > 1 || tel(0, i - 2).some((q) => /^(?:ben|bent|is|zijn|was|waren)$/.test(z.l(q))))) return null;
      let k = r;
      while (k <= j && (BIJWOORD.has(z.l(k)) || (VOORZETSEL.has(z.l(k)) && BIJWOORD.has(z.l(k + 1)))) && !TOESTAND.has(z.l(k))) k++;
      const vroeger = tel(i, j).some((x) => /^(?:gisteren|eergisteren|vroeger|vorige)$/.test(z.l(x)) && z.l(x - 1) !== 'sinds');
      const ben = vroeger ? (o.soort === 'mv' ? 'waren' : 'was') : { ik: 'ben', jij: 'bent', hij: 'is', zij: 'is', mv: 'zijn' }[o.soort];
      const mens = o.n === 1;
      const naam = o.n === 2 && z.l(i + 1) === 'naam' && z.t[r] && z.t[r].naam;
      const goed = k <= j && ((TOESTAND.has(z.l(k)) && !z.zn(k + 1)) || (mens && BEROEP.has(z.l(k))) || (mens && z.l(k) === 'een' && BEROEP.has(z.l(k + 1))) || naam);
      if (goed) {
        const zin = achter ? `${z.w(i - 1)} ${z.stuk(i, j)} ${ben}` : `${z.stuk(i, r - 1)} ${ben} ${z.stuk(r, j)}`;
        return { soort: 'geenww', ...HELP.geenww, nl: ['Hier mist een werkwoord. Schrijf: ', { b: zin }, '.'], plek: [i, j] };
      }
      // "Ik morgen naar de dokter.": een ander werkwoord, de leerling weet welk
      const rest = tel(r, j).map((x) => z.l(x));
      if (!achter && mens && z.l(j + 1) !== 'en' && /^(?:ik|hij|wij|we)$/.test(z.l(i)) && rest.length >= 2 && rest.some((x) => VOORZETSEL.has(x) || BEPALER.has(x)) && !rest.every((x) => BIJWOORD.has(x)) && !/^(?:ook|niet|wel|met|zelf|alleen)$/.test(rest[0]))
        return { soort: 'geenww', ...HELP.geenww, nl: ['Hier mist een werkwoord: ', { b: z.stuk(i, j) }, '.'], plek: [i, j] };
      return null;
    };
    for (const i of starts(z)) { const t = kijk(i); if (t) return t; }
    // "maar schrijven moeilijk"
    for (const i of starts(z)) if (z.vormVan(i, 'mv') && !MODAAL.has(z.l(i)) && z.vast(i) && !z.vraag) {
      const k = /^(?:heel|erg|niet|ook)$/.test(z.l(i + 1)) ? i + 2 : i + 1;
      if (/^(?:moeilijk|makkelijk|leuk|belangrijk|gezellig|gezond|duur)$/.test(z.l(k)) && (k === z.n - 1 || !z.vast(k))) return { soort: 'geenww', ...HELP.geenww, plek: [i, k], nl: ['Hier mist een werkwoord. Schrijf: ', { b: `${z.w(i)} is ${z.stuk(i + 1, k)}` }, '.'] };
    }
    for (let i = 1; i + 1 < z.n; i++) if (/^(?:omdat|als)$/.test(z.l(i - 1)) && z.vast(i - 1)) { const t = kijk(i, true); if (t) return t; }
    return null;
  }

  // de zin met de persoonsvorm op de goede plek: "ga morgen naar de dokter". v: waar het werkwoord staat, van i tot en met j (zonder het onderwerp)
  function verplaats(z, i, j, v) {
    const x = z.vormVan(v, 'ik', 'hij', 'jij', 'mv', 'vt', 'vtm');
    const rest = tel(i, j).filter((k) => k !== v).map((k) => (k === j || k === v - 1 ? z.w(k) : z.t[k].ruw));
    return [x && x.los ? x.kern : z.w(v), ...rest, ...(x && x.los ? [x.los] : [])].join(' ');
  }

  // het werkwoord hoort na het onderwerp: "Ik morgen naar de dokter ga.", "Ik niet kom.", "want ik ziek ben", "Morgen ik naar school ga."
  const NIET_NA_S = set('zelf allemaal samen beide beiden alleen en of die wel dan toch daar hier echter dus');
  function plek(z) {
    const kijk = (i, voor) => {
      const o = z.onderwerp(i);
      if (!o || /^(?:je|jullie|iedereen|iemand|niemand|men)$/.test(z.l(i))) return null; // "Iedereen uit de buurt mag komen" is goed
      const r = i + o.n, j = z.einde(i), eerste = z.l(r);
      if (z.l(r) === 'te' || (tel(r, j).some((k) => z.l(k) === 'te') && o.n > 1)) return null;
      if (r >= j || !z.vast(r) || !z.kent(r) || !z.geenWw(r) || (NIET_NA_S.has(eerste) && !(voor && eerste === 'samen')) || z.t[r].naam) return null;
      const achteraan = o.n > 1 && (/^(?:de|het|mijn|zijn|haar)$/.test(eerste) || GETAL.has(eerste)) && (i === 0 || MENS.has(z.l(r - 1)) || z.t[r - 1].naam || GETAL.has(eerste)); // "Mijn zoon de groenten snijdt."
      const toestandIs = o.n > 1 && z.l(i - 1) !== 'want' && r + 1 === j && (TOESTAND.has(eerste) || eerste === 'kapot') && !z.zn(r) && /^(?:is|zijn|was|waren)$/.test(z.l(j)) && z.eind; // "Mijn vrouw ziek is."
      if (o.n > 1 && !achteraan && !toestandIs && !/^(?:niet|een|geen|altijd|vaak|soms|nooit|graag|meestal|ook)$/.test(eerste)) return null; // "De winkel op de hoek sluit" is goed
      if (o.soort !== 'ik' && o.soort !== 'hij' && VOORZETSEL.has(eerste)) return null; // "Wij in Nederland eten vroeg"
      if (eerste === 'een' && z.isWw(r + 1) && !z.zn(r + 1)) return null; // "De opleiding een houdt ...": nummer een
      let v = r + 1;
      while (v <= j && z.geenWw(v)) v++;
      if (v > j || !z.alleBekend(r, v)) return null;
      if (achteraan && v !== j) return null;
      const s = z.stuk(i, r - 1);
      if (/^(?:vind|vindt|vinden)$/.test(z.l(v)) && /^(?:niet|heel|erg)$/.test(eerste) && /^(?:leuk|mooi|goed|fijn|belangrijk|moeilijk)$/.test(z.l(r + 1)) && /^(?:dat|als|om)$/.test(z.l(v + 1))) return { soort: 'plek', ...HELP.plek, plek: [i, j], nl: ['Na ', { b: s }, ' komt meteen het werkwoord: ', { b: `${s} ${z.w(v)} het ${z.stuk(r, v - 1)}` }, '.'] };
      const na = (zin) => ({ soort: 'plek', ...(voor ? HELP.v2 : HELP.plek), plek: [i, j],
        nl: voor ? ['Na ', { b: voor }, ' komt eerst het werkwoord: ', { b: `${voor} ${zin.split(' ')[0]} ${s} ${zin.split(' ').slice(1).join(' ')}`.trim() }, '.'] : ['Na ', { b: s }, ' komt meteen het werkwoord: ', { b: `${s} ${zin}` }, '.'] });
      if (z.past(v, o.soort) && !(z.vormVan(v, 'mv') && o.soort === 'ik')) {
        if (v === j && eerste === 'niet' && v > r + 1 && /^(?:het|dat|de|mijn|jouw|dit)$/.test(z.l(r + 1))) return na(`${verplaats(z, r + 1, j, v)} niet`);
        if (v === j) return na(verplaats(z, r, j, v));
        const later = tel(v + 1, j).filter((k) => !z.geenWw(k));
        if (later.some((k) => z.past(k, o.soort) && !z.vormVan(k, 'mv', 'vd'))) return null;
        // één woord ertussen: "Ik morgen kan niet komen": de hele zin. Bij niet is de plek van niet onzeker, behalve voor een heel werkwoord aan het einde.
        if (v === r + 1 && (eerste !== 'niet' ? BIJWOORD.has(eerste) : later.length === 1 && later[0] === j && j === v + 1)) return na(`${z.w(v)} ${z.w(r)} ${z.stuk(v + 1, j)}`);
        if (later.length === 1 && later[0] === j && eerste !== 'niet' && MODAAL.has(z.l(v))) return na(verplaats(z, r, j, v));
        return na(z.w(v));
      }
      // twee werkwoorden aan het einde: "Ik morgen niet komen kan.", "Ik naar de dokter gaan moet."
      if (v === j - 1 && z.vormVan(v, 'mv', 'vd') && z.past(j, o.soort)) return na(verplaats(z, r, j, j));
      return null;
    };
    for (const i of starts(z)) { const t = kijk(i, ''); if (t) return t; }
    if (VOOR1.test(z.l(0)) && z.vast(0) && !/^(?:nu|daar|toen)$/.test(z.l(0))) return kijk(1, z.w(0));
    return null;
  }

  // het werkwoord achteraan na omdat, dat, als ...: "omdat ik ben ziek", "dat de winkel is open", "omdat ik kan niet komen"
  const KAN_BIJZIN = /^(?:vraag|vraagt|weet|weten|geleerd|leren|leer|uitleggen|uitgelegd|vertellen|verteld|zien|begrijp|begrijpen|vragen|zeggen)$/;
  const STERK = set('hoeven zijn hebben wonen vinden willen kunnen moeten mogen zullen gaan');
  const ACHTER = set('laat vroeg hard veel weinig thuis daar hier goed graag altijd vaak niet samen weer binnen buiten');
  function bijzin(z) {
    for (let i = 0; i + 3 < z.n + 1; i++) {
      const sub = z.l(i);
      // ook toen, wanneer en waar met het onderwerp erachter, en een vraagwoord na weten, leren ... ("hoe je maakt rijst")
      const vraagw = /^(?:hoe|waar|wat|waarom|wanneer|of)$/.test(sub) && tel(Math.max(0, i - 3), i - 1).some((k) => KAN_BIJZIN.test(z.l(k)));
      if (!(BIJZIN.has(sub) || sub === 'toen' || (sub === 'sinds' && PERSOON.test(z.l(i + 1))) || (sub === 'wanneer' && i > 0 && !z.vraag) || vraagw) || !z.vast(i)) continue;
      if (sub === 'als' && (/^(?:net|zo|zelfde|hetzelfde|zoals)$/.test(z.l(i - 1)) || tel(0, i - 1).some((k) => z.l(k) === 'zowel'))) continue;
      let o = z.onderwerp(i + 1, true);
      if (!o && z.vast(i + 1) && (z.mv(i + 1) || /^(?:mensen|nederlanders|leerlingen|buren)$/.test(z.l(i + 1))) && !z.isWw(i + 1) && z.past(i + 2, 'mv') && !z.zn(i + 2)) o = { n: 1, soort: 'mv' };
      if (z.l(i + 1) === 'er' && /^(?:zijn|waren)$/.test(z.l(i + 2))) o = { n: 1, soort: 'mv' };
      // "dat zaterdag is de beste dag", "dat parkeren is duur"
      if (z.vast(i + 1) && z.l(i + 2) === 'is' && (WEEKDAG.has(z.l(i + 1)) || z.vormVan(i + 1, 'mv')) && !z.zn(i + 1) && /^(?:denk|denkt|vind|vindt|zeg|zegt|jammer|weet|hoop|leuk|belangrijk)$/.test(z.l(i - 1))) o = { n: 1, soort: 'hij' };
      if (!o) continue;
      const v = i + 1 + o.n, j = z.einde(v);
      if (v >= j || !z.vast(v) || !z.past(v, o.soort)) continue;
      if (o.soort === 'jij' && z.l(i + 1) === 'je' && z.I.lidwoord.has(z.l(v))) continue; // "omdat je werk": je is jouw
      if (sub === 'dat' && (i === 0 || (z.t[i - 1].komma && !tel(0, i - 1).some((k) => /^(?:denk|denkt|zeg|zegt|hoop|hoopt|weet|vind|vindt)$/.test(z.l(k)))))) continue; // "Dat de winkel ...", "..., dat vind ik raar"
      if (!z.alleBekend(v + 1, j)) continue;
      const x = z.vormVan(v, 'ik', 'hij', 'jij', 'mv', 'vt', 'vtm');
      if (z.l(j + 1) === 'en' && z.vast(j)) { let q = j + 2; while (q < z.n - 1 && z.vast(q) && !z.isWw(q) && !PERSOON.test(z.l(q))) q++; if (z.vormVan(q, 'vd', 'mv') && !z.zn(q)) continue; }
      const erZijn = z.l(i + 1) === 'er' && z.l(v) === 'is' && tel(v + 1, j).some((k) => z.mv(k)); // "dat er is veel mensen"
      const s = `${z.w(i)} ${z.stuk(i + 1, v - 1)}`;
      const tip = (zin) => ({ soort: 'bijzin', ...HELP.bijzin, plek: [i, j], nl: ['Na ', { b: sub }, ' staat het werkwoord aan het einde: ', { b: `${s} ${zin}` }, '.'] });
      const eerste = z.l(v + 1), kort = v + 1 === j && (ACHTER.has(eerste) || TIJD.has(eerste));
      if (sub === 'dat' && z.zn(i - 1) && VOORZETSEL.has(eerste)) continue; // "het beeld dat we hebben van het geluk"
      if (j < z.n - 1 && !z.t[j].komma && !/[.!?;:,]$/.test(z.t[j].ruw) && !z.grens(j + 1) && z.l(j + 1) !== 'om') continue; // een haakje of aanhalingsteken
      const ww = kort || (x.inf === 'zijn' && v + 1 === j && TOESTAND.has(eerste)) ? [] : tel(v + 1, j).filter((k) => !z.geenWw(k) && !(/^(?:zijn|hebben)$/.test(x.inf) && ((k === v + 1 && z.zn(k)) || (k === j && (TOESTAND.has(z.l(k)) || BIJV.has(z.l(k)))))));
      if (!ww.length && OOK_VD.has(z.l(j))) continue;
      if (!ww.length) {
        const los = DEEL.has(z.l(j)) && !VOORZETSEL.has(z.l(j - 1)) && z.I.vorm.has(z.l(j) + z.l(v)) ? z.l(j) : ''; // komt ... terug: terugkomt
        const sterk = kort || STERK.has(x.inf) || (x.inf === 'komen' && /^(?:naar|uit)$/.test(eerste)) || (eerste === 'te' && v + 2 === j) || los || BEPALER.has(eerste) || /^(?:niet|geen|ook)$/.test(eerste) || (TOESTAND.has(eerste) && x.inf !== 'komen') || (x.inf === 'houden' && eerste === 'van') || (TIJD.has(eerste) && j > v + 1 && ACHTER.has(z.l(j)));
        if (!sterk || (!kort && TIJD.has(eerste) && !STERK.has(x.inf) && !los && !ACHTER.has(z.l(j)))) continue;
        if (x.inf === 'gaan' && !VOORZETSEL.has(eerste) && !/^(?:niet|morgen)$/.test(eerste)) continue;
        const pp = tel(v + 2, j - 1).find((k) => VOORZETSEL.has(z.l(k)) && z.l(k) !== 'van' && z.vast(k - 1));
        if (!los && !erZijn && pp && /^(?:zijn|hebben)$/.test(x.inf) && (TOESTAND.has(z.l(pp - 1)) || BIJV.has(z.l(pp - 1)) || z.zn(pp - 1)) && !TIJDWOORD.has(z.l(pp - 1))) return tip(`${z.stuk(v + 1, pp - 1)} ${z.w(v)} ${z.stuk(pp, j)}`);
        return tip(los ? `${j - 1 > v ? z.stuk(v + 1, j - 1) + ' ' : ''}${los}${z.l(v)}` : `${z.stuk(v + 1, j)} ${erZijn ? 'zijn' : z.w(v)}`);
      }
      // "omdat ik kan niet komen", "omdat ik heb een cursus gevolgd": niet kan komen, een cursus heb gevolgd
      if (ww.length === 1 && ww[0] === j && j > v + 1 && (MODAAL.has(z.l(v)) || x.inf === 'gaan' || (/^(?:zijn|hebben)$/.test(x.inf) && z.vormVan(j, 'vd'))) && z.vormVan(j, 'mv', 'vd')
        && (BEPALER.has(eerste) || WEEKDAG.has(eerste) || /^(?:niet|graag|naar|morgen|vandaag|met|ook|altijd|volgende|volgend)$/.test(eerste))) return tip(`${z.stuk(v + 1, j - 1)} ${z.w(v)} ${z.w(j)}`);
    }
    return null;
  }

  // na een tijd of plaats vooraan, of na een bijzin met een komma, komt eerst het werkwoord: "Morgen ik kom", "Als ik klaar ben, ik bel u."
  const VOOR1 = /^(?:morgen|vandaag|gisteren|eergisteren|overmorgen|straks|daarna|dan|nu|later|eerst|vroeger|natuurlijk|eigenlijk|gelukkig|overdag|soms|vaak|meestal|altijd|nooit|daarom|misschien|helaas|toch|hier|daar|thuis|van(?:avond|middag|ochtend|morgen|nacht)|morgen(?:ochtend|middag|avond)|(?:maan|dins|woens|donder|vrij|zater|zon)dag(?:ochtend|middag|avond)?)$/;
  // nu en daar zijn ook een voegwoord ("Nu ik hier woon, werk ik veel."): alleen in een zin zonder komma
  const OOK_VOEGWOORD = /^(?:nu|daar)$/;
  // of een groep woorden die zo begint ("Op maandag ik werk", "In het weekend wij gaan"): het woord en 1 tot 4 woorden erna
  const VOOR_GROEP = /^(?:op|om|in|na|vanaf|rond|tijdens|bij|elke|elk|iedere|ieder|volgende|vorige|volgend|vorig|deze|dit|afgelopen|komend|komende)$/;
  // in die groep geen bijzin of vraagwoord ("In de stad waar ik woon is het druk.")
  const BIJZIN_WOORD = /^(?:waar|die|dat|wat|wie|welke|welk|hoe|wanneer|als|omdat|want|toen|of|en|maar|dus|nadat|voordat|terwijl|zodat|hoeveel|ook)$/;
  const PERSOON = /^(?:ik|je|jij|u|hij|zij|ze|wij|we|jullie)$/;
  const MEERVOUD = /^(?:wij|we|jullie|zij|ze)$/;
  const meervoudVorm = (w) => (/en$/.test(w) && w !== 'ben') || /^(?:zijn|gaan|staan|slaan)$/.test(w);
  // een werkwoord na het onderwerp: een persoonsvorm die bij het onderwerp past
  function persoonsvorm(w, onderwerp, I) {
    if (!w || !I.ww.has(w) || I.vd.has(w)) return false;
    if (meervoudVorm(w) && !MEERVOUD.test(onderwerp)) return false; // "Morgen ik werken": een andere fout
    if (/^(?:je|jullie)$/.test(onderwerp) && I.lidwoord.has(w)) return false; // "Op je werk kun je ...": je is hier jouw
    return true;
  }
  // de persoonsvorm vóór je / jij: zonder t ("Morgen kom jij")
  function voorJij(w, I) {
    if (!/t$/.test(w)) return w;
    if (I.ww.has(w.slice(0, -1))) return w.slice(0, -1);
    const kort = w.replace(/([aeou])\1t$/, '$1');
    return kort !== w && I.ww.has(kort) ? kort : w;
  }
  function vooraan(z) {
    const I = z.I, t = z.t, los = (i) => z.vast(i);
    const begin = [];
    // "Praten gaat goed, maar schrijven ik vind moeilijk."
    for (const i of starts(z)) if (z.vormVan(i, 'mv') && !MODAAL.has(z.l(i)) && los(i) && los(i + 1) && /^(?:ik|wij|hij)$/.test(z.l(i + 1)) && z.past(i + 2, { ik: 'ik', wij: 'mv', hij: 'hij' }[z.l(i + 1)]) && !(z.l(i + 1) === 'ik' && z.vormVan(i + 2, 'mv')))
      return { soort: 'v2', ...HELP.v2, plek: [i, i + 2], nl: ['Na ', { b: z.w(i) }, ' komt eerst het werkwoord: ', { b: `${z.w(i)} ${z.w(i + 2)} ${z.w(i + 1)}` }, '.'] };
    // "en volgende week ik breng het mee"
    for (let i = 1; i + 4 < z.n; i++) if (/^(?:want|maar|en)$/.test(z.l(i)) && los(i) && /^(?:volgende|vorige|elke)$/.test(z.l(i + 1)) && z.zn(i + 2) && /^(?:ik|hij|wij|we)$/.test(z.l(i + 3)) && los(i + 1) && los(i + 2) && !z.isBijzin(i) && persoonsvorm(z.l(i + 4), z.l(i + 3), I))
      return { soort: 'v2', ...HELP.v2, plek: [i + 1, i + 4], nl: ['Na ', { b: z.stuk(i + 1, i + 2) }, ' komt eerst het werkwoord: ', { b: `${z.stuk(i + 1, i + 2)} ${z.w(i + 4)} ${z.w(i + 3)}` }, '.'] };
    // "Mijn zus is ziek, daarom ik moet haar helpen.", "maar soms het is moeilijk"
    for (let i = 1; i + 2 < z.n; i++) if ((t[i - 1].komma || /^(?:maar|want)$/.test(z.l(i - 1)) || (z.l(i - 1) === 'en' && z.l(i) === 'daarom')) && /^(?:daarom|dan|soms|morgen|vandaag|daarna|nu|meestal|misschien)$/.test(z.l(i)) && los(i) && los(i + 1) && !/^(?:als|toen|wanneer)$/.test(z.l(i + 1))) {
      const s = z.l(i + 1), ww = z.l(i + 2);
      if (/^(?:ik|hij|wij|we|u)$/.test(s) ? persoonsvorm(ww, s, I) && !(s === 'ik' && z.vormVan(i + 2, 'mv')) && (los(i + 2) || i + 2 === z.n - 1) : s === 'het' && /^(?:is|was|regent|wordt)$/.test(ww) && los(i + 2))
        if (!(z.l(i) === 'nu' && tel(i + 3, z.n - 1).some((k) => t[k].komma))) return { soort: 'v2', ...HELP.v2, plek: [i, i + 2], nl: ['Na ', { b: z.w(i) }, ' komt eerst het werkwoord: ', { b: `${z.w(i)} ${ww} ${s}` }, '.'] };
    }
    // "want dan mijn broer trouwt", "en morgen ik kom"
    for (let i = 1; i + 3 < z.n; i++) if (/^(?:want|maar|en)$/.test(z.l(i)) && los(i) && los(i + 1) && VOOR1.test(z.l(i + 1)) && !/^(?:nu|daar|thuis|hier)$/.test(z.l(i + 1)) && !z.isBijzin(i)) {
      const o = z.onderwerp(i + 2), v = o && i + 2 + o.n;
      if (o && v < z.n && z.l(i + 2) !== 'je' && (o.n === 1 || /^(?:mijn|onze|ons)$/.test(z.l(i + 2))) && z.past(v, o.soort) && !z.vormVan(v, 'vd') && !(z.vormVan(v, 'mv') && o.soort === 'ik') && !(o.n > 1 && I.lidwoord.has(z.l(v))))
        return { soort: 'v2', ...HELP.v2, plek: [i + 1, v], nl: ['Na ', { b: z.w(i + 1) }, ' komt eerst het werkwoord: ', { b: `${z.w(i + 1)} ${z.w(v)} ${z.stuk(i + 2, v - 1)}` }, '.'] };
    }
    if (/^['’]s$/i.test(z.t[0].ruw) && /^(?:morgens|ochtends|middags|avonds|nachts)$/.test(z.l(1))) begin.push(2);
    else if (!los(0)) { /* "Morgen, ik ...": een komma, dan niet */ }
    else if (VOOR1.test(z.l(0)) && !(OOK_VOEGWOORD.test(z.l(0)) && t.some((x) => x.komma))) begin.push(1);
    else if (VOOR_GROEP.test(z.l(0))) {
      for (let g = 1; g <= 4 && g < z.n; g++) {
        const x = z.l(g);
        const aanwijzend = g === 1 && /^(?:die|dat)$/.test(x) && I.lidwoord.has(z.l(2)); // "Op die dag", "Op dat moment"
        if (!los(g) || !z.kent(g) || (BIJZIN_WOORD.test(x) && !aanwijzend) || (I.ww.has(x) && !I.lidwoord.has(x))) break;
        if (!I.ww.has(x) || (I.lidwoord.has(x) && z.geenWw(g))) begin.push(g + 1); // "In het weekend fiets ik ...": fiets is hier het werkwoord
      }
    }
    // "Vorig jaar ik ga naar Parijs.": Vorig jaar ging ik
    const tijd = (b, w) => { const x = /\b(?:gisteren|vorige?|eergisteren)\b/i.test(z.stuk(0, b - 1)) && (I.vorm.get(w) || []).find((y) => /^(?:ik|hij|mv)$/.test(y.p)), vt = x && !/^(?:hebben|zijn|worden)$/.test(x.inf) && !I.vorm.get(w).some((y) => y.p === 'vt') && I.vt.get(x.inf); return vt ? vt[x.p === 'mv' ? 1 : 0] : w; };
    // "Morgen ik terugkom om twee uur.": het werkwoord gaat ook uit elkaar: kom ik om twee uur terug
    const uiteen = (v) => { const x = (I.vorm.get(z.l(v)) || []), y = x.length && x.every((q) => q.los) && x[0]; return y ? { ww: z.l(v).slice(y.los.length), los: y.los } : null; };
    for (const b of begin) {
      if (!los(b - 1) || !los(b) || b + 1 >= z.n || (z.l(b) === 'de' && z.l(b + 1) === 'dag') || (b > 1 && VOORZETSEL.has(z.l(b - 1)))) continue;
      const voor = z.stuk(0, b - 1);
      const tip = (goed) => ({ soort: 'v2', ...HELP.v2, nl: [...(/^(?:na|eerst)\b/i.test(voor) ? ['Eerst het werkwoord, dan de persoon: '] : ['Na ', { b: voor }, ' komt eerst het werkwoord: ']), { b: `${voor} ${goed}` }, '.'], plek: [0, b + 1] });
      const ond = z.l(b), ww = z.l(b + 1);
      if (ond === 'er' && /^(?:is|was|zijn|waren)$/.test(ww) && los(b + 1)) return tip(`${ww} er`);
      if (ond === 'het' && /^(?:is|was|wordt|regent|begint|duurt|kost|gaat)$/.test(ww) && los(b + 1)) return tip(`${ww} het`);
      if (PERSOON.test(ond)) {
        if (!persoonsvorm(ww, ond, I) || /,$/.test(t[b + 1].ruw)) continue;
        const u = uiteen(b + 1), j = z.einde(b + 1);
        if (u) { if (tel(b + 2, j).some((k) => !z.geenWw(k))) continue; return { ...tip(`${/^(?:je|jij)$/.test(ond) ? voorJij(u.ww, I) : u.ww} ${ond} ${j > b + 1 ? z.stuk(b + 2, j) + ' ' : ''}${u.los}`), plek: [0, j] }; }
        return tip(`${/^(?:je|jij)$/.test(ond) ? voorJij(ww, I) : tijd(b, ww)} ${ond}`);
      }
      // "Vandaag mijn zoon is ziek.": ook met mijn, onze, de of het
      const o = z.onderwerp(b);
      if (!o || o.n < 2 || !(/^(?:mijn|onze|ons)$/.test(ond) || (b === 1 && /^(?:de|het)$/.test(ond)))) continue;
      const v = b + o.n;
      if (v < z.n && z.past(v, o.soort) && !z.vormVan(v, 'vd') && !(o.soort === 'mv' && v === z.n - 1) && !I.lidwoord.has(z.l(v)) && !tel(v + 1, z.n - 1).some((k) => z.past(k, 'hij') && z.vormVan(k, 'hij') && !z.geenWw(k)) && !uiteen(v))
        return tip(`${z.w(v)} ${z.stuk(b, v - 1)}`);
    }
    if (/^(?:als|omdat|toen|wanneer|voordat|nadat|zodra)$/.test(z.l(0))) {
      const o1 = t.some((x) => x.komma) && !t.slice(0, -1).every((x, k) => !x.komma || t.slice(0, k + 1).filter((y) => z.isWw(t.indexOf(y))).length > 2) ? null : z.onderwerp(1);
      for (let k = o1 ? 3 + o1.n : z.n; k + 2 < z.n; k++) if (z.vormVan(k, 'mv') && !z.zn(k) && tel(1 + o1.n, k - 1).filter((q) => !z.geenWw(q) && !z.zn(q)).length === 1 && tel(1 + o1.n, k - 1).some((q) => MODAAL.has(z.l(q))) && /^(?:ik|hij|wij|we|u)$/.test(z.l(k + 1)) && MODAAL.has(z.l(k + 2)) && z.past(k + 2, z.onderwerp(k + 1).soort))
        return { soort: 'v2', ...HELP.v2, plek: [k, k + 2], nl: ['Schrijf een komma en dan eerst het werkwoord: ', { b: `${z.w(k)}, ${z.w(k + 2)} ${z.w(k + 1)}` }, '.'] };
      for (let k = o1 ? 2 + o1.n : z.n; k + 2 < z.n; k++) if (z.past(k, o1.soort) && !z.geenWw(k) && !z.heeftWw(1 + o1.n, k - 1) && /^(?:ik|hij|wij|we|u)$/.test(z.l(k + 1)) && z.past(k + 2, z.onderwerp(k + 1).soort) && !(z.l(k + 1) === 'ik' && z.vormVan(k + 2, 'mv')) && !z.vormVan(k + 2, 'vd') && !z.zn(k + 2) && !BIJWOORD.has(z.l(k + 2)) && !TOESTAND.has(z.l(k + 2)))
        return { soort: 'v2', ...HELP.v2, plek: [k, k + 2], nl: ['Schrijf een komma en dan eerst het werkwoord: ', { b: `${z.w(k)}, ${z.w(k + 2)} ${z.w(k + 1)}` }, '.'] };
    }
    // "Om op tijd te komen, ik ga met de fiets."
    if (z.l(0) === 'om' && los(0)) {
      const k = t.findIndex((x) => /,$/.test(x.ruw));
      if (k > 1 && k + 3 < z.n && z.l(k - 1) === 'te' && z.vormVan(k, 'mv')) {
        const o = z.onderwerp(k + 1, true) || (z.mv(k + 1) && !z.isWw(k + 1) && z.vast(k + 1) ? { n: 1, soort: 'mv' } : null), v = o && k + 1 + o.n;
        if (o && v < z.n && z.l(k + 1) !== 'je' && z.past(v, o.soort) && !z.vormVan(v, 'vd') && !(o.n > 1 && I.lidwoord.has(z.l(v)))) return { soort: 'v2', ...HELP.v2, plek: [k + 1, v], nl: ['De zin begint met ', { b: z.w(0) }, '. Dan komt na de komma meteen het werkwoord: ', { b: `${z.w(v)} ${z.stuk(k + 1, v - 1)}` }, '.'] };
      }
    }
    // "Als ik klaar ben, ik bel u."
    if (/^(?:als|omdat|toen|wanneer|voordat|nadat|terwijl|zodra|doordat|sinds)$/.test(z.l(0))) {
      const k = t.findIndex((x) => x.komma);
      if (k >= 0 && !/,$/.test(t[k].ruw)) return null; // een dubbele punt
      if (k > 1 && k + 3 < z.n && z.l(0) === 'omdat' && z.l(k + 1) === 'daarom' && z.isWw(k + 2)) return { ...schrijf('dubbel', z.stuk(k + 2, k + 3), z.stuk(k + 1, k + 3), HELP.dubbel), plek: [k + 1, k + 3] };
      if (k > 1 && k + 2 < z.n && z.isWw(k) && t.filter((x) => x.komma).length === 1) {
        const o = z.onderwerp(k + 1, true) || (z.mv(k + 1) && !z.isWw(k + 1) && z.vast(k + 1) ? { n: 1, soort: 'mv' } : null), v = o && k + 1 + o.n;
        if (o && v < z.n && z.l(k + 1) !== 'je' && z.past(v, o.soort) && !z.vormVan(v, 'vd') && !(o.n > 1 && I.lidwoord.has(z.l(v))) && !(z.l(k + 1) === 'jullie'))
          return { soort: 'v2', ...HELP.v2, plek: [k + 1, v], nl: ['De zin begint met ', { b: z.w(0) }, '. Dan komt na de komma meteen het werkwoord: ', { b: `${z.l(k + 1) === 'jij' ? voorJij(z.l(v), I) : z.w(v)} ${z.stuk(k + 1, v - 1)}` }, '.'] };
      }
    }
    return null;
  }

  const goedeVorm = (I, inf, soort) => (soort === 'ik' ? I.ik.get(inf) : soort === 'mv' ? inf : (soort === 'jij' && { zijn: 'bent', hebben: 'hebt', kunnen: 'kunt', willen: 'wilt', zullen: 'zult' }[inf]) || I.hij.get(inf));
  // ik heeft, hij heb, wij gaat, mijn man werk: het werkwoord past niet bij het onderwerp
  function vorm(z) {
    const I = z.I;
    const tip = (i, r, inf, soort) => { const g = goedeVorm(I, inf, soort); return g && g !== z.l(r) ? { ...schrijf('vorm', `${z.stuk(i, r - 1)} ${g}`, `${z.stuk(i, r - 1)} ${z.w(r)}`, HELP.vorm), plek: [i, r] } : null; };
    // ik + een vorm van hij, overal in de zin: "ik heeft", "ik is" (niet "mijn man en ik")
    for (let i = 0; i + 1 < z.n; i++) {
      if (z.l(i) !== 'ik' || !z.vast(i) || /^(?:dan|als|de|volgens|voor|met|van|bij)$/.test(z.l(i - 1))) continue;
      // "mijn man en ik": het werkwoord hoort dan bij twee mensen. "Ik sta op en ik maakt": wel een fout.
      if (/^(?:en|of)$/.test(z.l(i - 1)) && (z.zn(i - 2) || PERSOON.test(z.l(i - 2)) || (z.t[i - 2] && z.t[i - 2].naam) || i === 2) && !tel(0, i - 2).some((k) => z.isWw(k))) continue;
      const x = z.vormVan(i + 1, 'hij', 'jij');
      if (x && !x.los && !z.past(i + 1, 'ik') && !z.vormVan(i + 1, 'vd') && !I.lidwoord.has(z.l(i + 1)) && !(i > 0 && z.isWw(i - 1))) return tip(i, i + 1, x.inf, 'ik');
    }
    for (const i of starts(z)) {
      const o = z.onderwerp(i);
      if (!o || o.vreemd || /^(?:je|jullie)$/.test(z.l(i))) continue;
      if (i > 0 && o.n > 1 && z.l(i - 1) === 'en' && tel(0, i - 1).some((k) => MODAAL.has(z.l(k)))) continue; // "kan lezen en mijn gezin hebben"
      const r = i + o.n;
      if (r >= z.n || z.past(r, o.soort) || z.vormVan(r, 'vd', 'vt', 'vtm')) continue;
      const x = z.vormVan(r, 'ik', 'hij', 'mv', 'jij');
      if (!x || x.los || (o.n === 1 && /^(?:ik|jij|hij|wij|we)$/.test(z.l(r + 1))) || (o.n > 1 && (PERSOON.test(z.l(r + 1)) || z.onderwerp(r + 1, true, true) || (z.t[r + 1] && z.t[r + 1].naam)))) continue;
      const j = z.einde(i);
      // een tweede persoonsvorm verderop: dan is dit woord iets anders ("Hij werk zoekt")
      if (tel(r + 1, j).some((k) => !z.geenWw(k) && z.past(k, o.soort) && !z.vormVan(k, 'mv'))) continue;
      if (o.n > 1) {
        // "Mijn man werk in een winkel": alleen bij een mens, en niet "mijn huis werk" (huiswerk)
        if (!MENS.has(z.l(r - 1)) && !(z.t[r - 1].naam && MENS.has(z.l(r - 2))) && !(o.soort === 'mv' ? (z.vormVan(r, 'hij') && !z.zn(r) ? /./ : /^(?:heb|heeft|is|ben|ga|gaat|komt|kom|kan|wil|moet|mag)$/) : /^(?:heb|ben|ga|hebben|bent|word)$/).test(z.l(r))) continue;
        if (z.l(r) === 'zijn' && !(GETAL.has(z.l(r + 1)) || /^\d/.test(z.l(r + 1)) || TOESTAND.has(z.l(r + 1)) || /^(?:niet|heel|erg|in|op|al)$/.test(z.l(r + 1)))) continue; // "mijn zoon zijn fiets"
        if (o.soort === 'hij' && x.p === 'mv' && !/^(?:zijn|hebben|gaan|komen|werken|willen|kunnen|moeten|wonen)$/.test(z.l(r))) continue;
        if (o.soort === 'mv' && z.l(r) === 'eten') continue;
      }
      if (z.zn(r) && z.vast(r) && z.zn(r + 1)) continue;
      return tip(i, r, x.inf, o.soort === 'zij' ? 'hij' : o.soort);
    }
    // "Dat hang ervan af.": hangt
    if (/^(?:dat|dit|het)$/.test(z.l(0)) && z.vast(0) && z.n > 2) {
      const x = z.vormVan(1, 'ik');
      if (x && !x.los && !z.past(1, 'hij') && !z.zn(1) && !OOK_ZN.has(z.l(1)) && !z.vormVan(1, 'vd', 'mv') && !BIJV.has(z.l(1)) && !TOESTAND.has(z.l(1)) && /^[A-Za-zÀ-ÿ']/.test(z.t[2].ruw) && !PERSOON.test(z.l(2)) && !z.onderwerp(2, true, true) && !tel(2, z.einde(1)).some((k) => z.past(k, 'hij') && !z.geenWw(k))) return tip(0, 1, x.inf, 'hij');
    }
    return omgekeerd(z);
  }
  // "Jullie kunt komen.", "Ik hoop dat jullie tevreden bent."
  const JULLIE = { kunt: 'kunnen', hebt: 'hebben', bent: 'zijn', heeft: 'hebben', gaat: 'gaan', wilt: 'willen', moet: 'moeten', komt: 'komen', zult: 'zullen' };
  function jullie(z) {
    for (let i = 0; i + 1 < z.n; i++) {
      if (z.l(i) !== 'jullie' || !z.vast(i)) continue;
      const j = z.einde(i), k = JULLIE[z.l(i + 1)] ? i + 1 : BIJZIN.has(z.l(i - 1)) && JULLIE[z.l(j)] && !tel(i + 1, j - 1).some((q) => !z.geenWw(q)) ? j : 0;
      if (k && (k === i + 1 ? (i === 0 || GRENS.has(z.l(i - 1)) || !z.vast(i - 1)) && !z.onderwerp(k + 1) : true)) return { ...schrijf('vorm', JULLIE[z.l(k)], z.l(k), HELP.vorm), plek: [i, k], nl: ['Bij ', { b: 'jullie' }, ' hoort ', { b: JULLIE[z.l(k)] }, ', niet ', { b: z.l(k) }, '.'] };
    }
    return null;
  }

  // "Morgen word de auto gemaakt.": wordt. Niet als er een ik of je in de zin staat.
  function wordt(z) {
    if (z.t.some((x) => /^(?:ik|je|jij)$/.test(x.l))) return null;
    for (let i = 1; i + 2 < z.n; i++) {
      const goed = { word: 'wordt', heb: 'heeft', ga: 'gaat', kom: 'komt', vind: 'vindt' }[z.l(i)];
      const o = goed && z.vast(i) && /^(?:de|het|mijn|onze|ons)$/.test(z.l(i + 1)) && z.onderwerp(i + 1);
      if (o && o.n > 1 && o.soort === 'hij' && !/^(?:en|of|maar)$/.test(z.l(i - 1)) && !z.zn(i - 1)) return { ...schrijf('vorm', goed, z.l(i), HELP.vorm), plek: [i, i] };
    }
    return null;
  }

  // "Ik opsta om zeven uur.", "Het afhangt van het weer.": in een hoofdzin staat het losse deel achteraan
  function losDeel(z) {
    for (const i of starts(z)) {
      const o = z.onderwerp(i, true) || (naamVooraan(z, i) ? { n: 1, soort: 'hij' } : null), r = o && i + o.n;
      if (!o || /^(?:je|er)$/.test(z.l(i)) || r >= z.n || o.vreemd) continue;
      const vormen = z.I.vorm.get(z.l(r)) || [], x = vormen.find((v) => v.los && (o.soort === 'ik' ? v.p === 'ik' : o.soort === 'mv' ? v.p === 'mv' : /^(?:hij|mv)$/.test(v.p)));
      if (!x || !vormen.every((v) => v.los) || z.zn(r) || !z.vast(r) && r < z.n - 1) continue;
      if (o.soort === 'hij' && x.p === 'mv') continue;
      const j = z.einde(r);
      if (tel(r + 1, j).some((k) => !z.geenWw(k)) || z.isBijzin(i)) continue;
      return { soort: 'los', ...HELP.los, plek: [i, j], nl: ['Het woord ', { b: x.los }, ' staat aan het einde: ', { b: `${z.stuk(i, r - 1)} ${x.kern}${j > r ? ' ' + z.stuk(r + 1, j) : ''} ${x.los}` }, '.'] };
    }
    return null;
  }

  // "Ik ken iemand die heeft een auto.": die een auto heeft
  function dieZin(z) {
    for (let i = 1; i + 2 < z.n; i++) {
      if (z.l(i) !== 'die' || !z.vast(i) || !z.vast(i - 1) || !(z.zn(i - 1) || /^(?:iemand|iedereen|mensen|niemand)$/.test(z.l(i - 1)) || z.t[i - 1].naam)) continue;
      const mv = z.mv(i - 1), v = i + 1, j = z.einde(v);
      if (v >= j || !z.past(v, mv ? 'mv' : 'hij') || z.zn(v) || z.vormVan(v, 'vd') || !/^(?:een|geen|de|het|mijn|niet|veel|twee|drie|heel|erg)$/.test(z.l(v + 1)) || !z.alleBekend(v + 1, j) || tel(v + 1, j).some((k) => !z.geenWw(k))) continue;
      if (z.onderwerp(v + 1) && !/^(?:hebben|zijn)$/.test((z.vormVan(v, 'hij', 'mv', 'vt', 'vtm') || {}).inf)) continue; // "de auto die koopt de man"
      return { soort: 'bijzin', ...HELP.bijzin, plek: [i, j], nl: ['Na ', { b: `${z.w(i - 1)} die` }, ' staat het werkwoord aan het einde: ', { b: `die ${z.stuk(v + 1, j)} ${z.w(v)}` }, '.'] };
    }
    return null;
  }

  // het werkwoord vóór het onderwerp: "Soms helpt ik", "Morgen ga wij", "Vandaag kom hij", "Morgen komt jij"
  function omgekeerd(z) {
    for (const s0 of starts(z).slice(1)) if (VOOR1.test(z.l(s0)) && z.vast(s0) && z.vormVan(s0 + 1, 'mv') && !z.past(s0 + 1, 'ik') && z.l(s0 + 2) === 'ik' && z.vast(s0 + 1) && !z.zn(s0 + 1) && !z.vormVan(s0 + 1, 'vt', 'vd'))
      return { ...schrijf('vorm', `${goedeVorm(z.I, z.vormVan(s0 + 1, 'mv').inf, 'ik')} ik`, z.stuk(s0 + 1, s0 + 2), HELP.vorm), plek: [s0 + 1, s0 + 2] };
    for (let i = 1; i < z.n && i < 7; i++) {
      const s = z.l(i), r = i - 1;
      if (!/^(?:ik|hij|wij|jij)$/.test(s) || !z.vast(r) || !z.isWw(r) || z.zn(r)) continue;
      // vooraan staat niets, een tijd of plaats, of een groep met een voorzetsel, en geen ander onderwerp
      if (!(r === 0 || (r === 1 && VOOR1.test(z.l(0)) && z.vast(0)) || (r > 1 && VOOR_GROEP.test(z.l(0)) && z.alleBekend(0, r - 1) && !tel(0, r - 1).some((k) => PERSOON.test(z.l(k)) || GRENS.has(z.l(k)) || !z.vast(k) || !z.geenWw(k))))) return null;
      const soort = { ik: 'ik', hij: 'hij', wij: 'mv', jij: 'ik' }[s];
      const x = z.vormVan(r, 'ik', 'hij', 'mv', 'jij');
      if (!x || x.los || z.past(r, soort) || (s === 'jij' && (z.past(r, 'ik') || z.vormVan(r, 'jij'))) || z.vormVan(r, 'vt', 'vtm', 'vd') || (r === 0 && x.p === 'mv')) return null;
      if (s === 'jij' && /^(?:kan|wil|mag|zal)$/.test(z.l(r))) return null;
      const goed = s === 'jij' && x.inf === 'kunnen' ? 'kun' : goedeVorm(z.I, x.inf, soort);
      if (!goed || goed === z.l(r)) return null;
      const g = r === 0 ? goed[0].toUpperCase() + goed.slice(1) : goed;
      return { ...schrijf('vorm', `${g} ${z.w(i)}`, `${z.w(r)} ${z.w(i)}`, HELP.vorm), plek: [r, i] };
    }
    return null;
  }

  // "Heb een afspraak." / "Kan niet komen.": geen ik
  function wie(z) {
    for (let i = 1; i + 2 < z.n; i++) if (/^(?:want|omdat)$/.test(z.l(i)) && z.vast(i) && z.vast(i + 1) && /^(?:is|was)$/.test(z.l(i + 1)) && (TOESTAND.has(z.l(i + 2)) || BIJV.has(z.l(i + 2)) || /^(?:een|heel|te|niet|erg)$/.test(z.l(i + 2))))
      return { soort: 'wie', ...HELP.wie, plek: [i, i + 2], nl: ['Wie of wat? Schrijf ook ', { b: 'het' }, ': ', { b: z.l(i) === 'want' ? `want het ${z.stuk(i + 1, z.einde(i + 1))}` : `omdat het ${z.stuk(i + 2, z.einde(i + 1))} ${z.w(i + 1)}` }, '.'] };
    for (let i = 1; i + 2 < z.n; i++) if (/^(?:omdat|want)$/.test(z.l(i)) && z.vast(i) && /^(?:heb|heeft|ben)$/.test(z.l(i + 1)) && z.vast(i + 1) && !z.onderwerp(i + 2, true, true)) {
      const s = z.l(i + 1) === 'heeft' ? 'hij of zij' : 'ik';
      return { soort: 'wie', ...HELP.wie, plek: [i, i + 1], nl: ['Wie? Schrijf na ', { b: z.l(i) }, ' ook ', { b: s }, '.'] };
    }
    if (z.vraag || z.n < 2 || !z.vast(0)) return null;
    const a = z.l(0), b = z.l(1);
    if (a === 'is' && z.n > 2 && z.eind && !/\.\.\.?$/.test(z.t[z.n - 1].ruw) && /^(?:een|heel|erg|niet|te|mijn)$/.test(b) && !tel(1, z.n - 1).some((k) => z.isWw(k) || PERSOON.test(z.l(k)) || z.l(k) === 'het'))
      return { soort: 'wie', ...HELP.wie, plek: [0, 1], nl: ['Wie of wat? Schrijf ook ', { b: 'het' }, ': ', { b: `Het is ${z.stuk(1, z.einde(0))}` }, '.'] };
    if (PERSOON.test(b) || !z.kent(1)) return null;
    const ok = /^(?:heb|ben)$/.test(a) ? !/^(?:geduld|dan|toch)$/.test(b) : z.n > 2 && /^(?:kan|wil|moet|zal)$/.test(a) && (/^(?:niet|graag|helaas|met|naar|morgen|vandaag|om)$/.test(b) || !!z.vormVan(1, 'mv'));
    if (!ok || tel(1, z.einde(0)).some((k) => PERSOON.test(z.l(k)))) return null;
    return { soort: 'wie', ...HELP.wie, plek: [0, 1], nl: ['Wie? Schrijf ook ', { b: 'ik' }, ': ', { b: `Ik ${a} ${z.stuk(1, z.einde(0))}` }, '.'] };
  }

  // "Ik collega kan werken.", "Ik collega Stephen kan ...": mijn
  const MODAAL_EV = /^(?:kan|wil|mag|moet|zal|kon|wou|wilde|mocht|moest|zou)$/;
  // mensen: "Ik collega kan werken." (bij kan, wil, moet ... alleen een mens: "Ik auto kan rijden" is een andere fout)
  const MENS = set('man vrouw kind kinderen vader moeder ouders zoon dochter broer zus opa oma vriend vriendin buurman buurvrouw buren familie baby collega baas chef docent juf meester dokter huisarts tandarts leidinggevende hond kat');
  // duidelijk hij of zij (geen ik-vorm): "is", "heeft", "komt" (kom is ook een vorm), "gaat"
  const derdeVorm = (w, I) => /^(?:is|heeft|gaat|staat|slaat)$/.test(w) || (/t$/.test(w) && I.ww.has(w) && I.ww.has(w.slice(0, -1)));
  function mijn(z) {
    const I = z.I;
    if (z.l(0) !== 'ik' || !z.vast(0) || !z.vast(1) || z.n < 3) return null;
    const n = z.w(1);
    const naam = MENS.has(n) && z.t[2].naam && !I.ww.has(z.l(2)) && z.vast(2) ? 1 : 0;
    const ww = z.l(2 + naam);
    const ok = n === z.l(1) && I.lidwoord.has(n) && !I.ww.has(n) && !I.anders.has(n) && I.ww.has(ww) && (
      derdeVorm(ww, I) || (MENS.has(n) && (MODAAL_EV.test(ww) || (meervoudVorm(ww) && /^(?:kinderen|ouders|buren)$/.test(n)))));
    return ok ? { ...schrijf('mijn', `mijn ${n}`, `ik ${n}`, HELP.mijn), plek: [0, 2 + naam] } : null;
  }

  // de of het, ook deze / dit en onze / ons
  const ZIJN = /^(?:is|was|wordt|werd|blijft|bleef|zijn|waren|worden|werden)$/;
  // woorden met de én het (het soort, de soort), of die met dit lidwoord ook iets anders zijn ("in de weer")
  const TWEE_LIDWOORDEN = set('vuilnis bos plastic idee soort punt voetbal cv mobiel rooster kilo cao gym set weer liefst pak lid');
  function lidwoord(z) {
    const I = z.I, uit = [], laag = (i) => z.l(i);
    for (let i = 0; i + 1 < z.n; i++) {
      const lw = laag(i);
      if (!z.vast(i)) continue;
      const n = z.w(i + 1), goed = I.lidwoord.get(n);
      if (lw === 'de' && n === 'weer' && /^(?:is|was|wordt)$/.test(laag(i + 2))) { uit.push({ ...schrijf('lidwoord', 'het weer', 'de weer', HELP.lidwoord), plek: [i, i + 1], zet: [[i, 'het']] }); continue; }
      if (!goed || TWEE_LIDWOORDEN.has(n)) continue;
      if (lw === 'ons' && /^(?:bij|met|van|voor)$/.test(laag(i - 1)) && MASSA.has(n)) continue; // "bij ons koffie drinken"
      if (z.vast(i + 1) && i + 2 < z.n && I.lidwoord.has(laag(i + 2))) continue; // een samengesteld woord in twee delen
      if (lw === 'de' && n === 'huis' && laag(i - 1) === 'naar' && z.vast(i - 1)) { uit.push({ ...schrijf('huis', 'naar huis', 'naar de huis', HELP.huis), plek: [i - 1, i + 1] }); continue; }
      if (lw === 'de' || lw === 'het') {
        if (goed === lw) continue;
        if (I.anders.has(n) || (lw === 'het' && I.ww.has(n))) continue; // "Het spijt me", "Ik doe het morgen"
        // het als onderwerp bij een tijd: "Morgen is het vakantie.", "Ik denk dat het avond is." (niet "Het school is groot.")
        const naamIs = /^(?:is|was)$/.test(laag(i - 1)) && !z.mv(i + 1) && !/lijk$/.test(z.w(0)) && i > 1 && (z.t[i - 2].naam || (i === 2 && /^[A-Z]/.test(z.w(0)) && !VOOR1.test(z.l(0)) && !WEEKDAG.has(z.l(0)) && !MAAND.has(z.l(0)))) && !/^(?:dag|nacht|avond|ochtend|middag|vakantie|tijd|zomer|winter|lente|herfst|oorlog|markt|pauze|kerst|verjaardag)$/.test(n); // "Utrecht is het stad waar ..."
        if (lw === 'het' && !naamIs && (ZIJN.test(laag(i - 1)) || (i > 0 && !/^(?:en|maar|want|dus)$/.test(laag(i - 1)) && ZIJN.test(laag(i + 2))))) continue;
        // het als onderwerp in een bijzin: "omdat het tijd kost", "Ik denk niet dat het zin heeft."
        if (lw === 'het' && i > 0 && BIJZIN_WOORD.test(laag(i - 1)) && /^(?:kost|kostte|geeft|gaf|vraagt|vroeg|heeft|had)$/.test(laag(i + 2))) continue;
        uit.push({ ...schrijf('lidwoord', `${goed} ${n}`, `${lw} ${n}`, HELP.lidwoord), plek: [i, i + 1], zet: [[i, goed]] });
      } else if (/^(?:elke|elk|iedere|ieder|welke|welk)$/.test(lw)) {
        if ((/e$/.test(lw) ? 'de' : 'het') === goed || z.mv(i + 1) || I.anders.has(n) || (I.ww.has(n) && !I.enkel.has(n))) continue;
        uit.push({ ...schrijf('lidwoord', `${{ elke: 'elk', elk: 'elke', iedere: 'ieder', ieder: 'iedere', welke: 'welk', welk: 'welke' }[lw]} ${n}`, `${lw} ${n}`, HELP.lidwoord), plek: [i, i + 1] });
      } else if (/^(?:deze|onze|dit|ons)$/.test(lw)) {
        const mis = (/^(?:deze|onze)$/.test(lw) && goed === 'het') || (/^(?:dit|ons)$/.test(lw) && goed === 'de' && (i === 0 || VOORZETSEL.has(laag(i - 1))));
        if (!mis || I.anders.has(n) || (I.ww.has(n) && !I.enkel.has(n)) || z.mv(i + 1) || n === 'eten') continue;
        uit.push({ ...schrijf('lidwoord', `${{ deze: 'dit', dit: 'deze', onze: 'ons', ons: 'onze' }[lw]} ${n}`, `${lw} ${n}`, HELP.lidwoord), plek: [i, i + 1] });
      }
    }
    return uit;
  }

  // "de nieuwe huis", "onze oude huis", "in het nieuwe auto": het lidwoord hoort bij het woord na het bijvoeglijk naamwoord
  function lidwoordVer(z) {
    const I = z.I, uit = [];
    for (let i = 0; i + 2 < z.n; i++) {
      const lw = z.l(i), a = z.l(i + 1), n = z.l(i + 2), g = I.lidwoord.get(n);
      if (!/^(?:de|het|deze|dit|onze|ons)$/.test(lw) || !MET_E.has(a) || /^(?:vorige|volgende|andere|vrije)$/.test(a) || !z.vast(i) || !z.vast(i + 1) || !g || z.mv(i + 2) || TWEE_LIDWOORDEN.has(n) || z.t[i + 2].naam || n === 'eten') continue;
      if ((I.anders.has(n) || I.ww.has(n)) && !I.enkel.has(n) || (z.vast(i + 2) && z.zn(i + 3))) continue;
      const hoort = /^(?:de|deze|onze)$/.test(lw) ? 'de' : 'het';
      if (g === hoort || (hoort === 'het' && !(i === 0 || VOORZETSEL.has(z.l(i - 1))))) continue; // "Ik heb het vorige week gezien"
      const goed = { de: 'het', het: 'de', deze: 'dit', dit: 'deze', onze: 'ons', ons: 'onze' }[lw];
      uit.push({ ...schrijf('lidwoord', `${goed} ${a} ${n}`, z.stuk(i, i + 2), HELP.lidwoord), plek: [i, i + 2], zet: [[i, goed]] });
    }
    return uit;
  }

  // "een grote huis", "een mooi auto", "de groot tafel"
  function bijvoeglijk(z) {
    const I = z.I;
    for (let i = 1; i + 1 < z.n; i++) {
      const a = z.l(i), n = z.l(i + 1), lw = I.lidwoord.get(n);
      if (!z.vast(i) || !z.vast(i - 1) || !lw || TWEE_LIDWOORDEN.has(n) || n === 'eten' || (/^(?:muziek|informatie|hulp|natuur|ruimte)$/.test(n) && z.l(i - 1) === 'een') || z.t[i].naam || (z.vast(i + 1) && z.zn(i + 2)) || (I.anders.has(n) && !I.enkel.has(n)) || z.mv(i + 1)) continue;
      let d = i - 1;
      while (d > 0 && /^(?:heel|erg|te|zeer)$/.test(z.l(d))) d--;
      const bep = z.l(d);
      const tip = (goed) => ({ ...schrijf('bijv', `${z.stuk(d, i - 1)} ${goed} ${n}`, z.stuk(d, i + 1), HELP.bijv), plek: [d, i + 1], zet: [[i, goed]] });
      if (/^(?:een|geen)$/.test(bep) && MET_E.has(a) && lw === 'het') return tip(MET_E.get(a));
      if (/^(?:een|geen|de|deze|mijn|onze|jouw|uw)$/.test(bep) && BIJV.has(a) && lw === 'de' && n !== 'mens' && !((MENS.has(n) || BEROEP.has(n) || /^(?:leraar|lerares|leerling|student|klant)$/.test(n)) && /^(?:goed|oud|groot|jong|slecht)$/.test(a)) && n !== 'persoon' && !(bep !== 'een' && bep !== 'geen' && I.ww.has(n) && !I.enkel.has(n))) return tip(BIJV.get(a));
    }
    return null;
  }

  // "Ik heb afspraak.", "Ik zoek sleutel.", "Ik ga naar dokter.", "met auto": een, de, het of mijn ontbreekt
  // na zoeken, zien ... hoort hier meestal de; bij de andere woorden een
  const LIEVER_DE = set('krant sleutel dokter huisarts tandarts docent juf gemeente kat deur keuken badkamer douche verwarming container receptie lift kraan koelkast wasmachine vloer muur');
  const GEEFT_IETS = set(`heb hebt heeft hebben had hadden wil wilt willen zoek zoekt zoeken koop koopt kopen kocht maak maakt maken krijg krijgt krijgen kreeg zie ziet zien zag neem neemt nemen nam
    schrijf schrijft schreef stuur stuurt stuurde lees leest las pak pakt huur huurt vind mis bezoek bezoekt repareer verkoop verkoopt verkocht breng brengt bracht open opent sluit poets maakte leen leent draag draagt
    geef geeft geven gaf leg legt leggen legde zet zetten ruim ruimt ruimen wast wassen veeg veegt vegen`);
  const LOS_ACHTER = /^(?:schoon|op|dicht|open|klaar|weg|uit|aan|af|leeg|mee|terug|neer|in)$/;
  // hoort het losse deel p bij dit werkwoord? schoon + maakt: schoonmaken
  const hoortLos = (I, p, w) => !!w && DEEL.has(p) && (I.vorm.get(p + w) || []).some((x) => x.los === p);
  // een naam aan het begin: "Anna maakt ...", "Tom doet ...". Het eerste woord heeft altijd een hoofdletter, dus alleen een onbekend woord.
  // waar begint het onderwerp dat meteen voor woord i staat? "ik", "Tom", "mijn man": die plaats, anders i zelf
  const voorWw = (z, i) => { if (PERSOON.test(z.l(i + 1)) && !PERSOON.test(z.l(i - 1))) return i; /* "Aan het eind van mijn verslag wil ik ..." */ for (let q = Math.max(0, i - 4); q < i; q++) { const o = z.onderwerp(q, true); if (o && q + o.n === i && z.vast(i - 1)) return VOORZETSEL.has(z.l(q - 1)) ? i : q; } return naamVooraan(z, i - 1) ? i - 1 : i; };
  const naamVooraan = (z, i) => i === 0 && z.vast(0) && /^[A-ZÀ-Ý][a-zà-ÿ]+$/.test(z.w(0)) && !Zin.bekend(z.l(0), z.I);
  function mist(z) {
    const I = z.I, uit = [], metLw = (n) => (LIEVER_DE.has(n) ? `${I.lidwoord.get(n)} ${n}` : `een ${n}`);
    // "Verwarming in mijn woning is kapot.", "Kinderen van mijn broer spelen buiten."
    if (z.eind && z.vast(0) && (!z.isWw(0) || (z.l(1) === 'van' && BEZIT.has(z.l(2)) && I.enkel.has(z.l(0))))) {
      const n = z.l(0), o = /^(?:in|van|op|bij)$/.test(z.l(1)) && z.onderwerp(2);
      if (o && o.n > 1 && ((I.enkel.has(n) && !/^(?:vraag|antwoord|feest)$/.test(n) && z.past(2 + o.n, 'hij')) || (z.mv(0) && z.l(1) === 'van' && BEZIT.has(z.l(2)) && z.past(2 + o.n, 'mv')))) {
        const lw = z.mv(0) ? 'de' : I.lidwoord.get(n);
        uit.push({ ...schrijf('mist', `${lw[0].toUpperCase()}${lw.slice(1)} ${n}`, z.w(0), HELP.mist), plek: [0, 0] });
      }
    }
    // het onderwerp zonder lidwoord: "Dokter zegt dat ...", "maar woonkamer is groot"
    for (const i of [0, ...tel(1, z.n - 3).filter((k) => (/^(?:want|maar|omdat|en)$/.test(z.l(k)) || (z.l(k) === 'dat' && /^(?:denk|denkt|zeg|zegt|weet|hoop|hoopt)$/.test(z.l(k - 1)))) && z.vast(k)).map((k) => k + 1)]) {
      const n = z.l(i), v = z.vormVan(i + 1, 'hij');
      if (!I.enkel.has(n) || !v || !z.vast(i) || !z.eind || PERSOON.test(z.l(i + 2)) || z.zn(i + 1) || /^(?:juf|vraag|reden|antwoord|feest|man|vrouw|week|dag|bericht|land|kok|post)$/.test(n) || z.isWw(i) || (i > 0 && z.t[i].naam)) continue;
      if (i > 1 && z.l(i - 1) === 'en' && (z.zn(i - 2) || !tel(0, i - 2).some((k) => z.isWw(k)))) continue; // "mijn broer en zus gaan"
      const groot = (x) => (i === 0 ? x[0].toUpperCase() + x.slice(1) : x);
      uit.push({ ...schrijf('mist', `${groot(I.lidwoord.get(n))} ${n}`, `${z.w(i)}`, HELP.mist), plek: [i, i] });
    }
    for (let i = 1; i < z.n; i++) {
      const n = z.l(i), lw = I.lidwoord.get(n);
      if (!lw || z.t[i].naam || !z.vast(i - 1)) continue;
      // "Ik heb nieuwe baan.", "Het is mooie stad.", "in klein dorp"
      const a = z.l(i - 1), kern = I.enkel.has(n) || n === 'idee' || TELT.has(n);
      // "Jij maakt schoon kassa.": schoon hoort bij het werkwoord (schoonmaken), niet bij de kassa. De plaats van schoon: losTeVroeg().
      const vroeg = i > 1 && z.vast(i - 2) && a !== 'op' && a !== 'in' && a !== 'uit' && a !== 'aan' && hoortLos(I, a, z.l(i - 2)) && (PERSOON.test(z.l(i - 3)) || z.zn(i - 3) || naamVooraan(z, i - 3));
      if (vroeg) { if (I.enkel.has(n) && (i === z.n - 1 || !z.vast(i) || VOORZETSEL.has(z.l(i + 1)))) uit.push({ soort: 'mist', ...HELP.mist, plek: [i, i], zet: [[i, `${lw} ${n}`]], nl: ['Schrijf ', { b: `${lw} ${n}` }, ', niet ', { b: n }, '.'] }); continue; }
      if (kern && i > 1 && !/^(?:vorige?|volgende?|ander|vrije?|verschillende|sommige)$/.test(a) && !(a === 'andere' && !(PERSOON.test(z.l(i - 3)) || /^(?:graag|naar)$/.test(z.l(i - 2)))) && (BIJV.has(a) || MET_E.has(a)) && z.vast(i - 2) && (i === z.n - 1 || !z.vast(i) || VOORZETSEL.has(z.l(i + 1)) || /^(?:en|want|maar|omdat|of|waar)$/.test(z.l(i + 1)) || (z.vormVan(i + 1, 'mv') && !z.zn(i + 1)))) {
        let v = i - 2;
        while (v > 0 && /^(?:heel|erg|nu|ook|nog|graag)$/.test(z.l(v))) v--;
        const zijn = /^(?:is|was)$/.test(z.l(v)) && (/^(?:het|dit|dat|er|hij|zij)$/.test(z.l(v - 1)) || z.zn(v - 1) || /^[A-Z]/.test(z.w(v - 1)));
        const vz = (/^(?:in|met|bij|naar|van)$/.test(z.l(v)) || (/^(?:op|voor|aan)$/.test(z.l(v)) && !/^(?:dag|nacht|groet|avond)$/.test(n))) && a !== 'eigen' && v === i - 2 && !/^(?:dag|week|man|vrouw|mens|kaart|maat|keer|bed|ei|persoon|fout)$/.test(n);
        if (zijn || vz || (GEEFT_IETS.has(z.l(v)) && v > 0 && (PERSOON.test(z.l(v - 1)) || z.zn(v - 1)) && !LOS_GOED.has(n))) {
          const g = lw === 'het' || n === 'idee' ? MET_E.get(a) || a : BIJV.get(a) || a;
          const q = /^(?:heel|erg)$/.test(z.l(i - 2)) ? i - 2 : i - 1; // "een heel mooie stad"
          uit.push({ ...schrijf('mist', `een ${q < i - 1 ? `${z.l(q)} ` : ''}${g} ${n}`, z.stuk(q, i), HELP.mist), plek: [q, i], zet: q < i - 1 ? [[q, `een ${z.l(q)}`], [i - 1, g]] : [[i - 1, `een ${g}`]] });
          continue;
        }
      }
      const na = z.l(i + 1), deel = LOS_ACHTER.test(na) && (i + 1 === z.n - 1 || !z.vast(i + 1) || (VOORZETSEL.has(z.l(i + 2)) && hoortLos(I, na, z.l(i - 1)))), einde = i === z.n - 1 || !z.vast(i) || deel; // "Ik maak keuken schoon.", "Anna maakt kassa schoon na het werk.": het losse deel aan het einde
      // erachter: het einde, een werkwoord, een voorzetsel of een bijwoord. Niet een naam, een getal of nog een zelfstandig naamwoord (naar dokter Smit, bus 5, huis werk)
      if (!einde && (z.t[i + 1].naam || /^\d/.test(na) || (z.zn(i + 1) && !z.isWw(i + 1)) || !(z.isWw(i + 1) || VOORZETSEL.has(na) || BIJWOORD.has(na) || GRENS.has(na) || PERSOON.test(na) || BEPALER.has(na) || (MET_E.has(na) && z.mv(i + 2))))) continue;
      const vz = z.l(i - 1);
      if (NA_VOORZETSEL[vz] && (NA_VOORZETSEL[vz].has(n) || (RUIM[vz] && I.enkel.has(n) && !RUIM[vz].has(n) && !BEROEP.has(n)))) {
        if (!einde && (na === 'tot' || (/^(?:en|of)$/.test(na) && !z.isWw(i + 2) && !PERSOON.test(z.l(i + 2))))) continue; // "van winkel tot winkel", "met trein en bus"
        if (z.l(i - 2) === n) continue; // "van deur tot deur"
        if (n === 'werk' && !z.isWw(i - 2) && !PERSOON.test(z.l(i - 2))) continue; // "kans op werk"
        const goed = vz === 'in' && n === 'kantoor' ? 'op kantoor' : MENS.has(n) && !/^(?:dokter|huisarts|tandarts|baas|docent|juf)$/.test(n) ? `${vz} mijn ${n}` : (vz === 'in' && /^(?:fabriek|restaurant|hotel|magazijn)$/.test(n)) || (vz === 'naar' && n === 'film') ? `${vz} een ${n}` : `${vz} ${lw} ${n}`;
        uit.push({ ...schrijf('mist', goed, `${vz} ${n}`, HELP.mist), plek: [i - 1, i], zet: goed.startsWith(vz) ? [[i, goed.slice(vz.length + 1)]] : [[i - 1, 'op']] });
        continue;
      }
      if (!I.enkel.has(n) || LOS_GOED.has(n) || (BEROEP.has(n) && /^(?:worden|werden|zijn)$/.test(na))) continue;
      let v = i - 1;
      while (v > 0 && z.vast(v - 1) && (/^(?:nu|vandaag|morgen|ook|graag|nog|al|om|uur|half|(?:maan|dins|woens|donder|vrij|zater|zon)dag|vanavond|vanmiddag|\d+)$/.test(z.l(v)) || GETAL.has(z.l(v)))) v--;
      const er = /^(?:is|staat|ligt|hangt)$/.test(z.l(v)) && /^(?:er|dit|hier|daar)$/.test(z.l(v - 1)) && !BEROEP.has(n);
      const jij = v === i - 1 && i > 1 && /^(?:jij|u|hij|wij|ik)$/.test(z.l(v)) && (GEEFT_IETS.has(z.l(v - 1)) || (deel && hoortLos(I, na, z.l(v - 1)))) && z.vast(v - 1);
      if (er || jij) { if (!(!einde && /^(?:en|of)$/.test(na))) { const g = jij && deel && na !== 'mee' ? `${lw} ${n}` : metLw(n); uit.push({ soort: 'mist', ...HELP.mist, plek: [i, i], zet: [[i, g]], nl: ['Schrijf ', { b: g }, ', niet ', { b: n }, '.'] }); } continue; }
      const samen = deel && hoortLos(I, na, z.l(v)); // "Ik vul formulier in.", "Hij hangt jas op.": invullen, ophangen
      if (!(GEEFT_IETS.has(z.l(v)) || samen) || v === 0 || !z.vast(v)) continue;
      if (/^(?:open)$/.test(z.l(v)) && !/^(?:ik)$/.test(z.l(v - 1))) continue;
      if (!PERSOON.test(z.l(v - 1)) && !z.zn(v - 1) && !z.t[v - 1].naam && !(samen && naamVooraan(z, v - 1))) continue; // het onderwerp staat voor het werkwoord
      if (!einde && /^(?:en|of)$/.test(na)) continue;
      // "Ik maak kamer schoon.", "Ik doe deur dicht.": het gaat om een ding dat er al is, dus de of het
      const goed = LOS_ACHTER.test(na) && na !== 'mee' ? `${lw} ${n}` : metLw(n);
      uit.push({ soort: 'mist', ...HELP.mist, plek: [i, i], zet: [[i, goed]], nl: ['Schrijf ', { b: goed }, ', niet ', { b: n }, '.'] });
    }
    return uit;
  }

  // "twee kind", "veel vriend", "3 dag"
  function getal(z) {
    const I = z.I;
    for (let i = 0; i + 1 < z.n; i++) {
      if (GETAL.has(z.l(i)) || /^\d+$/.test(z.l(i))) if (z.l(i + 1) === 'jaren' && z.l(i + 2) === 'oud') return { ...schrijf('getal', `${z.w(i)} jaar oud`, z.stuk(i, i + 2), HELP.jaar), plek: [i, i + 2] };
      const kort = BIJV.has(z.l(i + 1)) && z.vast(i + 1) && I.enkel.has(z.l(i + 2)) && !I.enkel.has(z.l(i + 1)); // "twee klein kind": kleine kinderen
      const b = (MET_E.has(z.l(i + 1)) && z.vast(i + 1)) || kort ? 1 : 0; // "veel aardige mens"
      const g = z.l(i), n = z.l(i + 1 + b), mv = I.enkel.get(n);
      if (!mv || MAAT.has(n) || !z.vast(i) || z.t[i + 1 + b].naam) continue;
      const cijfer = /^\d{1,3}$/.test(g) && +g > 1;
      if (!cijfer && !GETAL.has(g) && !/^(?:veel|alle|paar|weinig|hoeveel|sommige)$/.test(g)) continue;
      if (g === 'sommige' && z.l(i - 1) === 'een') continue;
      if (g === 'vier' && (i === 0 || /^(?:ik|je|jij)$/.test(z.l(i - 1)))) continue; // "Ik vier feest"
      if (cijfer && !(z.isWw(i - 1) || /^(?:met|en|van|voor|al|nog|de|mijn|over|na|zijn|onze)$/.test(z.l(i - 1)))) continue; // "klas 3 docent"
      if (g === 'paar') { if (z.l(i - 1) !== 'een') continue; return { ...schrijf('getal', `een paar ${b ? z.w(i + 1) + ' ' : ''}${mv}`, z.stuk(i - 1, i + 1 + b), HELP.getal), plek: [i - 1, i + 1 + b], zet: [[i + 1 + b, mv]] }; }
      if (/^(?:veel|weinig)$/.test(g) && (LOS_GOED.has(n) || (n === 'vraag' && z.l(i + 2 + b) === 'naar'))) continue;
      if (!/^(?:week|dag|maand)$/.test(n) && z.vast(i + 1 + b) && i + 2 + b < z.n && z.zn(i + 2 + b) && !z.isWw(i + 2 + b)) continue;
      const bv = b ? (kort ? BIJV.get(z.l(i + 1)) : z.w(i + 1)) + ' ' : '';
      return { ...schrijf('getal', `${z.w(i)} ${bv}${mv}`, `${z.stuk(i, i + b)} ${n}`, HELP.getal), plek: [i, i + 1 + b], zet: [[i + 1 + b, mv], ...(kort ? [[i + 1, BIJV.get(z.l(i + 1))]] : [])] };
    }
    return null;
  }

  // "Ik heb nooit niet tijd.", "nooit geen", "geen ... niet"
  function dubbelNee(z) {
    const alleen = (goed, weg, i, j) => ({ soort: 'nee', ...HELP.nee, plek: [i, j], nl: ['Schrijf alleen ', { b: goed }, ', zonder ', { b: weg }, '.'] });
    for (let i = 0; i + 1 < z.n; i++) {
      if (/^(?:geen|niet)$/.test(z.l(i)) && z.vast(i) && /^(?:niets|niemand|nooit)$/.test(z.l(i + 1))) return alleen(z.l(i + 1), z.l(i), i, i + 1);
      if (/^(?:nooit|niemand|niets|nergens)$/.test(z.l(i)) && z.vast(i) && /^(?:niet|geen)$/.test(z.l(i + 1))) {
        return alleen(z.l(i), z.l(i + 1), i, i + 1);
      }
      if (z.l(i) === 'geen' && z.vast(i) && z.zn(i + 1) && z.vast(i + 1) && z.l(i + 2) === 'niet') return alleen('geen', 'niet', i, i + 2);
    }
    return null;
  }

  // "Ik heb naar huis gegaan": zijn. "Ik ben gewerkt": hebben.
  const MET_ZIJN = set('gegaan gekomen gebleven geweest geworden gebeurd opgestaan aangekomen teruggekomen gevallen meegegaan weggegaan thuisgekomen opgegroeid gegroeid gevlucht verhuisd vertrokken geboren getrouwd');
  const MET_HEBBEN = set('gewerkt geslapen gehad gewoond gegeten gewacht gespeeld gestudeerd gepraat gesproken gedronken gelezen gekookt gezegd gedacht gekeken geluisterd gebeld gedaan');
  const NAAR_ZIJN = { heb: 'ben', hebt: 'bent', heeft: 'is', hebben: 'zijn', had: 'was', hadden: 'waren' };
  function hulpwerkwoord(z) {
    for (let i = 0; i + 1 < z.n; i++) {
      const naar = NAAR_ZIJN[z.l(i)], terug = /^(?:ik|wij|we)$/.test(z.l(i - 1)) && { ben: 'heb', zijn: 'hebben' }[z.l(i)];
      if (!(naar || terug) || !z.vast(i)) continue;
      const j = z.einde(i), v = tel(i + 1, j).find((k) => (naar ? MET_ZIJN : MET_HEBBEN).has(z.l(k)));
      if (v && /^(?:word|wordt|worden|werd|werden)$/.test(z.l(v + 1))) continue; // "geboren worden"
      if (!v || tel(i + 1, v - 1).some((k) => z.vormVan(k, 'vd') && !z.geenWw(k))) continue;
      return { soort: naar ? 'hulp' : 'werk', ...(naar ? HELP.hulp : HELP.werk), plek: [i, v], nl: ['Bij ', { b: z.w(v) }, ' hoort ', { b: naar || terug }, ', niet ', { b: z.l(i) }, '.'] };
    }
    return null;
  }

  // "Ik heb 30 jaar.": ben. "Ik wil niet te komen": zonder te. "U hoeft niet komen": met te.
  function klein(z) {
    const uit = [];
    for (let i = 0; i + 1 < z.n; i++) {
      if (NAAR_ZIJN[z.l(i)] && z.vast(i) && (/^\d{1,2}$/.test(z.l(i + 1)) || GETAL.has(z.l(i + 1))) && z.l(i + 2) === 'jaar' && (i + 2 === z.n - 1 || !z.vast(i + 2) || /^(?:oud|en)$/.test(z.l(i + 3))) && i > 0)
        uit.push({ ...schrijf('leeftijd', `${z.w(i - 1)} ${NAAR_ZIJN[z.l(i)]} ${z.stuk(i + 1, i + 2)}`, z.stuk(i - 1, i + 2), HELP.leeftijd), plek: [i, i + 2] });
      // te na kan, wil, moet, mag
      if (z.l(i) === 'te' && z.vormVan(i + 1, 'mv') && !z.vast(i + 1) | (i + 1 === z.n - 1)) {
        let k = i - 1;
        while (k > 0 && /^(?:niet|graag|ook|morgen|vandaag|ik|je|jij|u|hij|wij|we)$/.test(z.l(k))) k--;
        if (MODAAL.has(z.l(k)) && z.vast(k)) uit.push({ ...schrijf('te', `${z.stuk(k, i - 1)} ${z.w(i + 1)}`, z.stuk(k, i + 1), HELP.te), plek: [k, i + 1] });
      }
      if (/^(?:hoef|hoeft|hoeven)$/.test(z.l(i))) {
        const j = z.einde(i);
        if (j > i + 1 && z.vormVan(j, 'mv') && !z.geenWw(j) && !z.zn(j) && tel(i + 1, j - 1).some((k) => z.l(k) === 'niet') && !tel(i + 1, j - 1).some((k) => z.l(k) === 'te' || !z.geenWw(k))) uit.push({ ...schrijf('hoeven', `${z.w(j - 1)} te ${z.w(j)}`, z.stuk(j - 1, j), HELP.hoeven), plek: [i, j] });
      }
      const a = z.l(i), b = z.l(i + 1);
      if (!z.vast(i)) continue;
      if (/^(?:in|om|aan)$/.test(a) && WEEKDAG.has(b) && !(a === 'om' && z.omTe(i)) && !(a === 'aan' && z.t.some((x) => /^(?:denk|denkt|denken|dacht|dachten)$/.test(x.l)))) uit.push({ ...schrijf('tijd', `op ${b}`, `${z.w(i)} ${b}`, HELP.tijd), plek: [i, i + 1] });
      if (/^(?:op|om|aan)$/.test(a) && MAAND.has(b)) uit.push({ ...schrijf('tijd', `in ${b}`, `${z.w(i)} ${b}`, HELP.tijd), plek: [i, i + 1] });
      if (a === 'op' && (GETAL.has(b) || /^\d{1,2}(?:[.:]\d\d)?$/.test(b)) && z.l(i + 2) === 'uur' && (i + 2 === z.n - 1 || !z.vast(i + 2) || VOORZETSEL.has(z.l(i + 3)))) uit.push({ ...schrijf('tijd', `om ${z.w(i + 1)} uur`, z.stuk(i, i + 2), HELP.tijd), plek: [i, i + 2] });
      if (a === 'om' && (GETAL.has(b) || /^\d+$/.test(b)) && z.l(i + 2) === 'uren') uit.push({ ...schrijf('getal', `${z.w(i + 1)} uur`, z.stuk(i + 1, i + 2), HELP.jaar), plek: [i + 1, i + 2] });
      if (/^(?:naar|in)$/.test(a) && b === 'thuis') uit.push({ ...schrijf('huis', a === 'naar' ? 'naar huis' : 'thuis', `${a} thuis`, HELP.huis), plek: [i, i + 1] });
    }
    return uit;
  }

  // "Mijn moeder zij woont ook in Utrecht."
  function dubbelOnderwerp(z) {
    const o = z.onderwerp(0);
    if (!o || o.n < 2 || !/^(?:hij|zij|ze|wij|we)$/.test(z.l(o.n)) || !z.vast(o.n) || !z.past(o.n + 1, o.soort)) return null;
    return { ...schrijf('dubbel', `${z.stuk(0, o.n - 1)} ${z.w(o.n + 1)}`, z.stuk(0, o.n + 1), HELP.dubbel), plek: [0, o.n + 1] };
  }

  // het tweede werkwoord achteraan: "Ik wil lenen jouw auto.", "Ik kan niet vinden mijn rijbewijs.", "Ik heb gekocht een auto.", "Ik heb nodig een paspoort."
  const TIJDWOORD = set('dag dagen week weken maand maanden jaar jaren keer uur uren weekend avond ochtend middag nacht zomer winter minuut minuten kwartier beetje moment');
  function tweedeWerkwoord(z) {
    for (let i = 0; i + 2 < z.n; i++) {
      const modaal = MODAAL.has(z.l(i)) || (/^(?:ga|gaat|gaan)$/.test(z.l(i)) && /^(?:een|mijn|het|de)$/.test(z.l(i + 2)) && /^(?:kopen|maken|lenen|halen|betalen|zoeken|schrijven|lezen|sturen|koken|eten|drinken|bezoeken|huren|bellen|verkopen|bestellen|repareren)$/.test(z.l(i + 1))), hulp = NAAR_ZIJN[z.l(i)];
      if (!(modaal || hulp) || !z.vast(i)) continue;
      const j = z.einde(i);
      // tussen de twee werkwoorden alleen het onderwerp en kleine woorden
      let v = i + 1;
      while (v < j && z.vast(v) && (PERSOON.test(z.l(v)) || /^(?:niet|graag|ook|nu|morgen|vandaag|gisteren|nog|al|alstublieft|even|alsjeblieft|snel|mij|me|hem)$/.test(z.l(v)) || z.t[v].naam)) v++;
      const nodig = hulp && z.l(v) === 'nodig';
      if (!(nodig || z.vormVan(v, modaal ? 'mv' : 'vd')) || v >= j || !z.vast(v) || (z.zn(v) && !z.vormVan(v, 'mv')) || (modaal && z.l(v) === 'zijn') || (z.l(i) === 'wil' && z.l(v) === 'zeggen') || z.vormVan(v + 1, 'mv') || (/^(?:proberen|beginnen|vergeten|durven)$/.test(z.l(v)) && tel(v, z.n - 1).some((k) => z.l(k) === 'te'))) continue;
      // erachter: het lijdend voorwerp (jouw auto, een film), of na gaan de plaats (naar de markt, met mij naar ...)
      const eerste = z.l(v + 1);
      if (tel(v + 1, j).some((k) => (!z.geenWw(k) && !z.zn(k)) || (z.l(k) === 'te' && eerste !== 'iets')) || !z.alleBekend(v + 1, j)) continue;
      // het, iemand, mij: "hij moet proberen het", "kunt u zeggen mij"
      if ((/^(?:het|hem|iemand|alles|mij|jou)$/.test(eerste) || (eerste === 'iets' && z.l(v + 2) === 'te')) && !(eerste === 'het' && z.zn(v + 2)) && (v + 1 === j || !z.vast(v + 1) || !z.zn(v + 2)) && modaal && !BIJV.has(z.l(v + 2))) {
        const b = voorWw(z, i);
        return { soort: 'laatste', ...HELP.laatste, plek: [i, j], nl: ['Het woord ', { b: z.l(v) }, ' staat aan het einde: ', { b: `${z.stuk(b, v - 1)} ${eerste === 'iets' ? z.stuk(v + 1, Math.min(j, v + 3)) : z.w(v + 1)} ${z.w(v)}` }, '.'] };
      }
      const TRANS = /^(?:kopen|maken|doen|lenen|hebben|vinden|brengen|halen|betalen|zoeken|leren|schrijven|lezen|sturen|koken|eten|drinken|zien|bezoeken|meenemen)$/;
      const ding = /^(?:een|geen|de|het|mijn|jouw|uw|onze|ons|haar|hun|deze|dit)$/.test(eerste) || ((nodig || (modaal && TRANS.test(z.l(v)))) && (z.zn(v + 1) || GETAL.has(eerste))) || (hulp && /^(?:bezocht|gezien|gebeld|ontmoet)$/.test(z.l(v)) && z.t[v + 1].naam);
      let e = v + 1;
      if (ding && z.t[e].naam) { while (e < j && z.t[e + 1] && z.t[e + 1].naam) e++; } else if (ding) { while (e < j && !z.zn(e)) e++; if (!z.zn(e) || TIJDWOORD.has(z.l(e))) continue; if (e < j && z.zn(e + 1)) continue; }
      else if (modaal && z.l(v) === 'gaan' && (eerste === 'naar' || (eerste === 'met' && z.l(v + 3) === 'naar'))) e = j;
      else continue;
      // "zes eieren en vier aardappelen", "Rome en Napels": ook het deel na en
      if (e === j && z.l(e + 1) === 'en' && z.vast(e)) {
        const k = e + 2, n = z.t[k] && (z.t[k].naam || (z.zn(k) && !z.isWw(k))) ? k : z.t[k + 1] && (GETAL.has(z.l(k)) || BEPALER.has(z.l(k))) && z.zn(k + 1) ? k + 1 : 0;
        if (n && (n === z.n - 1 || !z.vast(n) || VOORZETSEL.has(z.l(n + 1)))) e = n;
      }
      const b = voorWw(z, i);
      const heel = e < j && hoortLos(z.I, z.l(j), z.l(v)) ? z.l(j) + z.w(v) : z.w(v); // het losse deel staat nog aan het einde
      // "Wij kunnen ophalen het pakket morgen.": morgen hoort ook in de goede zin
      const rest = e + 1 === j && (/^(?:morgen|vandaag|vanavond|vanmiddag|nu|straks|gisteren|overmorgen)$/.test(z.l(j)) || WEEKDAG.has(z.l(j))) ? z.w(j) + ' ' : '';
      return { soort: 'laatste', ...HELP.laatste, plek: [i, j], nl: ['Het woord ', { b: heel }, ' staat aan het einde: ',
        { b: ding && z.l(v - 1) === 'niet' ? `${z.stuk(b, v - 2)} ${z.stuk(v + 1, e)} ${rest}niet ${heel}` : `${z.stuk(b, v - 1)} ${z.stuk(v + 1, e)} ${rest}${heel}` }, '.'] };
    }
    return null;
  }

  // na kan, wil, moet, mag het hele werkwoord: "Ik moet vroeg opstaat.", "Jij moet de flessen in de koelkast zet."
  const OOK_ZN = set('zorg reis droom slaap start stop groet dank hulp werk sport antwoord vraag huur kook bezoek verkoop koop lunch douche plaats klop dans film boek telefoon regen aandacht stem geld plan rust lust feit wens keus');
  function heelWerkwoord(z) {
    for (let i = 1; i + 2 < z.n; i++) {
      const x = z.vormVan(i + 1, 'ik');
      if (/^(?:kan|wil|moet|mag|willen|kunnen|moeten)$/.test(z.l(i)) && PERSOON.test(z.l(i - 1)) && z.vast(i) && z.vast(i + 1) && x && !x.los && z.l(i + 1) !== 'trouw' && (!(z.zn(i + 1) || OOK_ZN.has(z.l(i + 1))) || /^(?:een|de|het|mijn)$/.test(z.l(i + 2))) && !TOESTAND.has(z.l(i + 1)) && !BIJV.has(z.l(i + 1)) && !BIJWOORD.has(z.l(i + 1)) && !z.vormVan(i + 1, 'mv', 'vd') && z.l(i + 1) !== 'nodig' && !tel(i + 2, z.einde(i)).some((k) => z.vormVan(k, 'mv') && !z.geenWw(k)))
        return { soort: 'heel', ...HELP.heel, plek: [i, i + 1], nl: ['Na ', { b: z.l(i) }, ' komt het hele werkwoord: ', { b: x.inf }, ', niet ', { b: z.l(i + 1) }, '.'] };
    }
    for (let i = 0; i + 2 < z.n; i++) {
      if (!MODAAL.has(z.l(i)) || !z.vast(i)) continue;
      const j = z.einde(i), x = z.vormVan(j, 'ik', 'hij');
      if (j < i + 2 || !x || GETAL.has(z.l(j)) || z.l(j) === 'trouw' || z.geenWw(j) || z.vormVan(j, 'mv', 'vd', 'vt') || ((z.zn(j) || OOK_ZN.has(z.l(j))) && !(/^(?:zorg|werk|sport|kook|bezoek|slaap|douche)$/.test(z.l(j)) && z.zn(j - 1) && BEPALER.has(z.l(j - 2)))) || TOESTAND.has(z.l(j)) || BIJWOORD.has(z.l(j)) || z.t[j].naam) continue;
      if (tel(0, i - 1).some((k) => GRENS.has(z.l(k)) && !/^(?:want|maar|dus|en)$/.test(z.l(k))) || tel(i + 1, j - 1).some((k) => !z.geenWw(k) || /^(?:welke|welk|wie|wat|waar)$/.test(z.l(k)) || /en$/.test(z.l(k)) && !Zin.bekend(z.l(k), z.I))) continue;
      if (!(z.onderwerp(i + 1) || z.zn(i - 1) || PERSOON.test(z.l(i - 1)) || (z.t[i - 1] && /^[A-Z]/.test(z.w(i - 1))))) continue;
      return { soort: 'heel', ...HELP.heel, plek: [i, j], nl: ['Na ', { b: z.l(i) }, ' komt het hele werkwoord: ', { b: x.inf }, ', niet ', { b: z.l(j) }, '.'] };
    }
    return null;
  }

  // een vraag in een zin: "Ik weet niet waar is het station.", "Ik wil weten wanneer komt de monteur."
  function vraagInZin(z) {
    for (let i = 1; i + 2 < z.n; i++) {
      if (!/^(?:waar|wanneer|wat|hoe|wie|waarom|hoeveel)$/.test(z.l(i)) || !z.vast(i) || !z.vast(i - 1)) continue;
      if (!tel(Math.max(0, i - 3), i - 1).some((k) => /^(?:weet|weten|vertel|vertellen|zeggen|vragen|vraagt|hoor|horen)$/.test(z.l(k)))) continue;
      if (!/^(?:weet|weten|niet|vertellen|zeggen|vragen|vraagt|horen|mij|me|ons|nog|graag|vertel|hoor)$/.test(z.l(i - 1))) continue;
      const v = i + (/^(?:hoe|hoeveel)$/.test(z.l(i)) && /^(?:laat|veel|lang|duur|vaak)$/.test(z.l(i + 1)) ? 2 : 1);
      const o = z.onderwerp(v + 1, true, true);
      if (!o || !z.vast(v) || !z.past(v, z.l(v + 1) === 'jij' || z.l(v + 1) === 'je' ? 'jij' : o.soort) || z.zn(v)) continue;
      const s = v + 1, r = s + o.n, j = z.einde(s);
      if (r > z.n || !z.alleBekend(s, j)) continue;
      const ww = tel(r, j).filter((k) => !z.geenWw(k));
      if (ww.length > 1 || (ww.length && ww[0] !== j)) continue;
      const kop = `${z.stuk(i, v - 1)} ${z.stuk(s, Math.min(r - 1, j))}`;
      const zin = r > j ? `${kop} ${z.w(v)}` : ww.length ? `${kop} ${j > r ? z.stuk(r, j - 1) + ' ' : ''}${z.w(v)} ${z.w(j)}` : `${kop} ${z.stuk(r, j)} ${z.w(v)}`;
      return { soort: 'vraagzin', ...HELP.vraagzin, plek: [i, j], nl: ['Hier staat het werkwoord aan het einde: ', { b: zin }, '.'] };
    }
    return null;
  }

  // "Ik heb niet tijd.", "Wij hebben niet een tuin.": geen
  function geenOfNiet(z) {
    for (let i = 1; i + 1 < z.n; i++) {
      if (z.l(i) !== 'niet' || !z.vast(i)) continue;
      let v = i - 1;
      if (PERSOON.test(z.l(v))) v--;
      if (!/^(?:heb|hebt|heeft|hebben|had|hadden|krijg|krijgt|krijgen|drink|drinkt|eet|koop|koopt)$/.test(z.l(v)) && !(/^(?:is|zijn)$/.test(z.l(v)) && z.l(v - 1) === 'er')) continue;
      const een = z.l(i + 1) === 'een' ? 1 : 0;
      const b = (BIJV.has(z.l(i + 1 + een)) || MET_E.has(z.l(i + 1 + een))) && z.zn(i + 2 + een) ? 1 : 0, n = i + 1 + een + b;
      if (!z.zn(n) || (z.isWw(n) && !een) || z.t[n].naam || /^(?:keer|dag|uur|minuut|week|beetje|ochtend|avond|maand)$/.test(z.l(n))) continue;
      if (z.vast(n) && n + 1 < z.n && (z.zn(n + 1) || z.l(n + 1) === 'maar')) continue;
      return { soort: 'geen', ...HELP.geen, plek: [i, n], nl: ['Schrijf ', { b: 'geen' }, ': ', { b: `geen ${z.stuk(i + 1 + een, n)}` }, '.'] };
    }
    return null;
  }

  // vaste woorden bij een werkwoord, een tijd of een vergelijking
  const LANDEN = 'nederland belgië duitsland frankrijk engeland spanje portugal italië polen oekraïne rusland turkije marokko syrië iran irak eritrea ethiopië china india brazilië amerika europa griekenland roemenië bulgarije amsterdam rotterdam utrecht eindhoven groningen almere tilburg arnhem leiden haarlem zwolle nijmegen maastricht';
  const TALEN = 'nederlands engels duits frans spaans portugees italiaans pools oekraïens russisch turks arabisch perzisch chinees grieks roemeens nederlandse engelse duitse franse spaanse portugese italiaanse poolse oekraïense russische turkse arabische perzische chinese griekse';
  // meer landen: niet in de tip over de hoofdletter, want chili en peer lijken op gewone woorden
  const LANDEN2 = `colombia mexico argentinie chili peru venezuela cuba canada australie japan korea vietnam thailand indonesie filipijnen pakistan bangladesh afghanistan nepal nigeria ghana kenia somalie soedan egypte libie tunesie algerije congo kameroen angola
    oeganda rwanda hongarije kroatie servie bosnie albanie moldavie georgie armenie azerbeidzjan kazachstan oezbekistan libanon jordanie jemen zweden noorwegen denemarken finland ijsland ierland schotland oostenrijk zwitserland luxemburg tsjechie slowakije slovenie
    litouwen letland estland mongolie suriname azie afrika parijs londen berlijn brussel antwerpen madrid rome warschau istanbul delft breda amersfoort apeldoorn enschede leeuwarden assen middelburg gouda dordrecht hilversum alkmaar zaandam lelystad`;
  const LAND = set(`${LANDEN} ${kaal(LANDEN)} ${LANDEN2}`);
  const TALEN_SET = set(`${TALEN} ${kaal(TALEN)}`);
  const HOOFD = set(`${LANDEN} ${TALEN} ${kaal(LANDEN)} ${kaal(TALEN)}`);
  const VERGELIJK = set('groter kleiner ouder jonger duurder goedkoper mooier sneller langer korter warmer kouder drukker rustiger hoger lager leuker makkelijker moeilijker slechter');
  function kleineWoorden(z) {
    const I = z.I, uit = [];
    const zeg = (soort, goed, i, j) => uit.push({ ...schrijf(soort, goed, z.stuk(i, j), HELP[soort]), plek: [i, j] });
    for (let i = 0; i < z.n; i++) {
      const a = z.l(i), b = z.l(i + 1), c = z.l(i + 2);
      // italiaans, nederland
      if (HOOFD.has(a) && z.w(i) === z.w(i).toLowerCase() && !(a === 'leiden' && z.l(i - 1) !== 'in') && a !== 'polen') uit.push({ ...schrijf('hoofdletter', z.w(i)[0].toUpperCase() + z.w(i).slice(1), z.w(i), HELP.hoofdletter), plek: [i, i] });
      if (!b || !z.vast(i)) continue;
      const vz = z.l(i - 1);
      if (i === 0 && a === 'hoelaat') uit.push({ ...schrijf('spelling', 'Hoe laat', z.w(0), HELP.spelling), plek: [0, 0] });
      if (/^(?:de|het)$/.test(a) && b === 'zelfde') zeg('een', a + b, i, i + 1);
      if (a === 'wand' && (PERSOON.test(b) || /^(?:mijn|het|de)$/.test(b)) && z.isWw(i + 2) | z.isWw(i + 3) && !BEPALER.has(vz)) uit.push({ ...schrijf('spelling', 'want', 'wand', HELP.spelling), plek: [i, i] });
      if (a === 'van' && /^(?:daag|avond|middag|ochtend|nacht)$/.test(b) && z.l(i + 2) !== 'tot') zeg('een', a + b, i, i + 1);
      // op 14 augustus, op zaterdag
      if (/^(?:in|om|aan)$/.test(a) && /^\d{1,2}$/.test(b) && MAAND.has(c)) zeg('tijd', `op ${z.stuk(i + 1, i + 2)}`, i, i + 2);
      if (/^(?:in|aan)$/.test(a) && b === 'de' && WEEKDAG.has(c)) zeg('tijd', `op ${c}`, i, i + 2);
      // met de bus, naar Nederland gekomen
      if (a === 'op' && b === 'de' && /^(?:bus|trein|auto|tram|metro|taxi)$/.test(c) && (i + 2 === z.n - 1 || z.l(i + 3) === 'naar') && tel(0, i - 1).some((k) => /^(?:ga|gaat|gaan|kom|komt|komen|reis|reist)$/.test(z.l(k))) && !tel(0, i - 1).some((k) => /^(?:wacht|wachten|stap|stappen)$/.test(z.l(k)))) zeg('voorzetsel', `met de ${c}`, i, i + 2);
      if (a === 'in' && z.t[i + 1].naam && LAND.has(b) && /^(?:gekomen|gegaan|verhuisd)$/.test(c)) zeg('voorzetsel', `naar ${z.stuk(i + 1, i + 2)}`, i, i + 2);
      // luisteren naar, wachten op
      if (/^(?:luister|luistert|luisteren)$/.test(a) && !z.t.some((x) => x.l === 'naar') && (PERSOON.test(vz) || z.zn(i - 1) || MODAAL.has(vz) || i === 0) && (/^(?:muziek|radio)$/.test(b) || (/^(?:de|het|mijn)$/.test(b) && z.zn(i + 2)))) zeg('voorzetsel', `${z.w(i)} naar ${z.stuk(i + 1, b === 'muziek' || b === 'radio' ? i + 1 : i + 2)}`, i, b === 'muziek' || b === 'radio' ? i + 1 : i + 2);
      if (/^(?:wacht|wachten)$/.test(a) && z.l(z.einde(i)) !== 'af') {
        const k = i + (PERSOON.test(b) && z.vast(i + 1) ? 2 : 1);
        if (/^(?:mij|jou|hem|haar)$/.test(z.l(k))) zeg('voorzetsel', `${z.stuk(i, k - 1)} op ${z.w(k)}`, i, k);
        else if (/^(?:de|het|mijn|jouw)$/.test(z.l(k)) && z.zn(k + 1) && !TIJDWOORD.has(z.l(k + 1))) zeg('voorzetsel', `${z.stuk(i, k - 1)} op ${z.stuk(k, k + 1)}`, i, k + 1);
      }
      if (/^(?:let|letten)$/.test(a) && b === 'aan') zeg('voorzetsel', `${z.w(i)} op`, i, i + 1);
      // houden van
      if (/^(?:hou|houd|houdt|houden)$/.test(a) && (/^(?:muziek|voetbal|sport|koffie|thee|bloemen|dieren|kinderen)$/.test(b) || (z.vormVan(i + 1, 'mv') && !z.zn(i + 1))) && i > 0) zeg('voorzetsel', `${z.w(i)} van ${z.w(i + 1)}`, i, i + 1);
      // groter als: dan
      if (VERGELIJK.has(a) && b === 'als' && c && !tel(i + 2, z.einde(i + 2)).some((k) => z.isWw(k))) zeg('dan', `${z.w(i)} dan`, i, i + 1);
      // voor te leren, voor werk te vinden: om
      if (a === 'voor' && !z.t.some((x) => /^(?:daar|er|waar|hier|bang)$/.test(x.l)) && !(b === 'te' && I.vorm.has('voor' + z.l(i + 2))) && ((b === 'te' && z.vormVan(i + 2, 'mv')) || (c === 'te' && z.zn(i + 1) && z.vormVan(i + 3, 'mv'))) && !tel(0, i - 1).some((k) => z.l(k) === 'om')) zeg('omte', `om ${z.stuk(i + 1, b === 'te' ? i + 2 : i + 3)}`, i, b === 'te' ? i + 2 : i + 3);
      // "Ik vind leuk om te ...": het
      if (/^(?:vind|vindt|vinden)$/.test(a) && BIJV.has(b) && /^(?:om|dat|als)$/.test(c) && z.vast(i + 1) && (PERSOON.test(vz) || z.zn(i - 1))) zeg('het', `${z.w(i)} het ${z.w(i + 1)}`, i, i + 1);
      // me buurman, Me man
      if (a === 'me' && z.zn(i + 1) && MENS.has(b) && (i === 0 || VOORZETSEL.has(vz))) zeg('mijn', `${i ? 'mijn' : 'Mijn'} ${z.w(i + 1)}`, i, i + 1);
      // een tas blauw: een blauwe tas
      if (/^(?:een|de|veel)$/.test(vz) && a !== 'kleur' && z.zn(i) && KLEUR.has(b) && z.vast(i - 1) && !tel(Math.max(0, i - 6), z.einde(i)).some((k) => !tel(k, i - 1).some((q) => GRENS.has(z.l(q))) && /^(?:vind|vindt|vinden|maak|maakt|maken|verf|verven|schilder|schilderen|is|zijn|was|wordt|worden)$/.test(z.l(k)) && z.l(k - 1) !== 'er' && z.l(k + 1) !== 'er')) {
        const e = vz === 'een' && I.lidwoord.get(a) === 'het' ? b : BIJV.get(b) || b;
        zeg('kleur', `${z.w(i - 1)} ${e} ${z.w(i)}`, i - 1, i + 1);
      }
      // "Ik ken goed zwemmen": kan
      if (/^(?:ken|kent|kennen)$/.test(a) && b !== 'leren' && !tel(0, i - 1).some((k) => MODAAL.has(z.l(k)))) {
        const j = z.einde(i);
        if (j > i && z.vormVan(j, 'mv') && !z.zn(j) && tel(i + 1, j - 1).every((k) => PERSOON.test(z.l(k)) || /^(?:goed|niet|heel|al|ook|een|beetje|nog)$/.test(z.l(k)) || (k > i + 1 && b === 'niet' && (VOORZETSEL.has(z.l(k)) || VOORZETSEL.has(z.l(k - 1)))))) zeg('kennen', { ken: 'kan', kent: 'kan', kennen: 'kunnen' }[a], i, i);
      }
      // "Vergeet niet de ramen dicht doen.", "Ik probeer morgen komen.": te
      if (/^(?:vergeet|vergeten|probeer|probeert|proberen)$/.test(a)) {
        const j = z.einde(i), x = z.vormVan(j, 'mv');
        if (j > i + 1 && x && !z.geenWw(j) && !z.zn(j) && !tel(i + 1, j - 1).some((k) => z.l(k) === 'te' || !z.geenWw(k)) && (a[0] === 'p' || b === 'niet')) zeg('meette', `${z.stuk(Math.max(i + 1, j - 1), j - 1)} te ${z.w(j)}`, Math.max(i + 1, j - 1), j);
      }
      // "Er is twee problemen", "Er zijn een probleem"
      if (a === 'er' && b === 'is' && (GETAL.has(c) || c === 'veel' || /^\d+$/.test(c)) && z.vast(i + 2) && (z.mv(i + 3) || (MET_E.has(z.l(i + 3)) && z.mv(i + 4)))) zeg('vorm', `${z.w(i)} zijn`, i, i + 1);
      if (a === 'er' && b === 'zijn' && c === 'een' && z.I.enkel.has(z.l(i + 3))) zeg('vorm', `${z.w(i)} is`, i, i + 1);
    }
    return uit;
  }

  // ---------- meer regels over de zin ----------
  // "omdat mijn dochter ziek zijn", "als ik tijd heeft": het laatste werkwoord past niet bij het onderwerp
  function vormAchteraan(z) {
    for (let i = 0; i + 2 < z.n; i++) {
      if (!BIJZIN.has(z.l(i)) || !z.vast(i) || (z.l(i) === 'dat' && (i === 0 || tel(0, i - 1).some((k) => MODAAL.has(z.l(k))))) || (z.l(i) === 'als' && (/^(?:net|zo|zelfde|beetje)$/.test(z.l(i - 1)) || z.zn(i - 1)))) continue;
      const o = z.onderwerp(i + 1);
      if (!o || o.vreemd || /^(?:je|jullie|zij|ze)$/.test(z.l(i + 1))) continue;
      const r = i + 1 + o.n, j = z.einde(r);
      if (r > j || GRENS.has(z.l(r)) || z.past(j, o.soort) || z.geenWw(j) || z.zn(j) || BIJWOORD.has(z.l(j)) || TOESTAND.has(z.l(j)) || VOORZETSEL.has(z.l(j)) || !z.alleBekend(r, j) || tel(r, j - 1).some((k) => !z.geenWw(k))) continue;
      const x = z.vormVan(j, 'ik', 'hij', 'mv', 'jij');
      if (!x || z.vormVan(j, 'vt', 'vtm', 'vd') || tel(r, j - 1).some((k) => PERSOON.test(z.l(k)))) continue;
      const los = x.los || '', kern = los ? x.inf.slice(los.length) : x.inf;
      const g = goedeVorm(z.I, kern, o.soort);
      if (g && los + g !== z.l(j)) return { ...schrijf('vorm', `${z.stuk(i, r - 1)} ${j > r ? '... ' : ''}${los}${g}`.replace(' ... ', ` ${j > r ? z.stuk(r, j - 1) + ' ' : ''}`), z.w(j), HELP.vorm), plek: [i, j] };
    }
    return null;
  }

  // "wat je belangrijk vind", "als je tijd heb": bij je hoort vindt, hebt
  function jeAchteraan(z) {
    for (let i = 0; i + 2 < z.n; i++) {
      if (!/^(?:als|dat|omdat|wat|waar|wanneer|zodat)$/.test(z.l(i)) || z.l(i + 1) !== 'je' || !z.vast(i) || !z.vast(i + 1)) continue;
      const j = z.einde(i + 2), x = z.vormVan(j, 'ik');
      if (j < i + 2 || !x || x.los || z.past(j, 'jij') || z.zn(j) || OOK_ZN.has(z.l(j)) || BIJWOORD.has(z.l(j)) || TOESTAND.has(z.l(j)) || BIJV.has(z.l(j)) || VOORZETSEL.has(z.l(j)) || z.vormVan(j, 'vt', 'vd', 'mv') || (j === i + 2 && !slot2(z, j)) || tel(i + 2, j - 1).some((k) => !z.geenWw(k))) continue;
      const g = goedeVorm(z.I, x.inf, 'jij');
      if (g && g !== z.l(j)) return { ...schrijf('vorm', g, z.w(j), HELP.vorm), plek: [j, j] };
    }
    return null;
  }
  const slot2 = (z, k) => k === z.n - 1 || !z.vast(k);

  // "Ik woon in Utrecht en werkt in een winkel."
  function vormNaEn(z) {
    const o = z.onderwerp(0);
    if (!o || /^(?:je|jullie|zij|ze|u|jij)$/.test(z.l(0)) || !z.past(o.n, o.soort)) return null;
    for (let i = o.n + 1; i + 2 < z.n; i++) {
      if (!/^(?:en|maar)$/.test(z.l(i)) || !z.vast(i) || z.isBijzin(i) || tel(o.n + 1, i).some((k) => PERSOON.test(z.l(k)) || /^(?:het|er|dat|dit)$/.test(z.l(k)) || /[;:]$/.test(z.t[k].ruw))) continue;
      const x = z.vormVan(i + 1, 'ik', 'hij');
      if (!x || x.los || z.past(i + 1, o.soort) || z.zn(i + 1) || GETAL.has(z.l(i + 1)) || OOK_ZN.has(z.l(i + 1)) || z.vormVan(i + 1, 'vd', 'vt', 'mv') || BIJWOORD.has(z.l(i + 1)) || TOESTAND.has(z.l(i + 1)) || z.onderwerp(i + 2) || /^(?:er|het|alles|iets|niets|iedereen|iemand|niemand|dat|dit|die)$/.test(z.l(i + 2)) || z.t[i + 2].naam) continue;
      const g = goedeVorm(z.I, x.inf, o.soort);
      if (g && g !== z.l(i + 1)) return { ...schrijf('vorm', `${z.w(i)} ${g}`, z.stuk(i, i + 1), HELP.vorm), plek: [i, i + 1] };
    }
    return null;
  }

  // een vraag: "Waar jij woont?", "Hoe laat de cursus begint?"
  function vraagVooraan(z) {
    if (!z.vraag || !/^(?:waar|wanneer|wat|hoe|waarom|hoeveel)$/.test(z.l(0)) || z.t.some((x) => x.komma)) return null;
    const b = /^(?:hoe|hoeveel)$/.test(z.l(0)) && /^(?:laat|veel|lang|duur|vaak|oud)$/.test(z.l(1)) ? 2 : 1;
    const o = z.onderwerp(b), v = o && b + o.n;
    if (!o || v >= z.n || /^(?:je|jullie)$/.test(z.l(b)) || !z.past(v, o.soort) || tel(v + 1, z.n - 1).some((k) => z.past(k, o.soort) && !z.vormVan(k, 'mv'))) return null;
    return { soort: 'v2', ...HELP.vraagv2, plek: [0, v], nl: ['In een vraag komt eerst het werkwoord: ', { b: `${z.stuk(0, b - 1)} ${z.l(b) === 'jij' ? voorJij(z.l(v), z.I) : z.w(v)} ${z.stuk(b, v - 1)}` }, '.'] };
  }

  // "Gisteren ga ik naar de markt.", "Ik werk vorige week niet.": verleden tijd
  function verledenTijd(z) {
    for (let i = 0; i < z.n; i++) {
      if (!(/^(?:gisteren|eergisteren)$/.test(z.l(i)) || (/^(?:vorige|vorig)$/.test(z.l(i)) && !BEPALER.has(z.l(i - 1)) && /^(?:week|maand|jaar|zomer|winter)$/.test(z.l(i + 1)))) || /^(?:van|sinds|vanaf|over|tot|dan|als|voor)$/.test(z.l(i - 1))) continue;
      let a = i; while (a > 0 && z.vast(a - 1) && !GRENS.has(z.l(a - 1))) a--;
      const j = z.einde(i), ww = tel(a, j).filter((k) => !z.geenWw(k));
      if (ww.length !== 1 || z.t.some((x) => x.komma)) return null;
      const v = ww[0], x = z.vormVan(v, 'ik', 'hij', 'mv');
      if (!x || x.los || /^(?:hebben|worden)$/.test(x.inf) || (x.inf === 'zijn' && !tel(a, j).some((k) => TOESTAND.has(z.l(k)))) || z.vormVan(v, 'vt', 'vtm', 'vd') || z.zn(v) || TOESTAND.has(z.l(v)) || !z.alleBekend(a, j) || tel(a, j).some((k) => OOK_VD.has(z.l(k)))) return null;
      // het onderwerp staat naast het werkwoord
      if (!(z.onderwerp(v + 1, false, true) || (v > 0 && (PERSOON.test(z.l(v - 1)) || z.zn(v - 1))))) return null;
      const vt = z.I.vt.get(x.inf), g = vt && (z.vormVan(v, 'mv') && !z.vormVan(v, 'ik', 'hij') ? vt[1] : vt[0]);
      return g ? { ...schrijf('verleden', g, z.w(v), HELP.verleden), plek: [v, v] } : null;
    }
    return null;
  }

  // "Ik heb mijn moeder bezoekt.", "Ik heb gisteren werken.": het voltooid deelwoord
  function deelwoord(z) {
    for (let i = 0; i + 2 < z.n; i++) {
      if (!/^(?:heb|hebt|heeft|hebben)$/.test(z.l(i)) || !z.vast(i)) continue;
      if (z.l(i) === 'hebben' && tel(0, i - 1).some((k) => MODAAL.has(z.l(k)) || z.l(k) === 'te')) continue; // "wil een baan hebben"
      if (z.t.some((x) => x.l === 'nodig')) continue;
      // "heeft zij mij helpen met de verhuizing": het hele werkwoord aan het einde of voor een voorzetsel
      const e = z.einde(i), h = tel(i + 1, e).filter((k) => !z.geenWw(k));
      if (h.length === 1 && h[0] > i + 1 && z.l(h[0]) !== 'worden' && z.vormVan(h[0], 'mv') && !z.zn(h[0]) && !z.vormVan(h[0], 'ik', 'vd') && (h[0] === e || VOORZETSEL.has(z.l(h[0] + 1))) && !tel(i, h[0]).some((k) => /^(?:te|aan)$/.test(z.l(k))) && !(VOORZETSEL.has(z.l(h[0] - 1)) || GETAL.has(z.l(h[0] - 1)) || /^(?:\d+|het)$/.test(z.l(h[0] - 1)))
        && !/^(?:liggen|staan|hangen|zitten|wonen|lopen|zijn|eten|leven|drinken|vragen|zorgen|kosten|plannen|boeken|reizen|regels)$/.test(z.l(h[0])) && !/^(?:veel|dezelfde|jullie|u|hun|haar|andere|goede|nieuwe|in)$/.test(z.l(h[0] - 1)) && !/^(?:wensen|smaken|dromen|feesten|opstellen|delen|verschillen)$/.test(z.l(h[0])) && !(/e$/.test(z.l(h[0] - 1)) && !PERSOON.test(z.l(h[0] - 1))) && z.l(i + 2) !== 'zin' && z.l(i + 3) !== 'zin' && !BEPALER.has(z.l(h[0] - 1)) && !tel(0, i - 1).some((k) => /^(?:die|dat|als|omdat|waar|wat|toen|of)$/.test(z.l(k))) && z.I.deel.has(z.l(h[0]))) return { ...schrijf('deelwoord', z.I.deel.get(z.l(h[0])), z.l(h[0]), HELP.deelwoord), plek: [h[0], h[0]] };
      const j = z.einde(i), hij = z.vormVan(j, 'hij');
      if (j < i + 2 || z.geenWw(j) || z.zn(j) || OOK_ZN.has(z.l(j)) || z.vormVan(j, 'vd') || BIJWOORD.has(z.l(j)) || TOESTAND.has(z.l(j)) || z.t[j].naam) continue;
      if (tel(0, j).some((k) => /^(?:die|dat|wat|welke|welk|hoe)$/.test(z.l(k)))) continue;
      const vroeger = tel(0, j).some((k) => /^(?:gisteren|eergisteren|vorige|vorig)$/.test(z.l(k)));
      const x = hij || (vroeger && z.vormVan(j, 'mv'));
      if (!x || !/^(?:be|ver|ont|her|er|ge)/.test(x.inf) && !vroeger && !hij) continue;
      if (/^(?:laten|leren|zien|horen|kunnen|willen|moeten|mogen|helpen|zijn)$/.test(x.inf) || tel(i + 1, j - 1).some((k) => z.l(k) === 'te' || !z.geenWw(k) || (k > i + 1 && PERSOON.test(z.l(k)) && !/^(?:je|u|ze)$/.test(z.l(k))))) continue;
      const vd = z.I.deel.get(x.inf);
      if (vd) return { ...schrijf('deelwoord', vd, z.l(j), HELP.deelwoord), plek: [j, j] };
    }
    return null;
  }

  // "Ik ben kom uit Iran.", "Ik ben heb een zoon.", "Ik ben wonen in Utrecht."
  function tweeWerkwoorden(z) {
    if (!/^(?:ik|hij|zij|wij|we)$/.test(z.l(0)) || !z.vast(0) || !z.vast(1) || !/^(?:ben|is|zijn)$/.test(z.l(1)) || z.n < 4) return null;
    const x = z.vormVan(2, 'ik', 'hij', 'mv');
    if (!x || x.los || z.zn(2) || OOK_ZN.has(z.l(2)) || TOESTAND.has(z.l(2)) || BIJWOORD.has(z.l(2)) || VOORZETSEL.has(z.l(2)) || z.vormVan(2, 'vd', 'vt') || BIJV.has(z.l(2)) || z.l(2) === 'zijn') return null;
    if (z.vormVan(2, 'mv') && !(z.l(0) === 'ik' ? /^(?!(?:gaan|komen|blijven|vissen|zwemmen|sporten|winkelen|eten|fietsen|wandelen)$)/ : /^(?:wonen|hebben|willen|zoeken|kunnen|moeten|komen|denken|vinden|weten)$/).test(z.l(2))) return null;
    const g = goedeVorm(z.I, x.inf, { ik: 'ik', hij: 'hij', zij: 'hij', wij: 'mv', we: 'mv' }[z.l(0)]);
    return g ? { ...schrijf('dubbel', `${z.w(0)} ${g}`, z.stuk(0, 2), HELP.dubbel), plek: [0, 2] } : null;
  }

  // "In mijn straat heeft veel restaurants.": zijn er
  function erIs(z) {
    if (!/^(?:in|op|bij)$/.test(z.l(0))) return null;
    const o = z.onderwerp(1), v = o && 1 + o.n;
    if (!o || o.n < 2 || z.l(v) !== 'heeft' || !z.vast(v)) return null;
    let n = v + 1;
    if (!/^(?:veel|een|geen|twee|drie|vier|vijf)$/.test(z.l(n))) return null;
    n++; if (BIJV.has(z.l(n)) || MET_E.has(z.l(n))) n++;
    if (!z.zn(n) || !(n === z.n - 1 || !z.vast(n) || VOORZETSEL.has(z.l(n + 1)))) return null;
    return { ...schrijf('er', `${z.stuk(0, v - 1)} ${z.mv(n) ? 'zijn' : 'is'} ${z.stuk(v + 1, n)}`, 'heeft', HELP.er), plek: [0, n] };
  }

  // ---------- meer vaste woorden ----------
  const VERGROOT = paren('groot/groter klein/kleiner mooi/mooier duur/duurder goedkoop/goedkoper goed/beter lekker/lekkerder makkelijk/makkelijker moeilijk/moeilijker snel/sneller oud/ouder jong/jonger druk/drukker rustig/rustiger warm/warmer koud/kouder belangrijk/belangrijker gezond/gezonder leuk/leuker lang/langer kort/korter');
  const VERVOER = set('auto bus trein fiets tram metro taxi');
  const DAGDEEL = set('ochtend middag avond nacht');
  function vasteWoorden(z) {
    const I = z.I, uit = [];
    const zeg = (soort, goed, i, j, help) => uit.push({ ...schrijf(soort, goed, z.stuk(i, j), HELP[help || soort]), plek: [i, j] });
    const eindeZin = (i) => i >= z.n - 1 || !z.vast(i);
    const nee = z.t.some((x) => /^(?:niet|geen|nooit)$/.test(x.l));
    for (let i = 0; i + 1 < z.n; i++) {
      if (!z.vast(i)) continue;
      const a = z.l(i), b = z.l(i + 1), c = z.l(i + 2), vz = z.l(i - 1), begin = i === 0 || (/^(?:en|want|maar|dat|omdat|als)$/.test(vz) && z.vast(i - 1));
      const groot = (x) => (i === 0 ? x[0].toUpperCase() + x.slice(1) : x);
      // vergelijken: meer mooi, veel mooi, heel vrienden
      if (a === 'meer' && vz !== 'of' && VERGROOT.has(b) && !nee && !z.zn(i + 2) && tel(0, i - 1).some((k) => z.isWw(k))) zeg('meer', VERGROOT.get(b), i, i + 1);
      if (a === 'veel' && (BIJV.has(b) || TOESTAND.has(b)) && !/^(?:vrij|goed|eigen|ander|los|open|licht|warm|groen)$/.test(b) && (eindeZin(i + 1) || VOORZETSEL.has(c) || GRENS.has(c)) && tel(0, i - 1).some((k) => /^(?:is|zijn|ben|was|vind|vindt|vinden)$/.test(z.l(k)))) zeg('heel', `heel ${b}`, i, i + 1, 'veelheel');
      if (a === 'heel' && z.mv(i + 1) && !I.vorm.has(b)) zeg('heel', `veel ${b}`, i, i + 1, 'veelheel');
      if (a === 'alle' && /^(?:familie|gezin|stad|buurt|straat|klas|huis)$/.test(b)) zeg('heel', `${b === 'gezin' || b === 'huis' ? 'het' : 'de'} hele ${b}`, i, i + 1, 'veelheel');
      // voorzetsels
      if (/^(?:kom|komt|komen)$/.test(a) && b === 'van' && z.t[i + 2] && z.t[i + 2].naam && LAND.has(c)) zeg('voorzetsel', `${z.w(i)} uit ${z.w(i + 2)}`, i, i + 2);
      if (/^(?:woon|woont|wonen)$/.test(a) && /^(?:op|naar|bij|aan)$/.test(b) && z.t[i + 2] && z.t[i + 2].naam && HOOFD.has(c)) zeg('voorzetsel', `${z.w(i)} in ${z.w(i + 2)}`, i, i + 2);
      if (a === 'bang' && b === 'van' && !z.t.some((x) => /^(?:er|daar|waar|hier)$/.test(x.l))) zeg('voorzetsel', 'bang voor', i, i + 1);
      if (/^(?:trots|boos)$/.test(a) && /^(?:van|voor|met|aan)$/.test(b)) zeg('voorzetsel', `${a} op`, i, i + 1);
      if (/^(?:wacht|wachten)$/.test(a) && b === 'voor') { const k = BEPALER.has(c) ? i + 3 : i + 2; if (/^(?:bus|trein|tram|metro|antwoord|taxi)$/.test(z.l(k))) zeg('voorzetsel', `${z.w(i)} op ${z.stuk(i + 2, k)}`, i, k); }
      if (/^(?:zoek|zoekt|zoeken)$/.test(a) && b === 'voor' && (c === 'een' || /^(?:werk|baan|huis|woning)$/.test(c)) && (c !== 'een' || eindeZin(i + 3) || !z.zn(i + 4))) zeg('voorzetsel', `${z.w(i)} ${z.stuk(i + 2, c === 'een' ? i + 3 : i + 2)}`, i, c === 'een' ? i + 3 : i + 2);
      if (/^(?:ga|gaat|gaan)$/.test(a) || (PERSOON.test(a) && /^(?:ga|gaat|gaan)$/.test(vz))) {
        const k = i + 1, n = /^(?:de|het)$/.test(z.l(k + 1)) ? k + 2 : k + 1;
        if (/^(?:in|op|aan|bij)$/.test(z.l(k)) && !(z.l(k) === 'aan' && z.l(n) === 'werk') && /^(?:dokter|huisarts|tandarts|winkel|supermarkt|markt|bibliotheek|apotheek|gemeente|ziekenhuis|station|park|zwembad|museum|bioscoop|school|strand|stad|werk)$/.test(z.l(n)) && z.vast(k) && !z.t.some((x) => /^(?:vooruit|goed|slecht|beter)$/.test(x.l)) && !tel(n + 1, z.einde(n)).some((x) => !z.geenWw(x) || DEEL.has(z.l(x)) && !VOORZETSEL.has(z.l(x)))) zeg('voorzetsel', `naar ${z.stuk(k + 1, n)}`, k, n);
      }
      if (/^(?:om|aan)$/.test(a) && b === 'de' && DAGDEEL.has(c)) zeg('tijd', `in de ${c}`, i, i + 2, 'dagdeel');
      if (a === 'op' && (b === 'weekend' || (/^(?:de|het)$/.test(b) && c === 'weekend')) && !z.t.some((x) => /^(?:verheug|verheugt|verheugen|wacht|wachten|hoop|hopen)$/.test(x.l))) zeg('tijd', 'in het weekend', i, b === 'weekend' ? i + 1 : i + 2, 'dagdeel');
      if (a === 'op' && b === 'de' && /^(?:zomer|winter|lente|herfst)$/.test(c)) zeg('tijd', `in de ${c}`, i, i + 2, 'dagdeel');
      if (a === 'in' && b === 'de' && /^(?:eerste|tweede|derde|vierde|vijfde|zesde)$/.test(c) && z.l(i + 3) === 'verdieping') zeg('voorzetsel', `op ${z.stuk(i + 1, i + 3)}`, i, i + 3);
      if (a === 'bij' && VERVOER.has(b) && (eindeZin(i + 1) || VOORZETSEL.has(c))) zeg('voorzetsel', `met de ${b}`, i, i + 1);
      // het, me: "Ik vind leuk.", "Ik voel niet goed."
      if (/^(?:vind|vindt|vinden)$/.test(a) && (PERSOON.test(vz) || z.zn(i - 1)) && !(i > 1 && /^(?:wat|dat|die)$/.test(z.l(i - 2)))) {
        const k = /^(?:heel|erg|niet)$/.test(b) ? i + 2 : i + 1;
        if (!(z.vormVan(i - 2, 'mv') && i > 1) && /^(?:leuk|mooi|lekker|goed|belangrijk|moeilijk|makkelijk|gezellig|fijn|interessant)$/.test(z.l(k)) && (eindeZin(k) || /^(?:want|omdat|maar)$/.test(z.l(k + 1)))) zeg('het', `${z.w(i)} het ${z.stuk(i + 1, k)}`, i, k);
      }
      if (/^(?:voel|voelt|voelen)$/.test(a) && /^(?:ik|hij|zij|wij|we)$/.test(vz)) {
        const k = /^(?:heel|erg|niet|nu|vandaag)$/.test(b) ? i + 2 : i + 1;
        if (/^(?:goed|ziek|slecht|beter|moe|fijn)$/.test(z.l(k))) zeg('me', `${z.w(i)} ${{ ik: 'me', hij: 'zich', zij: 'zich', wij: 'ons', we: 'ons' }[vz]} ${z.stuk(i + 1, k)}`, i, k);
      }
      // mij naam, voor u brief, met jou auto, hem is ziek, hun zijn
      const naVz = VOORZETSEL.has(vz) && z.vast(i - 1);
      if (/^(?:mij|u|hem)$/.test(a) && z.zn(i + 1) && !I.vorm.has(b) && b !== 'vissen' && ((naVz && vz !== 'om' && (a !== 'mij' || ((MENS.has(b) || I.enkel.has(b)) && (eindeZin(i + 1) || VOORZETSEL.has(c) || c === 'en'))) && !(i === 1 && z.isWw(i + 2))) || (begin && a === 'mij')) && !I.anders.has(b)) zeg('mijn', groot({ mij: 'mijn', u: 'uw', hem: 'zijn' }[a]) + ' ' + z.w(i + 1), i, i + 1, 'bezit');
      if (a === 'jou' && I.enkel.has(b)) zeg('mijn', groot('jouw') + ' ' + z.w(i + 1), i, i + 1, 'bezit');
      if (VOORZETSEL.has(a) && /^(?:mijn|jouw)$/.test(b) && z.n > 3 && (i + 1 === z.n - 1 || !z.vast(i + 1) || (/^(?:werken|komen|helpen|gaan|bellen|koken|betalen|doen|kopen|wachten|spelen|praten|staan|zitten)$/.test(c) && eindeZin(i + 2) && z.n > 3))) zeg('mijn', `${z.w(i)} ${b === 'mijn' ? 'mij' : 'jou'}`, i, i + 1, 'bezit');
      if (a === 'hun' && (i === 0 || /^(?:maar|want|en)$/.test(vz)) && /^(?:hebben|gaan|komen|maken|willen|kunnen|moeten|wonen|werken|doen|zeggen|vinden|weten)$/.test(b)) zeg('mijn', `${/^[A-Z]/.test(z.w(i)) ? 'Zij' : 'zij'} ${z.w(i + 1)}`, i, i + 1, 'persoon');
      else if (i === 0 && /^(?:hem|haar|hun)$/.test(a) && /^(?:is|heeft|gaat|komt|werkt|woont|wil|kan|moet|zijn|hebben|gaan|komen|wonen|werken)$/.test(b) && !(a === 'hun' && b === 'zijn' && z.zn(2))) zeg('mijn', `${a === 'hem' ? 'Hij' : 'Zij'} ${z.w(1)}`, 0, 1, 'persoon');
      // wij zien ons: elkaar
      if (b === 'ons' && z.vast(i + 1) && /^(?:zien|ontmoeten|spreken|kennen|bellen|begrijpen)$/.test(a) && /^(?:wij|we)$/.test(vz)) zeg('elkaar', `${z.w(i)} elkaar`, i, i + 1);
      // het huis die: dat
      if (/^(?:het|een|mijn)$/.test(vz) && I.lidwoord.get(a) === 'het' && b === 'die' && !z.mv(i) && z.l(i - 2) !== 'en' && PERSOON.test(c)) zeg('dat', `${z.w(i)} dat`, i, i + 1);
      // weten en kennen, maken en doen
      if (/^(?:ken|kent|kennen)$/.test(a) && (/^(?:waar|wanneer|hoe|waarom|wat)$/.test(b) || (b === 'dat' && z.onderwerp(i + 2)) || (b === 'niet' && /^(?:waar|wanneer|hoe|waarom|wat)$/.test(c)))) zeg('kennen', { ken: 'weet', kent: 'weet', kennen: 'weten' }[a], i, i, 'weten');
      if (/^(?:maak|maakt|maken)$/.test(a) && /^(?:boodschappen|sport)$/.test(b)) zeg('maken', `${{ maak: 'doe', maakt: 'doet', maken: 'doen' }[a]} ${b === 'sport' ? 'aan sport' : b}`, i, i + 1);
      if (/^(?:doe|doet|doen)$/.test(a) && ((b === 'een' && /^(?:afspraak|foto)$/.test(c)) || b === "foto's")) zeg('maken', `${{ doe: 'maak', doet: 'maakt', doen: 'maken' }[a]} ${z.stuk(i + 1, b === 'een' ? i + 2 : i + 1)}`, i, b === 'een' ? i + 2 : i + 1);
      if (/^(?:zie|ziet|zien)$/.test(a) && /^(?:tv|televisie)$/.test(b)) zeg('maken', `${{ zie: 'kijk', ziet: 'kijkt', zien: 'kijken' }[a]} ${b}`, i, i + 1, 'kijken');
      // "om Nederlands leren": om ... te
      if (a === 'om' && i > 1 && !/^(?:\d.*|half|kwart|deze|die)$/.test(b) && c !== 'hoek' && !GETAL.has(b) && !z.omTe(i) && (!tel(0, i - 1).some((k) => MODAAL.has(z.l(k))) || tel(1, i - 1).some((k) => z.vormVan(k, 'mv') && !z.geenWw(k) && !MODAAL.has(z.l(k))))) {
        let j = z.einde(i); const h = tel(i + 2, j).find((k) => z.vormVan(k, 'mv') && !z.zn(k) && !z.geenWw(k) && !z.vormVan(k, 'ik')); if (h && (h === j || VOORZETSEL.has(z.l(h + 1)))) j = h;
        if (j > i + 1 && j < i + 7 && z.vormVan(j, 'mv') && !z.zn(j) && !z.geenWw(j) && !tel(i + 1, j - 1).some((k) => !z.geenWw(k) || PERSOON.test(z.l(k)) || z.l(k) === 'uur') && tel(0, i - 1).some((k) => z.isWw(k))) { const x = (I.vorm.get(z.l(j)) || []).find((v) => v.p === 'mv'); zeg('omte', `${z.stuk(i, j - 1)} ${x && x.los ? `${x.los} te ${x.kern}` : `te ${z.w(j)}`}`, i, j); } // voor te bereiden
      }
      // "Zijn veel winkels in mijn buurt."
      if (i === 0 && a === 'zijn' && !z.vraag && /^(?:veel|geen|twee|drie)$/.test(b) && z.eind) zeg('er', `Er zijn ${z.w(1)}`, 0, 1);
      if (/^(?:nederlandse|engelse)$/.test(a) && b === 'taal' && z.isWw(i - 1)) zeg('mist', `de ${z.w(i)} taal`, i, i + 1);
    }
    return uit;
  }

  // ---------- nog meer regels (ronde 3) ----------
  // "want zij ouders wonen ver weg", "Hij auto is kapot.": haar, zijn
  function zijOuders(z) {
    for (const i of starts(z)) if (/^(?:hij|zij)$/.test(z.l(i)) && z.vast(i) && z.vast(i + 1) && z.zn(i + 1) && !z.isWw(i + 1) && z.isWw(i + 2) && !z.vormVan(i + 2, 'vd')) {
      const goed = z.l(i) === 'hij' ? 'zijn' : 'haar', groot = /^[A-Z]/.test(z.w(i)) ? goed[0].toUpperCase() + goed.slice(1) : goed;
      return { ...schrijf('mijn', `${groot} ${z.w(i + 1)}`, z.stuk(i, i + 1), HELP.bezit), plek: [i, i + 1] };
    }
    return null;
  }

  // "Ik spel elke donderdag tennis.": het woord na ik lijkt op een werkwoord
  function ikSpelling(z) {
    for (const i of starts(z)) {
      const k = i + 1, l = z.l(k);
      if (z.l(i) !== 'ik' || !z.vast(i) || k >= z.n - 1 || z.isWw(k) || z.t[k].naam || z.heeftWw(k, z.einde(k)) || VOORZETSEL.has(l) || BIJWOORD.has(l) || BEPALER.has(l) || GRENS.has(l) || GETAL.has(l) || PERSOON.test(l)) continue;
      const goed = [...new Set(z.I.ik.values())].filter((w) => w !== l && w[0] === l[0] && fouteVormen(w).has(l));
      if (goed.length === 1) return { ...schrijf('spelling', goed[0], z.w(k), HELP.spelling), plek: [k, k] };
    }
    return null;
  }

  // het werkwoord naar het einde: "moet drie dagen thuis blijven" -> "drie dagen thuis moet blijven". v tot en met j
  function achteraan(z, v, j) {
    const x = z.vormVan(v, 'ik', 'hij', 'jij', 'mv');
    if (j === v) return z.w(v);
    if (j > v && z.vormVan(j, 'mv', 'vd') && !z.zn(j) && (MODAAL.has(z.l(v)) || (x && /^(?:gaan|hebben|zijn)$/.test(x.inf)))) return `${j - 1 > v ? z.stuk(v + 1, j - 1) + ' ' : ''}${z.w(v)} ${z.w(j)}`;
    return `${z.stuk(v + 1, j)} ${z.w(v)}`;
  }

  // "Ik hoop ik kan komen.", "De dokter zegt ik moet rusten.": dat
  function datMist(z) {
    for (let i = 1; i + 2 < z.n; i++) {
      if (!/^(?:denk|denkt|denken|hoop|hoopt|hopen|zeg|zegt|zeggen|weet|vind|vindt|geloof|gelooft)$/.test(z.l(i)) || !(z.vast(i) || (/,$/.test(z.t[i].ruw) && /^(?:denk|hoop)$/.test(z.l(i))))) continue;
      if (!(PERSOON.test(z.l(i - 1)) || z.zn(i - 1) || z.t[i - 1].naam) || /^(?:wat|hoe|dan|zoals)$/.test(z.l(0)) || (i > 1 && z.isWw(i - 2))) continue;
      const o = z.onderwerp(i + 1), v = o && i + 1 + o.n;
      if (!o || z.l(i + 1) === 'dat' || tel(i + 1, z.einde(v || i)).some((k) => z.l(k) === 'te') || (o.n > 1 ? !/^(?:denk|hoop)$/.test(z.l(i)) || z.isBijzin(i) : !/^(?:ik|hij|wij|we|jij|u|zij)$/.test(z.l(i + 1))) || v >= z.n - 1 || !z.past(v, o.soort) || z.zn(v)) continue;
      return { soort: 'datmist', ...HELP.datmist, plek: [i, v], nl: ['Hier mist ', { b: 'dat' }, '. Schrijf: ', { b: `${z.stuk(i < 6 ? 0 : i, i)} dat ${z.stuk(i + 1, v - 1)} ${achteraan(z, v, z.einde(v))}` }, '.'] };
    }
    return null;
  }

  // "Mijn zus heet Elena en hij woont in Rotterdam.": zij
  const VROUW = set('zus dochter moeder vrouw oma vriendin buurvrouw tante lerares juf');
  function hijZij(z) {
    const o = z.onderwerp(0);
    if (!o || o.n < 2 || !VROUW.has(z.l(1))) return null;
    for (let i = o.n + 1; i + 1 < z.n; i++) {
      if (!/^(?:en|maar)$/.test(z.l(i)) || z.l(i + 1) !== 'hij' || z.isBijzin(i)) continue;
      if (tel(o.n, i - 1).some((k) => (MENS.has(z.l(k)) || PERSOON.test(z.l(k))) || /^(?:zijn|met|hem)$/.test(z.l(k)))) return null;
      return { soort: 'hijzij', ...HELP.persoon, plek: [i, i + 1], nl: [{ b: z.stuk(0, 1) }, ' is een vrouw. Schrijf ', { b: 'zij' }, ', niet ', { b: 'hij' }, '.'] };
    }
    return null;
  }

  // "Nu wil sparen voor een reis.", "Ik kom niet, want heb koorts.": ik
  function ikMist(z) {
    if (z.vraag || !z.eind) return null;
    for (const i of [...(VOOR1.test(z.l(0)) && z.vast(0) ? [1] : []), ...tel(1, z.n - 3).filter((k) => z.l(k) === 'want' && z.vast(k)).map((k) => k + 1)]) {
      if (!/^(?:wil|heb|ben|kan|moet|ga)$/.test(z.l(i)) || !z.vast(i)) continue;
      const j = z.einde(i);
      const modaal = /^(?:wil|kan|moet)$/.test(z.l(i));
      if (j < i + 1 || !z.alleBekend(i, j) || (modaal && (BEPALER.has(z.l(i + 1)) || GETAL.has(z.l(i + 1)) || !tel(i + 1, j).some((k) => z.vormVan(k, 'mv')))) || tel(i + 1, j).some((k) => PERSOON.test(z.l(k)) || /^(?:er|het|dat|dit|iemand|iedereen|niemand|alles|men)$/.test(z.l(k)) || z.t[k].naam || (z.zn(k) && !/^(?:heb|ga)$/.test(z.l(i)) && !VOORZETSEL.has(z.l(k - 1)) && !VOORZETSEL.has(z.l(k - 2))))) continue;
      const voor = i === 1 ? z.w(0) : 'want';
      return { soort: 'wie', ...HELP.wie, plek: [i - 1, i], nl: ['Wie? Schrijf ook ', { b: 'ik' }, ': ', { b: i === 1 ? `${voor} ${z.l(i)} ik ${z.stuk(i + 1, j)}` : `want ik ${z.stuk(i, j)}` }, '.'] };
    }
    return null;
  }

  // woorden die aan elkaar horen: "hoofd pijn", "telefoon nummer", "zondag ochtend", "op halen"
  const slotVd = (z, k) => (k === z.n - 1 || !z.vast(k)) && !!z.vormVan(k, 'vd');
  const LOS_MAG = set('halfuur thuiswerken goednieuws opnieuw zoveel hoeveel inkomen');
  const VOOR_WINKEL = set('bloemen boeken kleding schoenen groente fietsen fiets speelgoed kleren meubel');
  function aanElkaar(z) {
    const I = z.I, uit = [];
    const daar = z.t.some((x) => /^(?:er|daar|waar|hier)$/.test(x.l));
    for (let i = 0; i + 1 < z.n; i++) {
      if (!z.vast(i) || z.t[i + 1].naam) continue;
      const a = z.l(i), b = z.l(i + 1), heel = a + b;
      const zeg = (goed) => uit.push({ ...schrijf('een', goed, z.stuk(i, i + 1), HELP.een), plek: [i, i + 1] });
      const groot = (x) => (/^[A-Z]/.test(z.w(i)) ? x[0].toUpperCase() + x.slice(1) : x);
      if (a === 'week' && b === 'end') { zeg('weekend'); continue; }
      if (/dag$/.test(a) && WEEKDAG.has(a) && DAGDEEL.has(b)) { zeg(groot(heel)); continue; }
      if (/^(?:hoofd|buik|keel|rug|tand|oor)$/.test(a) && b === 'pijn') { zeg(heel); continue; }
      if (b === 'winkel' && VOOR_WINKEL.has(a) && !z.isWw(i - 1)) { zeg(heel); continue; }
      if (a === 's' && /^(?:avonds|ochtends|middags|nachts|morgens)$/.test(b)) { uit.push({ ...schrijf('een', `'${z.w(i)} ${b}`, z.stuk(i, i + 1), HELP.sAvonds), plek: [i, i + 1] }); continue; }
      if (DEEL.has(a) && /^(?:terug|op|mee|af|uit|aan|in|weg|thuis|schoon|klaar)$/.test(a) && !daar && z.vormVan(i + 1, 'vd') && (I.vorm.get(heel) || []).some((x) => x.p === 'vd') && !(a === 'in' || a === 'op' || a === 'aan') | (slotVd(z, i + 1) && !VOORZETSEL.has(z.l(i - 1)))) { if ((I.vorm.get(heel) || []).some((x) => x.p === 'vd') && !daar) { zeg(heel); continue; } }
      if ((a === 'hoofd' && b === 'stad') || (a === 'ander' && b === 'half') || (a === 'zo' && b === 'wel' && !z.isWw(i + 2) && tel(i + 2, z.n - 1).some((k) => z.l(k) === 'als'))) { zeg(groot(heel)); continue; }
      if (a.length < 2 || b.length < 3 || LOS_MAG.has(heel) || !(heel in I.W.vormen)) continue;
      const deel = I.W.delen[heel];
      if (deel && deel.length === 1 && deel[0] === a.length && a.length > 2 && I.lidwoord.get(heel) && I.lidwoord.has(b) && !DEEL.has(a) && !VOORZETSEL.has(a) && !BIJV.has(a) && !MET_E.has(a) && !BIJWOORD.has(a) && !z.isWw(i) && !(z.isWw(i + 1) && z.onderwerp(i + 2, true, true))) zeg(groot(heel));
      // "op halen", "schoon maken" aan het einde van de zin, niet na er, daar, waar ("ik kan er niet op komen")
      else if (/^(?:af|op|mee|terug|uit|schoon)$/.test(a) && !daar && z.vormVan(i + 1, 'mv') && (I.vorm.get(heel) || []).some((x) => x.p === 'mv' && x.los === a) && (i + 1 === z.n - 1 || !z.vast(i + 1)) && tel(0, i - 1).some((k) => MODAAL.has(z.l(k)))) zeg(heel);
    }
    const x = z.l(0);
    if (/^(?:avonds|ochtends|middags|nachts|morgens)$/.test(x)) uit.push({ ...schrijf('een', `'s ${x[0].toUpperCase()}${x.slice(1)}`, z.w(0), HELP.sAvonds), plek: [0, 0] });
    return uit;
  }

  const BIJ_ZN = /^(?:heel|erg|te)$/;
  // C, F, G, M, N, O: uw / u, al mijn, op de 22 mei, invloed op, het is mogelijk, voor hen
  function nogMeer(z) {
    const uit = [], I = z.I;
    const zeg = (soort, goed, i, j, help) => uit.push({ ...schrijf(soort, goed, z.stuk(i, j), HELP[help || soort]), plek: [i, j] });
    for (let i = 0; i < z.n; i++) {
      const a = z.l(i), b = z.l(i + 1), c = z.l(i + 2), vz = z.l(i - 1), slot = i === z.n - 1 || !z.vast(i);
      // "Ik schrijf uw omdat ...", "dat uw voor het eten zorgt"
      if (a === 'uw' && !(z.t[i + 1] && z.t[i + 1].naam) && (slot ? i > 0 && !/^(?:van|de)$/.test(vz) : (VOORZETSEL.has(b) && b !== 'na') || /^(?:de|het|een|mijn|niet|ook|graag|dat|omdat|of)$/.test(b) || (z.past(i + 1, 'jij') && !z.zn(i + 1) && !OOK_ZN.has(b) && b !== 'dood' && !z.vormVan(i + 1, 'mv', 'vd') && !BIJV.has(b)))) { zeg('mijn', /^U/.test(z.w(i)) ? 'U' : 'u', i, i, 'bezit'); uit[uit.length - 1].zet = [[i, /^U/.test(z.w(i)) ? 'U' : 'u']]; }
      if (!z.vast(i)) continue;
      if (a === 'alle' && /^(?:mijn|jouw|je|uw|onze|ons|jullie|hun|haar|zijn)$/.test(b) && z.vast(i + 1) && (z.zn(i + 2) || MET_E.has(c))) zeg('mijn', `${/^A/.test(z.w(i)) ? 'Al' : 'al'} ${b}`, i, i + 1, 'al2');
      if (/^(?:op|van|voor|tot)$/.test(a) && b === 'de' && /^\d{1,2}$/.test(c) && MAAND.has(z.l(i + 3))) zeg('tijd', `${z.w(i)} ${z.stuk(i + 2, i + 3)}`, i, i + 3, 'geenlw');
      // 29 Juli, op Maandag: een kleine letter
      if ((/^\d{1,2}$/.test(a) || /^(?:op|in|van|vanaf|tot|elke|volgende|vorige)$/.test(a)) && (MAAND.has(b) || (WEEKDAG.has(b) && !/^\d/.test(a))) && /^[A-Z][a-z]+$/.test(z.w(i + 1))) uit.push({ soort: 'kleineletter', ...HELP.kleineletter, plek: [i + 1, i + 1], zet: [[i + 1, b]], nl: ['Schrijf ', { b: b }, ' met een kleine letter.'] });
      if (a === 'in' && /^(?:welke|deze|die)$/.test(b) && c === 'manier') zeg('voorzetsel', `op ${b} manier`, i, i + 2);
      if (a === 'invloed' && b === 'aan') zeg('voorzetsel', 'invloed op', i, i + 1);
      if (a === 'tegenstelling' && b === 'met' && z.l(i - 1) === 'in') zeg('voorzetsel', 'tegenstelling tot', i, i + 1);
      if (a === 'interesse' && b === 'op') zeg('voorzetsel', 'interesse in', i, i + 1);
      if (a === 'er' && b === 'is' && /^(?:mogelijk|belangrijk|moeilijk|makkelijk|goed|leuk)$/.test(c) && /^(?:om|dat)$/.test(z.l(i + 3))) zeg('het', `${/^E/.test(z.w(i)) ? 'Het' : 'het'} is`, i, i + 1);
      if (VOORZETSEL.has(a) && b === 'hun' && (i + 1 === z.n - 1 || /[.,;!?]$/.test(z.t[i + 1].ruw))) zeg('mijn', `${z.w(i)} hen`, i, i + 1, 'hen');
      if (/^(?:feest|vergadering|cursus|les|gesprek)$/.test(a) && /^(?:neemt|nam)$/.test(b) && c === 'plaats') zeg('maken', `${b === 'nam' ? 'vond' : 'vindt'} plaats`, i + 1, i + 2, 'plaatsvinden');
      // "Wij zullen het feest op het plein te vieren.": te hoort er niet
      if (a === 'te' && z.vormVan(i + 1, 'mv') && (i + 1 === z.n - 1 || !z.vast(i + 1)) && !/^(?:iets|niets|veel|wat|genoeg|meer|weinig|om|niet|graag|ook|zijn|ben|is|bent)$/.test(vz)) {
        let k = i - 1; while (k > 0 && z.vast(k - 1) && !z.grens(k) && !(MODAAL.has(z.l(k)))) k--;
        if (MODAAL.has(z.l(k)) && i - k > 2 && i - k < 11 && !tel(k, i).some((q) => /^(?:om|zonder|door|van)$/.test(z.l(q))) && !tel(k + 1, i - 1).some((q) => !z.geenWw(q) || BIJ_ZN.test(z.l(q)) && q === i - 1 || /^(?:iets|niets|veel|tijd|zin|plan|nodig|blij|klaar)$/.test(z.l(q))) && z.alleBekend(k, i + 1)) uit.push({ soort: 'te', ...HELP.te, plek: [k, i + 1], nl: ['Na ', { b: z.l(k) }, ' komt geen ', { b: 'te' }, ': ', { b: `${z.stuk(k, i - 1)}${I.vorm.has(vz + b) ? '' : ' '}${z.w(i + 1)}` }, '.'] }); // uit te nodigen: uitnodigen
      }
    }
    return uit;
  }

  const OVERTREF = new Map(Object.entries({ groot: 'grootste', klein: 'kleinste', mooi: 'mooiste', oud: 'oudste', jong: 'jongste', duur: 'duurste', leuk: 'leukste', lekker: 'lekkerste', goed: 'beste', goedkoop: 'goedkoopste', snel: 'snelste', lang: 'langste', druk: 'drukste', gezellig: 'gezelligste' }));
  const E_VOOR_MV = set('groot klein mooi nieuw oud leuk duur goedkoop kort jong aardig vriendelijk interessant rood blauw groen zwart wit geel warm koud');
  const STE = new Set([...OVERTREF.values(), 'enige']);
  function verder(z) {
    const I = z.I, uit = [];
    const zeg = (soort, goed, i, j, help, zet) => uit.push({ ...schrijf(soort, goed, z.stuk(i, j), HELP[help || soort]), plek: [i, j], zet });
    const eindeZin = (i) => i >= z.n - 1 || !z.vast(i);
    for (let i = 0; i < z.n; i++) {
      const a = z.l(i), b = z.l(i + 1), c = z.l(i + 2), vz = z.l(i - 1);
      const groot = (x) => (i === 0 ? x[0].toUpperCase() + x.slice(1) : x);
      if (a === 'beetje' && vz !== 'bij' && b !== 'bij' && !/^(?:een|klein|die|dat|dit|het|elk)$/.test(vz) && i > 0) zeg('mist', 'een beetje', i, i);
      if (!z.vast(i)) {
        // "Mijn collega's zijn aardige."
        const k = /^(?:heel|erg|niet|ook)$/.test(vz) ? i - 2 : i - 1;
        if (MET_E.has(a) && !/^(?:volgende|vorige|andere)$/.test(a) && /[.!?]$/.test(z.t[i].ruw) && /^(?:is|zijn|was|waren|ben)$/.test(z.l(k)) && (z.zn(k - 1) || PERSOON.test(z.l(k - 1)) || /^(?:het|dat|dit)$/.test(z.l(k - 1)))) zeg('bijvnaw', MET_E.get(a), i, i);
        if (a === 'mij' && vz === 'dan') zeg('danik', 'dan ik', i - 1, i, 'danik');
        continue;
      }
      if (MET_E.has(a) && /^(?:is|zijn|was|waren)$/.test(vz) && (z.zn(i - 2) || PERSOON.test(z.l(i - 2))) && /^(?:en|maar|want|omdat)$/.test(b) && !MET_E.has(c) && !z.zn(i + 2)) zeg('bijvnaw', MET_E.get(a), i, i);
      // hele zonder de, heel in plaats van hele
      if (a === 'hele' && z.zn(i + 1) && !z.mv(i + 1) && !(BEPALER.has(vz) || /^(?:een|die|dat|je|jullie|m'n|z'n)$/.test(vz)) && i > 0) zeg('mist', `${I.lidwoord.get(b) || 'de'} hele ${b}`, i, i + 1);
      if (a === 'heel' && /^(?:de|mijn|onze|het)$/.test(vz) && z.zn(i + 1) && !z.mv(i + 1)) zeg('bijv', `${vz} hele ${b}`, i - 1, i + 1);
      if (a === 'eigen' && vz !== 'uit' && I.enkel.has(b) && !(vz === 'in' && /^(?:land|huis|tuin|keuken|stad)$/.test(b)) && !BEPALER.has(vz) && (z.isWw(i - 1) || PERSOON.test(vz) || VOORZETSEL.has(vz)) && (eindeZin(i + 1) || !z.zn(i + 2))) zeg('mist', `een eigen ${b}`, i, i + 1, 'mist', [[i, 'een eigen']]);
      if (/^(?:eerste|tweede|derde|vierde|vijfde)$/.test(a) && /^(?:etage|verdieping)$/.test(b) && vz === 'op') zeg('mist', `de ${a} ${b}`, i, i + 1);
      if (/^(?:geef|geeft|geven)$/.test(a) && b === 'feest') zeg('mist', `${z.w(i)} een feest`, i, i + 1);
      // volgende jaar, vorig week
      if (/^(?:volgende|vorige|volgend|vorig)$/.test(a) && /^(?:jaar|weekend|week|maand|keer|zomer)$/.test(b)) {
        const goed = a.replace(/e$/, '') + (I.lidwoord.get(b) === 'het' ? '' : 'e');
        if (vz === 'de' && I.lidwoord.get(b) === 'het') zeg('lidwoord', `het ${a.replace(/e?$/, 'e')} ${b}`, i - 1, i + 1);
        else if (goed !== a && !/^(?:het|dit|dat|mijn|hele|zijn)$/.test(vz)) zeg('lidwoord', groot(goed) + ' ' + b, i, i + 1);
      }
      // mooi schilderijen, de meest grote kamer
      if (E_VOOR_MV.has(a) && z.mv(i + 1) && !z.isWw(i + 1) && !/^(?:hoe|zo|vind|vindt|vinden|het|is|zijn)$/.test(vz)) zeg('bijvmv', `${BIJV.get(a)} ${z.w(i + 1)}`, i, i + 1, 'bijvmv', [[i, BIJV.get(a)]]);
      if (a === 'meest' && MET_E.has(b) && OVERTREF.has(MET_E.get(b))) zeg('meer', OVERTREF.get(MET_E.get(b)), i, i + 1, 'meest');
      // tijd: na de elf uur, al van drie jaar
      if (/^(?:om|na|voor|tot|rond)$/.test(a) && b === 'de' && (GETAL.has(c) || /^\d/.test(c)) && z.l(i + 3) === 'uur') zeg('tijd', `${z.w(i)} ${z.stuk(i + 2, i + 3)}`, i, i + 3, 'geenlw');
      if (a === 'van' && (GETAL.has(b) || /^\d+$/.test(b)) && c === 'jaar' && (/^(?:al|daar|hier)$/.test(vz) || /^(?:woon|werk|leer)$/.test(vz)) && z.t.some((x) => /^(?:woon|woont|wonen|werk|werkt|werken|leer|leert)$/.test(x.l))) zeg('voorzetsel', vz === 'al' ? z.stuk(i + 1, i + 2) : `al ${z.stuk(i + 1, i + 2)}`, i, i + 2, 'al');
      // het, dat
      if (a === 'hoe' && b === 'gaat' && c === 'met') zeg('het', `${z.w(i)} gaat het met`, i, i + 2);
      if (/^(?:hoop|denk|hoopt|denkt)$/.test(a) && b === 'dat' && (c === 'geen' || TOESTAND.has(c)) && z.l(z.einde(i + 2)) === 'is') zeg('het', `${z.w(i)} dat het ${z.w(i + 2)}`, i, i + 2);
      if (/^(?:een|het|mijn)$/.test(vz) && (I.lidwoord.get(a) === 'het' && !z.mv(i)) && b === 'die' && z.vast(i + 1) && z.l(i - 2) !== 'en' && !PERSOON.test(c) && (z.onderwerp(i + 2) || /^(?:is|heeft|was)$/.test(c))) zeg('dat', `${z.w(i)} dat`, i, i + 1);
      // werk als een leraar
      if (a === 'als' && b === 'een' && BEROEP.has(c) && tel(0, i - 1).some((k) => /^(?:werk|werkt|werken|werkte)$/.test(z.l(k)))) zeg('geenlw', `als ${c}`, i, i + 2);
      // wat ben je doen, het is niet werken
      if (/^(?:ben|is|zijn)$/.test(a) && PERSOON.test(b) && c === 'doen' && z.l(i - 1) === 'wat') zeg('dubbel', `${{ ben: b === 'je' || b === 'jij' ? 'doe' : 'doe', is: 'doet', zijn: 'doen' }[a]} ${b}`, i, i + 2);
      if (/^(?:is|ben)$/.test(a) && b === 'niet' && /^(?:werken|komen|willen|begrijpen|weten|hebben)$/.test(c) && (PERSOON.test(vz) || vz === 'het' || z.zn(i - 1)) && !z.t.some((x) => /^(?:gaan|aan)$/.test(x.l))) uit.push({ soort: 'dubbel', ...HELP.dubbel, plek: [i, i + 2], nl: ['Schrijf: ', { b: `${z.w(i - 1)} ${goedeVorm(I, c, a === 'ben' ? 'ik' : 'hij')} niet` }, '.'] });
      // voornaamwoorden
      if (a === 'dan' && b === 'mij' && eindeZin(i + 1) && i + 1 === z.n - 1 && z.vast(i + 1)) zeg('danik', 'dan ik', i, i + 1);
      if (i === 0 && b === 'zich' && z.vormVan(0, 'ik')) zeg('me', `${z.w(0)} je`, 0, 1, 'zich');
      if (a === 'hun' && z.isWw(i - 1) && /^(?:weg|op|mee|terug|niet|in|uit)$/.test(b) && eindeZin(i + 1)) zeg('mijn', `ze ${b}`, i, i + 1, 'ze');
      if (/^(?:in|bij)$/.test(a) && b === 'mijn' && c === 'thuis') zeg('huis', 'bij mij thuis', i, i + 2);
      if (a === 'ons' && /^(?:ontmoeten|zien)$/.test(b) && z.t.some((x) => /^(?:wij|we)$/.test(x.l)) && eindeZin(i + 1) | VOORZETSEL.has(c)) zeg('elkaar', `elkaar ${b}`, i, i + 1);
      if (/^(?:interesseer|interesseert|interesseren)$/.test(a) && b === 'voor' && !tel(0, i - 1).some((k) => /^(?:zich|me|mij|ons)$/.test(z.l(k)) || (z.l(k) === 'je' && z.l(k - 1) === 'je'))) zeg('me', `${z.w(i)} ${{ ik: 'me', wij: 'ons', we: 'ons' }[vz] || 'zich'} voor`, i, i + 1, 'interesse');
      // voorzetsels
      if (a === 'blij' && b === 'van' && /^(?:haar|hem|jou|jullie|hen|mijn|jouw|onze)$/.test(c) && tel(0, i - 1).some((k) => /^(?:ben|is|zijn|was)$/.test(z.l(k))) && !z.t.some((x) => /^(?:er|daar|word|wordt|worden)$/.test(x.l))) zeg('voorzetsel', 'blij met', i, i + 1);
      if (a === 'van' && b === 'verschillende' && c === 'landen' && /^(?:mensen|vrienden|collega's|buren|leerlingen|kinderen|komen|kom|komt)$/.test(vz)) zeg('voorzetsel', 'uit verschillende landen', i, i + 2);
      if (a === 'inschrijven' && b === 'op' && /^(?:de|een)$/.test(c) && /^(?:cursus|les|opleiding)$/.test(z.l(i + 3))) zeg('voorzetsel', 'inschrijven voor', i, i + 1);
      if (/^(?:zie|ziet|zien)$/.test(a) && PERSOON.test(b) && /^(?:tv|televisie)$/.test(c)) zeg('maken', `${{ zie: 'kijk', ziet: 'kijkt', zien: 'kijken' }[a]} ${b} ${c}`, i, i + 2, 'kijken');
      // "voor maken de verwarming", "voor gaan naar haar werk": om ... te
      if (a === 'voor' && z.vormVan(i + 1, 'mv') && !/^(?:eten|leven|drinken)$/.test(b) && z.vast(i + 1) && (/^(?:de|het|een|mijn|onze)$/.test(c) && z.zn(i + 3) || (c === 'naar' && b === 'gaan'))) zeg('omte', `om ${z.stuk(i + 2, c === 'naar' ? z.einde(i) : i + 3)} te ${b}`, i, c === 'naar' ? z.einde(i) : i + 3);
      // mijn dochter's verjaardag
      if (/^[a-z]+[^aeiouy]'s$/.test(a) && BEZIT.has(vz) && z.zn(i + 1)) zeg('bezits', `de ${b} van ${vz} ${a.slice(0, -2)}`, i - 1, i + 1);
    }
    // "Hoeveel kost cursus?", "Waar is station?"
    if (/^(?:waar|wanneer|hoeveel|wat|hoe)$/.test(z.l(0))) {
      const v = z.l(0) === 'hoe' ? 2 : 1, n = z.l(v + 1);
      if (/^(?:kost|begint|is|komt|staat|ligt|sluit|vertrekt|stopt)$/.test(z.l(v)) && z.vast(v) && I.enkel.has(n) && !z.t[v + 1].naam && (eindeZin(v + 1) || /^(?:en|in|op|van|met|voor)$/.test(z.l(v + 2)))) zeg('mist', `${I.lidwoord.get(n)} ${n}`, v + 1, v + 1);
    }
    return uit;
  }

  // ---------- uit teksten van echte beginners (1.56.2) ----------
  const LANGNAAM = Object.assign(Object.create(null), { syria: 'Syrië', america: 'Amerika', brazil: 'Brazilië', brasil: 'Brazilië', germany: 'Duitsland', turkey: 'Turkije', poland: 'Polen', ukraine: 'Oekraïne', spain: 'Spanje', italy: 'Italië', france: 'Frankrijk', greece: 'Griekenland', europe: 'Europa', africa: 'Afrika', asia: 'Azië', belgium: 'België', england: 'Engeland', morocco: 'Marokko', egypt: 'Egypte', ethiopia: 'Ethiopië', netherlands: 'Nederland', mongolie: 'Mongolië', tunesie: 'Tunesië', algerije: '', somalie: 'Somalië', india: '', romania: 'Roemenië', bulgaria: 'Bulgarije' });
  const LIJDEND = { ik: 'mij', hij: 'hem', zij: 'haar', wij: 'ons' };
  const STOF = set('lawaai werk verkeer tijd geld water plezier eten afval nieuws regen sneeuw informatie hulp muziek fruit groente ruimte natuur');
  function beginners(z) {
    const I = z.I, uit = [];
    const zeg = (soort, goed, i, j, help, zet) => uit.push({ ...schrijf(soort, goed, z.stuk(i, j), HELP[help || soort]), plek: [i, j], zet });
    const slot = (i) => i >= z.n - 1 || !z.vast(i);
    for (let i = 0; i < z.n; i++) {
      const a = z.l(i), b = z.l(i + 1), c = z.l(i + 2), vz = z.l(i - 1);
      if (/^[A-Z]/.test(z.w(i)) && LANGNAAM[a]) zeg('spelling', LANGNAAM[a], i, i, 'spelling', [[i, LANGNAAM[a]]]);
      // iets nieuwe: iets nieuws
      if (/^(?:iets|niets)$/.test(vz) && MET_E.has(a) && z.vast(i - 1) && !z.zn(i + 1)) zeg('bijv', `${vz} ${MET_E.get(a)}s`, i - 1, i, 'iets');
      if (LIJDEND[a] && !/^["'“‘]/.test(z.t[i].ruw) && z.l(i - 2) !== a && i === z.n - 1 && /^(?:met|van|aan|bij|naar|voor)$/.test(vz)) zeg('mijn', LIJDEND[a], i, i, 'lijdend');
      if (!z.vast(i)) continue;
      // een mijn vriend, een wij gaan: en
      if (a === 'een' && i > 0 && (/^(?:mijn|jouw|onze|hun)$/.test(b) || (/^(?:ik|wij|we|hij|zij|jij)$/.test(b) && z.isWw(i + 2)))) zeg('spelling', 'en', i, i, 'en', [[i, 'en']]);
      // Als ik klein was: toen
      if (a === 'als' && /^(?:ik|wij|we|hij|zij)$/.test(b)) {
        const k = z.einde(i + 1), w = tel(i + 2, k).map((q) => z.l(q)).join(' ');
        if (/^(?:nog )?(?:een )?(?:klein|jong|kind|kinderen|baby|(?:\w+|\d+) jaar(?: oud)?) (?:was|waren)$/.test(w)) zeg('toen', /^A/.test(z.w(i)) ? 'Toen' : 'toen', i, i);
      }
      // Ik vind zij aardig, met hij
      if (LIJDEND[a] && !/^["'“‘]/.test(z.t[i].ruw) && !z.isWw(i + 1) && z.l(i - 2) !== a && ((/^(?:vind|vinden|ken|kennen|zie|zien|help|helpen|bel|bellen|mis|missen|ontmoette|bezoek|bezoeken)$/.test(vz) && /^(?:ik|wij|we|jij|u)$/.test(z.l(i - 2)) && z.l(i - 2) !== a)
        || (/^(?:met|van|aan|bij|naar)$/.test(vz) && !/^(?:en|of)$/.test(b) && !z.zn(i + 1) && !MET_E.has(b) && !BIJV.has(b)))) zeg('mijn', LIJDEND[a], i, i, 'lijdend');
      // van mijn is: van mij
      if (/^(?:van|voor|met|bij|aan)$/.test(a) && b === 'mijn' && /^(?:is|was|heeft|zijn)$/.test(c) && !z.zn(i + 3)) zeg('mijn', `${z.w(i)} mij`, i, i + 1, 'bezit');
      // ik herinner dat: herinner me
      if (/^(?:herinner|herinneren)$/.test(a) && /^(?:ik|wij|we)$/.test(vz) && /^(?:dat|nog|niet|goed|het|de|mijn|alles)$/.test(b) && !(b === 'nog' && /^(?:me|mij|ons)$/.test(c))) zeg('me', `${z.w(i)} ${vz === 'ik' ? 'me' : 'ons'}`, i, i, 'herinner');
      // wij zich, ik zich
      if (b === 'zich' && /^(?:ik|wij|we|jij|jullie)$/.test(a)) zeg('me', `${z.w(i)} ${{ ik: 'me', jij: 'je', jullie: 'je' }[a] || 'ons'}`, i, i + 1, 'zich2');
      if (/^(?:ben|is|zijn|was|bent)$/.test(a) && b === 'geboorte') zeg('deelwoord', 'geboren', i + 1, i + 1);
      // kan jullie: kunnen jullie
      if (b === 'jullie' && /^(?:kan|wil|ga|gaat|moet|mag)$/.test(a) && (i === 0 || VOOR1.test(vz) || /^(?:wat|waar|wanneer|hoe|waarom)$/.test(vz)) && !(PERSOON.test(vz) || z.zn(i - 1) || (z.t[i - 1] && z.t[i - 1].naam)) && !(z.zn(i + 2) && !I.vorm.has(c)) && !MET_E.has(c)) zeg('vorm', `${{ kan: 'kunnen', wil: 'willen', heb: 'hebben', heeft: 'hebben', is: 'zijn', ben: 'zijn', ga: 'gaan', gaat: 'gaan', moet: 'moeten', mag: 'mogen' }[a]} jullie`, i, i + 1);
      // er zijn veel lawaai: er is
      if (a === 'er' && b === 'zijn' && /^(?:veel|weinig|geen|te)$/.test(c) && STOF.has(z.l(c === 'te' ? i + 4 : i + 3)) && (slot(c === 'te' ? i + 4 : i + 3) || !z.zn(c === 'te' ? i + 5 : i + 4))) zeg('vorm', `${z.w(i)} is`, i, i + 1, 'stof');
      // kennen te leren, kennen leren: leren kennen
      if (a === 'kennen' && b === 'te' && c === 'leren') zeg('laatste', 'te leren kennen', i, i + 2, 'lerenkennen');
      if (a === 'kennen' && b === 'leren') zeg('laatste', 'leren kennen', i, i + 1, 'lerenkennen');
      // om te beter worden: om beter te worden
      if (a === 'te' && z.vast(i + 1) && /^(?:beter|niet|meer|minder|sneller)$/.test(b) && tel(Math.max(0, i - 6), i - 1).some((k) => z.l(k) === 'om') && z.vormVan(i + 2, 'mv') && (!z.zn(i + 2) || c === 'leven')) zeg('omte', `${z.w(i + 1)} te ${z.w(i + 2)}`, i, i + 2, 'teplek');
      // lang tijd, vrij tijd, middelbaar school
      if (/^(?:lang|vrij)$/.test(a) && b === 'tijd') zeg('bijv', `${a}e tijd`, i, i + 1, 'bijvde');
      if (a === 'middelbaar' && b === 'school') zeg('bijv', 'middelbare school', i, i + 1, 'bijvde');
      if (/^(?:anderen|sommigen|velen)$/.test(a) && z.mv(i + 1)) zeg('bijvmv', `${a.slice(0, -1)} ${z.w(i + 1)}`, i, i + 1, 'zonderN');
      // contact elkaar, in een leuke plek, studeren in de universiteit
      if (a === 'contact' && b === 'elkaar') zeg('voorzetsel', 'contact met elkaar', i, i + 1);
      if (/^(?:in|aan)$/.test(a) && (c === 'plek' || (MET_E.has(c) && z.l(i + 3) === 'plek')) && /^(?:een|deze|die|de)$/.test(b)) zeg('voorzetsel', `${/^[AI]/.test(z.w(i)) ? 'Op' : 'op'} ${z.stuk(i + 1, c === 'plek' ? i + 2 : i + 3)}`, i, c === 'plek' ? i + 2 : i + 3);
      if (a === 'in' && b === 'de' && c === 'universiteit' && z.t.some((x) => /^(?:studeer|studeert|studeren|gestudeerd|geschiedenis)$/.test(x.l))) zeg('voorzetsel', 'aan de universiteit', i, i + 2);
      if (a === 'dan' && b === 'mij' && /^(?:was|waren|is|zijn)$/.test(c)) zeg('danik', 'dan ik', i, i + 1, 'danik');
      // wil ... werden: worden
      if (a !== 'werden' && MODAAL.has(a) && z.l(z.einde(i)) === 'werden') { const j = z.einde(i); zeg('heel', 'worden', j, j, 'worden'); }
    }
    return uit;
  }

  // ---------- voorzetsels (1.57.0) ----------
  // Een vast voorzetsel: welk woord ervoor, welke voorzetsels daar fout zijn, en het goede. `bij`: alleen met deze woorden erachter.
  const DIER = set('hond kat poes vogel paard konijn vis dieren honden katten vogels');
  const HEN = set('mij me jou hem haar ons jullie hen hun u je elkaar');
  const CURSUS = set('cursus les lessen project wedstrijd activiteit activiteiten vergadering workshop examen training programma onderzoek opleiding toets spel quiz');
  const POST = set('advertentie brief bericht mail e-mail vraag vragen vacature uitnodiging mailtje berichtje berichten');
  const KIJK = set('tv televisie film films nieuws voetbal wedstrijd programma serie');
  const HOBBY = set('muziek voetbal sport koffie thee bloemen dieren kinderen katten honden films boeken chocola kaas brood soep fruit vis kip pizza rijst vlees natuur zomer winter lente herfst zon zee regen sneeuw koken');
  const VAST_VZ = [
    { w: 'geinteresseerd', fout: 'voor op aan met over om van', goed: 'in' },
    { w: 'interesse', fout: 'op aan over', goed: 'in' },
    { w: 'tevreden', fout: 'van op aan', goed: 'met' },
    { w: 'verliefd', fout: 'met in aan van', goed: 'op', bij: 'mens' },
    { w: 'getrouwd', fout: 'aan', goed: 'met' },
    { w: 'verantwoordelijk', fout: 'van over om aan', goed: 'voor' },
    { w: 'gewend', fout: 'met op voor van', goed: 'aan' },
    { w: 'afhankelijk', fout: 'op aan voor met', goed: 'van' },
    { w: 'allergisch', fout: 'op aan met van tegen', goed: 'voor' },
    { w: 'nieuwsgierig', fout: 'over voor op', goed: 'naar' },
    { w: 'jaloers', fout: 'van met aan', goed: 'op' },
    { w: 'bezig', fout: 'op in voor over', goed: 'met', bij: set('huiswerk opdracht cursus project examen formulier opleiding les lessen brief') },
    { w: 'klaar', fout: 'van', goed: 'met', bij: set('huiswerk werk les school opdracht cursus studie opleiding eten') },
    { w: 'lid', fout: 'in op voor aan', goed: 'van' },
    { w: 'blij', fout: 'van voor', goed: 'met', bij: set('huis woning baan werk fiets auto cadeau brief hulp diploma kamer tuin telefoon cursus resultaat school buurt') },
    { w: 'deelnemen deelgenomen deel', fout: 'in op met bij voor', goed: 'aan', bij: CURSUS },
    { w: 'mee meedoen meegedaan', fout: 'op in bij voor', goed: 'aan', bij: CURSUS, ook: /^(?:doe|doet|doen|deed|meedoen|meegedaan)$/ },
    { w: 'reageer reageert reageren reageerde gereageerd', fout: 'aan voor naar over', goed: 'op', bij: POST },
    { w: 'antwoord antwoorden antwoordt', fout: 'aan voor', goed: 'op', bij: POST },
    { w: 'bedankt bedank bedanken dank', fout: 'van om over', goed: 'voor', na: /^(?:je|jouw|uw|jullie|de|het|deze)$/ },
    { w: 'gefeliciteerd feliciteer feliciteren', fout: 'voor op om', goed: 'met', na: /^(?:je|jouw|uw|jullie|de|het|jouw)$/ },
    { w: 'stop stopt stoppen stopte gestopt', fout: 'van', goed: 'met' },
    { w: 'begin begint beginnen begon begonnen', fout: 'op in', goed: 'met', bij: set('cursus opleiding baan studie training inburgering'), na: /^(?:een|mijn|zijn|haar|de|deze)$/ },
    { w: 'help helpt helpen geholpen hielp', fout: 'in voor aan om op over', goed: 'met', bij: set('formulier formulieren verhuizing huiswerk probleem problemen taal nederlands brief opdracht boodschappen computer') },
    { w: 'zorg zorgt zorgen zorgde', fout: 'op van over aan naar', goed: 'voor', bij: 'mens', persoon: true },
    { w: 'denk denkt denken dacht', fout: 'op', goed: 'aan', persoon: true, na: /^(?:een|mijn|jouw|je|onze|ons|de|het|jou|jullie|haar|hem|hen|mij|u|zijn|hun|elkaar)$/ },
    { w: 'droom droomt dromen droomde', fout: 'op', goed: 'van', persoon: true },
    { w: 'praat praten praatte gepraat spreek spreekt spreken sprak gesproken', fout: 'aan naar', goed: 'met', bij: 'mens' },
    { w: 'luister luistert luisteren luisterde geluisterd', fout: 'aan op voor met', goed: 'naar', bij: set('muziek radio docent podcast podcasts liedjes nieuws verhaal verhalen tekst juf leraar dokter moeder vader') },
    { w: 'kijk kijkt kijken keek gekeken', fout: 'op aan in', goed: 'naar', bij: KIJK },
    { w: 'lijk lijkt lijken leek', fout: 'met naar aan', goed: 'op', bij: 'mens' },
    { w: 'hou houd houdt houden', fout: 'voor met', goed: 'van', persoon: true, bij: 'hobby' },
    { w: 'geniet genieten genoot genoten', fout: 'met aan op over', goed: 'van', bij: set('zon weer muziek eten leven natuur vakantie rust zee uitzicht zomer'), na: /^(?:de|het|mijn|ons|onze|lekker|mooie|mooi)$/ },
    { w: 'wacht wachten wachtte gewacht', fout: 'voor aan naar van', goed: 'op', bij: 'wacht' },
    { w: 'zin', fout: 'voor op aan naar met om', goed: 'in', ook: /^(?:heb|hebt|heeft|hebben|had|hadden)$/ },
    { w: 'last', fout: 'met in aan', goed: 'van', ook: /^(?:heb|hebt|heeft|hebben|had|hadden|gehad)$/ },
    { w: 'pijn', fout: 'met van op bij', goed: 'in', bij: set('rug hoofd been benen buik arm armen keel knie voet voeten hand oor nek schouder tand') },
    { w: 'afspraak', fout: 'naar aan op van tot in', goed: 'bij', bij: set('dokter huisarts tandarts kapper gemeente ziekenhuis') },
    { w: 'contact', fout: 'aan tot naar', goed: 'met', bij: 'mens' },
    { w: 'ruzie', fout: 'aan naar tegen van', goed: 'met', bij: 'mens' },
  ];
  const VZ_BIJ = new Map();
  for (const r of VAST_VZ) { r.fouten = set(r.fout); for (const w of r.w.split(' ')) VZ_BIJ.set(w, r); }
  // hier hoort op: op tv, op het strand
  const OP_ALTIJD = set('tv televisie internet platteland strand foto balkon vliegveld website camping facebook instagram youtube marktplaats plein');
  const OP_ZONDER = set('tv televisie internet facebook instagram youtube marktplaats');
  const RANG = /^(?:eerste|tweede|derde|vierde|vijfde|zesde|zevende|achtste|negende|tiende|bovenste|laatste)$/;
  const EILAND = set('texel terschelling ameland vlieland schiermonnikoog urk aruba curaçao bonaire bali cuba malta kreta sicilië');
  const IN_WINKEL = set('restaurant ziekenhuis winkel supermarkt hotel fabriek bakkerij keuken café magazijn garage bibliotheek apotheek');
  const TUSSEN = /^(?:heel|erg|niet|ook|nu|altijd|vaak|soms|graag|veel|morgen|vandaag|nog|al|meer|echt|weer|mij|me|u|je|jou|hem|haar|ons|zich|wel|alvast|hartelijk|ben|bent|is|zijn|was)$/;
  // "Ik heb (geen) zin", niet "een perfecte zin"
  const ZIN_IN = (z, i) => /^(?:heb|hebt|heeft|hebben|had|hadden|geen|veel|weinig|echt|ook|nu|niet|altijd|vandaag)$/.test(z.l(i - 1)) || PERSOON.test(z.l(i - 1)) || TIJD.has(z.l(i - 1));
  function voorzetsels(z) {
    const I = z.I, uit = [];
    const zeg = (goed, i, j, zet, help, soort) => uit.push({ ...schrijf(soort || 'voorzetsel', goed, z.stuk(i, j), HELP[help || soort || 'voorzetsel']), plek: [i, j], zet });
    const slot = (i) => i >= z.n - 1 || !z.vast(i);
    const klein = (x, i) => (i === 0 ? x[0].toUpperCase() + x.slice(1) : x);
    const mens = (k) => HEN.has(z.l(k)) || (z.t[k] && z.t[k].naam && !LAND.has(z.l(k)) && !WEEKDAG.has(z.l(k)) && !MAAND.has(z.l(k)));
    // het laatste woord van de groep die bij k begint ("mijn nieuwe baan"), of -1
    const groep = (k) => {
      let e = k;
      if (BEPALER.has(z.l(e)) || z.l(e) === 'je' || z.l(e) === 'u') { if (!z.vast(e)) return HEN.has(z.l(e)) ? e : -1; e++; }
      while (e < z.n - 1 && z.vast(e) && (BIJV.has(z.l(e)) || MET_E.has(z.l(e)) || VOLK.has(z.l(e)) || /^(?:heel|erg|eigen)$/.test(z.l(e))) && !(z.zn(e) && !z.zn(e + 1))) e++;
      if (z.zn(e) || z.vreemd(e) || (z.t[e] && z.t[e].naam)) return e;
      return HEN.has(z.l(k)) ? k : e === k && (z.vormVan(k, 'mv') || TALEN_SET.has(z.l(k))) ? k : -1;
    };
    const heeft = (i, j, r) => tel(i, j).some((k) => r.test(z.l(k)));
    for (let i = 0; i + 1 < z.n; i++) {
      const a = z.l(i), b = z.l(i + 1), c = z.l(i + 2), vz = z.l(i - 1);
      if (!z.vast(i)) continue;
      const j = z.einde(i);
      // 1. vaste voorzetsels
      const r = VZ_BIJ.get(a);
      if (r && !z.t.some((x) => /^(?:er|daar|waar|hier|erg?ens)$/.test(x.l) && !(r.w === 'last' && x.l === 'erg'))) {
        let k = i + 1;
        while (k < j && k < i + 4 && z.vast(k) && !r.fouten.has(z.l(k)) && TUSSEN.test(z.l(k))) k++;
        const e = r.fouten.has(z.l(k)) && z.vast(k) ? groep(k + 1) : -1, n = z.l(e);
        const goedAl = tel(0, z.n - 1).some((q) => q !== k && z.l(q) === r.goed && (q > i ? q <= j : r.goed !== 'in' && r.goed !== 'op' && !tel(q + 1, i).some((x) => z.grens(x) || !z.vast(x - 1))));
        const isMens = e >= 0 && (mens(e) || MENS.has(n) || DIER.has(n) || BEROEP.has(n));
        const bij = !r.bij || (r.bij === 'mens' ? isMens : r.bij === 'hobby' ? HOBBY.has(n) || (e === k + 1 && z.vormVan(e, 'mv') && !z.zn(e)) : r.bij === 'wacht' ? isMens || /^(?:bus|trein|tram|metro|antwoord|taxi|uitslag|resultaat|pakket|brief|beurt)$/.test(n) : r.bij.has(n));
        const persoon = !r.persoon || PERSOON.test(vz) || PERSOON.test(b) || MENS.has(vz) || (z.vormVan(i, 'mv') && tel(0, i - 1).some((q) => MODAAL.has(z.l(q))));
        if (e >= 0 && !goedAl && !(a === 'afspraak' && z.l(k) === 'in' && n === 'ziekenhuis') && bij && persoon && (!r.na || r.na.test(z.l(k + 1))) && (!r.ook || z.t.some((x) => r.ook.test(x.l))) && !TIJDWOORD.has(n) && !WEEKDAG.has(n) && !MAAND.has(n) && !DAGDEEL.has(n)
          && !(z.l(k) === 'om' && z.omTe(k)) && !(a === 'blij' && z.l(k) === 'voor' && isMens) && !(/^(?:vraag|antwoord|zorg|droom|begin|stop|help)$/.test(a) && BEPALER.has(vz)) && !(z.l(k) === 'in' && z.t[e].naam && !TALEN_SET.has(n) && r.goed !== 'in' && LAND.has(n))
          && !(a === 'deel' && !heeft(0, i - 1, /^(?:neem|neemt|nemen|nam|namen)$/)) && !(/^(?:zin|last|interesse|contact)$/.test(a) && ((BEPALER.has(vz) && !/^(?:geen|veel|weinig)$/.test(vz)) || (a === 'zin' && !ZIN_IN(z, i)))))
          zeg(k === i + 1 ? `${z.w(i)} ${r.goed}` : `${r.goed} ${z.stuk(k + 1, e)}`, k === i + 1 ? i : k, k === i + 1 ? k : e, [[k, r.goed]], 'vastvz');
      }
      // goed op rekenen: goed in
      if (/^(?:goed|slecht|beter)$/.test(a) && b === 'op' && (/^(?:rekenen|wiskunde|voetbal|tennis|computers|taal|sport)$/.test(c) || TALEN_SET.has(c) || (z.vormVan(i + 2, 'mv') && !z.zn(i + 2)))) zeg(`${z.w(i)} in`, i, i + 1, [[i + 1, 'in']], 'vastvz');
      // vragen voor hulp: om
      if (/^(?:vraag|vraagt|vragen|vroeg|gevraagd)$/.test(a) && !BEPALER.has(vz) && !heeft(0, i - 1, /^(?:heb|hebt|heeft|hebben|had|paar|enkele)$/)) {
        const k = i + (/^(?:ik|mij|u|je|hem|haar|hen|jou|jullie)$/.test(b) ? 2 : 1), n = /^(?:een|meer|wat)$/.test(z.l(k + 1)) ? k + 2 : k + 1;
        if (z.l(k) === 'voor' && (/^(?:informatie|hulp|geld|advies|uitleg|toestemming)$/.test(z.l(n)) || (z.l(k + 1) === 'een' && /^(?:afspraak|gesprek|formulier|antwoord|reactie)$/.test(z.l(n)))) && (slot(n) || !z.zn(n + 1))) zeg(`om ${z.stuk(k + 1, n)}`, k, n, [[k, 'om']], 'vastvz');
      }
      // eten geven voor de kat, vertellen voor de docent: aan
      if (a === 'voor' && !z.t.some((x) => x.l === 'aan')) {
        const e = groep(i + 1), wie = e > 0 && (MENS.has(z.l(e)) || DIER.has(z.l(e)) || (BEROEP.has(z.l(e)) && BEPALER.has(b)));
        const v = tel(Math.max(0, i - 5), i - 1).find((q) => /^(?:geef|geeft|geven|gaf|gaven|vertel|vertelt|vertellen|vertelde)$/.test(z.l(q)));
        if (wie && v !== undefined && z.l(i - 1) !== 'niet' && (/^v/.test(z.l(v)) || /^(?:eten|water|geld|cadeau|cadeautje|cadeautjes|boek|bloemen|brief|sleutel|voer|drinken|voedsel|telefoonnummer|snoep|adres|melk|brood)$/.test(vz)) && !heeft(v, i - 1, /^(?:les|feest|toestemming)$/)) zeg(`aan ${z.stuk(i + 1, e)}`, i, e, [[i, 'aan']], 'vastvz');
      }
      // 2. plaats: in tv, in het strand, in de foto
      if (/^(?:in|aan)$/.test(a) && !(a === 'aan' && !/^(?:tv|televisie|internet)$/.test(BEPALER.has(b) ? c : b))) {
        const e = groep(i + 1), n = z.l(e);
        if (e > 0 && OP_ALTIJD.has(n) && (OP_ZONDER.has(n) || e > i + 1) && !(z.vast(e) && e + 1 < z.n && (z.zn(e + 1) || !z.kent(e + 1))) && b !== 'geen' && !(a === 'aan' && heeft(0, z.n - 1, /^(?:besteed|besteedt|besteden|hangt|gewend|verslaafd)$/))) {
          const lw = OP_ZONDER.has(n) ? '' : /^(?:de|het)$/.test(b) ? `${I.lidwoord.get(n) || b} ` : '';
          zeg(`${klein('op', i)} ${lw ? lw + z.stuk(i + 2, e) : z.stuk(OP_ZONDER.has(n) ? e : i + 1, e)}`, i, e, [[i, klein('op', i)], ...(lw ? [[i + 1, lw.trim()]] : [])], 'plaats');
        }
        if (a === 'in' && RANG.test(/^(?:de|het)$/.test(b) ? c : b) && z.l(i + (/^(?:de|het)$/.test(b) ? 3 : 2)) === 'verdieping' && !/^(?:eerste|tweede|derde|vierde|vijfde|zesde)$/.test(b === 'de' ? c : '')) zeg(`op de ${/^(?:de|het)$/.test(b) ? c : b} verdieping`, i, i + (/^(?:de|het)$/.test(b) ? 3 : 2), [[i, 'op de'], ...(/^(?:de|het)$/.test(b) ? [[i + 1, c], [i + 2, 'verdieping']] : [])], 'plaats');
        // op school, op de basisschool, op mijn werk, op de markt
        const zit = heeft(0, z.n - 1, /^(?:zit|zitten|zat|zaten|ben|bent|is|zijn|was|waren|leer|leert|leren|blijf|blijft|hadden|had)$/);
        if (a === 'in' && b === 'school' && (slot(i + 1) || !z.zn(i + 2))) zeg(klein('op', i) + ' school', i, i + 1, [[i, klein('op', i)]], 'plaats');
        if (a === 'in' && e > 0 && !heeft(0, z.n - 1, /^(?:hangt|hangen|staat|staan|gebouw)$/) && (n === 'basisschool' || (n === 'school' && z.l(e - 1) === 'middelbare' && e > i + 2) || (n === 'school' && e === i + 3 && b === 'een' && zit))) zeg(`${klein('op', i)} ${e === i + 1 ? 'de ' : ''}${z.stuk(i + 1, e)}`, i, e, [[i, klein('op', i) + (e === i + 1 ? ' de' : '')]], 'plaats');
        if (a === 'in' && /^(?:mijn|het|zijn|haar)$/.test(b) && c === 'werk' && slot(i + 2) && /^(?:ben|bent|is|blijf|pauze|nu|vandaag)$/.test(vz)) zeg(`op ${z.stuk(i + 1, i + 2)}`, i, i + 2, [[i, 'op']], 'plaats');
        if (a === 'in' && b === 'de' && c === 'markt' && heeft(0, z.n - 1, /^(?:koop|koopt|kopen|kocht|kochten|gekocht|groente|fruit|kaas|vis|bloemen|kraam)$/)) zeg('op de markt', i, i + 2, [[i, 'op']], 'plaats');
        // in vakantie, in mijn verjaardag
        if (a === 'in' && b === 'vakantie' && i > 0 && heeft(0, z.n - 1, /^(?:ga|gaat|gaan|ging|gingen|ben|bent|is|zijn|was|waren|geweest|gegaan)$/)) zeg('op vakantie', i, i + 1, [[i, 'op']], 'plaats');
        if (a === 'in' && e > i + 1 && n === 'verjaardag') zeg(`${klein('op', i)} ${z.stuk(i + 1, e)}`, i, e, [[i, klein('op', i)]], 'plaats');
      }
      if (/^(?:naar|aan)$/.test(a) && b === 'vakantie' && (slot(i + 1) || !z.zn(i + 2)) && !heeft(0, i - 1, /^(?:kijk|kijkt|kijken|verlang|verlangt|uit|denk|denkt|denken)$/)) zeg('op vakantie', i, i + 1, [[i, 'op']], 'plaats');
      // op een restaurant werken: in
      if (a === 'op' && /^(?:een|het|de)$/.test(b) && heeft(0, z.n - 1, /^(?:werk|werkt|werken|werkte|gewerkt)$/)) { const e = groep(i + 1); if (e > 0 && IN_WINKEL.has(z.l(e)) && !(z.zn(e + 1) && z.vast(e))) zeg(`in ${z.stuk(i + 1, e)}`, i, e, [[i, 'in']], 'plaats'); }
      // wonen op Leiden, ik ben van Syrië, ik ga in Iran
      if (/^(?:woon|woont|wonen|woonde)$/.test(a) && /^(?:op|aan|naar)$/.test(b) && z.vast(i + 1) && z.t[i + 2] && z.t[i + 2].naam && !HOOFD.has(c) && !EILAND.has(c)) zeg(`${z.w(i)} in ${z.w(i + 2)}`, i, i + 2, [[i + 1, 'in']], 'plaats');
      if (/^(?:ben|bent|is|zijn|was)$/.test(a) && b === 'van' && z.t[i + 2] && z.t[i + 2].naam && LAND.has(c) && slot(i + 2) && (PERSOON.test(vz) || MENS.has(vz))) zeg(`uit ${z.w(i + 2)}`, i + 1, i + 2, [[i + 1, 'uit']], 'plaats');
      if (/^(?:ga|gaat|gaan|ging|vlieg|vliegt|verhuis|verhuist)$/.test(a) || (PERSOON.test(a) && /^(?:ga|gaat|gaan|ging)$/.test(vz))) {
        let k = i + 1; while (k < j && z.vast(k) && z.l(k) !== 'thuis' && (BIJWOORD.has(z.l(k)) || TIJD.has(z.l(k)) || TIJDWOORD.has(z.l(k)) || /^(?:volgende|volgend|elke|dit|deze)$/.test(z.l(k)))) k++;
        const rest = tel(k, j).some((q) => !z.geenWw(q) && !z.zn(q));
        if (/^(?:in|aan|tot)$/.test(z.l(k)) && z.vast(k) && z.t[k + 1] && z.t[k + 1].naam && LAND.has(z.l(k + 1)) && !rest && !z.t.some((x) => x.l === 'naar')) zeg(`naar ${z.w(k + 1)}`, k, k + 1, [[k, 'naar']], 'naar');
        // ik ga thuis, ik ga huis, ik ga school, ik ga (de) dokter
        if (z.l(k) === 'thuis' && !rest && (slot(k) || VOORZETSEL.has(z.l(k + 1))) && !PERSOON.test(z.l(k + 1))) zeg('naar huis', k, k, [[k, 'naar huis']], 'naar');
        else if (/^(?:huis|school)$/.test(z.l(k)) && !VOORZETSEL.has(z.l(k - 1)) && !rest && (slot(k) || !z.zn(k + 1))) zeg(`naar ${z.l(k)}`, k, k, [[k, `naar ${z.l(k)}`]], 'naar');
        else { const n = /^(?:de|het)$/.test(z.l(k)) ? k + 1 : k; if (!VOORZETSEL.has(z.l(k - 1)) && /^(?:dokter|huisarts|tandarts|winkel|supermarkt|markt|bibliotheek|apotheek|gemeente|ziekenhuis|station|park|zwembad|museum|bioscoop|strand|stad|kapper)$/.test(z.l(n)) && slot(n) && !rest && !z.vraag) zeg(`naar ${I.lidwoord.get(z.l(n))} ${z.l(n)}`, k, n, [[k, `naar ${z.l(k)}`]], 'naar'); }
      }
      // door de bus: met de bus
      if (/^(?:door|bij|via)$/.test(a) && b === 'de' && VERVOER.has(c) && (slot(i + 2) || VOORZETSEL.has(z.l(i + 3))) && heeft(0, z.n - 1, /^(?:ga|gaat|gaan|kom|komt|komen|reis|reist|reizen|ging|kwam)$/) && !(a === 'bij' && /^(?:sta|staat|kom|komt)$/.test(vz))) zeg(`met de ${c}`, i, i + 2, [[i, 'met']], 'plaats');
      // op de telefoon praten: aan de telefoon
      if (a === 'op' && b === 'de' && c === 'telefoon' && heeft(0, z.n - 1, /^(?:praat|praten|gepraat|spreek|spreekt|spreken|gesproken|sprak)$/)) zeg('aan de telefoon', i, i + 2, [[i, 'aan']], 'plaats');
      // dichtbij de school: dicht bij
      if (a === 'dichtbij' && (/^(?:de|het|een|mijn|ons|onze|elkaar|zijn|haar)$/.test(b) || (z.t[i + 1].naam && !WEEKDAG.has(b)))) zeg(`${klein('dicht bij', i)}`, i, i, [[i, klein('dicht bij', i)]], 'dichtbij');
      // in Nederlands schrijven: in het Nederlands
      if (/^(?:in|op)$/.test(a) && TALEN_SET.has(b) && (slot(i + 1) || !z.zn(i + 2)) && !/^(?:goed|beter|slecht|les|lessen|cijfer|examen|geinteresseerd|diploma|toets|cursus|interesse|fouten|docent|het|beste|sterk|moeite|niveau|punt|punten|score)$/.test(vz) && heeft(0, z.n - 1, /^(?:schrijf|schrijft|schrijven|zeg|zegt|zeggen|spreek|spreekt|spreken|praat|praten|lees|lees[t]|lezen|vertel|vertellen|brief|heet|woord|betekent|mail|boek|boeken|film|formulier|tekst|uitleggen|leg|legt|antwoord|antwoorden)$/)) zeg(`in het ${z.w(i + 1)[0].toUpperCase()}${z.w(i + 1).slice(1)}`, i, i + 1, [[i, 'in het']], 'taal');
      // 3. tijd: op de avond, om 9 uur, al twee jaar, twee jaar geleden
      if (a === 'op' && b === 'de' && /^(?:ochtend|middag|avond|nacht|ochtenden|avonden|vakantie)$/.test(c) && (slot(i + 2) || !/^(?:van|voor|na|dat|toen|waarop)$/.test(z.l(i + 3))) && !z.zn(i + 3)) zeg(`${klein('in', i)} de ${c}`, i, i + 2, [[i, klein('in', i)]], 'dagdeel', 'tijd');
      if (/^(?:in|aan)$/.test(a) && (/^\d{1,2}([.:]\d\d)?$/.test(b) || GETAL.has(b)) && c === 'uur' && /^(?:begint|beginnen|begon|start|sluit|opent|open|dicht|afspraak|vertrekt|vertrek|ontbijt)$/.test(vz)) zeg(`om ${z.stuk(i + 1, i + 2)}`, i, i + 2, [[i, 'om']], 'tijd', 'tijd');
      if (/^(?:op|om|aan)$/.test(a) && /^(?:19|20)\d\d$/.test(b) && !/^\d+$/.test(vz) && (slot(i + 1) || !(z.zn(i + 2) || /^(?:meter|euro|kilometer)$/.test(c)))) zeg(`${klein('in', i)} ${b}`, i, i + 1, [[i, klein('in', i)]], 'tijd', 'tijd');
      if (/^(?:voor|sinds|van)$/.test(a)) {
        const g = GETAL.has(b) || /^\d+$/.test(b) || b === 'een' ? i + 2 : -1, m = /^(?:jaar|jaren|maand|maanden|week|weken|dag|dagen|uur)$/;
        if (g > 0 && m.test(z.l(g)) && z.l(g + 1) === 'geleden') zeg(klein(z.stuk(i + 1, g + 1), i), i, g + 1, [[i, '']], 'geleden', 'tijd');
        else if (g > 0 && a === 'voor' && b !== 'een' && !(heeft(0, z.n - 1, /^(?:werk|werkt|werken)$/) && !heeft(0, z.n - 1, /^(?:hier|nu|als)$/)) && /^(?:jaar|jaren)$/.test(z.l(g)) && /^(?:woon|woont|wonen|leer|leert|leren|werk|werkt|werken|ken)$/.test(z.l(z.t.findIndex((x) => z.I.vorm.has(x.l)))) && !heeft(0, z.n - 1, /^(?:wil|kan|moet|mag|ga|gaat|gaan|zal|contract|nog|geld|euro)$/) && z.l(g + 1) !== 'oud') zeg(klein(`al ${z.stuk(i + 1, g)}`, i), i, g, [[i, klein('al', i)]], 'aljaar', 'tijd');
      }
      if (/^(?:op|in|bij)$/.test(a) && b === 'de' && c === 'eerste' && z.l(i + 3) === 'keer' && z.l(i + 4) !== 'dat') zeg(`${klein('voor', i)} de eerste keer`, i, i + 3, [[i, klein('voor', i)]], 'plaats');
      // 4. het voorzetsel ontbreekt: "stoppen roken", "Ik geniet de zon", "Ik hou mijn familie", "computer spelen"
      if (/^(?:stop|stopt|stoppen|gestopt)$/.test(a) && b !== 'zijn' && z.vormVan(i + 1, 'mv') && !z.zn(i + 1) && slot(i + 1) && (PERSOON.test(vz) || z.vormVan(i, 'mv', 'vd'))) zeg(`${z.w(i)} met ${z.w(i + 1)}`, i, i + 1, null, 'vastvz');
      if (/^(?:geniet|genieten)$/.test(a) && /^(?:de|het|mijn|elke)$/.test(b) && /^(?:zon|weer|muziek|eten|leven|natuur|vakantie|rust|zee|uitzicht)$/.test(c) && slot(i + 2)) zeg(`${z.w(i)} van ${z.stuk(i + 1, i + 2)}`, i, i + 2, null, 'vastvz');
      if (/^(?:hou|houd|houdt|houden)$/.test(a) && (PERSOON.test(vz) || MENS.has(vz)) && !z.t.some((x) => /^(?:van|vast|bij|tegen|op|aan|schoon|warm|droog|in|open|dicht)$/.test(x.l))) {
        const e = groep(i + 1), n = z.l(e);
        if (e > 0 && slot(e) && ((HOBBY.has(n) && e === i + 1 && !/^(?:muziek|voetbal|sport|koffie|thee|bloemen|dieren|kinderen)$/.test(b)) || /^(?:familie|gezin|man|vrouw|zoon|dochter|land|stad|buurt|vrienden|moeder|vader|ouders|zus|broer)$/.test(n) || (VOLK.has(b) && HOBBY.has(n)) || TALEN_SET.has(n) || (LAND.has(n) && z.t[e].naam))) zeg(`${z.w(i)} van ${z.stuk(i + 1, e)}`, i, e, null, 'vastvz');
      }
      if (/^(?:speel|speelt|spelen)$/.test(a) && /^(?:computer|tablet|ipad|laptop)$/.test(b) && slot(i + 1)) zeg(`${z.w(i)} op de ${z.w(i + 1)}`, i, i + 1, null, 'plaats');
      if (/^(?:computer|tablet|ipad|laptop)$/.test(a) && b === 'spelen' && !BEPALER.has(vz) && !VOORZETSEL.has(vz) && !BIJV.has(vz) && !MET_E.has(vz)) zeg(`op de ${z.w(i)} spelen`, i, i + 1, null, 'plaats');
      // betalen voor pin
      if (/^(?:voor|door|in|bij|van)$/.test(a) && /^(?:pin|creditcard|pinpas)$/.test(b) && heeft(0, z.n - 1, /^(?:betaal|betaalt|betalen|betaald)$/)) zeg(`met ${b}`, i, i + 1, [[i, 'met']], 'plaats');
    }
    return uit;
  }

  // ---------- voorzetsels, deel 2: ruimer (1.57.0) ----------
  // woorden zonder lidwoord ("Ik drink water", "Ik heb ervaring"): deze tellen we niet
  const MASSA = set(`uur liefst jaar lente zomer herfst winter vader moeder opa oma familie huur eten brood kaas melk water koffie thee groente fruit vlees vis rijst ontbijt lunch avondeten geld korting kleding maat vertraging weer zon regen wind sneeuw sport
    muziek televisie tv nieuws vakantie internet werk dienst pauze loon salaris ervaring pijn koorts hoofdpijn griep spreekuur school huiswerk examen kinderopvang belasting toeslag uitkering afval lekkage lawaai overlast informatie spelling grammatica samenhang
    contributie gereedschap gevaar herkansing kant licht limonade materiaal post spoed succes verbouwing verf verhuizing verpakking tijd gym praktijk kwartier richting weg taal soep kip salade kilo pak stuk papier plastic verkeer reparatie keer controle hulp mening
    moment last garantie klantenservice advies zin plaats einde voetbal gezondheid energie pensioen ontslag onderwijs kinderbijslag studiefinanciering opvoeding oppas schade discriminatie recht waarde vrijheid geweld respect macht straf oorlog vrede bevrijding slavernij
    rente gas toestemming gezag schuld misdaad vuurwerk leger stage privacy borg onderhoud riool vrijwilligerswerk deeltijd talent jeugd kindertijd natuur aarde stress liefde hoest boter suiker koek saus ui sla knoflook peper pasta pizza worst ham chocola cola wijn benzine
    storm huid kennis steun zorg angst ruzie stilte rust smaak schimmel stroom rook brand rommel troep vuilnis zeep shampoo tandpasta draad reclame uitverkoop uitleg indruk begrafenis trouwerij bruiloft gras ijs plezier snoep speelgoed zand zout vuur verlof voorjaar najaar
    begin bezoek leven onweer bewijs hout metaal bier sap middageten markt theater dictee toetje politie brandweer traditie zwemles taalles rijles proefles gymles muziekles les feest training therapie inburgering spelregels keuze kans moeite schaap reis storing droom hoop
    mens partner radio bel kam klus kraam pet rem rest letter soort functie voorraad controle planning risico verschil afstand bestelling levering bezorging inkomen energie wijk post groep team lid vrijwilliger klant bod bezwaar aangifte aanleg geduld medewerker keus prik slot toegang ruimte moment vraagteken verzet punt mobiel dag week maand`);
  const TIJDGROEP = /^(?:elke|iedere|elk|ieder|volgende|volgend|vorige|vorig|deze|dit|hele|afgelopen|laatste)$/;
  // spring over kleine woorden en tijd: "wacht elke ochtend", "luister ik altijd"
  function spring(z, i, j) {
    let k = i;
    while (k <= j && (k === i || z.vast(k - 1))) {
      if (TIJDGROEP.test(z.l(k)) && (TIJDWOORD.has(z.l(k + 1)) || WEEKDAG.has(z.l(k + 1)) || DAGDEEL.has(z.l(k + 1))) && z.vast(k)) k += 2;
      else if (/^(?:de|een)$/.test(z.l(k)) && /^(?:hele|paar)$/.test(z.l(k + 1)) && TIJDWOORD.has(z.l(k + 2))) k += 3;
      else if (z.l(k) === 'op' && WEEKDAG.has(z.l(k + 1))) k += 2;
      else if ((GETAL.has(z.l(k)) || /^(?:\d+|een)$/.test(z.l(k))) && TIJDWOORD.has(z.l(k + 1)) && z.vast(k)) k += 2;
      else if (k === i && BEPALER.has(z.l(k)) && z.vast(k) && (MENS.has(z.l(k + 1)) || BEROEP.has(z.l(k + 1)) || /^(?:collega|collega's|vrienden|buren|kinderen)$/.test(z.l(k + 1))) && z.vast(k + 1) && (VOORZETSEL.has(z.l(k + 2)) || BIJWOORD.has(z.l(k + 2)) || TIJD.has(z.l(k + 2)) || TIJDGROEP.test(z.l(k + 2)))) k += 2;
      else if (TUSSEN.test(z.l(k)) || (TIJD.has(z.l(k)) && z.l(k) !== 'thuis') || BIJWOORD.has(z.l(k)) || /^(?:ik|jij|hij|zij|wij|we|jullie|ze|samen|lang|gisteren|later|net|even|erg|zelf|steeds|meestal|vooral)$/.test(z.l(k))) k++;
      else break;
    }
    return k;
  }
  const VOLK = new Set([...TALEN.split(' '), ...kaal(TALEN).split(' ')].map((x) => `${x}e`));
  // nog meer vaste voorzetsels; ook als het voorzetsel vóór het werkwoord staat ("Ik heb om hulp gevraagd")
  const VAST_2 = [
    { w: 'denk denkt denken dacht gedacht', fout: 'in', goed: 'aan', bij: 'mens' },
    { w: 'praat praten praatte gepraat', fout: 'van', goed: 'over' },
    { w: 'nadenken nagedacht', fout: 'aan op van', goed: 'over' },
    { w: 'klaag klaagt klagen geklaagd', fout: 'van op aan voor', goed: 'over' },
    { w: 'gescheiden', fout: 'met aan voor', goed: 'van', bij: 'mens' },
    { w: 'geslaagd slagen slaag slaagt gezakt', fout: 'in op van met aan', goed: 'voor', bij: set('examen examens toets inburgering inburgeringsexamen rijbewijs rijexamen theorie-examen cursus') },
    { w: 'inschrijven ingeschreven aanmelden aangemeld opgeven opgegeven', fout: 'aan op in', goed: 'voor', bij: CURSUS },
    { w: 'let letten gelet', fout: 'voor naar', goed: 'op' },
    { w: 'verheug verheugt verheugen', fout: 'in voor naar over', goed: 'op' },
    { w: 'interesseer interesseert interesseren', fout: 'in aan op over', goed: 'voor' },
    { w: 'bestaat', fout: 'van met', goed: 'uit' },
    { w: 'kwaad', fout: 'met van aan', goed: 'op', bij: 'mens' },
    { w: 'hoop hoopt hopen', fout: 'voor naar aan', goed: 'op', bij: set('antwoord reactie werk baan weer gesprek oplossing') },
    { w: 'zoek', fout: 'voor aan van', goed: 'naar', ervoor: 'op' },
    { w: 'plaats', fout: 'voor met', goed: 'van', ervoor: 'in' },
    { w: 'buurt', fout: 'aan met op', goed: 'van', ervoor: 'de', bij: set('huis school station winkel centrum werk supermarkt park zee strand') },
    { w: 'ver', fout: 'aan', goed: 'van' },
    { w: 'eens', fout: 'van op aan in', goed: 'met', ook: /^het$/, na: /^(?:de|het|deze|dit|mijn|jouw|je|uw|jou|u|hem|haar|zijn|hun|jullie)$/ },
    { w: 'probleem problemen', fout: 'van op', goed: 'met', na: /^(?:mijn|zijn|haar|onze|ons|hun)$/, ook: /^(?:heb|hebt|heeft|hebben|had|hadden|gehad)$/ },
    { w: 'vraag vragen', fout: 'van', goed: 'over', ervoor: 'een', bij: set('les lessen cursus huiswerk factuur rekening afspraak brief formulier opdracht examen contract'), ook: /^(?:heb|hebt|heeft|hebben|had)$/ },
  ];
  const VZ_2 = new Map();
  for (const r of [...VAST_VZ, ...VAST_2]) { r.fouten = set(r.fout); for (const w of r.w.split(' ')) VZ_2.set(w, [...(VZ_2.get(w) || []), r]); }
  // ontbreekt het voorzetsel? "Ik luister altijd muziek", "bang honden", "zin een kopje thee"
  const MIST_VZ = [
    { w: /^(?:luister|luistert|luisteren)$/, goed: 'naar', bij: set('muziek radio podcast podcasts liedjes nieuws') },
    { w: /^(?:geinteresseerd|geslaagd)$/, goed: (a) => (a[2] === 's' ? 'voor' : 'in') },
    { w: /^(?:verliefd|trots)$/, goed: 'op' }, { w: /^(?:bang|verantwoordelijk|allergisch)$/, goed: 'voor' }, { w: /^(?:afhankelijk|lid)$/, goed: 'van' },
    { w: /^zin$/, goed: 'in', na: /^een$/ }, { w: /^last$/, goed: 'van', na: /^(?:mijn|zijn|haar|de|het)$/ }, { w: /^pijn$/, goed: 'in', na: /^(?:mijn|zijn|haar)$/ },
  ];
  function voorzetsels2(z) {
    const I = z.I, uit = [];
    const zeg = (goed, i, j, zet, help, soort) => uit.push({ ...schrijf(soort || 'voorzetsel', goed, z.stuk(i, j), HELP[help || soort || 'voorzetsel']), plek: [i, j], zet });
    const slot = (i) => i >= z.n - 1 || !z.vast(i);
    const klein = (x, i) => (i === 0 ? x[0].toUpperCase() + x.slice(1) : x);
    const er = z.t.some((x) => /^(?:er|daar|waar|hier)$/.test(x.l));
    const heeft = (r) => z.t.some((x) => r.test(x.l));
    const eigennaam = (k) => !!z.t[k] && z.t[k].naam && /^[A-Za-zÀ-ÿ'-]+$/.test(z.w(k)) && !LAND.has(z.l(k)) && !WEEKDAG.has(z.l(k)) && !MAAND.has(z.l(k)) && !VOLK.has(z.l(k));
    const groep = (k) => {
      let e = k;
      if (e > z.n - 1) return -1;
      if (BEPALER.has(z.l(e)) || z.l(e) === 'je') { if (!z.vast(e)) return HEN.has(z.l(e)) ? e : -1; e++; }
      while (e < z.n - 1 && z.vast(e) && (BIJV.has(z.l(e)) || MET_E.has(z.l(e)) || VOLK.has(z.l(e)) || /^(?:heel|erg|eigen|andere|gezonde)$/.test(z.l(e))) && !(z.zn(e) && !z.zn(e + 1))) e++;
      if (z.zn(e) || eigennaam(e) || (e > k && z.vreemd(e)) || TALEN_SET.has(z.l(e)) || (LAND.has(z.l(e)) && z.t[e].naam)) return e;
      return HEN.has(z.l(k)) ? k : -1;
    };
    const isMens = (k, e) => HEN.has(z.l(e)) || eigennaam(e) || MENS.has(z.l(e)) || DIER.has(z.l(e)) || (BEROEP.has(z.l(e)) && e > k) || /^(?:zusje|broertje|collega|collega's|vriendin|vrienden|buurman|oma|opa)$/.test(z.l(e));
    const tijd = (e) => TIJDWOORD.has(z.l(e)) || WEEKDAG.has(z.l(e)) || MAAND.has(z.l(e)) || DAGDEEL.has(z.l(e));
    const mag = (r, k, e, i) => {
      if (e < 0 || tijd(e) || (r.na && !r.na.test(z.l(k + 1))) || (r.ook && !heeft(r.ook)) || (r.ervoor && z.l(i - 1) !== r.ervoor) || (z.l(k) === 'om' && z.omTe(k)) || (z.l(k) === 'in' && z.t[e].naam && LAND.has(z.l(e)))) return false;
      if (z.l(i) === 'afspraak' && z.l(k) === 'in' && z.l(e) === 'ziekenhuis') return false;
      if (r.bij === 'mens' || r.bij === 'wacht') return isMens(k + 1, e) || (r.bij === 'wacht' && /^(?:bus|trein|tram|metro|antwoord|taxi|uitslag|resultaat|pakket|brief|beurt)$/.test(z.l(e)));
      if (r.bij === 'hobby') return HOBBY.has(z.l(e));
      return !r.bij || r.bij.has(z.l(e));
    };
    for (let i = 0; i < z.n; i++) {
      const a = z.l(i), b = z.l(i + 1), c = z.l(i + 2), vz = z.l(i - 1), j = z.einde(i);
      // 1. vast voorzetsel, met woorden ertussen, of vóór het laatste werkwoord
      for (const r of er ? [] : VZ_2.get(a) || []) {
        if (/^(?:blij|deel|goed|antwoord)$/.test(a) || (/^(?:vraag|zorg|droom|begin|stop|help|hoop)$/.test(a) && BEPALER.has(vz) && !r.ervoor) || (/^(?:zin|last|interesse|contact)$/.test(a) && BEPALER.has(vz) && !/^(?:geen|veel|weinig)$/.test(vz)) || (a === 'zin' && !ZIN_IN(z, i))) continue;
        if (I.vorm.has(a) && BEPALER.has(vz) && !r.ervoor) continue; // "het klagen van"
        if (r.persoon && !(PERSOON.test(vz) || PERSOON.test(b) || MENS.has(vz) || MENS.has(c))) continue;
        const goedAl = tel(0, z.n - 1).some((q) => z.l(q) === r.goed && Math.abs(q - i) < 9 && q !== i - 1 && !(r.ervoor && q < i));
        if (goedAl && !(a === 'geinteresseerd' && r.fouten.has(b))) continue;
        if (z.vast(i)) {
          const k = spring(z, i + 1, j);
          if (r.fouten.has(z.l(k)) && z.vast(k) && k <= j) { const e = groep(k + 1); if (mag(r, k, e, i) && !(k > i + 1 && z.l(k) === 'met' && !/^(?:getrouwd|gewend)$/.test(a) && isMens(k + 1, e))) { zeg(k === i + 1 ? `${z.w(i)} ${r.goed}` : `${r.goed} ${z.stuk(k + 1, e)}`, k === i + 1 ? i : k, k === i + 1 ? k : e, [[k, r.goed]], 'vastvz'); break; } }
        }
        if (i === j && i > 2 && z.vormVan(i, 'vd', 'mv') && !r.ervoor) {
          const k = tel(Math.max(1, i - 5), i - 2).reverse().find((q) => VOORZETSEL.has(z.l(q)));
          if (k && !z.zn(k - 1) && r.fouten.has(z.l(k)) && tel(k, i - 1).every((q) => z.vast(q)) && groep(k + 1) === i - 1 && mag(r, k, i - 1, i) && !(z.l(k) === 'met' && isMens(k + 1, i - 1))) { zeg(`${r.goed} ${z.stuk(k + 1, i - 1)}`, k, i - 1, [[k, r.goed]], 'vastvz'); break; }
        }
      }
      // voor hulp gevraagd: om hulp
      if (a === 'voor' && /^(?:hulp|informatie|advies|uitleg|geld|toestemming)$/.test(b) && /^(?:gevraagd|vragen)$/.test(c) && z.vast(i) && z.vast(i + 1)) zeg(`om ${b}`, i, i + 1, [[i, 'om']], 'vastvz');
      // het voorzetsel ontbreekt
      for (const r of er ? [] : MIST_VZ) if (r.w.test(a) && z.vast(i) && i > 0 && !BEPALER.has(vz)) {
        const goed = typeof r.goed === 'string' ? r.goed : r.goed(a), k = spring(z, i + 1, j);
        if (r.bij ? r.bij.has(z.l(k)) && (k > i + 1 || z.l(k) !== 'muziek') && (slot(k) || VOORZETSEL.has(z.l(k + 1))) && !z.t.some((x) => x.l === 'naar') : z.vast(i) && (r.na || /^(?:een|de|het|mijn|jouw|uw|zijn|haar|onze|deze|honden|spinnen|katten)$/).test(b)) {
          const e = r.bij ? k : groep(i + 1);
          if (e > 0 && !tijd(e) && (r.bij || slot(e)) && !(/^(?:last|pijn|zin)$/.test(a) && !heeft(/^(?:heb|hebt|heeft|hebben|had|hadden|gehad)$/)) && !heeft(new RegExp(`^${goed}$`))) zeg(`${goed} ${z.stuk(r.bij ? k : i + 1, e)}`, r.bij ? k : i + 1, e, null, 'vastvz');
        }
      }
      if (PERSOON.test(vz) && /^(?:denk|denkt|denken|zorg|zorgt|zorgen|praat|praten)$/.test(a) && z.vast(i) && !z.vraag) {
        const k = spring(z, i + 1, j), e = groep(k), goed = { d: 'aan', z: 'voor', p: 'met' }[a[0]];
        if (e > k && slot(e) && MENS.has(z.l(e)) && BEPALER.has(z.l(k))) zeg(`${goed} ${z.stuk(k, e)}`, k, e, null, 'vastvz');
      }
      // wonen Utrecht, ik kom Iran, ik ga (morgen) Utrecht
      if (/^(?:woon|woont|wonen|woonde|kom|komt)$/.test(a) && z.vast(i) && z.t[i + 1] && z.t[i + 1].naam && LAND.has(b) && (slot(i + 1) || VOORZETSEL.has(c) || /^(?:en|maar|want)$/.test(c))) zeg(`${/^w/.test(a) ? 'in' : 'uit'} ${z.w(i + 1)}`, i + 1, i + 1, null, 'plaats');
      if (/^(?:ga|gaat|gaan|ging)$/.test(a) && z.vast(i) && !heeft(/^naar$/)) {
        const k = spring(z, i + 1, j), n = /^(?:de|het|een)$/.test(z.l(k + 1)) ? k + 2 : k + 1, rest = (q) => tel(q + 1, j).some((x) => !z.geenWw(x) || !z.kent(x) || z.l(x) === 'langs' || DEEL.has(z.l(x)) && !VOORZETSEL.has(z.l(x))), wie = PERSOON.test(vz) || PERSOON.test(b) || MENS.has(vz) || z.mv(i - 1);
        if (z.t[k] && z.t[k].naam && LAND.has(z.l(k)) && (slot(k) || VOORZETSEL.has(z.l(k + 1)))) zeg(`naar ${z.w(k)}`, k, k, [[k, `naar ${z.w(k)}`]], 'naar');
        else if (wie && k > i + 1 && /^(?:in|op|aan|bij|tot)$/.test(z.l(k)) && /^(?:dokter|huisarts|tandarts|winkel|supermarkt|markt|bibliotheek|apotheek|gemeente|ziekenhuis|station|park|zwembad|museum|bioscoop|strand|stad|kapper|school|bos)$/.test(z.l(n)) && z.vast(k) && !rest(n) && !(z.zn(n + 1) && z.vast(n))) zeg(`naar ${z.stuk(k + 1, n)}`, k, n, [[k, 'naar']], 'naar');
        // "en ga ik met de bus huis"
        if (/^(?:huis|school)$/.test(z.l(j)) && j > k + 1 && z.vast(j - 1) && (z.zn(j - 1) || TIJD.has(z.l(j - 1))) && !z.zn(j) === false && !/^(?:naar|op|in)$/.test(z.l(j - 1)) && !tel(k, j - 1).some((x) => z.l(x) === 'naar')) zeg(`naar ${z.l(j)}`, j, j, [[j, `naar ${z.l(j)}`]], 'naar');
      }
      if (!z.vast(i)) continue;
      const g = groep(i + 1), n = z.l(g);
      // 2. tijd: om acht uur tot vijf uur, in half negen, bij negen uur, op dit moment, in mijn vrije tijd
      if (/^(?:om|in|op|aan|sinds)$/.test(a) && (GETAL.has(b) || /^\d/.test(b)) && z.l(i + 2 + (c === 'uur' ? 1 : 0)) === 'tot' && (GETAL.has(z.l(i + 3 + (c === 'uur' ? 1 : 0))) || /^\d/.test(z.l(i + 3 + (c === 'uur' ? 1 : 0))))) zeg(`${klein('van', i)} ${z.stuk(i + 1, i + (c === 'uur' ? 2 : 1))}`, i, i + (c === 'uur' ? 2 : 1), [[i, klein('van', i)]], 'tijd', 'tijd');
      else if (/^(?:in|bij|op|aan)$/.test(a) && ((/^(?:half|kwart)$/.test(b) && (GETAL.has(c) || /^(?:voor|over|\d+)$/.test(c)) && z.l(i + 3) !== 'jaar') || (/^(?:bij|aan)$/.test(a) && (GETAL.has(b) || /^\d{1,2}([.:]\d\d)?$/.test(b)) && c === 'uur')) && !heeft(/^(?:staat|zet|wekker|klok)$/)) { const e = b === 'kwart' ? i + 3 : i + 2; zeg(`${klein('om', i)} ${z.stuk(i + 1, e)}`, i, e, [[i, klein('om', i)]], 'tijd', 'tijd'); }
      if (/^(?:bij|aan)$/.test(a) && b === 'het' && c === 'weekend') zeg(`${klein('in', i)} het weekend`, i, i + 2, [[i, klein('in', i)]], 'dagdeel', 'tijd');
      if (/^(?:in|aan|bij)$/.test(a) && /^(?:dit|het|deze|de)$/.test(b) && c === 'moment' && slot(i + 2) | z.isWw(i + 3) | VOORZETSEL.has(z.l(i + 3)) && !z.l(i + 3).startsWith('dat')) zeg(`${klein('op', i)} dit moment`, i, i + 2, [[i, klein('op', i)], [i + 1, 'dit']], 'plaats');
      if (/^(?:op|aan|met|bij)$/.test(a) && BEZIT.has(b) && c === 'vrije' && z.l(i + 3) === 'tijd') zeg(`${klein('in', i)} ${z.stuk(i + 1, i + 3)}`, i, i + 3, [[i, klein('in', i)]], 'plaats');
      if (/^(?:in|op|aan|bij|om)$/.test(a) && ((/^(?:volgende|vorige|volgend|vorig)$/.test(b) && TIJDWOORD.has(c)) || (/^(?:morgen|vandaag|gisteren|vanavond|vanmiddag|vanochtend)$/.test(b) && !(z.zn(i + 2)))) && !(a === 'om' && z.omTe(i)) && !VZ_2.has(vz) && !/^(?:wacht|terug|tot|verheug|dan|meer|reageer|afspraak|kijk|uitzicht)$/.test(vz)) { const e = /^(?:volg|vori)/.test(b) ? i + 2 : i + 1; zeg(klein(z.stuk(i + 1, e), i), i, e, [[i, '']], 'geenvz'); }
      if (/^(?:op|in|om|aan)$/.test(a) && /^['’]s$/.test(b) && /^(?:morgens|ochtends|middags|avonds|nachts)$/.test(c)) zeg(`'s ${c}`, i, i + 2, null, 'geenvz');
      if (a === 'voor' && /^(?:ben|bent|is|zijn)$/.test(vz) && (GETAL.has(b) || /^\d+$/.test(b) || b === 'een') && /^(?:dagen|weken|maanden|week|jaar)$/.test(c) && /^(?:ziek|werkloos|getrouwd|zwanger|verkouden|gescheiden|hier)$/.test(z.l(i + 3))) zeg(`al ${z.stuk(i + 1, i + 2)}`, i, i + 2, [[i, 'al']], 'aljaar', 'tijd');
      if (a === 'geboren' && (/^\d{1,2}$/.test(b) && MAAND.has(c)) && !tel(0, i - 1).some((q) => MAAND.has(z.l(q)))) zeg(`op ${z.stuk(i + 1, i + 2)}`, i + 1, i + 2, null, 'tijd', 'tijd');
      if (a === 'geboren' && /^(?:19|20)\d\d$/.test(b)) zeg(`in ${b}`, i + 1, i + 1, null, 'tijd', 'tijd');
      // 3. naast van, tegenover van
      if (/^(?:naast|tegenover|achter|onder|boven|tijdens|zonder)$/.test(a) && b === 'van' && (BEPALER.has(c) || (z.t[i + 2] && z.t[i + 2].naam))) zeg(z.w(i), i, i + 1, [[i + 1, '']], 'geenvz');
      // 4. geld en brieven
      if (/^(?:met|om|in|bij)$/.test(a) && (GETAL.has(b) || /^\d/.test(b)) && c === 'euro' && heeft(/^(?:gekocht|koop|koopt|kopen|kocht|verkocht|verkoop|verkopen|huur|huren)$/)) zeg(`voor ${z.stuk(i + 1, i + 2)}`, i, i + 2, [[i, 'voor']], 'plaats');
      if (a === 'aan' && /^(?:brief|mail|e-mail|mailtje|bericht|berichtje|cadeau|pakket|pakje|uitnodiging|rekening|antwoord|telefoontje)$/.test(vz) && g > 0 && heeft(/^(?:krijg|krijgt|krijgen|kreeg|kregen|gekregen|ontvangen|ontving)$/) && !heeft(/^(?:hekel|gebrek|behoefte|van|schrijf|schrijven|stuur|sturen)$/)) zeg(`van ${z.stuk(i + 1, g)}`, i, g, [[i, 'van']], 'plaats');
      if (/^(?:door|met|in|via|bij)$/.test(a) && /^(?:e-mail|email|post)$/.test(b) && a !== 'via' && heeft(/^(?:stuur|stuurt|sturen|gestuurd|verstuur|versturen|krijg|gekregen|contact|antwoord|reageren)$/) && (slot(i + 1) || !z.zn(i + 2))) zeg(`per ${b}`, i, i + 1, [[i, 'per']], 'plaats');
      // 5. plaats: op bezoek, te voet, naar mijn mening, op de fiets, op de computer werken, in het restaurant
      if (/^(?:in|aan)$/.test(a) && /^(?:bezoek|visite|reis|stage)$/.test(b) && heeft(/^(?:ga|gaat|gaan|ging|ben|bent|is|zijn|was|kom|komt|komen|kwam|geweest|gegaan)$/) && (slot(i + 1) || !z.zn(i + 2))) zeg(`op ${b}`, i, i + 1, [[i, 'op']], 'plaats');
      if (a === 'in' && b === 'tijd' && heeft(/^(?:kom|komt|komen|kwam|ben|bent|is|zijn|was|gekomen|betaal|betalen|betaald)$/) && slot(i + 1)) zeg('op tijd', i, i + 1, [[i, 'op']], 'plaats');
      if (/^(?:met|op|in|bij|aan|door)$/.test(a) && b === 'voet' && heeft(/^(?:ga|gaat|gaan|ging|kom|komt|komen|loop|lopen|kan)$/)) zeg('te voet', i, i + 1, [[i, 'te']], 'plaats');
      if (/^(?:in|uit|voor|op|bij)$/.test(a) && b === 'mijn' && c === 'mening' && (i === 0 || !z.vast(i - 1) || slot(i + 2) || GRENS.has(vz))) zeg(`${klein('naar', i)} ${b} mening`, i, i + 2, [[i, klein('naar', i)]], 'plaats');
      if (a === 'in' && /^(?:de|mijn|zijn|haar|een)$/.test(b) && /^(?:fiets|scooter|brommer)$/.test(c)) zeg(`${klein('op', i)} ${b} ${c}`, i, i + 2, [[i, klein('op', i)]], 'plaats');
      if (a === 'in' && /^(?:de|mijn|zijn|haar|een)$/.test(b) && /^(?:computer|laptop|tablet)$/.test(c) && heeft(/^(?:werk|werkt|werken|speel|speelt|spelen|kijk|kijken|typ|typen|zoek|zoeken|gespeeld|gewerkt)$/)) zeg(`op ${b} ${c}`, i, i + 2, [[i, 'op']], 'plaats');
      if (a === 'op' && g > i + 1 && /^(?:restaurant|ziekenhuis|supermarkt|hotel|café|cafe|park|bos|tuin|stad|bioscoop|keuken|badkamer|woonkamer|buurt|winkel)$/.test(n) && /^(?:een|de|het|mijn|onze)$/.test(b) && !(z.zn(g + 1) && z.vast(g)) && !/^(?:stad|buurt)$/.test(n) | /^(?:woon|woont|wonen|ben|is|loop|wandel|werk|werkt|zit|speel|spelen)$/.test(vz) && !heeft(/^(?:wacht|wachten|let|lijkt|hoop|pas|past|passen|reken|verheug|verliefd|trots|boos|uitzicht|zicht|kijk|kijkt|kijken|reactie|invloed|klik|kritiek|ga|gaat|gaan|ging|werk|werkt|werken|werkte|gewerkt|dol|gek)$/)) zeg(`${klein('in', i)} ${z.stuk(i + 1, g)}`, i, g, [[i, klein('in', i)]], 'plaats');
      if (/^(?:op|aan|bij)$/.test(a) && z.t[i + 1] && z.t[i + 1].naam && LAND.has(b) && !EILAND.has(b) && /^(?:werk|werkt|werken|leef|leven|studeer|studeert|gewoond|ben|zijn)$/.test(vz)) zeg(`in ${z.w(i + 1)}`, i, i + 1, [[i, 'in']], 'plaats');
      if (/^(?:verhuis|verhuist|verhuizen|verhuisd|verhuisde|verhuisden)$/.test(a) && /^(?:in|op|aan|tot)$/.test(b) && z.t[i + 2] && (LAND.has(c) || eigennaam(i + 2))) zeg(`naar ${z.w(i + 2)}`, i + 1, i + 2, [[i + 1, 'naar']], 'naar');
    }
    return uit;
  }

  // ---------- een lidwoord ontbreekt: meer plaatsen (1.57.0) ----------
  const TELT = set('omgeving plek buurt stad dorp straat wijk school basisschool universiteit landschap uitzicht baan telefoon supermarkt kassa land feest bed klas opleiding cursus vergadering kaart brief');
  const DOET = /^(?:maken|stellen|krijgen|kopen|huren|zoeken|hebben|lenen|sturen|volgen|reserveren|bestellen|plannen|schrijven|vinden|verkopen|openen|vragen)$/;
  const EET = set('appel banaan sinaasappel boterham ijsje koekje peer broodje hamburger tomaat');
  const NAT = set('koffie thee water melk sap kaas taart brood suiker wijn bier soep pizza chocola fruit cake limonade');
  function mistMeer(z) {
    const I = z.I, uit = [];
    const zeg = (goed, i, j, zet, help) => uit.push({ ...schrijf('mist', goed, z.stuk(i, j), HELP[help || 'mist']), plek: [i, j], zet });
    const slot = (i) => i >= z.n - 1 || !z.vast(i);
    const los = (i) => i < 0 || !(BEPALER.has(z.l(i)) || GETAL.has(z.l(i)) || BIJV.has(z.l(i)) || MET_E.has(z.l(i)) || /^(?:\d+|n|elkaars|ander|andere|half|halve|per|of)$/.test(z.l(i)));
    const groot = (x, i) => (i === 0 ? x[0].toUpperCase() + x.slice(1) : x);
    for (let i = 0; i < z.n; i++) {
      const a = z.l(i), b = z.l(i + 1), c = z.l(i + 2), vz = z.l(i - 1);
      if (z.t[i].naam && i > 0) continue;
      const vast = i === 0 || z.vast(i - 1);
      // "Kan ik afspraak maken?", "Ik wil graag cursus volgen."
      if (vast && i > 1 && (I.enkel.has(a) || a === 'opleiding') && !(LOS_GOED.has(a) && a !== 'cursus') && z.vast(i) && DOET.test(b) && slot(i + 1) && los(i - 1) && (!z.isWw(i) || (a === 'vraag' && b === 'stellen'))) {
        let v = i - 1; while (v > 0 && z.vast(v) && (/^(?:graag|ook|nu|morgen|vandaag|dan|nog|even|snel)$/.test(z.l(v)) || (PERSOON.test(z.l(v)) && MODAAL.has(z.l(v - 1))))) v--;
        if (MODAAL.has(z.l(v)) && (a === 'cursus' || a === 'opleiding' || v < i - 1) && !(PERSOON.test(z.l(v - 1)) && a !== 'cursus' && a !== 'opleiding' && GEEFT_IETS.has(z.l(v)))) zeg(`een ${a}`, i, i, [[i, `een ${a}`]]);
      }
      if (/^(?:volg|volgt|volgen|volgde)$/.test(vz) && /^(?:cursus|opleiding|training)$/.test(a) && vast) zeg(`een ${a}`, i, i, [[i, `een ${a}`]]);
      // "Ik heb hond en kat."
      if (vast && i > 1 && b === 'en' && z.vast(i) && z.vast(i + 1) && I.enkel.has(a) && I.enkel.has(c) && !LOS_GOED.has(a) && !LOS_GOED.has(c) && !I.vorm.has(c) && slot(i + 2) && GEEFT_IETS.has(vz) && (PERSOON.test(z.l(i - 2)) || z.zn(i - 2)) && !z.t[i + 2].naam) zeg(`een ${a} en een ${c}`, i, i + 2, [[i, `een ${a}`], [i + 2, `een ${c}`]]);
      // "In mijn straat is supermarkt."
      if (vast && i > 2 && /^(?:is|staat|ligt)$/.test(vz) && VOORZETSEL.has(z.l(0)) && I.enkel.has(a) && !LOS_GOED.has(a) && !BEROEP.has(a) && !/^(?:markt|voetbal|pauze|idee|film|kans|baas)$/.test(a) && z.zn(i - 2) && (i === z.n - 1 || !z.vast(i)) && z.eind) zeg(`een ${a}`, i, i, [[i, `een ${a}`]]);
      // "Weer is mooi."
      if (i === 0 && a === 'weer' && /^(?:is|was|wordt)$/.test(b) && z.vast(0) && /^(?:heel|erg|niet|zo|nu|vandaag|hier|mooi|slecht|goed|koud|warm|lekker)$/.test(c)) zeg('Het weer', 0, 0, [[0, 'Het weer']]);
      // "Ik eet appel.", "Ik drink kopje koffie.", "Ik kijk film."
      if (vast && EET.has(a) && /^(?:eet|eten|at|wil|neem|neemt)$/.test(vz) && (PERSOON.test(z.l(i - 2)) || z.zn(i - 2)) && (slot(i) || VOORZETSEL.has(b) || GRENS.has(b))) zeg(`een ${a}`, i, i, [[i, `een ${a}`]]);
      if (vast && /^(?:kopje|glas|stuk|stukje|fles|pakje|zak|glaasje)$/.test(a) && z.vast(i) && NAT.has(b) && i > 0 && (/^(?:drink|drinkt|drinken|wil|neem|neemt|koop|koopt|eet|graag|ook|even|heb|krijg)$/.test(vz) || /^(?:ik|hij|wij|we)$/.test(vz) || (MENS.has(vz) && /^(?:drink|drinkt|neemt|wil)$/.test(z.l(i - 3))))) zeg(`een ${a} ${b}`, i, i + 1, [[i, `een ${a}`]]);
      if (vast && a === 'film' && /^(?:kijk|kijkt|keek)$/.test(vz) && slot(i)) zeg('een film', i, i, [[i, 'een film']]);
      // "Ik spreek beetje Nederlands.", "Ik heb paar vragen."
      if (vast && i > 0 && a === 'beetje' && los(i - 1) && !/^(?:elk|ieder|geen|alle|bij)$/.test(vz) && b !== 'bij') zeg('een beetje', i, i, [[i, 'een beetje']], 'beetje');
      if (vast && i > 0 && a === 'paar' && z.vast(i) && (z.mv(i + 1) || (MET_E.has(b) && z.mv(i + 2)) || /^(?:dagen|weken|maanden|uur|jaar|keer|minuten)$/.test(b)) && los(i - 1) && !/^(?:elk|ieder|laatste|eerste|volgende|afgelopen)$/.test(vz)) zeg('een paar', i, i, [[i, 'een paar']], 'beetje');
      if (vast && a === 'beetje' && vz === 'het' && /^(?:is|was|vind)$/.test(z.l(i - 2)) && (BIJV.has(b) || TOESTAND.has(b))) zeg('het een beetje', i - 1, i, [[i, 'een beetje']], 'beetje');
      // "Vakantie ga ik naar Spanje.", "grote veel bergen"
      if (i === 0 && a === 'vakantie' && /^(?:ga|gaan|gaat)$/.test(b) && z.vast(0)) uit.push({ ...schrijf('voorzetsel', 'Op vakantie', 'Vakantie', HELP.plaats), plek: [0, 0], zet: [[0, 'Op vakantie']] });
      if (MET_E.has(a) && b === 'veel' && z.mv(i + 2) && z.vast(i) && z.vast(i + 1)) uit.push({ ...schrijf('heel', `veel ${a} ${c}`, z.stuk(i, i + 2), HELP.veelvoor), plek: [i, i + 2], zet: [[i, 'veel'], [i + 1, a]] });
      // "Na half jaar", "Het duurt half uur."
      if (vast && a === 'half' && /^(?:jaar|uur)$/.test(b) && z.vast(i) && /^(?:na|over|voor|al|duurt|binnen|ongeveer|sinds|van)$/.test(vz) && !GETAL.has(c)) zeg(`een half ${b}`, i, i + 1, [[i, 'een half']]);
      // "wachten op bus"
      if (/^(?:op)$/.test(vz) && /^(?:bus|trein|tram|metro|taxi|lift)$/.test(a) && vast && (slot(i) || z.isWw(i + 1) || VOORZETSEL.has(b)) && tel(0, z.n - 1).some((k) => /^(?:wacht|wachten|wachtte|gewacht)$/.test(z.l(k)))) zeg(`op de ${a}`, i - 1, i, [[i, `de ${a}`]]);
      // "Ik heb twee kinderen, zoon en dochter."
      if (i > 0 && !z.vast(i - 1) && z.t[i - 1].komma && /^(?:zoon|dochter)$/.test(a) && b === 'en' && /^(?:zoon|dochter)$/.test(c) && z.vast(i)) zeg(`een ${a} en een ${c}`, i, i + 2, [[i, `een ${a}`], [i + 2, `een ${c}`]]);
      // "Vandaag is eerste dag.", "Hij is beste vriend van mijn zoon.", "Eerste dag was leuk."
      if ((RANG.test(a) || STE.has(a)) && z.vast(i) && z.zn(i + 1) && !z.isWw(i + 1) | /^(?:dag|week|keer)$/.test(b) && !TWEE_LIDWOORDEN.has(b) && !/^(?:jaars|hulp|instantie|plaats|klas|klasse|vrienden|vriendinnen|kans|hand|zicht|nieuws|groet|groeten|wensen|kerstdag|liefde|persoon|keus)$/.test(b) && !(a === 'beste' && i === 0) && !/^(?:beste|laatste)$/.test(i === 0 ? '' : vz)) {
        const lw = z.mv(i + 1) ? 'de' : I.lidwoord.get(b);
        const ervoor = i === 0 ? z.eind && z.isWw(i + 2) && !z.zn(i + 2) : z.vast(i - 1) && (/^(?:is|was|zijn|waren|in|na|voor|met|op|van|tijdens|sinds|vind|heb|heeft|omdat|want|en|vandaag|morgen)$/.test(vz) || PERSOON.test(vz)) && !(vz === 'en' && (RANG.test(z.l(i - 2)) || STE.has(z.l(i - 2)) || MET_E.has(z.l(i - 2)))) && !(a === 'enige' && (z.mv(i + 1) || !/^(?:is|was)$/.test(vz))) && !(vz === 'zijn' && !/^(?:dit|dat|er|we|wij|zij|ze|het)$/.test(z.l(i - 2)));
        if (lw && ervoor && a === 'laatste' && /^(?:jaar|week|maand)$/.test(b) && !/^(?:is|was|in|op|van)$/.test(vz) && c !== 'van') uit.push({ ...schrijf('tijd', groot(b === 'jaar' ? 'vorig jaar' : `vorige ${b}`, i), z.stuk(i, i + 1), HELP.vorig), plek: [i, i + 1], zet: [[i, groot(b === 'jaar' ? 'vorig' : 'vorige', i)]] });
        else if (lw && ervoor) zeg(`${groot(lw, i)} ${a} ${b}`, i, i + 1, [[i, `${groot(lw, i)} ${a}`]]);
      }
      // "Utrecht is stad in Nederland.", "Dit is cadeau voor jou."
      if (vast && /^(?:is|was)$/.test(vz) && i > 1 && (z.t[i - 2].naam || i === 2) && /^(?:stad|land|dorp|probleem|flat|cadeau|cadeautje|boek|spel|dier|winkel|plek|meisje|jongen)$/.test(a) && !z.zn(i - 2) | !!z.t[i - 2].naam && !/^(?:er|mijn|wat|dat|waar|wie|welk)$/.test(z.l(i - 2)) && (slot(i) || VOORZETSEL.has(b) || /^(?:waar|die|dat|en)$/.test(b))) zeg(`een ${a}`, i, i, [[i, `een ${a}`]]);
      // "naar bergen", "in Verenigde Staten"
      if (vast && /^(?:naar|in)$/.test(vz) && /^(?:bergen|duinen|alpen)$/.test(a) && (slot(i) || VOORZETSEL.has(b) || z.isWw(i + 1))) zeg(`${vz} de ${z.w(i)}`, i - 1, i, [[i, `de ${z.w(i)}`]]);
    }
    // "In Verenigde Staten"
    for (let i = 1; i + 1 < z.n; i++) if (/^(?:in|naar|uit)$/.test(z.l(i - 1)) && z.vast(i - 1) && z.l(i) === 'verenigde' && z.l(i + 1) === 'staten') zeg(`${z.w(i - 1)} de Verenigde Staten`, i - 1, i + 1, [[i, 'de Verenigde']]);
    return uit;
  }

  // ---------- volgorde: meer plaatsen (1.57.0) ----------
  // "Elke dag, ik ga naar school.": geen komma, en eerst het werkwoord
  const GEEN_UITROEP = /^(?:bij|toch|daar|hier|natuurlijk|helaas|gelukkig|misschien|eigenlijk|altijd|nooit|thuis)$/;
  function kommaVooraan(z) {
    const g = z.t.findIndex((x) => x.komma);
    if (g < 0 || g > 4 || !/,$/.test(z.t[g].ruw) || g + 3 >= z.n) return null;
    if (tel(0, g).some((k) => (z.isWw(k) && !z.zn(k) && !GETAL.has(z.l(k)) && !VOOR1.test(z.l(k))) || (BIJZIN_WOORD.test(z.l(k)) && !(k === 1 && /^(?:die|dat)$/.test(z.l(k)))) || (k > 0 && PERSOON.test(z.l(k)) && !/^(?:mij|jou|u)$/.test(z.l(k))) || !z.kent(k))) return null;
    const een = g === 0 && VOOR1.test(z.l(0)) && !GEEN_UITROEP.test(z.l(0));
    const tijd = (GETAL.has(z.l(0)) || /^\d+$/.test(z.l(0))) && /^(?:geleden|dag|week|maand|jaar)$/.test(z.l(g));
    if (!(een || tijd || (g > 0 && VOOR_GROEP.test(z.l(0)) && !/^(?:met|deze|dit)$/.test(z.l(0)) && z.l(g) !== 'kort' && !(z.l(0) === 'bij' && g === 1)))) return null;
    const o = z.onderwerp(g + 1, true), v = o && g + 1 + o.n;
    if (!o || v >= z.n || !z.past(v, o.soort) || z.vormVan(v, 'vd') || (o.n > 1 && z.I.lidwoord.has(z.l(v))) || (z.l(g + 1) === 'ik' && z.vormVan(v, 'mv')) || (o.n === 1 && z.l(g + 1) === 'je' && z.zn(v))) return null;
    const l0 = z.l(0), voor = z.stuk(0, g), jij = /^(?:je|jij)$/.test(z.l(g + 1));
    return { soort: 'v2', ...HELP.v2, plek: [0, v], nl: [...(l0 === 'eerst' ? ['Eerst het werkwoord, zonder komma: '] : ['Na ', { b: voor }, ' komt eerst het werkwoord, zonder komma: ']), { b: `${voor} ${jij ? voorJij(z.l(v), z.I) : z.w(v)} ${z.stuk(g + 1, v - 1)}` }, '.'] };
  }
  // "Twee jaar geleden ik kwam", "Voor mij het is moeilijk", "Met mijn man ik ga": het werkwoord na een ander begin
  function anderBegin(z) {
    const l = (i) => z.l(i), num = GETAL.has(l(0)) || /^(?:\d+|een)$/.test(l(0));
    let b = 0;
    if (num && l(2) === 'geleden' && TIJDWOORD.has(l(1))) b = 3;
    else if (num && l(2) === 'per' && TIJDWOORD.has(l(3))) b = 4;
    else if (/^(?:voor|volgens|met|bij|van|naast|zonder|door|sinds|tussen|achter|boven|onder)$/.test(l(0))) {
      if (/^(?:mij|ons|hem|haar|jou|hen|jullie)$/.test(l(1)) && !z.zn(2)) b = 2;
      else for (let g = 1; g <= 4 && g < z.n; g++) { // tot het zelfstandig naamwoord
        if (!z.vast(g) || !z.kent(g) || BIJZIN_WOORD.test(l(g)) || PERSOON.test(l(g)) || (z.isWw(g) && !z.zn(g))) break;
        if (z.zn(g) || z.t[g].naam) { if (!z.zn(g + 1)) b = g + 1; break; }
      }
    } else if (/^(?:om|rond|vanaf|na|tot)$/.test(l(0)) && GETAL.has(l(1)) && l(2) === 'uur') b = 3;
    if (!b || !tel(0, b - 1).every((k) => z.vast(k))) return null;
    let o = z.onderwerp(b, true);
    if (!o && TALEN_SET.has(l(b))) o = { n: 1, soort: 'hij' };
    const v = o && b + o.n;
    if (!o || v >= z.n || (o.n > 1 && v === z.n - 1 && z.vormVan(v, 'mv')) || !z.past(v, o.soort) || !z.vast(v - 1) || z.vormVan(v, 'vd') || (o.n > 1 && z.zn(v)) || (l(b) === 'ik' && z.vormVan(v, 'mv')) || (z.t[b].naam && !TALEN_SET.has(l(b))) || (l(b) === 'u' && l(v) === 'is') || (l(b) === 'je' && z.zn(v))) return null;
    if (l(b) === 'het' && !/^(?:is|was|wordt|regent|begint|duurt|kost|gaat)$/.test(l(v))) return null;
    const voor = z.stuk(0, b - 1);
    return { soort: 'v2', ...HELP.v2, plek: [0, v], nl: ['Na ', { b: voor }, ' komt eerst het werkwoord: ', { b: `${voor} ${/^(?:je|jij)$/.test(l(b)) ? voorJij(l(v), z.I) : z.w(v)} ${z.stuk(b, v - 1)}` }, '.'] };
  }
  // "Ik blijf thuis want mijn zoon ziek is.": na want de gewone volgorde
  function wantGewoon(z) {
    for (let i = 1; i + 3 < z.n; i++) {
      if (z.l(i) !== 'want' || !z.vast(i)) continue;
      const o = z.onderwerp(i + 1), r = o && i + 1 + o.n, j = z.einde(i + 1);
      if (!o || o.n < 2 || r >= j || j - r > 4 || !z.past(j, o.soort) || z.geenWw(j) || z.zn(j) || !z.alleBekend(r, j - 1) || tel(r, j - 1).some((k) => !z.geenWw(k)) || z.vormVan(j, 'vd')) continue;
      return { soort: 'want', ...HELP.want, plek: [i, j], nl: ['Na ', { b: 'want' }, ' is de volgorde gewoon: ', { b: `want ${z.stuk(i + 1, r - 1)} ${z.w(j)} ${z.stuk(r, j - 1)}` }, '.'] };
    }
    return null;
  }
  // "die woont naast mij", "die is ziek", "die heet Anna"
  function dieKort(z) {
    for (let i = 1; i + 2 < z.n; i++) {
      if (z.l(i) !== 'die' || !z.vast(i) || !z.vast(i - 1) || !(z.zn(i - 1) || /^(?:iemand|mensen|niemand)$/.test(z.l(i - 1)))) continue;
      const v = i + 1, p = v + 1;
      if (!z.vast(v) || !z.past(v, z.mv(i - 1) ? 'mv' : 'hij') || z.zn(v)) continue;
      let e = -1;
      const inf = (z.vormVan(v, 'hij', 'mv', 'vt', 'vtm') || {}).inf;
      if (inf === 'heten' && z.t[p].naam) e = p;
      else if (inf === 'zijn' && (TOESTAND.has(z.l(p)) || BIJV.has(z.l(p)))) e = p;
      else if (/^(?:wonen|liggen)$/.test(inf) && VOORZETSEL.has(z.l(p))) for (let k = p + 1; k < z.n && k < p + 4; k++) { if (z.l(k + 1) === 'van' && (z.zn(k) || HOOFD.has(z.l(k)))) { e = z.t[k + 2] && z.t[k + 2].naam ? k + 2 : z.zn(k + 3) ? k + 3 : -1; break; } if (z.zn(k) || z.t[k].naam || /^(?:mij|ons|hem|haar|jou)$/.test(z.l(k)) && !z.zn(k + 1)) { e = k; break; } if (!z.vast(k)) break; }
      if (e < 0 || !(e === z.n - 1 || !z.vast(e) || z.isWw(e + 1) || /^(?:en|maar|want)$/.test(z.l(e + 1))) || z.zn(e + 1)) continue;
      return { soort: 'bijzin', ...HELP.bijzin, plek: [i, e], nl: ['Na ', { b: `${z.w(i - 1)} die` }, ' staat het werkwoord aan het einde: ', { b: `die ${z.stuk(p, e)} ${z.w(v)}` }, '.'] };
    }
    return null;
  }
  // "Ik kan komen niet.", "Ik begrijp niet dit woord.", "We gaan uit elke week.", "Wij gaan sporten elke week."
  function achterin(z) {
    for (let i = 0; i + 2 < z.n; i++) {
      const j = z.einde(i), a = z.l(i);
      if (!z.vast(i)) continue;
      const b = PERSOON.test(z.l(i - 1)) && z.vast(i - 1) ? i - 1 : i, wel = b < i || PERSOON.test(z.l(i + 1)) || z.zn(i - 1);
      const uit = (soort, woord, zin) => ({ soort, ...HELP[soort], plek: [i, j], nl: ['Het woord ', { b: woord }, ' staat aan het einde: ', { b: zin }, '.'] });
      const elke = (k) => (/^(?:elke|iedere|elk|ieder)$/.test(z.l(k)) && (TIJDWOORD.has(z.l(k + 1)) || WEEKDAG.has(z.l(k + 1))) ? k + 1 : /^(?:morgen|vandaag|vanavond|vanmiddag|straks|vaak|altijd|soms)$/.test(z.l(k)) ? k : -1);
      if (MODAAL.has(a) && wel && j > i + 1 && z.l(j) === 'niet' && z.vormVan(j - 1, 'mv') && !z.zn(j - 1) && tel(i + 1, j - 2).every((k) => z.geenWw(k))) return uit('laatste', z.l(j - 1), `${z.stuk(b, j - 2)} niet ${z.w(j - 1)}`);
      if ((MODAAL.has(a) || /^(?:gaan|ga|gaat)$/.test(a)) && wel && z.vormVan(i + 1, 'mv') && i + 1 < j && z.vast(i + 1) && /^(?:elke|iedere|elk|ieder)$/.test(z.l(i + 2))) {
        const e = elke(i + 2), s = z.l(e + 1) === 'samen' ? e + 1 : e;
        if (e > 0 && s === j) return uit('laatste', z.l(i + 1), `${z.stuk(b, i)} ${z.stuk(i + 2, s)} ${z.w(i + 1)}`);
      }
      // een los deel: uit, op, mee
      if (DEEL.has(z.l(i + 1)) && b < i && z.vast(i + 1) && z.I.vorm.has(z.l(i + 1) + a) && elke(i + 2) === j && !(VOORZETSEL.has(z.l(i + 1)) && WEEKDAG.has(z.l(i + 2)))) return uit('los', z.l(i + 1), `${z.stuk(b, i)} ${z.stuk(i + 2, j)} ${z.w(i + 1)}`);
      // niet staat na "dit woord"
      if (/^(?:begrijp|begrijpt|begrijpen|ken|kent|kennen|weet|weten|snap|snapt|zie|ziet|vind|vindt|vinden|heb|heeft|hebben|lees|hoor|betaal|koop)$/.test(a) && b < i && z.l(i + 1) === 'niet' && /^(?:dit|deze|dat|die|mijn|de|het)$/.test(z.l(i + 2)) && z.zn(j) && z.vast(i + 1) && !z.isWw(j) && (j === i + 3 || (j === i + 4 && (MET_E.has(z.l(i + 3)) || BIJV.has(z.l(i + 3))))) && !/^(?:maar|alleen|die|dat|waar|van|en)$/.test(z.l(j + 1)))
        return { soort: 'nietplek', ...HELP.nietplek, plek: [i, j], nl: ['Het woord ', { b: 'niet' }, ' staat hier achteraan: ', { b: `${z.stuk(b, i)} ${z.stuk(i + 2, j)} niet` }, '.'] };
    }
    return null;
  }

  // ---------- lidwoord en volgorde, deel 2 (1.57.0) ----------
  const BEPAALD_NA = { in: set('donker begin buitenland noorden zuiden oosten westen midden water verkeer gras'), uit: set('buitenland noorden zuiden oosten westen'), naar: set('buitenland noorden zuiden oosten westen gemeentehuis politiebureau postkantoor stadhuis vliegveld'), aan: set('begin einde loket raam strand'), op: set('bank plein vliegveld gemeentehuis politiebureau eiland stoep parkeerplaats camping balkon schoolplein'), van: set('buitenland'), bij: set('loket politiebureau') };
  const VOL = set('prijs naam adres kleur hoofdstad huis auto fiets begin einde dag moeder vader broer zus zoon dochter telefoonnummer nummer foto kamer boek sleutel datum reden probleem mening taal nieuws rekening');
  // deze staan na "Ik heb" altijd met een of de; andere woorden ("Ik krijg bijstand") laten we met rust
  const DINGEN = set(`boot tent koffer rugzak ketting ring paraplu bril sjaal muts helm scooter brommer motor portemonnee lamp jurk broek bloem boom plant vogel flat kachel mand doos krat spiegel klok wekker koelkast magnetron vaatwasser stofzuiger oplader tablet laptop
    printer appartement hotel ongeluk account wachtwoord cadeautje berichtje briefje schilderij toetsenbord huisdier konijn paard abonnement contract paspoort rijbewijs identiteitskaart uitnodiging advertentie formulier document boete rekening vergunning verwijsbrief
    bankpas pinpas spaarrekening lening hypotheek uitkering advocaat huisbaas verhuurder gitaar piano bal operatie sollicitatiegesprek oplossing voorstel handdoek mes tuin schuur zolder garage telefoon bank feestje appartementje huisje fototoestel broodje kopie vertaling bijbaan baan`);
  const NEEMT = /^(?:neem|neemt|nemen|nam|genomen|pak|pakt|pakken|mis|mist|miste|gemist)$/;
  function mistDeel2(z) {
    const I = z.I, uit = [];
    const zeg = (goed, i, j, zet, help) => uit.push({ ...schrijf('mist', goed, z.stuk(i, j), HELP[help || 'mist']), plek: [i, j], zet });
    const slot = (i) => i >= z.n - 1 || !z.vast(i);
    const groot = (x, i) => (i === 0 ? x[0].toUpperCase() + x.slice(1) : x);
    const telt = (k) => { const w = z.l(k); return !!I.lidwoord.get(w) && !z.t[k].naam && !MASSA.has(w) && !I.meer.has(w) && !BEROEP.has(w) && !LOS_GOED.has(w); };
    const adj = (k) => (BIJV.has(z.l(k)) || MET_E.has(z.l(k))) && !/^(?:vorige?|volgende?|ander|andere|vrije?|verschillende|sommige|eigen|laatste|eerste|veel|goed|los|open|dicht)$/.test(z.l(k));
    // het werkwoord dat bij woord i hoort, over tijd en onderwerp heen: "Ik heb vorige week ...", "kreeg mijn collega ..."
    const terug = (i) => {
      let k = i;
      for (let q = 0; q < 6 && k >= 0; q++) {
        const l = z.l(k);
        if (GEEFT_IETS.has(l) && !z.zn(k)) return k;
        if (k < i && !z.vast(k)) return -1;
        if (TIJDWOORD.has(l) || WEEKDAG.has(l)) { k--; if (TIJDGROEP.test(z.l(k)) || GETAL.has(z.l(k)) || z.l(k) === 'op') k--; } else if (PERSOON.test(l) || BIJWOORD.has(l) || TIJD.has(l) || /^(?:samen|graag|sinds|al|nu|gisteren)$/.test(l)) k--;
        else if (MENS.has(l) && BEZIT.has(z.l(k - 1))) k -= 2;
        else return -1;
      }
      return -1;
    };
    const onderwerp = (v) => v >= 0 && (PERSOON.test(z.l(v - 1)) || PERSOON.test(z.l(v + 1)) || z.zn(v - 1) || (v === 1 && /^[A-Z]/.test(z.w(0)) && !z.kent(0) | (v === 1 && !Zin.bekend(z.l(0), I))) || (BEZIT.has(z.l(v + 1)) && MENS.has(z.l(v + 2))));
    for (let i = 0; i < z.n; i++) {
      const n = z.l(i), vz = z.l(i - 1), na = z.l(i + 1), lw = I.lidwoord.get(n) || (n === 'donker' && vz === 'in' && slot(i) ? 'het' : ''), vast = i > 0 && z.vast(i - 1);
      if (!lw || z.t[i].naam) continue;
      const einde = slot(i) || VOORZETSEL.has(na) || /^(?:en|want|maar|omdat|of|waar)$/.test(na) || (!!z.vormVan(i + 1, 'vd', 'mv') && !z.zn(i + 1) && (slot(i + 1) || VOORZETSEL.has(z.l(i + 2))));
      // "Ik heb vorige week nieuwe fiets gekocht.", "Tom heeft oude telefoon."
      if (vast && i > 1 && adj(i - 1) && !(hoortLos(I, z.l(i - 1), z.l(i - 2)) /* "maakt schoon kassa": zie mist() */) && (telt(i) || (I.enkel.has(n) && !LOS_GOED.has(n))) && einde && z.vast(i - 2) && !/^(?:je|jullie|u)$/.test(z.l(i - 2))) {
        let v = i - 2; const heel = /^(?:heel|erg)$/.test(z.l(v)) ? v-- : 0;
        const w = terug(v), a = z.l(i - 1), g = lw === 'het' ? MET_E.get(a) || a : BIJV.get(a) || a;
        const plek = VOORZETSEL.has(z.l(v)) && /^(?:in|met|bij|naar|van|op|voor|aan|uit|naast)$/.test(z.l(v)) && !heel && telt(i) && !/^(?:kwaliteit|staat|leeftijd|gezondheid|groet|manier|termijn|afstand|sfeer|weg|dienst|voet|hand|zin|gebied|niveau|vlak|basis)$/.test(n);
        if ((w > 0 && onderwerp(w)) || plek) { const q = heel || i - 1; zeg(`een ${heel ? z.l(heel) + ' ' : ''}${g} ${n}`, q, i, heel ? [[heel, `een ${z.l(heel)}`], [i - 1, g]] : [[i - 1, `een ${g}`]]); continue; }
      }
      // "Mijn vrienden hebben boot gehuurd.", "kreeg mijn collega ongeluk"
      if (vast && !z.isWw(i) && DINGEN.has(n) && !(n === 'rekening' && na === 'met') && !/^(?:je|jullie|u)$/.test(vz) && einde && !/^(?:en|of)$/.test(na)) { const w = terug(i - 1); if (w > 0 && onderwerp(w) && !/^(?:geen|zonder)$/.test(vz)) { zeg(`${LIEVER_DE.has(n) ? lw : 'een'} ${n}`, i, i, [[i, `${LIEVER_DE.has(n) ? lw : 'een'} ${n}`]]); continue; } }
      if (vast && n === 'tafel' && /^(?:reserveren|gereserveerd|reserveer)$/.test(na) && !BEPALER.has(vz) && !MET_E.has(vz) && !BIJV.has(vz) && !VOORZETSEL.has(vz)) zeg('een tafel', i, i, [[i, 'een tafel']]);
      // "Kun je raam dichtdoen?"
      if (vast && /^(?:raam|deur|lamp|licht|verwarming|tv|radio|computer|kast|poort)$/.test(n) && (PERSOON.test(vz) || BIJWOORD.has(vz) || /^(?:alstublieft|alsjeblieft|even)$/.test(vz)) && /^(?:dichtdoen|opendoen|openen|sluiten|openmaken|dichtmaken|uitdoen|aandoen|repareren|schoonmaken|maken)$/.test(na)) zeg(`${lw} ${n}`, i, i, [[i, `${lw} ${n}`]]);
      // "bang in donker", "uit buitenland", "op bank"
      if (vast && BEPAALD_NA[vz] && BEPAALD_NA[vz].has(n) && (slot(i) || !z.zn(i + 1)) && !(n === 'midden' && na === 'in')) zeg(`${z.w(i - 1)} ${lw} ${n}`, i - 1, i, [[i, `${lw} ${n}`]]);
      // "Ik neem altijd bus."
      if (vast && /^(?:bus|trein|tram|metro|taxi|lift|trap|fiets|auto)$/.test(n) && (slot(i) || VOORZETSEL.has(na) || GRENS.has(na))) { const v = i - 1 - (BIJWOORD.has(vz) || TIJD.has(vz) || PERSOON.test(vz) ? 1 : 0) - (PERSOON.test(z.l(i - 2)) && NEEMT.test(z.l(i - 3)) ? 1 : 0); if (NEEMT.test(z.l(v)) && v < i) zeg(`de ${n}`, i, i, [[i, `de ${n}`]]); }
      // "Wat is prijs van deze tafel?", "Dit is huis van mijn oma.", "Wat is adres?"
      if (vast && VOL.has(n) && /^(?:is|was)$/.test(vz) && !z.mv(i) && ((na === 'van' && z.vast(i) && (BEPALER.has(z.l(i + 2)) || (z.t[i + 2] && z.t[i + 2].naam))) || (z.l(i - 2) === 'wat' && slot(i)))) zeg(`${lw} ${n}`, i, i, [[i, `${lw} ${n}`]]);
      // het onderwerp vooraan: "Trein had vertraging.", "Nederlandse taal is moeilijk.", "Eerste dag op mijn werk was spannend."
      if (z.eind && !z.vraag) {
        const dan = (k) => z.vast(k - 1) && z.past(k, 'hij') && !!z.vormVan(k, 'hij', 'vt') && !z.zn(k) && !PERSOON.test(z.l(k + 1));
        if (i === 0 && z.vast(0) && !z.isWw(0) && (telt(0) || I.enkel.has(n)) && !/^(?:juf|vraag|reden|antwoord|feest|man|vrouw|week|dag|bericht|land|kok|post|fout|tip)$/.test(n) && z.vormVan(1, 'vt') && dan(1)) zeg(`${groot(lw, 0)} ${n}`, 0, 0, [[0, `${groot(lw, 0)} ${n}`]]);
        if (i === 1 && vast && z.vast(1) && (VOLK.has(z.l(0)) || (MET_E.has(z.l(0)) && adj(0)) || RANG.test(z.l(0))) && (telt(1) || I.enkel.has(n) || /^(?:taal|dag|week|keer|weer|eten|cultuur|les)$/.test(n)) && !/^(?:groet|vriend|vriendin|collega|buurman|buurvrouw|mevrouw|meneer|reis|dank)$/.test(n)) {
          let v = 2; if (VOORZETSEL.has(z.l(2))) { v = 3; while (v < z.n - 1 && z.vast(v) && !z.zn(v)) v++; v++; }
          if (dan(v)) { const g = MET_E.has(z.l(0)) || VOLK.has(z.l(0)) || RANG.test(z.l(0)) ? z.w(0) : ''; if (g && !uit.length) zeg(`${groot(lw, 0)} ${VOLK.has(z.l(0)) ? g : g.toLowerCase()} ${n}`, 0, 1, [[0, `${groot(lw, 0)} ${VOLK.has(z.l(0)) ? g : g.toLowerCase()}`]]); }
        }
      }
    }
    return uit;
  }

  // "..., en om zes uur wij gaan eten", "maar in het weekend ik werk niet": na en, maar, want weer een hele zin
  function naEn(z) {
    for (let i = 1; i + 4 < z.n; i++) {
      if (!/^(?:en|maar|want)$/.test(z.l(i)) || z.isBijzin(i)) continue;
      if (!(VOOR_GROEP.test(z.l(i + 1)) || VOOR1.test(z.l(i + 1)) || VOORZETSEL.has(z.l(i + 1)) || GETAL.has(z.l(i + 1)))) continue;
      const deel = new Zin(z.t.slice(i + 1).map((x) => x.ruw).join(' '), z.I);
      if (deel.n !== z.n - i - 1 || !tel(1, 5).some((k) => /^(?:ik|wij|we|hij|mijn|het)$/.test(deel.l(k)))) continue;
      const t = vooraan(deel) || anderBegin(deel);
      if (t) return { ...t, plek: [t.plek[0] + i + 1, t.plek[1] + i + 1] };
    }
    return null;
  }
  // "Mijn vrouw gisteren heeft een kast besteld.", "Mijn zoon altijd speelt buiten."
  function tijdErtussen(z) {
    const naam = /^[A-Z]/.test(z.w(0)) && !Zin.bekend(z.l(0), z.I) && z.l(0) !== 'er', o = z.onderwerp(0) || (naam ? { n: 1, soort: 'hij' } : null);
    if (!o || (o.n < 2 && !naam) || !z.vast(o.n - 1)) return null;
    const r = o.n, mens = naam || MENS.has(z.l(r - 1)) || BEROEP.has(z.l(r - 1));
    const t = /^(?:altijd|vaak|soms|nooit|meestal)$/.test(z.l(r)) || (mens && /^(?:gisteren|vandaag|morgen|nu)$/.test(z.l(r))) ? 1 : mens && TIJDGROEP.test(z.l(r)) && TIJDWOORD.has(z.l(r + 1)) ? 2 : 0, v = r + t;
    if (!t || v + 1 >= z.n || !tel(r, v).every((k) => z.vast(k)) || !z.past(v, o.soort) || z.vormVan(v, 'vd') || z.zn(v)) return null;
    return { soort: 'plek', ...HELP.plek, plek: [0, v], nl: ['Na ', { b: z.stuk(0, r - 1) }, ' komt meteen het werkwoord: ', { b: `${z.stuk(0, r - 1)} ${z.w(v)} ${z.stuk(r, v - 1)}` }, '.'] };
  }
  // "Mijn zoon wil later worden piloot.", "Dan ga ik doen boodschappen."
  function wordenDoen(z) {
    for (let i = 1; i + 1 < z.n; i++) {
      if (!z.vast(i)) continue;
      const v = tel(Math.max(0, i - 4), i - 1).reverse().find((k) => MODAAL.has(z.l(k)) || /^(?:ga|gaat|gaan)$/.test(z.l(k)));
      if (v === undefined || tel(v, i - 1).some((k) => !z.vast(k) || (k > v && !z.geenWw(k) && !BIJWOORD.has(z.l(k)) && z.l(k) !== 'later'))) continue;
      const b = PERSOON.test(z.l(v - 1)) && z.vast(v - 1) ? v - 1 : v, klaar = i + 1 === z.n - 1 || !z.vast(i + 1) || VOORZETSEL.has(z.l(i + 2)) || GRENS.has(z.l(i + 2));
      if (klaar && ((z.l(i) === 'worden' && (BEROEP.has(z.l(i + 1)) || /^(?:piloot|lid|rijk|beter|leraar|arts|moeder|vader)$/.test(z.l(i + 1)))) || (z.l(i) === 'doen' && /^(?:boodschappen|sport|huiswerk|yoga)$/.test(z.l(i + 1)))))
        return { soort: 'laatste', ...HELP.laatste, plek: [v, i + 1], nl: ['Het woord ', { b: z.l(i) }, ' staat aan het einde: ', { b: `${z.stuk(b, i - 1)} ${z.w(i + 1)} ${z.w(i)}` }, '.'] };
    }
    return null;
  }
  // "Waarom jullie zijn niet gekomen?"
  function vraagJullie(z) {
    if (!z.vraag || !/^(?:waar|wanneer|wat|hoe|waarom)$/.test(z.l(0)) || z.l(1) !== 'jullie' || !z.past(2, 'mv') || z.zn(2) && !/^(?:zijn|hebben|gaan|willen|kunnen)$/.test(z.l(2)) || tel(3, z.n - 1).some((k) => z.past(k, 'mv') && !z.vormVan(k, 'vd', 'mv'))) return null;
    if (z.n < 4 && !/^(?:zijn|wonen|doen|komen|gaan)$/.test(z.l(2))) return null;
    return { soort: 'v2', ...HELP.vraagv2, plek: [0, 2], nl: ['In een vraag komt eerst het werkwoord: ', { b: `${z.w(0)} ${z.w(2)} jullie` }, '.'] };
  }

  // ---------- ronde 3: uit nieuwe zinnen (1.57.0) ----------
  const PERSONEN = set('meisje jongen vriendje klasgenoot iemand iedereen mensen collega kennis huisgenoot neef nicht tante oom');
  const HUUR_IS = set('huur prijs weer kamer woning deur lift les trein bus winkel sleutel docent keuken verwarming douche auto fiets sfeer buurt straat cursus baan wijk lamp');
  function ronde3(z) {
    const I = z.I, uit = [];
    const zeg = (soort, goed, i, j, zet, help) => uit.push({ ...schrijf(soort, goed, z.stuk(i, j), HELP[help || soort]), plek: [i, j], zet });
    const slot = (i) => i >= z.n - 1 || !z.vast(i);
    const heeft = (r) => z.t.some((x) => r.test(x.l));
    const np = (k) => { let e = k; if (e >= z.n) return -1; if (BEPALER.has(z.l(e)) && z.vast(e)) e++; while (e < z.n - 1 && z.vast(e) && (BIJV.has(z.l(e)) || MET_E.has(z.l(e)) || VOLK.has(z.l(e)) || /^(?:groter|grotere|kleinere|goedkopere|betere|eigen|andere)$/.test(z.l(e)))) e++; return z.zn(e) && !(z.vast(e) && z.zn(e + 1)) ? e : -1; };
    const wie = (e) => MENS.has(z.l(e)) || PERSONEN.has(z.l(e)) || BEROEP.has(z.l(e)) || DIER.has(z.l(e));
    const lw = (k) => I.lidwoord.get(z.l(k));
    const er = heeft(/^(?:er|daar|waar|hier)$/);
    const telt = (k) => { const w = z.l(k); return !!lw(k) && !z.t[k].naam && !MASSA.has(w) && !I.meer.has(w) && !BEROEP.has(w) && !LOS_GOED.has(w); };
    for (let i = 0; i < z.n; i++) {
      const a = z.l(i), b = z.l(i + 1), c = z.l(i + 2), vz = z.l(i - 1), vast = i > 0 && z.vast(i - 1);
      if (z.vast(i) && !er) {
        const e = np(i + 1), n = z.l(e);
        // "Wij kijken samen op de foto's."
        if (/^(?:op|aan)$/.test(a) && e > 0 && /^(?:foto's|filmpjes|filmpje|film|serie|wedstrijd|programma)$/.test(n) && tel(Math.max(0, i - 4), i - 1).some((k) => /^(?:kijk|kijkt|kijken|keek|keken)$/.test(z.l(k))) && !heeft(/^naar$/)) zeg('voorzetsel', `naar ${z.stuk(i + 1, e)}`, i, e, [[i, 'naar']], 'vastvz');
        if (a === 'verliefd' && /^(?:met|in|aan|van)$/.test(b) && PERSONEN.has(z.l(np(i + 2)))) zeg('voorzetsel', 'verliefd op', i, i + 1, [[i + 1, 'op']], 'vastvz');
        if (a === 'blij' && /^(?:op|aan)$/.test(b) && np(i + 2) > 0 && !TIJDWOORD.has(z.l(np(i + 2)))) zeg('voorzetsel', 'blij met', i, i + 1, [[i + 1, 'met']], 'vastvz');
        // "Ik zoek voor een grotere woning.", "Ik bezoek bij mijn tante."
        if (/^(?:zoek|zoekt|zoeken)$/.test(a) && b === 'voor' && z.vast(i + 1) && !uit.length) { const q = np(i + 2); if (q > 0 && !wie(q) && q > i + 3 && !TIJDWOORD.has(z.l(q)) && !(q < z.n - 1 && z.vast(q) && BEPALER.has(z.l(q + 1)))) zeg('voorzetsel', `${z.w(i)} ${z.stuk(i + 2, q)}`, i, q, [[i + 1, '']], 'geenvz'); }
        if (/^(?:bezoek|bezoekt|bezoeken|bezocht)$/.test(a) && (PERSOON.test(vz) || PERSOON.test(b) || MENS.has(vz) || MODAAL.has(z.l(1)))) { const k = spring(z, i + 1, z.einde(i)); if (/^(?:bij|naar|aan)$/.test(z.l(k)) && z.vast(k)) { const q = np(k + 1); if (q > 0) zeg('voorzetsel', z.stuk(k + 1, q), k, q, [[k, '']], 'geenvz'); } }
        // een klacht van mijn wasmachine: over
        if (/^(?:klacht|klachten)$/.test(a)) { const k = /^(?:heb|hebben)$/.test(b) && z.vast(i + 1) ? i + 2 : i + 1, q = np(k + 1); if (/^(?:van|voor|aan|op)$/.test(z.l(k)) && q > 0 && !wie(q) && /^(?:mijn|onze|ons|de|het|een)$/.test(z.l(k + 1)) && heeft(/^(?:ik|wij|we)$/)) zeg('voorzetsel', `over ${z.stuk(k + 1, q)}`, k, q, [[k, 'over']], 'vastvz'); }
        if (a === 'dicht' && /^(?:van|aan|met)$/.test(b) && np(i + 2) > 0 && !heeft(/^(?:deur|raam|ramen|doe|doet|doen|gordijnen)$/)) zeg('voorzetsel', 'dicht bij', i, i + 1, [[i + 1, 'bij']], 'dichtbij');
        // "Dat hangt met het weer af."
        if (/^(?:met|aan|op|voor)$/.test(a) && e > 0 && z.l(e + 1) === 'af' && z.vast(e) && tel(0, i - 1).some((k) => /^(?:hangt|hing|hangen)$/.test(z.l(k)))) zeg('voorzetsel', `van ${z.stuk(i + 1, e)}`, i, e, [[i, 'van']], 'vastvz');
        if (a === 'in' && /^(?:de|het)$/.test(b) && c === 'muur' && heeft(/^(?:hang|hangt|hangen|hing)$/)) zeg('voorzetsel', 'aan de muur', i, i + 2, [[i, 'aan']], 'plaats');
        // "Marco woont van 2021 in Nederland."
        if (/^(?:van|in|op|voor)$/.test(a) && /^(?:19|20)\d\d$/.test(b) && /^(?:woon|woont|werk|werkt|leer|leert|ben)$/.test(vz) && !heeft(/^tot$/) && !(a === 'in' && vz === 'ben')) zeg('voorzetsel', `sinds ${b}`, i, i + 1, [[i, 'sinds']], 'aljaar');
        // "wonen op een klein dorp", "aan school", "aan Turkije"
        if (a === 'op' && e > i + 1 && /^(?:stad|huis|appartement|land|wijk|buurt)$/.test(n) && /^(?:woon|woont|wonen|woonde|woonden)$/.test(vz)) zeg('voorzetsel', `in ${z.stuk(i + 1, e)}`, i, e, [[i, 'in']], 'plaats');
        if (a === 'aan' && b === 'school' && (slot(i + 1) || !z.zn(i + 2)) && !heeft(/^(?:denk|denkt|denken|hekel|werk|werkt|werken|begin|begint|beginnen)$/)) zeg('voorzetsel', 'op school', i, i + 1, [[i, 'op']], 'plaats');
        if (/^(?:aan|tot)$/.test(a) && z.t[i + 1] && z.t[i + 1].naam && LAND.has(b) && heeft(/^(?:ga|gaat|gaan|vlieg|vliegt|vliegen|reis|reist|reizen|verhuis|verhuizen|verhuisd|gegaan|gevlogen)$/) && !heeft(/^(?:naar|van)$/)) zeg('voorzetsel', `naar ${z.w(i + 1)}`, i, i + 1, [[i, 'naar']], 'naar');
      }
      if (!vast && i > 0) continue;
      // een lidwoord ontbreekt: "Kunt u mij formulier sturen?"
      if (/^(?:mij|me)$/.test(vz) && /^(?:formulier|adres|telefoonnummer|nummer|recept|rekening|contract|programma|rooster)$/.test(a) && heeft(/^(?:stuur|sturen|geef|geven|gegeven|gestuurd|mailen|vertellen|zeggen)$/)) zeg('mist', `${lw(i)} ${a}`, i, i, [[i, `${lw(i)} ${a}`]]);
      // "Is er speeltuin in deze buurt?", "Er staat hoge boom."
      if (vz === 'er' && /^(?:is|staat|ligt|hangt|was)$/.test(z.l(i - 2)) && (telt(i) || (I.enkel.has(a) && !LOS_GOED.has(a))) && !/^(?:markt|ruimte|sprake|kans|vraag|feest|post|hoop|pas|taart|bezoek|storm|storing|wedstrijd|training|onweer|wind)$/.test(a) && (slot(i) || VOORZETSEL.has(b))) zeg('mist', `een ${a}`, i, i, [[i, `een ${a}`]]);
      if (i > 2 && (BIJV.has(vz) || MET_E.has(vz)) && vz !== 'veel' && /^(?:is|staat|ligt|hangt|was|woont|komt)$/.test(z.l(i - 2)) && z.l(i - 3) === 'er' && z.vast(i - 2) && (telt(i) || I.enkel.has(a)) && (slot(i) || VOORZETSEL.has(b))) { const g = lw(i) === 'het' ? MET_E.get(vz) || vz : BIJV.get(vz) || vz; zeg('mist', `een ${g} ${a}`, i - 1, i, [[i - 1, `een ${g}`]]); }
      // "maar huur is te hoog", "omdat auto kapot is"
      if (HUUR_IS.has(a) && /^(?:maar|want|en)$/.test(vz) && z.past(i + 1, 'hij') && z.vormVan(i + 1, 'hij', 'vt') && !z.zn(i + 1) && z.vast(i) && !z.isWw(i) | a === 'huur' && !(vz === 'en' && z.zn(i - 2)) && !PERSOON.test(c)) zeg('mist', `${lw(i)} ${a}`, i, i, [[i, `${lw(i)} ${a}`]]);
      if (/^(?:omdat|wanneer|nadat|voordat|terwijl|zodra)$/.test(vz) && z.vast(i) && (HUUR_IS.has(a) || I.enkel.has(a) || DINGEN.has(a)) && !LOS_GOED.has(a) | HUUR_IS.has(a) && !BEROEP.has(a) && !z.mv(i) && lw(i) && !z.zn(i + 1)) zeg('mist', `${lw(i)} ${a}`, i, i, [[i, `${lw(i)} ${a}`]]);
      // "doe deur dicht"
      if (/^(?:doe|doet|doen|maak|zet|sluit|open|draai)$/.test(vz) && !(vz === 'open' && BEPALER.has(z.l(i - 2))) /* een open raam */ && /^(?:deur|raam|ramen|lamp|licht|tv|verwarming|gordijnen)$/.test(a) && (/^(?:dicht|open|aan|uit|hoger|lager|zachter)$/.test(b) || (/^(?:sluit|open)$/.test(vz) && slot(i)))) { const w = z.mv(i) || /en$/.test(a) ? 'de' : lw(i) || 'de'; zeg('mist', `${w} ${a}`, i, i, [[i, `${w} ${a}`]]); }
      // "geven wij feestje", "op zoek naar baan", "over cursus"
      if (/^(?:feestje|etentje)$/.test(a) && !BEPALER.has(vz) && !/^(?:je|jullie|u)$/.test(vz) && !MET_E.has(vz) && !BIJV.has(vz) && (PERSOON.test(vz) || BIJWOORD.has(vz) || /^(?:geef|geeft|geven|gaf|heb|hebben|heeft|organiseer|organiseren)$/.test(vz))) zeg('mist', `een ${a}`, i, i, [[i, `een ${a}`]]);
      if (vz === 'naar' && /^(?:zoek|zoeken|solliciteren|gezocht|verlang)$/.test(z.l(i - 2)) && (I.enkel.has(a) || DINGEN.has(a) || /^(?:baan|woning|kamer|huis)$/.test(a)) && (slot(i) || VOORZETSEL.has(b) || GRENS.has(b))) zeg('mist', `naar een ${a}`, i - 1, i, [[i, `een ${a}`]]);
      if (vz === 'over' && /^(?:cursus|baan|woning|afspraak|vergadering|factuur|lamp|verwarming|formulier|buurman|docent|huurder|auto|contract)$/.test(a) && (slot(i) || VOORZETSEL.has(b) || GRENS.has(b))) zeg('mist', `over ${lw(i)} ${a}`, i - 1, i, [[i, `${lw(i)} ${a}`]]);
      if (/^(?:tot|aan|bij|na)$/.test(vz) && /^(?:einde|begin)$/.test(a) && b === 'van') zeg('mist', `${vz} het ${a}`, i - 1, i, [[i, `het ${a}`]]);
      // "Vergadering van morgen gaat niet door."
      if (i === 0 && z.eind && z.vast(0) && !z.isWw(0) && /^(?:vergadering|les|afspraak|cursus|training|workshop|bijeenkomst|trein|bus|film|wedstrijd|winkel)$/.test(a) && /^(?:van|op|om|in)$/.test(b) && z.vast(1) && (TIJD.has(c) || WEEKDAG.has(c) || GETAL.has(c) || /^\d/.test(c))) { const v = z.l(3) === 'uur' ? 4 : 3; if (z.past(v, 'hij') && !z.zn(v)) zeg('mist', `De ${a}`, 0, 0, [[0, `De ${a}`]]); }
    }
    return uit;
  }
  // "Ik ken een vrouw die kan heel goed koken.", "een baan waar ik moet veel praten"
  function dieKan(z) {
    for (let i = 1; i + 3 < z.n; i++) {
      const a = z.l(i);
      if (!/^(?:die|waar)$/.test(a) || !z.vast(i) || !z.vast(i - 1) || !(z.zn(i - 1) || /^(?:iemand|mensen|niemand)$/.test(z.l(i - 1)))) continue;
      const v = a === 'waar' ? i + 2 : i + 1;
      if (a === 'waar' && !/^(?:ik|je|jij|u|wij|we|hij)$/.test(z.l(i + 1))) continue;
      if (!MODAAL.has(z.l(v)) || !z.vast(v)) continue;
      const j = tel(v + 1, Math.min(z.n - 1, v + 7)).find((k) => !z.geenWw(k) || !z.vast(k));
      if (!j || j < v + 2 || !z.vormVan(j, 'mv') || z.zn(j) || !z.alleBekend(v + 1, j) || !(j === z.n - 1 || !z.vast(j) || VOORZETSEL.has(z.l(j + 1)) || GRENS.has(z.l(j + 1)))) continue;
      return { soort: 'bijzin', ...HELP.bijzin, plek: [i, j], nl: ['Na ', { b: `${z.w(i - 1)} ${a}` }, ' staan de werkwoorden aan het einde: ', { b: `${z.stuk(i, v - 1)} ${z.stuk(v + 1, j - 1)} ${z.w(v)} ${z.w(j)}` }, '.'] };
    }
    return null;
  }
  // "De buurman heeft geholpen mij.", "Wij hebben gegeten vis met aardappelen."
  function deelwoordVoor(z) {
    for (let i = 0; i + 2 < z.n; i++) {
      if (!NAAR_ZIJN[z.l(i)] || !z.vast(i)) continue;
      const v = spring(z, i + 1, z.einde(i));
      if (!z.vormVan(v, 'vd') || z.zn(v) || !z.vast(v) || v > i + 4) continue;
      const b = voorWw(z, i);
      if (/^(?:mij|me|jou|hem|haar|ons|jullie|hen)$/.test(z.l(v + 1)) && !(z.vast(v + 1) && (z.zn(v + 2) || MET_E.has(z.l(v + 2)) || BIJV.has(z.l(v + 2)))) && !/^(?:met|van|aan|door|voor|naar)$/.test(z.l(v)))
        return { soort: 'laatste', ...HELP.laatste, plek: [i, v + 1], nl: ['Het woord ', { b: z.l(v) }, ' staat verder naar achteren: ', { b: `${z.stuk(b, v - 1)} ${z.w(v + 1)} ${z.w(v)}` }, '.'] };
      if (/^(?:gegeten|gekocht|gedronken|gemaakt|gekookt|gelezen|gevonden|besteld|gezien|gehuurd|verkocht|gekregen)$/.test(z.l(v)) && z.zn(v + 1) && !z.t[v + 1].naam && !z.isWw(v + 1)) {
        let e = v + 1; if (z.vast(e) && /^(?:met|en)$/.test(z.l(e + 1)) && z.zn(e + 2)) e += 2;
        if (e === z.n - 1 || !z.vast(e)) return { soort: 'laatste', ...HELP.laatste, plek: [i, e], nl: ['Het woord ', { b: z.l(v) }, ' staat aan het einde: ', { b: `${z.stuk(b, v - 1)} ${z.stuk(v + 1, e)} ${z.w(v)}` }, '.'] };
      }
    }
    return null;
  }

  // ---------- ronde 4 (1.57.0) ----------
  // het voorzetsel ontbreekt vóór het laatste werkwoord: "Ik moet mijn kinderen zorgen.", "een uur de bus gewacht"
  const ACHTERAAN_VZ = { zorgen: 'voor', gezorgd: 'voor', wachten: 'op', gewacht: 'op', passen: 'op', gepast: 'op', luisteren: 'naar', geluisterd: 'naar' };
  const AFSPRAAK = set('afspraak vergadering feest feestje les cursus bijeenkomst verjaardag bruiloft training dokter tandarts huisarts');
  function ronde4(z) {
    const I = z.I, uit = [];
    const zeg = (soort, goed, i, j, zet, help) => uit.push({ ...schrijf(soort, goed, z.stuk(i, j), HELP[help || soort]), plek: [i, j], zet });
    const slot = (i) => i >= z.n - 1 || !z.vast(i);
    const heeft = (r) => z.t.some((x) => r.test(x.l));
    const wie = (e) => MENS.has(z.l(e)) || PERSONEN.has(z.l(e)) || DIER.has(z.l(e)) || BEROEP.has(z.l(e));
    const lw = (k) => I.lidwoord.get(z.l(k));
    const er = heeft(/^(?:er|daar|waar|hier|erop|daarop)$/);
    for (let i = 0; i < z.n; i++) {
      const a = z.l(i), b = z.l(i + 1), c = z.l(i + 2), vz = z.l(i - 1), vast = i > 0 && z.vast(i - 1);
      // een groep van twee of drie woorden die bij k eindigt: "mijn kinderen", "de bus"
      const begin = (k) => (BEPALER.has(z.l(k - 1)) && z.vast(k - 1) ? k - 1 : -1);
      if (Object.hasOwn(ACHTERAAN_VZ, a) && !er && i > 2 && vast && (slot(i) || GRENS.has(b)) && !heeft(new RegExp(`^${ACHTERAAN_VZ[a]}$`))) {
        const g = begin(i - 1), goed = ACHTERAAN_VZ[a], v = z.l(g - 1);
        const bij = /^(?:wachten|gewacht)$/.test(a) ? wie(i - 1) || /^(?:bus|trein|tram|metro|taxi|antwoord|uitslag|brief|pakket)$/.test(vz) : /^(?:luisteren|geluisterd)$/.test(a) ? /^(?:juf|meester|docent|leraar|muziek|radio|nieuws|dokter)$/.test(vz) : wie(i - 1);
        // het onderwerp staat bij het eerste werkwoord: "Kunnen mijn kinderen wachten?" en "omdat mijn kinderen wachten" zijn goed
        const m = tel(0, g - 1).reverse().find((k) => (/^ge/.test(a) ? NAAR_ZIJN[z.l(k)] : MODAAL.has(z.l(k)))), ond = (k) => PERSOON.test(z.l(k)) || z.zn(k) || (z.t[k] && z.t[k].naam);
        if (g > 1 && bij && m !== undefined && !VOORZETSEL.has(v) && !tel(m + 1, g - 1).some((k) => GRENS.has(z.l(k)) || !z.vast(k)) && (ond(m - 1) || PERSOON.test(z.l(m + 1)))) zeg('voorzetsel', `${goed} ${z.stuk(g, i - 1)}`, g, i - 1, null, 'vastvz');
      }
      // "Mijn zoon luistert niet altijd de juf."
      if (/^(?:luister|luistert|luisteren)$/.test(a) && z.vast(i) && !heeft(/^naar$/)) { const k = spring(z, i + 1, z.einde(i)); if (k > i + 1 && /^(?:de|het|mijn|haar|zijn)$/.test(z.l(k)) && z.zn(k + 1) && slot(k + 1) && z.vast(k)) zeg('voorzetsel', `naar ${z.stuk(k, k + 1)}`, k, k + 1, null, 'vastvz'); }
      if (z.vast(i)) {
        // "Morgen ontmoet ik met mijn collega.", "Kan ik aan u bellen?"
        if (/^(?:ontmoet|ontmoeten|ontmoette|ontmoetten)$/.test(a)) { const k = spring(z, i + 1, z.einde(i)); if (z.l(k) === 'met' && z.vast(k) && (HEN.has(z.l(k + 1)) || wie(k + 2) || wie(k + 3)) && !(z.t.some((x) => /^(?:heb|hebben|heeft)$/.test(x.l)))) { const e = HEN.has(z.l(k + 1)) && !z.zn(k + 2) && !wie(k + 3) ? k + 1 : wie(k + 2) ? k + 2 : k + 3; zeg('voorzetsel', k === i + 1 ? `${z.w(i)} ${z.stuk(k + 1, e)}` : z.stuk(k + 1, e), k === i + 1 ? i : k, e, [[k, '']], 'geenvz'); } }
        if (a === 'aan' && /^(?:u|je|jou|hem|haar|jullie)$/.test(b) && /^(?:bellen|gebeld|vandaag|morgen)$/.test(c) && heeft(/^(?:bellen|gebeld|bel|belt)$/)) zeg('voorzetsel', z.w(i + 1), i, i + 1, [[i, '']], 'geenvz');
        // "Volgende maand verhuizen wij in een groter huis."
        if (/^(?:verhuis|verhuist|verhuizen|verhuisde)$/.test(a)) { const k = spring(z, i + 1, z.einde(i)); const e = tel(k + 1, Math.min(z.n - 1, k + 3)).find((q) => /^(?:huis|woning|flat|appartement|stad|dorp|kamer|wijk|straat|buurt)$/.test(z.l(q))); if (/^(?:in|op|aan|tot)$/.test(z.l(k)) && e && BEPALER.has(z.l(k + 1)) && !heeft(/^naar$/)) zeg('voorzetsel', `naar ${z.stuk(k + 1, e)}`, k, e, [[k, 'naar']], 'naar'); }
        // "van maandag naar vrijdag"
        const tijd = (k) => WEEKDAG.has(z.l(k)) || MAAND.has(z.l(k)) || GETAL.has(z.l(k)) || /^\d/.test(z.l(k)), u = c === 'uur' ? 1 : 0;
        if (a === 'van' && tijd(i + 1) && /^(?:naar|aan|en|bij)$/.test(z.l(i + 2 + u)) && z.l(i + 2 + u) !== 'en' && tijd(i + 3 + u)) zeg('tijd', `${z.stuk(i, i + 1 + u)} tot ${z.w(i + 3 + u)}`, i, i + 3 + u, [[i + 2 + u, 'tot']], 'tot');
        if (/^(?:op|in|bij|aan)$/.test(a) && /^\d{1,2}[.:]\d\d$/.test(b) && !heeft(/^(?:staat|zet|klok|wekker)$/)) zeg('tijd', `om ${z.stuk(i + 1, i + 1 + (c === 'uur' ? 1 : 0))}`, i, i + 1 + (c === 'uur' ? 1 : 0), [[i, 'om']]);
        if (a === 'in' && /^(?:mijn|het)$/.test(b) && c === 'werk' && z.l(i + 3) === 'zijn' && slot(i + 3)) zeg('voorzetsel', `op ${b} werk`, i, i + 2, [[i, 'op']], 'plaats');
        // "inschrijven de taalcursus", "Ik woon mijn man", "niet de afspraak komen"
        if (/^(?:inschrijven|aanmelden|opgeven|ingeschreven|aangemeld)$/.test(a) && /^(?:de|een|deze|het)$/.test(b) && /(?:cursus|les|training|opleiding|school|examen|toets)$/.test(c)) zeg('voorzetsel', `${z.w(i)} voor`, i, i, null, 'vastvz');
        if (/^(?:woon|woont|wonen)$/.test(a) && BEZIT.has(b) && /^(?:man|vrouw|gezin|familie|kinderen|ouders|zoon|dochter|vriend|vriendin|moeder|broer|zus|partner)$/.test(c) && (PERSOON.test(vz) || PERSOON.test(z.l(i - 1))) && !heeft(/^(?:met|bij|naast)$/)) zeg('voorzetsel', `${z.w(i)} met ${z.stuk(i + 1, i + 2)}`, i, i + 2, null, 'vastvz');
        if (/^(?:de|het|mijn|jullie|onze|een)$/.test(a) && AFSPRAAK.has(b) && /^(?:komen|gaan)$/.test(c) && slot(i + 2) && !VOORZETSEL.has(vz) && heeft(/^(?:ik|wij|we|hij|kan|kunnen)$/) && !z.zn(i - 1) && !MODAAL.has(vz)) zeg('voorzetsel', `naar ${z.stuk(i, i + 1)}`, i, i + 1, null, 'naar');
      }
      // een lidwoord ontbreekt
      if (i === 0 && z.vast(0) && /^(?:buurman|buurvrouw|bewoner|winkel|huis|woning)$/.test(a) && b === 'van' && /^(?:nummer|boven|beneden|hiernaast)$/.test(c)) zeg('mist', `${lw(0) === 'het' ? 'Het' : 'De'} ${a}`, 0, 0, [[0, `${lw(0) === 'het' ? 'Het' : 'De'} ${a}`]]);
      if (i === 0 && z.vast(0) && HUUR_IS.has(a) && z.vast(1) && /^(?:is|was|gaat|werkt|doet)$/.test(b) && (BIJV.has(c) || TOESTAND.has(c) || /^(?:te|heel|erg|niet|nu|ook|vandaag|al)$/.test(c)) && lw(0)) zeg('mist', `${lw(0) === 'het' ? 'Het' : 'De'} ${a}`, 0, 0, [[0, `${lw(0) === 'het' ? 'Het' : 'De'} ${a}`]]);
      if (!vast && !(i > 0 && z.t[i - 1].komma)) continue;
      if (!vast && /^(?:zoon|dochter|jongen|meisje)$/.test(a) && b === 'en' && /^(?:een|zoon|dochter|jongen|meisje)$/.test(c) && z.vast(i)) zeg('mist', `een ${a}`, i, i, [[i, `een ${a}`]]);
      if (!vast) continue;
      const adj = BIJV.has(vz) || MET_E.has(vz);
      if (adj && i > 3 && /^(?:is|staat|ligt|hangt|woont|zit)$/.test(z.l(i - 2)) && VOORZETSEL.has(z.l(0)) && z.zn(i - 3) && z.vast(i - 2) && (I.enkel.has(a) || DINGEN.has(a) || TELT.has(a)) && !LOS_GOED.has(a) && (slot(i) || VOORZETSEL.has(b))) { const g = lw(i) === 'het' ? MET_E.get(vz) || vz : BIJV.get(vz) || vz; zeg('mist', `een ${g} ${a}`, i - 1, i, [[i - 1, `een ${g}`]]); }
      if (adj && /^(?:feest|feestje|cadeau|etentje)$/.test(a) && z.vast(i - 2) && (PERSOON.test(z.l(i - 2)) || /^(?:geef|geeft|geven|gaf|heb|hebben|organiseren)$/.test(z.l(i - 2))) && heeft(/^(?:geef|geeft|geven|gaf|organiseer|organiseren|heb|hebben)$/) && !/^(?:je|jullie|u)$/.test(z.l(i - 2))) { const g = MET_E.get(vz) || vz; zeg('mist', `een ${g} ${a}`, i - 1, i, [[i - 1, `een ${g}`]]); }
      if (/^(?:cursus|opleiding|training)$/.test(a) && (TALEN_SET.has(b) || /^(?:koken|computer)$/.test(b)) && /^(?:volgen|doen|gevolgd|gedaan)$/.test(c) && !BEPALER.has(vz) && !adj) zeg('mist', `een ${a}`, i, i, [[i, `een ${a}`]]);
      if (adj && /^(?:die|dat)$/.test(b) && z.vast(i) && (wie(i) || I.enkel.has(a)) && I.enkel.has(a) | wie(i) && !z.mv(i) && GEEFT_IETS.has(z.l(i - 2)) && (PERSOON.test(z.l(i - 3)) || z.zn(i - 3)) && lw(i)) { const g = lw(i) === 'het' ? MET_E.get(vz) || vz : BIJV.get(vz) || vz; zeg('mist', `een ${g} ${a}`, i - 1, i, [[i - 1, `een ${g}`]]); }
      if (vz === 'zit' && z.l(i - 2) === 'er' && /^(?:gat|vlek|scheur|fout|lek|muis)$/.test(a)) zeg('mist', `een ${a}`, i, i, [[i, `een ${a}`]]);
      if (BEROEP.has(a) | /^(?:monteur|loodgieter|elektricien|collega)$/.test(a) && /^(?:sturen|regelen|gestuurd)$/.test(b) && slot(i + 1) && !BEPALER.has(vz) && !adj) zeg('mist', `een ${a}`, i, i, [[i, `een ${a}`]]);
      if (/^(?:heb|heeft|hebben|had)$/.test(vz) && (PERSOON.test(z.l(i - 2)) || z.zn(i - 2)) && I.enkel.has(a) && !LOS_GOED.has(a) && b === 'en' && (GETAL.has(c) || c === 'een') && z.zn(i + 3)) zeg('mist', `een ${a}`, i, i, [[i, `een ${a}`]]);
      if (EET.has(a) && PERSOON.test(vz) && /^(?:eet|eten|koop|kopen|neem|nemen)$/.test(z.l(i - 2)) && !/^(?:je|jullie|u)$/.test(vz) && (slot(i) || VOORZETSEL.has(b))) zeg('mist', `een ${a}`, i, i, [[i, `een ${a}`]]);
      if (/^(?:brief|mail|e-mail|foto|pakket|bericht|uitnodiging|rekening)$/.test(a) && !BEPALER.has(vz) && !adj && (TIJDWOORD.has(vz) || TIJD.has(vz) || WEEKDAG.has(vz)) && heeft(/^(?:gekregen|gestuurd|ontvangen|geschreven|gelezen)$/)) zeg('mist', `een ${a}`, i, i, [[i, `een ${a}`]]);
    }
    return uit;
  }
  // "Vorige maand de verwarming was kapot.", "Over twee weken ik ga op vakantie."
  function tijdVooraan(z) {
    const l = (i) => z.l(i);
    let b = 0;
    if (TIJDGROEP.test(l(0)) && (TIJDWOORD.has(l(1)) || WEEKDAG.has(l(1)))) b = 2;
    else if (/^(?:over|na|in|sinds|binnen)$/.test(l(0)) && (GETAL.has(l(1)) || /^(?:\d+|een)$/.test(l(1))) && TIJDWOORD.has(l(2))) b = 3;
    else if (l(0) === 'op' && WEEKDAG.has(l(1))) b = 2;
    if (!b || !tel(0, b - 1).every((k) => z.vast(k)) || l(b) === 'geleden') return null;
    const o = z.onderwerp(b), v = o && b + o.n;
    if (!o || v >= z.n || (o.n > 1 && v === z.n - 1 && z.vormVan(v, 'mv')) || !z.vast(v - 1) || !z.past(v, o.soort) || z.vormVan(v, 'vd') || (o.n > 1 && z.zn(v)) || (l(b) === 'ik' && z.vormVan(v, 'mv')) || (l(b) === 'je' && z.zn(v)) || TIJDWOORD.has(l(v - 1)) || tel(v + 1, z.n - 1).some((k) => o.n > 1 && z.past(k, o.soort) && !z.geenWw(k) && !z.vormVan(k, 'mv', 'vd'))) return null;
    const voor = z.stuk(0, b - 1);
    return { soort: 'v2', ...HELP.v2, plek: [0, v], nl: ['Na ', { b: voor }, ' komt eerst het werkwoord: ', { b: `${voor} ${/^(?:je|jij)$/.test(l(b)) ? voorJij(l(v), z.I) : z.w(v)} ${z.stuk(b, v - 1)}` }, '.'] };
  }
  // "Ik hoop dat u kunt mij helpen.", "een huis dat heeft een grote tuin"
  function datKan(z) {
    for (let i = 1; i + 3 < z.n; i++) {
      if (!z.vast(i)) continue;
      if (/^(?:dat|omdat|als|zodat)$/.test(z.l(i))) {
        const o = z.onderwerp(i + 1, true), v = o && i + 1 + o.n, j = o && z.einde(v);
        if (o && v + 2 === j && MODAAL.has(z.l(v)) && z.past(v, o.soort) && /^(?:mij|me|hem|haar|jou|ons|jullie|u|je|hier|daar|goed|veel|hard|vaak|snel|beter|altijd|het)$/.test(z.l(v + 1)) && z.vormVan(j, 'mv') && !z.zn(j) && !(z.l(i) === 'dat' && z.t[i - 1].komma)) return { soort: 'bijzin', ...HELP.bijzin, plek: [i, j], nl: ['Na ', { b: z.l(i) }, ' staan de werkwoorden aan het einde: ', { b: `${z.stuk(i, v - 1)} ${z.w(v + 1)} ${z.w(v)} ${z.w(j)}` }, '.'] };
      }
      if (z.l(i) === 'dat' && z.vast(i - 1) && z.I.lidwoord.get(z.l(i - 1)) === 'het' && !z.mv(i - 1) && /^(?:een|het|mijn|ons)$/.test(z.l(BIJV.has(z.l(i - 2)) || MET_E.has(z.l(i - 2)) ? i - 3 : i - 2)) && /^(?:heeft|is|ligt|staat|heet)$/.test(z.l(i + 1)) && z.vast(i + 1)) {
        const v = i + 1, j = z.einde(v);
        if (j > v && j < v + 5 && (BEPALER.has(z.l(v + 1)) || (j === v + 1 && (BIJV.has(z.l(j)) || z.t[j].naam)) || (/^(?:ligt|staat)$/.test(z.l(v)) && VOORZETSEL.has(z.l(v + 1)))) && tel(v + 1, j).every((k) => z.geenWw(k)) && z.alleBekend(v + 1, j)) return { soort: 'bijzin', ...HELP.bijzin, plek: [i, j], nl: ['Na ', { b: `${z.w(i - 1)} dat` }, ' staat het werkwoord aan het einde: ', { b: `dat ${z.stuk(v + 1, j)} ${z.w(v)}` }, '.'] };
      }
    }
    return null;
  }
  // "Ik sta op elke dag om zeven uur."
  function opElkeDag(z) {
    for (let i = 1; i + 3 < z.n; i++) {
      const p = z.l(i + 1);
      if (!DEEL.has(p) || !PERSOON.test(z.l(i - 1)) || !z.vast(i - 1) || !z.vast(i) || !z.vast(i + 1) || !z.I.vorm.has(p + z.l(i))) continue;
      let e = i + 2;
      if (TIJDGROEP.test(z.l(e)) && TIJDWOORD.has(z.l(e + 1))) e += 2; else if (/^(?:altijd|morgen|vaak|meestal|vandaag)$/.test(z.l(e))) e++; else if (z.l(e) !== 'om') continue;
      if (z.l(e) === 'om' && (GETAL.has(z.l(e + 1)) || /^\d|^half$/.test(z.l(e + 1)))) { e += z.l(e + 1) === 'half' ? 3 : 2; if (z.l(e) === 'uur') e++; } else if (e === i + 2) continue;
      if (e !== z.n && !(z.l(e) && !z.vast(e - 1))) continue;
      if (z.l(i + 2) === 'om') continue; // "Ik sta op om zeven uur" hoor je ook
      return { soort: 'los', ...HELP.los, plek: [i - 1, e - 1], nl: ['Het woord ', { b: p }, ' staat aan het einde: ', { b: `${z.stuk(i - 1, i)} ${z.stuk(i + 2, e - 1)} ${p}` }, '.'] };
    }
    return null;
  }

  // "Ik keuken schoonmaken.", "Jij brood brengen.": het hele werkwoord achteraan, en geen ander werkwoord bij ik, jij of hij
  function heelAchteraan(z) {
    if (z.vraag) return null;
    for (const i of starts(z)) {
      const o = z.onderwerp(i), v = o && i + o.n;
      if (!o || o.n > 1 || !/^(?:ik|jij|hij)$/.test(o.soort) || /^(?:je|men|iedereen|iemand|niemand)$/.test(z.l(i)) || !z.vast(i) || z.isBijzin(i)) continue;
      const j = z.einde(v), x = z.vormVan(j, 'mv');
      if (j <= v || j - v > 6 || !x || z.zn(j) || z.vormVan(j, 'ik', 'hij', 'vd') || GRENS.has(z.l(j + 1)) || !z.alleBekend(v, j)) continue;
      if (tel(v, j - 1).some((k) => !z.geenWw(k) || GRENS.has(z.l(k)) || z.l(k) === 'te' || !z.vast(k))) continue;
      const kern = x.los ? x.kern : x.inf, vorm = o.soort === 'ik' ? z.I.ik.get(kern) : z.I.hij.get(kern);
      if (!vorm) continue;
      return { soort: 'vorm', ...HELP.vorm, plek: [i, j], nl: ['Het werkwoord moet bij ', { b: z.l(i) }, ' passen: ', { b: `${z.w(i)} ${vorm} ${z.stuk(v, j - 1)}${x.los ? ' ' + x.los : ''}` }, '.'] };
    }
    return null;
  }

  // "Ik schoonmaken.", "Ik opruimen de keuken.": een werkwoord met een los deel, nog heel, meteen na het onderwerp
  function losNaIk(z) {
    if (z.vraag) return null;
    for (const i of starts(z)) {
      const o = z.onderwerp(i);
      if (!o || o.vreemd || !/^(?:ik|hij|mv)$/.test(o.soort)) continue;
      const v = i + o.n, x = z.vormVan(v, 'mv'), j = z.einde(v);
      if (!x || !x.los || o.n > 1 /* "de keuken schoonmaken" op een lijstje is goed */ || !z.vast(v - 1) || z.zn(v) || z.isBijzin(v) || j - v > 5 || tel(v + 1, j).some((k) => !z.geenWw(k)) || !z.alleBekend(v, j)) continue;
      const vorm = o.soort === 'mv' ? x.kern : o.soort === 'ik' ? z.I.ik.get(x.kern) : z.I.hij.get(x.kern);
      if (!vorm) continue;
      return { soort: 'los', ...HELP.los, plek: [i, j], nl: ['Het woord ', { b: x.los }, ' staat aan het einde: ', { b: `${z.stuk(i, v - 1)} ${vorm} ${j > v ? z.stuk(v + 1, j) + ' ' : ''}${x.los}` }, '.'] };
    }
    return null;
  }

  // "Ik maak schoon de keuken.", "Ik neem mee mijn tas.", "Doe open de deur.": het losse deel staat voor het ding, het hoort aan het einde.
  // schoon, klaar, dicht ... zijn geen voorzetsel, dus daar kan het niets anders zijn. Bij in, uit, op en aan wel ("Hij vult in de keuken de
  // fles"): daar alleen vaste paren van werkwoord en ding.
  const DING_ERBIJ = set('maken doen zetten leggen gooien nemen brengen geven halen sturen betalen zeggen wassen ruimen bellen vragen krijgen schrijven drogen');
  const LOS_PAREN = {
    in: { vullen: set('naam adres formulier nummer telefoonnummer datum geboortedatum gegevens'), leveren: set('huiswerk formulier opdracht toets papieren sleutel'), pakken: set('koffer tas cadeau') },
    uit: { nodigen: MENS, doen: set('lamp licht tv televisie radio computer verwarming jas schoenen trui'), zetten: set('lamp licht tv televisie radio computer verwarming oven wasmachine'), leggen: set('oefening regel les probleem opdracht grammatica'), pakken: set('koffer tas cadeau') },
    aan: { doen: set('lamp licht tv televisie radio computer verwarming jas schoenen trui broek'), zetten: set('lamp licht tv televisie radio computer verwarming oven wasmachine') },
    op: { bellen: MENS, halen: set('kinderen kind zoon dochter pakket'), ruimen: set('kamer woonkamer slaapkamer keuken zolder kast kelder garage tafel spullen'), hangen: set('was jas jassen'), schrijven: set('naam adres nummer telefoonnummer') },
  };
  const VRIJ_DEEL = /^(?:schoon|klaar|dicht|open|weg|mee|terug|neer|af)$/;
  // het ding vanaf woord k (de keuken, mijn nieuwe tas, een taart; ook "de kassa" als mist() net de erbij zette): de plaats van het woord, of -1
  function ding(z, k) {
    if (/^(?:de|het|een) /.test(z.w(k)) && z.zn(k)) return k;
    if (!/^(?:de|het|een|mijn|jouw|uw|zijn|haar|ons|onze|hun|je|deze|dit)$/.test(z.l(k))) return -1;
    let e = k + 1;
    while (e < z.n - 1 && e < k + 3 && z.vast(e) && (BIJV.has(z.l(e)) || MET_E.has(z.l(e))) && !z.zn(e)) e++;
    return z.zn(e) && tel(k, e - 1).every((q) => z.vast(q)) && !TIJDWOORD.has(z.l(e)) && !WEEKDAG.has(z.l(e)) ? e : -1;
  }
  const paarOk = (p, inf, n) => (VRIJ_DEEL.test(p) ? DING_ERBIJ.has(inf) : !!(LOS_PAREN[p] && LOS_PAREN[p][inf] && LOS_PAREN[p][inf].has(n)));
  function losTeVroeg(z) {
    for (const i of starts(z)) {
      const o = z.onderwerp(i, true) || (naamVooraan(z, i) ? { n: 1, soort: 'hij' } : null);
      const zoDoen = !o && i === 0 && !z.vraag && !!z.vormVan(0, 'ik') && !z.zn(0); // "Doe open de deur."
      const v = o ? i + o.n : zoDoen ? 0 : -1, p = z.l(v + 1);
      if (v < 0 || !z.vast(v) || !z.vast(v + 1) || !hoortLos(z.I, p, z.l(v)) || z.isBijzin(i) || (o && (/^(?:je|er)$/.test(z.l(i)) || !z.past(v, o.soort)))) continue;
      const x = z.vormVan(v, 'ik', 'hij', 'mv'), e = ding(z, v + 2), j = z.einde(v);
      if (!x || e < 0 || !paarOk(p, x.inf, z.l(e)) || z.zn(e + 1) && z.vast(e) || tel(e + 1, j).some((k) => !z.geenWw(k)) || (e < j && !(VOORZETSEL.has(z.l(e + 1)) || TIJD.has(z.l(e + 1)) || BIJWOORD.has(z.l(e + 1)))) || j - v > 9) continue;
      return { soort: 'los', ...HELP.los, plek: [i, j], deel: v + 1, nl: ['Het woord ', { b: p }, ' staat aan het einde: ', { b: `${z.stuk(i, v)} ${z.stuk(v + 2, j)} ${p}` }, '.'] };
    }
    // "Morgen haal ik op het pakket."
    for (let v = 1; v + 3 < z.n; v++) {
      const p = z.l(v + 2), o = PERSOON.test(z.l(v + 1)) && z.l(v + 1) !== 'je' && z.onderwerp(v + 1), x = o && z.vormVan(v, 'ik', 'hij', 'mv');
      if (!x || !VOOR1.test(z.l(v - 1)) || !z.vast(v - 1) || !z.vast(v) || !z.vast(v + 1) || !z.vast(v + 2) || !hoortLos(z.I, p, z.l(v)) || z.isBijzin(v)) continue;
      const e = ding(z, v + 3), j = z.einde(v);
      if (e < 0 || e !== j || !paarOk(p, x.inf, z.l(e))) continue;
      return { soort: 'los', ...HELP.los, plek: [v - 1, j], deel: v + 2, nl: ['Het woord ', { b: p }, ' staat aan het einde: ', { b: `${z.stuk(v - 1, v + 1)} ${z.stuk(v + 3, j)} ${p}` }, '.'] };
    }
    return null;
  }
  // "Ik wil maken schoon de gang.", "Ik moet vroeg staan op.", "Kan jij doen de deur open?": na kan, wil, moet is het één woord, aan het einde
  function losBijHeel(z) {
    for (let i = 0; i + 2 < z.n; i++) {
      if (!MODAAL.has(z.l(i)) || !z.vast(i) || z.isBijzin(i)) continue;
      const j = z.einde(i);
      for (let v = i + 1; v < j; v++) {
        const x = z.vormVan(v, 'mv');
        if (!x || x.los || z.zn(v) && z.geenWw(v) || !z.vast(v) || tel(i + 1, v - 1).some((k) => !z.geenWw(k))) continue;
        const p = z.l(v + 1), q = z.l(j), b = voorWw(z, i);
        const niet = z.l(v - 1) === 'niet' && v - 1 > b ? 1 : 0, voor = `${z.stuk(b, v - 1 - niet)} `, na = niet ? 'niet ' : ''; // "Je mag niet doen aan de lamp.": de lamp niet aandoen
        const zeg = (los, zin) => ({ soort: 'laatste', ...HELP.laatste, plek: [i, j], nl: ['Het is één woord, aan het einde: ', { b: `${zin}${los}${z.l(v)}` }, z.vraag && j === z.n - 1 ? '?' : '.'] });
        // "vroeg staan op": het losse deel als laatste woord, meteen na het werkwoord
        if (v + 1 === j && (j === z.n - 1 || !z.vast(j) || /^(?:en|maar|want|omdat|dus|of)$/.test(z.l(j + 1))) /* niet "gaan in dat jaar" */ && hoortLos(z.I, p, z.l(v)) && (VRIJ_DEEL.test(p) || !z.t.some((y) => /^(?:er|daar|waar|hier)$/.test(y.l)))) return zeg(p, `${z.stuk(b, v - 1)} `);
        // "maken schoon de gang", "vullen in het formulier"
        if (hoortLos(z.I, p, z.l(v)) && z.vast(v + 1)) { const e = ding(z, v + 2); if (e > 0 && paarOk(p, x.inf, z.l(e)) && (e === j || VOORZETSEL.has(z.l(e + 1))) && !tel(e + 1, j).some((k) => !z.geenWw(k))) return zeg(p, `${voor}${z.stuk(v + 2, j)} ${na}`); }
        // "doen de deur open", "halen op van school" (het ding ervoor): alleen met het losse deel als laatste woord
        else if (hoortLos(z.I, q, z.l(v))) { const e = ding(z, v + 1); if (e === j - 1) return zeg(q, `${voor}${z.stuk(v + 1, e)} ${na}`); }
        break;
      }
    }
    return null;
  }

  // ---------- alle tips ----------
  const spelling = (z) => z.t.map((x, i) => (x.fout ? { ...schrijf('spelling', x.w, x.fout, HELP.spelling), plek: [i, i] } : null)).filter(Boolean);
  // regels over de bouw van de zin: hoogstens één per zin (een fout geeft anders twee tips)
  const BOUW = [mijn, zijOuders, ikSpelling, datMist, dubbelOnderwerp, tweeWerkwoorden, vraagVooraan, vooraan, kommaVooraan, anderBegin, plek, bijzin, dieZin, dieKort, wantGewoon, naEn, tijdErtussen, wordenDoen, vraagJullie, dieKan, deelwoordVoor, tijdVooraan, datKan, opElkeDag, losTeVroeg, losNaIk, heelAchteraan, vraagInZin, geenWerkwoord, losBijHeel, tweedeWerkwoord, heelWerkwoord, vorm, vormAchteraan, jeAchteraan, vormNaEn, losDeel, jullie, wordt, wie, hulpwerkwoord, deelwoord, erIs, verledenTijd, ikMist, hijZij, achterin];
  const WOORD = [spelling, aanElkaar, lidwoord, lidwoordVer, bijvoeglijk, voorzetsels, voorzetsels2, mist, mistMeer, mistDeel2, ronde3, ronde4, getal, dubbelNee, geenOfNiet, klein, kleineWoorden, vasteWoorden, verder, nogMeer, beginners];

  // Staat het stuk vooraan in de zin, dan heeft de goede vorm ook een hoofdletter, en anders niet. Een vraag houdt zijn vraagteken.
  function netjes(t, z) {
    const goed = t.nl[1], fout = t.nl[3];
    if (t.nl[0] === 'Schrijf ' && goed && fout && t.nl[2] === ', niet ' && !/^(?:hoofdletter|spelling)$/.test(t.soort)) {
      const groot = t.plek[0] === 0 && /^['’]?[A-ZÀ-Ý]/.test(z.w(0)), w = goed.b.split(' ')[0];
      if (groot && fout.b[0].toLowerCase() === z.w(0)[0].toLowerCase()) { goed.b = goed.b[0].toUpperCase() + goed.b.slice(1); fout.b = fout.b[0].toUpperCase() + fout.b.slice(1); }
      else if (!groot && !/^[A-ZÀ-Ý]/.test(fout.b) && (I0.has(w.toLowerCase()))) goed.b = goed.b[0].toLowerCase() + goed.b.slice(1);
    }
    if (z.vraag && (t.soort === 'laatste' || t.nl[0].startsWith('In een vraag')) && t.nl[t.nl.length - 1] === '.') t.nl[t.nl.length - 1] = '?';
  }
  const I0 = set('de het een er zij hij mijn uw zijn');

  // de tips bij de zinnen van de leerling, hoogstens max, in de volgorde van de tekst: [{ soort, nl, en, tekst }]. tips.meer: er zijn er nog meer
  function van(zinnen, max = 3) {
    const I = info();
    if (!I.ww.size) return [];
    const tips = [], gezien = new Set();
    for (const heel of zinnen) {
      // "Beste Lisa, morgen ik kan niet komen." en "Maar onze zoon ...": de regels kijken naar de zin erna
      const zin = heel.replace(/^(?:beste|lieve|hallo|hoi|hey|dag|geachte|goede(?:morgen|middag|navond|ndag))\b[^,.!?]{0,40}[,!]\s+(?=\S)/i, '').replace(/^(?:maar|en|want|dus)\s+(?=\S+\s)/i, '');
      const z = new Zin(zin, I);
      if (!z.n) continue;
      const nu = WOORD.flatMap((r) => r(z) || []);
      for (const t of nu) for (const [k, goed] of t.zet || []) { const x = z.t[k]; x.ruw = x.ruw.replace(x.w, goed); x.w = goed; }
      for (const r of BOUW) {
        const t = r(z);
        if (!t) continue;
        // de zin in de tip is zelf ook goed: "Jij sleutel geven" wordt "Jij geeft de sleutel", met een tip over "de" erbij
        for (const x of t.nl) {
          if (!x.b || x.b.split(' ').length < 3) continue;
          const z2 = new Zin(x.b + '.', I);
          for (const m of mist(z2)) {
            const k = z.t.findIndex((y) => y.l === z2.l(m.plek[1]));
            if (k < 0 || !m.zet) continue;
            for (const [q, goed] of m.zet) { const y = z2.t[q]; y.ruw = y.ruw.replace(y.w, goed); y.w = goed; }
            if (!nu.some((y) => y.soort === 'mist' && y.plek[0] <= k && y.plek[1] >= k)) nu.push({ ...m, plek: [k, k] });
          }
          x.b = z2.stuk(0, z2.n - 1);
        }
        nu.unshift(t);
        break;
      }
      // getallen: na "twee kind" is "twee kinderen" de enige tip (niet ook "een kind"), en "mijn dochter vier" is vier jaar, niet het werkwoord vieren
      const getalVoor = (k) => GETAL.has(z.l(k)) || /^\d+$/.test(z.l(k));
      // "Hij ruimt zolder op.": twee regels zien hetzelfde woord; de eerste telt (niet "de zolder" en ook "een zolder")
      const dubbel = (t, k) => t.soort === 'mist' && nu.slice(0, k).some((u) => u.soort === 'mist' && u.plek[1] === t.plek[1]);
      // "Wij ruimen op de woonkamer.": op hoort bij ruimen, dus geen tip over op of in
      const bijWw = (t) => t.soort === 'voorzetsel' && nu.some((u) => u.deel != null && t.plek[0] <= u.deel && t.plek[1] >= u.deel);
      const goedeTips = nu.filter((t, k) => !dubbel(t, k) && !bijWw(t) && !(t.soort === 'mist' && t.plek[0] > 0 && getalVoor(t.plek[0] - 1)) && !(t.soort === 'vorm' && z.l(t.plek[1]) === 'vier' && (t.plek[1] === z.n - 1 || !z.vast(t.plek[1])) && z.l(t.plek[1] - 1) !== 'ik'));
      goedeTips.map((t, k) => [t, k]).sort((a, b) => a[0].plek[0] - b[0].plek[0] || a[1] - b[1]).forEach(([t]) => {
        netjes(t, z);
        t.tekst = t.nl.map((x) => (typeof x === 'string' ? x : x.b)).join('');
        if (gezien.has(t.tekst)) return;
        if (tips.length >= max) { tips.meer = true; return; }
        gezien.add(t.tekst);
        tips.push(t);
      });
    }
    return tips;
  }

  // Is dit een zin met een werkwoord? 'ja', 'geen' ("Ik brood.": er is iemand, maar niet wat die doet) of 'vreemd' (de helft of meer van de
  // woorden bestaat niet: "bla bla bla"). Bij twijfel 'ja': een verkeerd rood punt is erger dan een gemiste fout. Zegt een gele tip al hoe
  // het moet ("Mijn zoon ziek": Mijn zoon is ziek), dan is de zin te begrijpen: ook 'ja'.
  function werkwoord(tekst) {
    const I = info(), zin = String(tekst).trim();
    if (!I.ww.size) return 'ja';
    const z = new Zin(zin, I);
    const alle = tel(0, z.n - 1).filter((k) => /[a-z]/.test(z.l(k)));
    if (!alle.length) return 'ja';
    const vreemd = alle.filter((k) => !(z.kent(k) || z.isWw(k) || z.t[k].fout || ECHT.has(z.l(k))));
    // staat er een persoonsvorm die we kennen ("We hadden pech onderweg."), dan is het een zin, ook met onbekende woorden
    if (vreemd.length * 2 >= alle.length && alle.length >= 2 && !alle.some((k) => z.vormVan(k, 'ik', 'hij', 'jij', 'vt', 'vtm'))) return 'vreemd';
    if (vreemd.length || alle.some((k) => z.isWw(k))) return 'ja';
    if (/\b(?:sorry|excuses|excuus|pardon|bedankt|dank|succes|plezier|probleem|dag)\b/.test(kaal(zin))) return 'ja'; // "Mijn excuses.", "Sorry daarvoor.": goed zonder werkwoord
    // "Sla de spijker in de muur.", "Zet het klaar.": een gebiedende wijs die de lijst alleen als ander woord kent
    if (/^(?:sla|was|bel|zet|pas|let|leg|vul|tel|stap|plan|trek|vraag|boek|meld|stuur|bak|pak|douche|open|draai|kook|werk)$/.test(z.l(0)) && z.n > 2) return 'ja';
    return van([zin]).length ? 'ja' : 'geen';
  }

  // de lijsten vast maken als de pagina niets te doen heeft: dan is de eerste Controleer ook op een oude telefoon snel
  const warm = () => spelkaart(info());

  return { van, info, warm, werkwoord };
})();
