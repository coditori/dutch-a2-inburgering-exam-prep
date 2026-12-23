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
  const TELBAAR_DE = paren(`afspraak/afspraken sleutel/sleutels dokter/dokters huisarts/huisartsen tandarts/tandartsen docent/docenten juf/juffen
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
  const TELBAAR_HET = paren(`kind/kinderen huis/huizen boek/boeken formulier/formulieren probleem/problemen gesprek/gesprekken contract/contracten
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
    naar: set(`${PLEK} ${WIE} stad strand bos toilet cursus kapper bakker feest gesprek halte bank`), bij: set(`${PLEK} ${WIE} ingang kapper bakker halte bank`),
    in: set('krant trein bus auto metro tram klas les kast tas bos vakantie straat wijk winkel supermarkt keuken woonkamer slaapkamer badkamer kamer park tuin bibliotheek fabriek ziekenhuis restaurant stad zwembad magazijn buurt weekend ochtend avond middag nacht zomer winter lente herfst'),
    met: set(`auto bus trein fiets tram metro taxi dokter huisarts tandarts man vrouw hond ${WIE}`), op: set('markt station strand fiets werk stoel balkon verjaardag computer laptop telefoon kast basisschool sportschool feest dak vloer muur koelkast'), na: set('les cursus examen vakantie weekend feest pauze gesprek'), tijdens: set('les cursus examen vakantie weekend feest pauze gesprek'),
    van: set(`dokter huisarts tandarts gemeente winkel ${WIE}`), voor: set(`dokter huisarts gemeente ${WIE}`), aan: set(`telefoon dokter huisarts ${WIE}`), uit: set('winkel supermarkt keuken kast tas stad'), onder: set('mat tafel stoel kast bank deur'), achter: set('deur kast huis tafel'), naast: set('deur bank supermarkt winkel station ziekenhuis kast'),
  };
  // na in, op en naar: bijna elk telbaar woord heeft een lidwoord. Deze niet altijd: in huis, op school, naar bed
  const RUIM = { in: set('huis bed bad gesprek week school dag maand jaar uur antwoord persoon contact formulier man vrouw kind mens baan klant'),
    naar: set('huis bed school kantoor dag week maand uur werk mens man baan klant antwoord vraag foto kamer') };
  // het lidwoord van woorden die niet in de woordenlijst staan
  const EXTRA_DE = set('sportschool bioscoop kapper bakker kok metro taxi laptop broek jurk oom tante bloem boom plant vogel sporthal buurt wedstrijd slaapkamer brievenbus week lamp stad straat zomer winter lente herfst flat fiets sofa jongen');
  // nog meer gewone woorden met hun lidwoord, die niet in de woordenlijst van de site staan
  const NOG_DE = set(`kindertijd jeugd hoofdstad buurjongen buurtwinkel voetballer actrice acteur piloot loterij villa zee kust bewoner natuur vakantieganger rekening aarde stress methode planeet omzet toespraak manier wereld maatschappij liefde natuur vrijheid gezondheid mogelijkheid tand neus arm voet mond vinger knie lepel vork pan bril paraplu sjaal boter suiker koek saus peer sinaasappel tomaat ui wortel koe muis rivier brug kerk hoek vloer muur gang trap zolder lucht wolk maan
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
  const NOG_HET = set(`voedsel dialect landschap uitzicht platteland karakter talent deel centrum apparaat verslag doel verdrag artikel onderhoud resultaat gevolg verhaal balkon bos cafe dak dekbed ei fornuis gas geluid gevoel gezicht gras hek hotel ijs journaal konijn kussen laken lichaam lied mes ministerie oog oor plein plezier potlood schilderij schrift snoep speelgoed spel stuur tapijt theater
    toilet touw uniform varken verhaal verlof vuur vliegtuig vliegveld voorjaar najaar zand zout been hart dorp meisje jongetje huisje boekje briefje broodje koekje biertje kopje appartement bad begin bezoek gebied land leven licht slot vak geld
    toetsenbord stoplicht zebrapad onweer eiland kleinkind gewicht moment seizoen rooster bureau concert festival toernooi spelletje liedje filmpje berichtje stukje gerecht recept hoofdgerecht nagerecht toetje drankje flesje pakje doosje zakje
    fietspad voetpad wandelpad schoolplein lokaal klaslokaal instituut buurthuis stadhuis gemeentehuis postkantoor politiebureau winkelcentrum pretpark dierenpark museum monument gebouw kasteel strandhuis vakantiehuis huisje terrein veld bos
    gezin familielid beroep salaris loon werk contract diploma certificaat rapport cijfer examen huiswerk woordenboek schoolboek leesboek tijdschrift abonnement formulier document paspoort rijbewijs identiteitsbewijs bewijs adres telefoonnummer
    nummer wachtwoord account netwerk internet scherm ongeluk gevaar lawaai probleem voorstel advies antwoord afval papier plastic glas hout metaal vlees fruit brood ontbijt avondeten middageten water bier sap kind paard schaap dier huisdier`);
  // alleen meervoud
  const ALLEEN_MV = set('delen kinderen ouders grootouders buren mensen boodschappen schoenen kleren kosten openingstijden gegevens spullen excuses werkzaamheden verkiezingen noedels');
  const KLEUR = set('rood blauw groen geel zwart wit bruin grijs roze');
  // bijvoeglijke naamwoorden: zonder e / met e
  const BIJV = paren(`groot/grote klein/kleine mooi/mooie nieuw/nieuwe oud/oude goed/goede leuk/leuke lekker/lekkere duur/dure goedkoop/goedkope warm/warme koud/koude
    druk/drukke rustig/rustige lang/lange kort/korte jong/jonge gezellig/gezellige lief/lieve aardig/aardige vriendelijk/vriendelijke moeilijk/moeilijke makkelijk/makkelijke
    belangrijk/belangrijke slecht/slechte schoon/schone vies/vieze snel/snelle zwaar/zware licht/lichte rood/rode wit/witte zwart/zwarte blauw/blauwe groen/groene geel/gele
    bruin/bruine zoet/zoete vers/verse gezond/gezonde ziek/zieke kapot/kapotte interessant/interessante hoog/hoge laag/lage breed/brede fijn/fijne vrij/vrije volgend/volgende
    vorig/vorige ander/andere klassiek/klassieke modern/moderne favoriet/favoriete bijzonder/bijzondere donker/donkere grijs/grijze simpel/simpele exotisch/exotische fantastisch/fantastische traditioneel/traditionele prachtig/prachtige speciaal/speciale normaal/normale bekend/bekende beroemd/beroemde rijk/rijke arm/arme sterk/sterke heerlijk/heerlijke spannend/spannende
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
    communiceren acteren investeren reserveren bereizen klimmen genieten vertonen kloppen informeren noteren betreuren verlangen genezen vergaderen spelen kletsen dweilen af-wassen boeken sparen lusten bezuinigen wensen schelden schrobben ontspannen verven tekenen`;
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
      const inf = r[1], los = ((W.los || {})[nr] || []).find((d) => inf.startsWith(d) && inf.length > d.length + 2) || '';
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
      const inf = r[1], los = ((W.los || {})[nr] || []).find((d) => inf.startsWith(d) && inf.length > d.length + 2) || '';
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
    stuk(i, j) { return this.t.slice(i, j + 1).map((x, k, a) => (k === a.length - 1 ? x.w : x.ruw)).join(' '); }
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
    isBijzin(i) { for (let k = 0; k < i; k++) if (BIJZIN.has(this.l(k)) || /^(?:toen|die|waar|wanneer)$/.test(this.l(k))) return true; return false; }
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
      if (o.n > 1 && !achteraan && !/^(?:niet|een|geen|altijd|vaak|soms|nooit|graag|meestal|ook)$/.test(eerste)) return null; // "De winkel op de hoek sluit" is goed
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
  const KAN_BIJZIN = /^(?:weet|weten|geleerd|leren|leer|uitleggen|uitgelegd|vertellen|verteld|zien|begrijp|begrijpen|vragen|zeggen)$/;
  const STERK = set('hoeven zijn hebben wonen vinden willen kunnen moeten mogen zullen gaan');
  const ACHTER = set('laat vroeg hard veel weinig thuis daar hier goed graag altijd vaak niet samen weer binnen buiten');
  function bijzin(z) {
    for (let i = 0; i + 3 < z.n + 1; i++) {
      const sub = z.l(i);
      // ook toen, wanneer en waar met het onderwerp erachter, en een vraagwoord na weten, leren ... ("hoe je maakt rijst")
      const vraagw = /^(?:hoe|waar|wat|waarom|wanneer)$/.test(sub) && tel(Math.max(0, i - 3), i - 1).some((k) => KAN_BIJZIN.test(z.l(k)));
      if (!(BIJZIN.has(sub) || sub === 'toen' || (sub === 'sinds' && PERSOON.test(z.l(i + 1))) || (sub === 'wanneer' && i > 0 && !z.vraag) || vraagw) || !z.vast(i)) continue;
      if (sub === 'als' && (/^(?:net|zo|zelfde|hetzelfde|zoals)$/.test(z.l(i - 1)) || tel(0, i - 1).some((k) => z.l(k) === 'zowel'))) continue;
      let o = z.onderwerp(i + 1, true);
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
      const eerste = z.l(v + 1), kort = v + 1 === j && ACHTER.has(eerste);
      if (sub === 'dat' && z.zn(i - 1) && VOORZETSEL.has(eerste)) continue; // "het beeld dat we hebben van het geluk"
      if (j < z.n - 1 && !z.t[j].komma && !/[.!?;:,]$/.test(z.t[j].ruw) && !z.grens(j + 1) && z.l(j + 1) !== 'om') continue; // een haakje of aanhalingsteken
      const ww = kort || (x.inf === 'zijn' && v + 1 === j && TOESTAND.has(eerste)) ? [] : tel(v + 1, j).filter((k) => !z.geenWw(k) && !(/^(?:zijn|hebben)$/.test(x.inf) && ((k === v + 1 && z.zn(k)) || (k === j && (TOESTAND.has(z.l(k)) || BIJV.has(z.l(k)))))));
      if (!ww.length && OOK_VD.has(z.l(j))) continue;
      if (!ww.length) {
        const los = DEEL.has(z.l(j)) && !VOORZETSEL.has(z.l(j - 1)) && z.I.vorm.has(z.l(j) + z.l(v)) ? z.l(j) : ''; // komt ... terug: terugkomt
        const sterk = kort || STERK.has(x.inf) || los || BEPALER.has(eerste) || /^(?:niet|geen|ook)$/.test(eerste) || (TOESTAND.has(eerste) && x.inf !== 'komen') || (x.inf === 'houden' && eerste === 'van') || (TIJD.has(eerste) && j > v + 1 && ACHTER.has(z.l(j)));
        if (!sterk || (TIJD.has(eerste) && !STERK.has(x.inf) && !los && !ACHTER.has(z.l(j)))) continue;
        if (x.inf === 'gaan' && !VOORZETSEL.has(eerste) && !/^(?:niet|morgen)$/.test(eerste)) continue;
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
    for (let i = 1; i + 2 < z.n; i++) if ((t[i - 1].komma || /^(?:maar|want)$/.test(z.l(i - 1))) && /^(?:daarom|dan|soms|morgen|vandaag|daarna|nu|meestal|misschien)$/.test(z.l(i)) && los(i) && los(i + 1) && !/^(?:als|toen|wanneer)$/.test(z.l(i + 1))) {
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
    for (const b of begin) {
      if (!los(b - 1) || !los(b) || b + 1 >= z.n || (z.l(b) === 'de' && z.l(b + 1) === 'dag') || (b > 1 && VOORZETSEL.has(z.l(b - 1)))) continue;
      const voor = z.stuk(0, b - 1);
      const tip = (goed) => ({ soort: 'v2', ...HELP.v2, nl: [...(/^(?:na|eerst)\b/i.test(voor) ? ['Eerst het werkwoord, dan de persoon: '] : ['Na ', { b: voor }, ' komt eerst het werkwoord: ']), { b: `${voor} ${goed}` }, '.'], plek: [0, b + 1] });
      const ond = z.l(b), ww = z.l(b + 1);
      if (ond === 'er' && /^(?:is|was|zijn|waren)$/.test(ww) && los(b + 1)) return tip(`${ww} er`);
      if (ond === 'het' && /^(?:is|was|wordt|regent|begint|duurt|kost|gaat)$/.test(ww) && los(b + 1)) return tip(`${ww} het`);
      if (PERSOON.test(ond)) {
        if (!persoonsvorm(ww, ond, I) || /,$/.test(t[b + 1].ruw)) continue;
        return tip(`${/^(?:je|jij)$/.test(ond) ? voorJij(ww, I) : tijd(b, ww)} ${ond}`);
      }
      // "Vandaag mijn zoon is ziek.": ook met mijn, onze, de of het
      const o = z.onderwerp(b);
      if (!o || o.n < 2 || !(/^(?:mijn|onze|ons)$/.test(ond) || (b === 1 && /^(?:de|het)$/.test(ond)))) continue;
      const v = b + o.n;
      if (v < z.n && z.past(v, o.soort) && !z.vormVan(v, 'vd') && !(o.soort === 'mv' && v === z.n - 1) && !I.lidwoord.has(z.l(v)) && !tel(v + 1, z.n - 1).some((k) => z.past(k, 'hij') && z.vormVan(k, 'hij') && !z.geenWw(k)))
        return tip(`${z.w(v)} ${z.stuk(b, v - 1)}`);
    }
    if (/^(?:als|omdat|toen|wanneer|voordat|nadat|zodra)$/.test(z.l(0)) && !t.some((x) => x.komma)) {
      const o1 = z.onderwerp(1);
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
      const o = z.onderwerp(i, true), r = o && i + o.n;
      if (!o || /^(?:je|er)$/.test(z.l(i)) || r >= z.n || o.vreemd) continue;
      const vormen = z.I.vorm.get(z.l(r)) || [], x = vormen.find((v) => v.los && (o.soort === 'ik' ? v.p === 'ik' : o.soort === 'mv' ? v.p === 'mv' : /^(?:hij|mv)$/.test(v.p)));
      if (!x || !vormen.every((v) => v.los) || z.zn(r) || !z.vast(r) && r < z.n - 1) continue;
      if (o.soort === 'hij' && x.p === 'mv') continue;
      const j = z.einde(r);
      if (tel(r + 1, j).some((k) => !z.geenWw(k)) || z.isBijzin(i)) continue;
      return { soort: 'los', ...HELP.los, plek: [i, j], nl: ['Zet ', { b: x.los }, ' aan het einde: ', { b: `${z.stuk(i, r - 1)} ${x.kern}${j > r ? ' ' + z.stuk(r + 1, j) : ''} ${x.los}` }, '.'] };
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
  const LIEVER_DE = set('sleutel dokter huisarts tandarts docent juf gemeente kat deur keuken badkamer douche verwarming container receptie lift kraan koelkast wasmachine vloer muur');
  const GEEFT_IETS = set(`heb hebt heeft hebben had hadden wil wilt willen zoek zoekt zoeken koop koopt kopen kocht maak maakt maken krijg krijgt krijgen kreeg zie ziet zien zag neem neemt nemen nam
    schrijf schrijft schreef stuur stuurt stuurde lees leest las pak pakt huur huurt vind mis bezoek bezoekt repareer verkoop verkoopt verkocht breng brengt bracht open opent sluit poets maakte leen leent draag draagt`);
  function mist(z) {
    const I = z.I, uit = [], metLw = (n) => (LIEVER_DE.has(n) ? `${I.lidwoord.get(n)} ${n}` : `een ${n}`);
    // "Verwarming in mijn woning is kapot.", "Kinderen van mijn broer spelen buiten."
    if (z.eind && z.vast(0) && !z.isWw(0)) {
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
      const a = z.l(i - 1), kern = I.enkel.has(n) || n === 'idee';
      if (kern && i > 1 && !/^(?:vorige?|volgende?|ander|vrije?|verschillende|sommige)$/.test(a) && !(a === 'andere' && !(PERSOON.test(z.l(i - 3)) || /^(?:graag|naar)$/.test(z.l(i - 2)))) && (BIJV.has(a) || MET_E.has(a)) && z.vast(i - 2) && (i === z.n - 1 || !z.vast(i) || VOORZETSEL.has(z.l(i + 1)) || /^(?:en|want|maar|omdat)$/.test(z.l(i + 1)) || (z.vormVan(i + 1, 'mv') && !z.zn(i + 1)))) {
        let v = i - 2;
        while (v > 0 && /^(?:heel|erg|nu|ook|nog|graag)$/.test(z.l(v))) v--;
        const zijn = /^(?:is|was)$/.test(z.l(v)) && (/^(?:het|dit|dat|er|hij|zij)$/.test(z.l(v - 1)) || z.zn(v - 1) || /^[A-Z]/.test(z.w(v - 1)));
        const vz = /^(?:in|met|bij|naar|van)$/.test(z.l(v)) && v === i - 2 && !/^(?:dag|week|man|vrouw|mens|kaart|maat|keer|bed|ei|persoon|fout)$/.test(n);
        if (zijn || vz || (GEEFT_IETS.has(z.l(v)) && v > 0 && (PERSOON.test(z.l(v - 1)) || z.zn(v - 1)) && !LOS_GOED.has(n))) {
          const g = lw === 'het' || n === 'idee' ? MET_E.get(a) || a : BIJV.get(a) || a;
          uit.push({ ...schrijf('mist', `een ${g} ${n}`, z.stuk(i - 1, i), HELP.mist), plek: [i - 1, i], zet: [[i - 1, `een ${g}`]] });
          continue;
        }
      }
      const na = z.l(i + 1), einde = i === z.n - 1 || !z.vast(i);
      // erachter: het einde, een werkwoord, een voorzetsel of een bijwoord. Niet een naam, een getal of nog een zelfstandig naamwoord (naar dokter Smit, bus 5, huis werk)
      if (!einde && (z.t[i + 1].naam || /^\d/.test(na) || (z.zn(i + 1) && !z.isWw(i + 1)) || !(z.isWw(i + 1) || VOORZETSEL.has(na) || BIJWOORD.has(na) || GRENS.has(na) || PERSOON.test(na)))) continue;
      const vz = z.l(i - 1);
      if (NA_VOORZETSEL[vz] && (NA_VOORZETSEL[vz].has(n) || (RUIM[vz] && I.enkel.has(n) && !RUIM[vz].has(n) && !BEROEP.has(n)))) {
        if (!einde && (na === 'tot' || (/^(?:en|of)$/.test(na) && !z.isWw(i + 2) && !PERSOON.test(z.l(i + 2))))) continue; // "van winkel tot winkel", "met trein en bus"
        if (z.l(i - 2) === n) continue; // "van deur tot deur"
        if (n === 'werk' && !z.isWw(i - 2) && !PERSOON.test(z.l(i - 2))) continue; // "kans op werk"
        const goed = vz === 'in' && n === 'kantoor' ? 'op kantoor' : MENS.has(n) && !/^(?:dokter|huisarts|tandarts|baas|docent|juf)$/.test(n) ? `${vz} mijn ${n}` : `${vz} ${lw} ${n}`;
        uit.push({ ...schrijf('mist', goed, `${vz} ${n}`, HELP.mist), plek: [i - 1, i], zet: goed.startsWith(vz) ? [[i, goed.slice(vz.length + 1)]] : [[i - 1, 'op']] });
        continue;
      }
      if (!I.enkel.has(n) || LOS_GOED.has(n) || (BEROEP.has(n) && /^(?:worden|werden|zijn)$/.test(na))) continue;
      let v = i - 1;
      while (v > 0 && z.vast(v - 1) && (/^(?:nu|vandaag|morgen|ook|graag|nog|al|om|uur|half|(?:maan|dins|woens|donder|vrij|zater|zon)dag|vanavond|vanmiddag|\d+)$/.test(z.l(v)) || GETAL.has(z.l(v)))) v--;
      const er = /^(?:is|staat|ligt|hangt)$/.test(z.l(v)) && /^(?:er|dit|hier|daar)$/.test(z.l(v - 1)) && !BEROEP.has(n);
      const jij = v === i - 1 && i > 1 && /^(?:jij|u|hij|wij|ik)$/.test(z.l(v)) && GEEFT_IETS.has(z.l(v - 1)) && z.vast(v - 1);
      if (er || jij) { if (!(!einde && /^(?:en|of)$/.test(na))) uit.push({ soort: 'mist', ...HELP.mist, plek: [i, i], zet: [[i, metLw(n)]], nl: ['Schrijf ', { b: metLw(n) }, ', niet ', { b: n }, '.'] }); continue; }
      if (!GEEFT_IETS.has(z.l(v)) || v === 0 || !z.vast(v)) continue;
      if (/^(?:open)$/.test(z.l(v)) && !/^(?:ik)$/.test(z.l(v - 1))) continue;
      if (!PERSOON.test(z.l(v - 1)) && !z.zn(v - 1) && !z.t[v - 1].naam) continue; // het onderwerp staat voor het werkwoord
      if (!einde && /^(?:en|of)$/.test(na)) continue;
      uit.push({ soort: 'mist', ...HELP.mist, plek: [i, i], zet: [[i, metLw(n)]], nl: ['Schrijf ', { b: metLw(n) }, ', niet ', { b: n }, '.'] });
    }
    return uit;
  }

  // "twee kind", "veel vriend", "3 dag"
  function getal(z) {
    const I = z.I;
    for (let i = 0; i + 1 < z.n; i++) {
      if (GETAL.has(z.l(i)) || /^\d+$/.test(z.l(i))) if (z.l(i + 1) === 'jaren' && z.l(i + 2) === 'oud') return { ...schrijf('getal', `${z.w(i)} jaar oud`, z.stuk(i, i + 2), HELP.jaar), plek: [i, i + 2] };
      const b = MET_E.has(z.l(i + 1)) && z.vast(i + 1) ? 1 : 0; // "veel aardige mens"
      const g = z.l(i), n = z.l(i + 1 + b), mv = I.enkel.get(n);
      if (!mv || MAAT.has(n) || !z.vast(i) || z.t[i + 1 + b].naam) continue;
      const cijfer = /^\d{1,3}$/.test(g) && +g > 1;
      if (!cijfer && !GETAL.has(g) && !/^(?:veel|alle|paar|weinig|hoeveel|sommige)$/.test(g)) continue;
      if (g === 'sommige' && z.l(i - 1) === 'een') continue;
      if (g === 'vier' && (i === 0 || /^(?:ik|je|jij)$/.test(z.l(i - 1)))) continue; // "Ik vier feest"
      if (cijfer && !(z.isWw(i - 1) || /^(?:met|en|van|voor|al|nog|de|mijn|over|na|zijn|onze)$/.test(z.l(i - 1)))) continue; // "klas 3 docent"
      if (g === 'paar') { if (z.l(i - 1) !== 'een') continue; return { ...schrijf('getal', `een paar ${b ? z.w(i + 1) + ' ' : ''}${mv}`, z.stuk(i - 1, i + 1 + b), HELP.getal), plek: [i - 1, i + 1 + b], zet: [[i + 1 + b, mv]] }; }
      if (/^(?:veel|weinig)$/.test(g) && LOS_GOED.has(n)) continue;
      if (!/^(?:week|dag|maand)$/.test(n) && z.vast(i + 1 + b) && i + 2 + b < z.n && z.zn(i + 2 + b) && !z.isWw(i + 2 + b)) continue;
      return { ...schrijf('getal', `${z.stuk(i, i + b)} ${mv}`, `${z.stuk(i, i + b)} ${n}`, HELP.getal), plek: [i, i + 1 + b], zet: [[i + 1 + b, mv]] };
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
      const modaal = MODAAL.has(z.l(i)), hulp = NAAR_ZIJN[z.l(i)];
      if (!(modaal || hulp) || !z.vast(i)) continue;
      const j = z.einde(i);
      // tussen de twee werkwoorden alleen het onderwerp en kleine woorden
      let v = i + 1;
      while (v < j && z.vast(v) && (PERSOON.test(z.l(v)) || /^(?:niet|graag|ook|nu|morgen|vandaag|gisteren|nog|al|alstublieft|even|alsjeblieft)$/.test(z.l(v)) || z.t[v].naam)) v++;
      const nodig = hulp && z.l(v) === 'nodig';
      if (!(nodig || z.vormVan(v, modaal ? 'mv' : 'vd')) || v >= j || !z.vast(v) || (z.zn(v) && !z.vormVan(v, 'mv')) || (modaal && z.l(v) === 'zijn') || (z.l(i) === 'wil' && z.l(v) === 'zeggen') || z.vormVan(v + 1, 'mv') || (/^(?:proberen|beginnen|vergeten|durven)$/.test(z.l(v)) && tel(v, z.n - 1).some((k) => z.l(k) === 'te'))) continue;
      // erachter: het lijdend voorwerp (jouw auto, een film), of na gaan de plaats (naar de markt, met mij naar ...)
      const eerste = z.l(v + 1);
      if (tel(v + 1, j).some((k) => (!z.geenWw(k) && !z.zn(k)) || (z.l(k) === 'te' && eerste !== 'iets')) || !z.alleBekend(v + 1, j)) continue;
      // het, iemand, mij: "hij moet proberen het", "kunt u zeggen mij"
      if ((/^(?:het|hem|iemand|alles|mij|jou)$/.test(eerste) || (eerste === 'iets' && z.l(v + 2) === 'te')) && !(eerste === 'het' && z.zn(v + 2)) && (v + 1 === j || !z.vast(v + 1) || !z.zn(v + 2)) && modaal && !BIJV.has(z.l(v + 2))) {
        const b = PERSOON.test(z.l(i - 1)) && z.vast(i - 1) ? i - 1 : i;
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
      const b = PERSOON.test(z.l(i - 1)) && z.vast(i - 1) ? i - 1 : i;
      return { soort: 'laatste', ...HELP.laatste, plek: [i, j], nl: ['Het woord ', { b: z.l(v) }, ' staat aan het einde: ',
        { b: ding && z.l(v - 1) === 'niet' ? `${z.stuk(b, v - 2)} ${z.stuk(v + 1, e)} niet ${z.w(v)}` : `${z.stuk(b, v - 1)} ${z.stuk(v + 1, e)} ${z.w(v)}` }, '.'] };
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
  const LAND = set(LANDEN);
  const HOOFD = set(`${LANDEN} ${TALEN}`);
  const VERGELIJK = set('groter kleiner ouder jonger duurder goedkoper mooier sneller langer korter warmer kouder drukker rustiger hoger lager leuker makkelijker moeilijker slechter');
  function kleineWoorden(z) {
    const I = z.I, uit = [];
    const zeg = (soort, goed, i, j) => uit.push({ ...schrijf(soort, goed, z.stuk(i, j), HELP[soort]), plek: [i, j] });
    for (let i = 0; i < z.n; i++) {
      const a = z.l(i), b = z.l(i + 1), c = z.l(i + 2);
      // italiaans, nederland
      if (HOOFD.has(a) && z.w(i) === a && !(a === 'leiden' && z.l(i - 1) !== 'in') && a !== 'polen') uit.push({ ...schrijf('hoofdletter', a[0].toUpperCase() + a.slice(1), a, HELP.hoofdletter), plek: [i, i] });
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
        if (/^(?:in|op|aan|bij)$/.test(z.l(k)) && !(z.l(k) === 'aan' && z.l(n) === 'werk') && /^(?:dokter|huisarts|tandarts|winkel|supermarkt|markt|bibliotheek|apotheek|gemeente|ziekenhuis|station|park|zwembad|museum|bioscoop|school|strand|stad|werk)$/.test(z.l(n)) && z.vast(k) && !tel(n + 1, z.einde(n)).some((x) => !z.geenWw(x) || DEEL.has(z.l(x)) && !VOORZETSEL.has(z.l(x)))) zeg('voorzetsel', `naar ${z.stuk(k + 1, n)}`, k, n);
      }
      if (/^(?:om|aan)$/.test(a) && b === 'de' && DAGDEEL.has(c)) zeg('tijd', `in de ${c}`, i, i + 2, 'dagdeel');
      if (a === 'op' && (b === 'weekend' || (/^(?:de|het)$/.test(b) && c === 'weekend'))) zeg('tijd', 'in het weekend', i, b === 'weekend' ? i + 1 : i + 2, 'dagdeel');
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
      if (/^(?:mij|u|hem)$/.test(a) && z.zn(i + 1) && !I.vorm.has(b) && ((naVz && vz !== 'om' && (a !== 'mij' || ((MENS.has(b) || I.enkel.has(b)) && (eindeZin(i + 1) || VOORZETSEL.has(c) || c === 'en'))) && !(i === 1 && z.isWw(i + 2))) || (begin && a === 'mij')) && !I.anders.has(b)) zeg('mijn', groot({ mij: 'mijn', u: 'uw', hem: 'zijn' }[a]) + ' ' + z.w(i + 1), i, i + 1, 'bezit');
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
      if (a === 'eigen' && I.enkel.has(b) && !(vz === 'in' && /^(?:land|huis|tuin|keuken|stad)$/.test(b)) && !BEPALER.has(vz) && (z.isWw(i - 1) || PERSOON.test(vz) || VOORZETSEL.has(vz)) && (eindeZin(i + 1) || !z.zn(i + 2))) zeg('mist', `een eigen ${b}`, i, i + 1, 'mist', [[i, 'een eigen']]);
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
      if (a === 'te' && z.vast(i + 1) && /^(?:beter|niet|meer|minder|sneller)$/.test(b) && tel(Math.max(0, i - 6), i - 1).some((k) => z.l(k) === 'om') && z.vormVan(i + 2, 'mv') && !z.zn(i + 2)) zeg('omte', `${z.w(i + 1)} te ${z.w(i + 2)}`, i, i + 2, 'teplek');
      // lang tijd, vrij tijd, middelbaar school
      if (/^(?:lang|vrij)$/.test(a) && b === 'tijd') zeg('bijv', `${a}e tijd`, i, i + 1, 'bijvde');
      if (a === 'middelbaar' && b === 'school') zeg('bijv', 'middelbare school', i, i + 1, 'bijvde');
      if (/^(?:anderen|sommigen|velen)$/.test(a) && z.mv(i + 1)) zeg('bijvmv', `${a.slice(0, -1)} ${z.w(i + 1)}`, i, i + 1, 'zonderN');
      // contact elkaar, in een leuke plek, studeren in de universiteit
      if (a === 'contact' && b === 'elkaar') zeg('voorzetsel', 'contact met elkaar', i, i + 1);
      if (a === 'in' && (c === 'plek' || (MET_E.has(c) && z.l(i + 3) === 'plek')) && /^(?:een|deze|die|de)$/.test(b)) zeg('voorzetsel', `${/^I/.test(z.w(i)) ? 'Op' : 'op'} ${z.stuk(i + 1, c === 'plek' ? i + 2 : i + 3)}`, i, c === 'plek' ? i + 2 : i + 3);
      if (a === 'in' && b === 'de' && c === 'universiteit' && z.t.some((x) => /^(?:studeer|studeert|studeren|gestudeerd|geschiedenis)$/.test(x.l))) zeg('voorzetsel', 'aan de universiteit', i, i + 2);
      if (a === 'dan' && b === 'mij' && /^(?:was|waren|is|zijn)$/.test(c)) zeg('danik', 'dan ik', i, i + 1, 'danik');
      // wil ... werden: worden
      if (a !== 'werden' && MODAAL.has(a) && z.l(z.einde(i)) === 'werden') { const j = z.einde(i); zeg('heel', 'worden', j, j, 'worden'); }
    }
    return uit;
  }

  // ---------- alle tips ----------
  const spelling = (z) => z.t.map((x, i) => (x.fout ? { ...schrijf('spelling', x.w, x.fout, HELP.spelling), plek: [i, i] } : null)).filter(Boolean);
  // regels over de bouw van de zin: hoogstens één per zin (een fout geeft anders twee tips)
  const BOUW = [mijn, zijOuders, ikSpelling, datMist, dubbelOnderwerp, tweeWerkwoorden, vraagVooraan, vooraan, plek, bijzin, dieZin, vraagInZin, geenWerkwoord, tweedeWerkwoord, heelWerkwoord, vorm, vormAchteraan, jeAchteraan, vormNaEn, losDeel, jullie, wordt, wie, hulpwerkwoord, deelwoord, erIs, verledenTijd, ikMist, hijZij];
  const WOORD = [spelling, aanElkaar, lidwoord, lidwoordVer, bijvoeglijk, mist, getal, dubbelNee, geenOfNiet, klein, kleineWoorden, vasteWoorden, verder, nogMeer, beginners];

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
      for (const r of BOUW) { const t = r(z); if (t) { nu.unshift(t); break; } }
      nu.map((t, k) => [t, k]).sort((a, b) => a[0].plek[0] - b[0].plek[0] || a[1] - b[1]).forEach(([t]) => {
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

  // de lijsten vast maken als de pagina niets te doen heeft: dan is de eerste Controleer ook op een oude telefoon snel
  const warm = () => spelkaart(info());

  return { van, info, warm };
})();
