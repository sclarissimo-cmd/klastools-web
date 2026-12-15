// Catalogus van de startpagina: rubrieken en tools. Pas hier de indeling aan.
// map = mapnaam in build/web/ (= widgetnaam in kleine letters); jaren = [van, tot] leerjaar (0 = kleuter, 1..6).
// Een rubriek zonder tools wordt niet getoond. Volgorde hier = volgorde op de pagina.
// Adres van het Google Formulier voor fouten en ideeën (de "Formulier verzenden"-link, eindigt op /viewform).
// Leeg = het blok "Fout gezien of een idee?" staat niet op de startpagina.
var MELDFORMULIER = 'https://docs.google.com/forms/d/e/1FAIpQLSdksu8gLY7h-StWhQcKWP91qtirpvZRBLiQJr8WjLkjqdi1Sw/viewform';

var RUBRIEKEN = [
  { id: 'klas', naam: 'Klasmanagement', uitleg: 'Tijd, beurten en rust in de klas.' },
  { id: 'samen', naam: 'Leerlingen doen mee', uitleg: 'Iedereen antwoordt, met een eigen toestel of door handen te tellen.' },
  { id: 'getallen', naam: 'Rekenen – getallen', uitleg: 'Getallen en breuken zichtbaar maken.' },
  { id: 'meten', naam: 'Rekenen – meten en tijd', uitleg: 'Klok, geld, gewicht en maten.' },
  { id: 'meetkunde', naam: 'Rekenen – meetkunde', uitleg: 'Vormen, ruimtefiguren en plaatsbegrip.' },
  { id: 'taal', naam: 'Taal', uitleg: 'Woorden, letters en zinnen.' },
  { id: 'wero', naam: 'Wereldoriëntatie', uitleg: 'Kaarten en de wereld rondom.' }
];

var TOOLS = [
  { map: 'timer', naam: 'Timer', rubriek: 'klas', jaren: [0, 6],
    tekst: 'Aftellen in uren, minuten en seconden, digitaal of als zandloper, met een bel. Ook een stopwatch.' },
  { map: 'geluidsmeter', naam: 'Geluidsmeter', rubriek: 'klas', jaren: [0, 6],
    tekst: 'Verkeerslicht dat toont hoe luid de klas is: groen, oranje of rood. Jij stelt de grens in. Met signaaltje en teller.' },
  { map: 'groepjesmaker', naam: 'Groepjesmaker', rubriek: 'klas', jaren: [0, 6],
    tekst: 'De klas in groepjes verdelen, met voornamen of klasnummers. Automatisch of zelf, en daarna nog leerlingen verschuiven.' },
  { map: 'stemmen', naam: 'Stemmen', rubriek: 'samen', jaren: [0, 6],
    tekst: 'Leerlingen stemmen met hun gsm of tablet via een QR-code, of je telt handen. Meerkeuze, ja/nee, duim, schaal en woordwolk.' },
  { map: 'getalbeelden', naam: 'Getalbeelden', rubriek: 'getallen', jaren: [0, 2],
    tekst: 'Eierdozen in tienstructuur met gekleurde bollen. Twee dozen voor de brug over 10.' },
  { map: 'honderdveld', naam: 'Honderdveld', rubriek: 'getallen', jaren: [1, 3],
    tekst: 'Honderdveld van 10 x 10 met gekleurde bollen. Kleur een vakje of meteen een hele rij.' },
  { map: 'splitsmachine', naam: 'Splitsmachine', rubriek: 'getallen', jaren: [1, 2],
    tekst: 'Getallen tot 10 of tot 20 splitsen met bolletjes of cijfers, stap voor stap of automatisch. Met splitshuis.' },
  { map: 'getalkaarten', naam: 'Getalkaarten', rubriek: 'getallen', jaren: [1, 4],
    tekst: 'Kaarten voor duizendtallen, honderdtallen, tientallen en eenheden op elkaar leggen tot één getal. Willekeurig of zelf gekozen getal.' },
  { map: 'vergelijken', naam: 'Vergelijken', rubriek: 'getallen', jaren: [0, 3],
    tekst: 'Kleiner, groter of gelijk: getallen, getalbeelden en voorwerpen, ook gemengd. Sleep het teken, of de vis die naar het grootste hapt.' },
  { map: 'getallenlijn', naam: 'Getallenlijn', rubriek: 'getallen', jaren: [0, 6],
    tekst: 'Getallenlijn tot 10, 20, 100, 1 000 of 10 000. Punten zetten en sprongen tekenen met +n of −n, de getallen verbergen.' },
  { map: 'tafelkaart', naam: 'Tafelkaart', rubriek: 'getallen', jaren: [2, 4],
    tekst: 'De tafels van vermenigvuldiging tot 10 x 10, in kleur. Rijen, kolommen of vakjes verbergen en tonen, een kader rond een tafel.' },
  { map: 'breuken', naam: 'Breuken', rubriek: 'getallen', jaren: [3, 6],
    tekst: 'Chocoladerepen en taarten in gelijke stukken, met de breuk en het percent erbij.' },
  { map: 'klok', naam: 'Klok', rubriek: 'meten', jaren: [1, 4],
    tekst: 'Wijzerklok en digitale klok samen, met de Vlaamse bewoording: “kwart over drie”.' },
  { map: 'geld', naam: 'Geld', rubriek: 'meten', jaren: [1, 6],
    tekst: 'Geldbordje met euromunten en -biljetten: leggen en tellen, een bedrag leggen met zo weinig mogelijk stukken, wisselgeld teruggeven.' },
  { map: 'weegschaal', naam: 'Weegschaal', rubriek: 'meten', jaren: [0, 6],
    tekst: 'Balans en keukenweegschaal. Gewichten van 1 g tot 100 kg en voorwerpen vergelijken en wegen, in g, kg of kg en g.' },
  { map: 'vormen', naam: 'Vormen', rubriek: 'meetkunde', jaren: [0, 6],
    tekst: 'Vlakke figuren en ruimtefiguren met hun naam. Kies welke er staan en oefen: een woord flitst, tik de juiste figuur aan.' },
  { map: 'plaatsbegrip', naam: 'Plaatsbegrip', rubriek: 'meetkunde', jaren: [0, 2],
    tekst: 'Een mannetje en een kubus: voor, achter, naast, onder en boven. Oefen met een flitswoord dat ook voorgelezen kan worden.' },
  { map: 'letterbord', naam: 'Letterbord', rubriek: 'taal', jaren: [1, 2],
    tekst: 'Klanken en letters samen leggen tot woorden, hakken en plakken. Het woord eronder in Vlaams handschrift, drukletters of getypt.' },
  { map: 'kaartbelgie', naam: 'Kaart van België', rubriek: 'wero', jaren: [3, 6],
    tekst: 'De provincies in kleur, de hoofdsteden en de belangrijkste rivieren. Tik om de namen te tonen, of toon ze allemaal.' },
  { map: 'kaarteuropa', naam: 'Kaart van Europa', rubriek: 'wero', jaren: [4, 6],
    tekst: 'De landen en hun hoofdsteden, en welke landen bij de Europese Unie horen. Tik om de namen te tonen, of toon alles in één klik.' }
];
