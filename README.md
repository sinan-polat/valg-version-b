# valg.dk – prototype til bachelorprojekt

Kodet, klikbar prototype (ren HTML, CSS og JavaScript – ingen frameworks, ingen server) af en **opgavebaseret informationsarkitektur** for Valg.dk. Den er lavet til at blive testet med rigtige brugere og dokumenteret i bachelorprojektet.

> **Vigtigt:** Resultaterne pr. kommune er **officielle tal fra Danmarks Statistik** (bygget af `tools/officielle_tal.py`, se Runde 10). Afstemningsområder, opstillingskredse og kandidatnavne er **opdigtede**. Prototypen er **ikke** den officielle Valg.dk. Det fremgår af banner og footer på alle sider.

Hvad kan prototypen?
| Skærm | Adresse | Hvad virker |
|---|---|---|
| Forside | #/ | Én skærm uden scroll: søgning og kommunevalg til venstre; til højre et kort med faner (**Mandatfordeling** · **Kort** · **Hvem er valgt ind?**) og skift mellem Kommunal- og Folketingsvalg. **Din kommune:** vælg en kommune i søgningen, i listen eller ved at klikke på kortet, så skifter kortet til kommunens resultat uden sideskift. Valget huskes i browseren (localStorage) og kan fjernes med «Hele landet». Valgaftens-simulationen startes med knappen i kortet og vises som en bjælke; «Din kommune» viser, om kommunen er optalt endnu |
| Find resultat | #/find | Valg, søgning på kommune/region, hurtigvalg for Hele landet og regioner |
| Resultat | #/resultat/horsholm, #/resultat/region-hovedstaden, #/resultat/land | Mandater, sortering, ændring, kort og kommuneliste for regioner/landet, download |
| Sammenlign | #/sammenlign | 2 områder (kommuner, regioner, hele landet) i diagram eller tabel |
| Hent data | #/data | Guide i 4 trin: nøgletal/parti, hele landet/regioner/kommuner, valg, format. Forhåndsvisning og download |
| Afstemningsområde | #/resultat/horsholm/o1 | Stemmer pr. parti på afstemningsområde-niveau (eksempeldata, fiktive navne), ændring ift. forrige valg, download. Mandater vises kun på kommuneniveau. |
| Parti | #/parti/V | Søg på partinavn eller bogstav (forslag på forsiden). Landstal, ændring og alle kommuner sorteret efter andel/mandater, download. Kandidatsøgning er ikke med (ender i blindgyde). |
| Faste sider | #/om-valg, #/driftstatus, #/tilgaengelighed, #/privatliv, #/sitemap | Tekst gengivet fra officielle valg.dk (gælder ikke prototypen) |

Kortet er skematisk (ikke et officielt kort); kommunernes placering er omtrentlig, og cirklens areal viser antal valgberettigede, så København ikke ser lille ud. Alle tal er eksempeldata.

Testpanel: åbn adressen med ?test=1. Panelet er en diskret fane i højre kant (Alt+T åbner/lukker) og lukker selv ved Start. Opgaver T1–T4; T4 = hent tal for alle kommuner i Region Hovedstaden (Hent data > Udvalgte regioner, 29 kommuner).

Opdater siden: git add . / git commit -m "Opdatering" / git push.

## Version C – nyt design: valgaften, kredse og kandidater

Åbn `?v=c` (fx `https://sinan-polat.github.io/valg.dk/?v=c`). Standard er nu version D (se nedenfor); testpanelet `?test=1` åbner stadig version B. Vil du gøre C til standard, så ret den ene linje i `js/ver.js` (`: 'b'` → `: 'c'`).

| Nyt | Hvor | Hvad |
|---|---|---|
| Header | alle sider | Valgresultater, Kandidater og kredse, **Sammenlign** og **Hent data** ligger i headeren. Søg-knap (genvej: tasten /) og burgermenu med tre grupper: *Til dig som vælger*, *Til dig der vil nørde*, *Om valg.dk* |
| Forside | #/ | Én skærm uden scroll: søgning og kommunevalg til venstre, til højre et kort med faner (**Mandatfordeling** · **Kort** · **Hvem er valgt ind?**) og skift mellem Kommunal- og Folketingsvalg. Live-optælling (simuleret) vises som bjælke i kortet. På mobil stakkes indholdet, og kun kortets indhold scroller |
| Live | forsiden | Knappen *Se valgaftenen live (simulation)* tæller kommunerne op en ad gangen. Kort, mandatfordeling, valgte og status opdateres løbende. Pause, spring til slut, forfra |
| Kredse og kandidater | #/kredse | Træ der foldes ud: storkreds → opstillingskreds → kandidater (folketingsvalg) eller region → kommune → afstemningsområder og valgte (kommunalvalg). Filter på kandidatnavn |
| Hvem er valgt ind? | #/valgt | Mandatfordeling og alle valgte med filter på parti, område og navn, sortering og Excel-udtræk |
| Detaljesider | #/storkreds/…, #/kreds/…, #/kandidat/… | Tal, valgte og kandidater pr. kreds, og en side pr. kandidat |
| Kommunesiden | #/resultat/… | Nyt afsnit med valgte byrådsmedlemmer og alle kandidater pr. parti |
| Metode | #/metode | Enkelt svar på: hvad er mandatfordeling, og hvem er valgt ind? |

**Data:** `tools/generate_kandidater.py` laver `js/kandidater.js` ud fra `js/data.js`. Alle navne er fiktive. Siden runde 14 er opstillingskredsene de 92 rigtige (valgkredsfortegnelsen), og storkredsenes kreds- og tillægsmandater pr. parti er Danmarks Statistiks officielle fra 2026. Stemmerne i kommuner, der er delt mellem flere kredse, er et skøn. Kør `python3 tools/officielle_tal.py` og derefter `python3 tools/generate_kandidater.py`, hvis du vil bygge tallene igen.

Kommentar til rapporten: version C er en tredje variant og indgår ikke i A/B-testen, medmindre du selv beslutter det. Metodeteksten på #/metode er skrevet til prototypen og skal kontrolleres mod officielle kilder.

Læg den på GitHub Pages (ca. 5 minutter)

1. Log ind på github.com og klik **New repository**. Giv det et neutralt navn, fx `valg-prototype`. Vælg **Public**. (Gratis Pages kræver et offentligt repository.)
2. På repoets side: **uploading an existing file**. Træk **hele indholdet** af denne mappe ind (`index.html`, `css/`, `js/`, `tools/`, `README.md`, `.nojekyll`). Husk, at `index.html` skal ligge øverst i repoet. Klik **Commit changes**.
3. Gå til **Settings → Pages**. Under *Build and deployment* vælger du **Deploy from a branch**, branch **main** og mappe **/ (root)**. Klik **Save**.
4. Vent 1–2 minutter. Adressen står øverst på Pages-siden:  
   `https://DIT-BRUGERNAVN.github.io/valg-prototype/`
5. Test linket selv. Til deltagerne sender du blot det link. Til dig selv som facilitator åbner du:  
   `https://DIT-BRUGERNAVN.github.io/valg-prototype/?test=1`

Opdatering senere: upload de ændrede filer igen (samme filnavne), og vent et minut.

Siden har `noindex`, så søgemaskiner ikke bør vise den, men et offentligt link kan stadig deles. Kontrollér med Søren/KOMBIT, før du deler linket, da KOMBITs navn indgår i footeren. Læg ingen interviewcitater eller fortrolige oplysninger i repoet.

## Version D – "Sætningen" (nyt design, revideret koncept)

**Version D er nu standard**: forsiden (uden `?v=`) viser D med det seneste valg for hele landet. A/B-testen er uændret: testpanelet (`?test=1`) åbner version B, og panelets knapper skifter til `?test=1&v=a` eller `?test=1&v=b`. Ældre versioner kan altid åbnes med `?v=a`, `?v=b` eller `?v=c`. **Version D er ikke en del af A/B-testen**; den er det reviderede koncept, som rapportens afsnit 7.5 (forbedringsforslag), 9.5 og perspektivering peger på, og som kan bruges til en opfølgende test.

**Idé:** Forsiden er én sætning, man kan læse og ændre: *"Jeg vil [se / sammenligne / hente] [mandaterne / stemmerne / valgte kandidater] i [område] ved [valg]."* Svaret opdateres lige under sætningen, og adressen ændrer sig, så et resultat kan deles som link. Den løser rapportens problemer P1–P7: opgavebaseret indgang, sorteringsvalg (størst først/A–Å), status og afsender altid synlige, at hente data er adskilt fra at se tal, og avancerede sider er ét klik væk.

| Hvad | Hvor | Bemærkning |
|---|---|---|
| Sætningen | `#/` | Native udvalgsmenuer (virker med tastatur, skærmlæser og tryk). Genvej: `/` åbner søgning. |
| Opsummering | Under sætningen | En sætning med det vigtigste ("Socialdemokratiet er største parti …"). På mobil kortes den ned. |
| Se / Sammenlign / Hent | `#/?do=se`, `do=sammenlign`, `do=hente` | Parametre: `do` (se/sammenlign/hente), `hv` (mand/stem/valgte), `omr`, `omr2`, `valg` (kv2025/kv2021/fv; fv kun ved "se"), `fmt` (excel/csv), `side`, `sort`. |
| Søgning | Feltet øverst til højre (på mobil under overskriften) | Kommune eller region sætter sætningen; en kandidat åbner kandidatsiden. |
| Hent fra sammenligning | Knappen "Hent sammenligningen (Excel)" | Én række pr. parti for begge områder. |
| Hent en region | Hent data → "Region Hovedstaden (29 kommuner)" | Én række pr. parti i hver kommune i regionen (opgave T4). |
| Min kommune | Gemmes i browserens localStorage (`valg.minKommune`) | Kan vælges ved søgning; ryddes af brugeren. |
| Live-simulation | Knappen "Se valgaftens optælling (simulation)" | Samme motor som version C; tal er simuleret. |
| Storskærm | `#/storskaerm` | Til valgcafé/projektor: vælg kommune øverst. Fire billeder skifter automatisk: kommunens resultat, "Valgt i …" med alle byrådsmedlemmer og deres personlige stemmer, kortet og mandaterne i alle 98 byråd (pil-taster, mellemrum = pause, Esc lukker). |
| Øvrige sider | Resultat, kredse, kandidater, data … | Arver D's udseende og deler data og ruter med C. |

**Design (valg.dk-udtryk):** farver og skrifttype er aflæst fra det rigtige valg.dk's stylesheet, så prototypen genkendes: skifergrå #3F5061 (header, knapper), valg-gul #ECE5B7/#DCCE75 (valgfelter), side #F9F9F8, kanter #E4E4E4, grøn #00823E og rød #C33030 til status og demo-gul #FFF4AD til prototype-banneret. Skrifttype: Roboto (se `fonts/LICENSES.md`). Samme komponenter overalt: segmentvælgere, kort med bløde hjørner og partibogstaver i partiets farve.

**Kortet:** bygger på det skematiske kort i `js/geo.js` (uændret, A/B bruger det også) og får i `js/app-d.js` valg.dk-farver og animationer med Web Animations API: boblerne vokser frem i en bølge, kortet glider ind på regionen for den valgte kommune, en ring markerer valget, en infoboks viser største parti og valgdeltagelse ved hover, og under live-optællingen popper nyoptalte kommuner frem. Uoptalte kommuner er hvide som på valg.dk. Animationerne slås fra ved "reduceret bevægelse".

**Valgfelterne i sætningen:** knapper med chevron og tydelig kant (kontrast over 3:1, WCAG 2.2 1.4.11), der åbner et eget panel med søgning (ved mere end 10 valg), grupper og "Din kommune" øverst. De styres med tastatur (pil op/ned, Enter, Esc), og på mobil åbner panelet nedefra med 40 px høje felter. Ved skift får feltet en kort bekræftelse. "(eksempel)" står som et mærke ved siden af feltet.

**Hent data:** tre synlige trin (hvilke tal, hvilket valg, hvilket format), forklaring af filen, forhåndsvisning og én knap.

**Én funktion ét sted:** i version D sender de ældre sider `#/find`, `#/sammenlign` og `#/data` videre til forsidens tilstande, overskriften skifter med tilstanden ("Hvordan gik valget?", "Sammenlign to områder", "Hent valgtal som fil"), og menuen er ordnet efter formål i samme rækkefølge som hovedmenuen (rapportens F4).

**Tilgængelighed (egne scripttests, ikke en officiel WCAG-audit):** alle felter har navn, klikbare mål er mindst 32×32 px (scriptet tester det, ud over footerlinks), synlig fokus (også på søgefeltet), reduceret bevægelse respekteres, ingen vandret scroll fra 375 til 1440 px, forsiden kan ikke scrolles på skærme over 900 px (mobil har intern scroll i svaret).

UX-gennemgangen med bots, friktionstabel og Dommerens vurdering ligger i `docs/ux-gennemgang-version-d.md`.

### Runde 13 (4. december 2026): et mere levende kort

Kortet ligger nu i et mørkt panel og kan vises på tre måder (`vis`):

* **Efter mennesker** (standard): én prik pr. 1.000 gyldige stemmer, fordelt på partierne efter deres stemmer og farvet efter parti. Byerne bliver tætte, og landet bliver spredt, så kortet ikke bliver «helt rødt», blot fordi ét parti er størst i de fleste kommuner (produktejeren, møde 24.11, 12:25–16:28). Vælger man et andet datapunkt, får prikkerne kommunens farve for det datapunkt.
* **Efter areal**: hver kommune (eller opstillingskreds ved Folketingsvalg 2026) er en flade farvet efter datapunktet. Fladerne er ikke de rigtige grænser, men den del af det skematiske kort, der ligger nærmest kommunens midtpunkt (Voronoi-celler klippet til landmasserne). Store flader er ikke mange mennesker.
* **Bobler**: det hidtidige kort.

En boks med en streg ind til stedet giver en indsigt: Efter mennesker viser den valgte kommune (eller den med flest stemmer) med stemmer, prikker og største parti. Efter areal viser den kommune, der fylder mest på kortet i forhold til sine stemmer (fx «fylder 2,6 % af kortet, men har kun 0,5 % af stemmerne»). Boksen kan lukkes med ×. Hover og klik virker på fladerne i begge visninger, og under valgaftens simulation fyldes kortet op med prikker, efterhånden som kommunerne bliver talt op.

Teknik: `js/geo.js` eksporterer landmasserne (`GEO.LAND`); cellerne, arealerne og prikkernes placering regnes én gang i browseren (ca. 3.200 prikker ved Kommunalvalg 2025) og er de samme hver gang (fast frø pr. kommune). A–C bruger ikke de nye data.

### Runde 12 (3. december 2026): resten af fundene fra P03 (1.12) og produktejeren (24.11)

Runde 11 rettede Hent data, Excel-formatet og storskærmens rækkefølge. Runde 12 tager resten af de fund, der kan bygges i prototypen (bilag 14.2d og 14.2e):

| Fund | Rettelse |
|---|---|
| Excel-filen åbnede ikke ved demoen (Sinan 1:49–2:16) | Filerne er kontrolleret (åbner i LibreOffice og openpyxl, gyldig ZIP og XML for alle valgtyper og niveauer). Regnearket har nu **dokumentegenskaber** (docProps), så flere Excel-versioner åbner det uden advarsel. Efter hentning står **filnavnet**, og hvor filen ligger, med et link til at **hente den som CSV i stedet**. |
| «Vil se et andet valg end 26 – hvad gør man så?» (P03 3:56–4:11) | Over resultatet står **«Skift valg»**, som åbner valgfeltet i overskriften. |
| «Kan jeg sammenligne med en anden kommune her?» (P03 21:50–22:19) | Ved siden af «Sammenlign med 2021» står **«Sammenlign med en anden kommune»** (eller region). Den åbner Sammenlign med kommunen og valget udfyldt. |
| «Jeg skulle lige finde storskærmsknappen» (P03 31:18–31:19) | **«Vis på storskærm»** står under resultatet for en kommune (Kommunalvalg 2025) og åbner storskærmen for den kommune. Knappen i headeren er hvid med et skærmikon. |
| «Kan man se, hvem der stillede op, men ikke blev valgt?» (P03 13:23–13:26) | Fanen «De valgte» hedder nu **«Kandidater»** og har **Valgte · Alle opstillede**. Alle opstillede står med de valgte først og «Ikke valgt» i gråt. |
| Tallene er fra Danmarks Statistik (Sinan 3:32–3:55) | Statuslinjen under svaret siger **«Kilde: Danmarks Statistik»** i stedet for «Afsender: Valg.dk (prototype)». |
| «Hvorfor er det lige største parti, der er det vigtige? … valgdeltagelse, størst ændring?» (produktejeren 16:34–19:15) | **«Kortet viser»** under kortet: Største parti · Valgdeltagelse · Største fremgang (siden forrige valg af samme type) · Stemmesluger (kun valg med kandidater). Forklaringen og infoboksen følger valget. Største parti er stadig udgangspunktet, men nu står det, hvad farverne betyder, og man kan skifte. |
| Kortet som indgang fra hele landet til afstemningsstedet (produktejeren 12:25–16:28) | Over kortet står niveauet: **Danmark › region › kommune › Afstemningssteder**. Klik på et niveau går op; afstemningsstederne åbner siden for det enkelte sted. |
| «Hvis vi snakker folketingsvalg, så er det faktisk opstillingskredse … de flugter ikke med kommunerne» (produktejeren 17:02–18:30; P03 15:58–16:13) | Ved Folketingsvalg 2026 kan kortet vise **Kommuner eller Opstillingskredse**. En kreds i flere kommuner ligger midt imellem dem, og en kommune med flere kredse (fx København) deles i en ring. Klik åbner kredsen. Kredsene er prototypens forenklede inddeling (96), ikke de 92 rigtige. |
| «Kunne man gøre det til en visning med bobler for partierne, og inden i boblerne navnene?» – «rigtig forskelligt på Fanø og i København» (produktejeren 21:40–23:41) | Storskærmens «Valgt i …» viser **partibobler**: boblens areal følger partiets mandater, og navnene står inde i boblen med flest personlige stemmer øverst. Størrelsen regnes ud fra skærmen, så det samme billede virker fra Fanø (11 mandater, 4 partier) til København (55 mandater, 11 partier). |

Nye parametre: `kort` (parti/delt/frem/sluger), `lag` (kom/ok, kun `valg=fv`), `kand` (valgte/alle).

Automatisk gennemgang (Playwright, 1440, 1280×663 og 390 px): forsiden for kommune, region og land ved kommunal-, folketings- og folkeafstemning, alle fire datapunkter, begge lag, afstemningssted-, kreds-, sammenlign- og storskærmslinks, Hent data for otte kombinationer (filer åbnet), storskærmen for Fanø, Hørsholm og København, version A–C uændrede. Ingen scriptfejl og ingen vandret scroll. Det er ikke en brugertest.

### Runde 11 (2. december 2026): rettelser efter testen med den studerende (P03)

Testen 1. december med den studerende (P03, bilag 14.2e) og mødet med produktejeren 24. november (bilag 14.2d) gav disse rettelser i version D (rapportens version B):

| Fund | Rettelse |
|---|---|
| Ved folketingsvalg giver kommuner og regioner ikke mening i Hent data; man ser på landsdele, storkredse og opstillingskredse og på kreds- og tillægsmandater (P03 15:00–17:59, 33:23–33:30; produktejeren 17:02–18:30) | **Hent data følger valgtypen.** Ved folketingsvalg, Europa-Parlamentsvalg og folkeafstemninger er trin 2: Hele landet · 3 landsdele · 10 storkredse · Opstillingskredse (kun Folketingsvalg 2026) · 98 kommuner. Regionerne er væk ved disse valg. Folketingsvalg 2026 har kolonnerne *Heraf kredsmandater* og *Heraf tillægsmandater* for landet, landsdelene og storkredsene. Kommunerne har kolonnerne *Landsdel* og *Storkreds* og en forklaring på, at kommunen ikke er et valgniveau. Kommunal- og regionsrådsvalg er uændrede. |
| Analytikeren vil have rå tal med filtre i toppen; farver er ikke vigtige (P03 27:49–29:06). Excel-filen for hele landet så ikke ud som forventet (1:36–2:16) | **«Excel» i Hent data giver nu et rigtigt regneark (.xlsx)**: fanen *Data* har én række pr. parti og område, filter og fast overskrift, ingen partifarver og kun de kolonner, der har tal. Fanen *Om filen* har kilde og forklaring. CSV er uændret (komma, decimalpunktum). |
| «Hvorfor står der så mange mandater?» på storskærmen (P03 30:45–30:52); valgcaféen vil se, hvem der er valgt ind (produktejeren 19:48–21:30; P03 30:30–30:37) | **Storskærmen starter med kommunen**: kommunens resultat → «Valgt i …» → kort → «Mandater i alle 98 byråd» (før «Mandater i hele landet»). Er kommunen ikke optalt i simulationen, står der, at navnene kommer, når den er optalt, og hvor mange kommuner der er optalt. |
| T1: «fik» kan misforstås, fordi byrådets størrelse er fast (P03 21:16–21:28). T4: opgaven nævnte ikke valget (26:15–26:31). P03 undrede sig over SUS-knappen (26:15) | **Testpanelet:** T1 spørger til «mandater der er i alt i Hørsholm Kommunes byråd», T4 nævner Kommunalvalg 2025, og SUS-knappen er fjernet (SUS bruges ikke i rapporten). De forventede svar er uændrede. |

**Ikke ændret (med vilje):** Forsiden kan stadig ikke rulle på store skærme (P03 spurgte «Hvordan ruller jeg på den her?», 2:36). Sammenlign har stadig sin egen side; P03 fandt det i orden (23:42–24:14). Søgefeltet er uændret.

**Bemærk til rapporten:** Testen med deltageren fra VALG-brugergruppen (P02) 7. december bruger denne version, hvis den lægges op før. Så har P02 og P03 testet forskellige versioner, og det skal stå i 5.7 og 9.5. Ret også T1 og T4 i tabel 2 og testguiden (bilag 14.4a).

Automatisk gennemgang efter rettelserne (Playwright, 1440, 1280×663 og 390 px): alle fem valgtyper i Hent data, filerne åbnet og kontrolleret (stemmer summerer til landstallet, 175 = 135 + 40 mandater), T1–T5-vejene, storskærmen med og uden simulation, ingen scriptfejl og ingen vandret scroll. Det er ikke en brugertest.

### Runde 10 (17. november 2026): Sammenlign i trin efter pilottesten

* **Sammenligningen hentes som et rigtigt regneark (.xlsx):** Efter T2 var den hentede CSV svær at overskue (smalle kolonner, lang form). Nu giver «Hent sammenligningen (Excel)» en .xlsx (`js/xlsx.js`, uden eksterne biblioteker) med to faner. **Sammenligning:** titel og kilde, de to områder side om side (mandater, stemmer, andel), forskel eller ændring, «I alt», «Om valget» (stemmeberettigede, valgdeltagelse) og «Sådan læser du arket». Overskriften står fast, når man ruller, og partibogstaverne har partiets farve. **Data:** de samme tal i lang form med filter til pivottabeller. Hent data giver stadig CSV.
* **Sammenlign åbner på «To kommuner»:** Før åbnede den på «Udvikling over tid», når man kom fra forsiden (hele landet). Nu står din kommune (eller København) og en nabokommune ved det valg, man kom fra. «Over tid» bruges kun, når man vælger det, eller kommer fra «Sammenlign med 2021». Ved «Over tid» er året et felt ved siden af stedet («Hele landet mod 2022»), så venstre panel ikke scroller på 1280×663, og fokus bliver på feltet efter et valg.
* **Kun to ad gangen:** Sammenlign viser altid præcis to kommuner eller to regioner (ingen «+ Tilføj» til en tredje). Gamle links med `omr3` ignoreres.
* **Officielle tal:** Alle resultater pr. kommune er nu Danmarks Statistiks tal (Statistikbanken KVRES, FVKOM, EVKOM1, FAKOM og LIGEDB2 for byrådenes størrelse), gemt i `tools/kilder/`. `tools/officielle_tal.py` bygger `js/data.js`; kør `python3 tools/officielle_tal.py && python3 tools/generate_kandidater.py`. Landstallene (stemmer, procenter, valgdeltagelse) passer med de officielle for alle valg, og folketings- og EP-mandaterne er de officielle. **Forenklet:** Kommunalvalgenes mandater er regnet med d'Hondt uden valgforbund og kan afvige med ét mandat (Hørsholm og Ishøj er rettet til de officielle). Regionsrådsvalgene, Folketingsvalg 2005 og EP-valg 2004 er modelleret ud fra officielle landstal. Der er fortsat fem regioner. Afstemningsområder, opstillingskredse og kandidatnavne er opdigtede, men summerer til kommunens officielle tal.
* **Sammenlign er bygget om i trin (som Hent data):** 1 Hvilket valg? 2 Hvad vil du sammenligne? («To kommuner», «To regioner», «Udvikling over tid») 3 Hvilke to områder (med søgning) eller hvor og mod hvilket tidligere år. Svaret står til højre: valgmærke («Kommunalvalg 2025 mod 2021»), én sætning, et kort pr. område og én tabel med forskel/ændring. Kortet er fjernet fra Sammenlign. Ugyldige sammenligninger (to ens år, region mod kommune, hele landet mod en kommune) kan ikke vælges. På mobil er trinene foldet bag «Ret». Bygger på pilottesten med P01 – se `docs/sammenlign-runde10.md` (fund → ændring, testopgaver, forslag til rapporttekst) og `docs/runde10/Bilagsfigur13_sammenlign_foer_efter.png`. Nye parametre: `cm` (kom/reg/tid) og `omr3`; gamle links virker stadig.
* **Lave skærme (1280×680):** Knækker status-linjen under svaret, bruges knappernes korte tekster, så rækkerne får pladsen.
* **Hent data → Én kommune:** Kommunen vælges i et felt med søgning (skriv «høje» → Høje-Taastrup) i stedet for en liste med 98 kommuner. Din kommune står øverst. Regionen er stadig en almindelig liste (kun 5).
* **Konsol:** favicon (img/valg.svg) er tilføjet, så konsollen er fri for 404-fejl.

### Runde 7–8 (17. november 2026): mindre at klikke, mere overblik

* **Overskriften er spørgsmålet:** «Hvordan gik [Folketingsvalg 2026] i [hele landet]?» Ved sammenligning står den fast på to linjer: «Sammenlign [Hørsholm] ved [Regionsrådsvalg 2025] / med [hele landet] ved [Regionsrådsvalg 2025]». Er den for lang, bliver skriften mindre i stedet for at skifte form.
* **Visning vælges i headeren:** «se / sammenligne / hente» er ikke længere et felt i sætningen. Fanerne Resultater, Sammenlign og Hent data har ikoner, og den aktive fane er en lys knap (Storskærm er gjort mere afdæmpet). Skifter man fane på forsiden, beholdes område og valg. På mobil står fanerne som en fanerække øverst.
* **Mandater og stemmer side om side:** Hver parti-række viser mandater, stemmeandel og ændring – ingen «mandaterne/stemmerne»-vælger. «De valgte» er en fane til højre ved siden af Kort og Mandatfordeling.
* **Ét valgfelt:** Panel med typer til venstre og år (med dato) til højre – 2 klik i stedet for 4, og fuld tastaturstyring.
* **Roligere farver:** Felterne er understreget tekst i stedet for gule bokse.
* **Hent data:** Ingen sætning – kun overskriften og de tre trin. Siden står stille; kun forhåndsvisningen scroller.
* **Sammenligning:** Én værdi pr. parti (forskellen, grøn/rød). Begge tal ses, når man peger på eller fokuserer rækken.

### Runde 6 (17. november 2026): rettelser efter gennemgang

* **Kortet styrer tallene:** «Hele Danmark» viser nu hele landet, og «Region Hovedstaden» (før «Københavnsområdet») viser regionen – også i tallene til venstre. Før flyttede knapperne kun kortet. Den valgte knap er markeret.
* **Hent data i trin:** Rækkefølgen er nu 1) Hvilket valg? 2) Hvilke tal? 3) Hvilket format? Trin 2 vises først, når man har valgt år, og format, knap og forhåndsvisning først, når man har valgt tal (Kristians «meget tal på én gang»). Det nye trin glider stille frem (ikke ved reduceret bevægelse).
* **Ingen indre scroll på Hent data:** Siden vokser i stedet, og forhåndsvisningen viser højst 8 områder plus «… og 21 områder mere i filen».
* **Sætningen holder sin størrelse:** Søgefeltet er flyttet op ved overskriften, og sætningen står altid på én linje på store skærme – er den lang, bliver skriften lidt mindre i stedet for at springe til to linjer. På mobil må den bryde som før. Regionsnavne i sætningen står uden «(29 kommuner)».

### Runde 5 (17. november 2026): alle fem valgtyper

Valg.dk dækker fem typer valg, og der kommer nye hvert år eller hvert andet år. Prototypen har nu dem alle som eksempeldata, så man kan se, hvordan man navigerer i et landskab med 24 valg:

| Type | Valg | Mandater ligger i |
|---|---|---|
| Folketingsvalg | 2026, 2022, 2019, 2015, 2011, 2007, 2005 | hele landet (175); 2026 har også storkredse og kandidater |
| Kommunalvalg | 2025, 2021, 2017, 2013, 2009 | hver kommune, summeret til region og land |
| Regionsrådsvalg | 2025, 2021, 2017, 2013 | hver region (41), summeret til land |
| Europa-Parlamentsvalg | 2024, 2019, 2014, 2009, 2004 | hele landet |
| Folkeafstemning | 2022, 2015, 2014 | ingen – kun ja og nej |

* Navne, datoer, ugedage og spørgsmål er de rigtige fra valg.dk. **Alle tal er opdigtede** (`tools/add_all_elections.py`). Folkeafstemningerne har samme udfald som de rigtige (ja, nej, ja), så eksemplet ikke vildleder. Kommunalvalg 2005 og 2001 er udeladt, fordi der dengang var 271 kommuner.
* Prototypens eksisterende eksempel-folketingsvalg er nu Folketingsvalg 2026, og version D (rapportens version B) åbner på det, fordi det er det nyeste valg. Kommunalvalg 2025 og 2021 har præcis de samme tal som før, så svarene på testopgaverne er uændrede – men i T1–T3 skal man nu selv vælge kommunalvalg.
* **Version D:** Valget er to felter i sætningen – først typen (5 muligheder), så året (højst 7): «… ved [Regionsrådsvalg] [2025].» Hvis valget ikke har mandater i området (fx regionsrådsvalg i en kommune), viser svaret stemmerne og forklarer hvorfor. Folkeafstemninger viser ja og nej, og kortet farver efter flest stemmer. «Hent data» vælger type og år i to rækker.
* **Version A og B:** Forsidens oversigt har én sektion pr. valgtype med dato og ugedag (som på valg.dk), og resultatsiderne har en valgvælger i to rækker: type, så år.
* Forenkling: regionerne er de fem nuværende ved alle regionsrådsvalg (i 2025 blev Hovedstaden og Sjælland til Region Østdanmark).

### Runde 4 (17. november 2026): rettelser efter pilottesten

Pilottesten 16.11 med en product owner i KOMBIT (P01) fandt fejl i version D (rapportens version B). De er rettet sådan:

| Fund i pilottesten | Rettelse |
|---|---|
| Ishøj kunne ikke sammenlignes med sig selv på tværs af valg (T3: 128 sek., 21 klik) | Hvert område har sit eget valg i sætningen: «Jeg vil sammenligne [Ishøj] ved [Kommunalvalg 2025] med [Ishøj] ved [Kommunalvalg 2021].» Vælger man samme område to gange, skifter det andet valg selv til forrige valg, og feltet blinker grønt. Resuméet svarer direkte: «… 9 ved kommunalvalg 2025 mod 10 ved kommunalvalg 2021, altså 1 mandat færre.» Ved samme byrådsstørrelse vises mandaterne som antal i stedet for andele. |
| «Jeg vil bare vide, hvilket år jeg er i her» | Året står ved begge sider i sammenligningen, over tallene («Mandater ved kommunalvalg 2025 · tallet til højre er ændringen siden 2021») og i statuslinjen. Ny knap «Sammenlign med 2021» ved resultatet. Eksporten af en sammenligning har en kolonne «Valg». |
| Søgefeltet blev ikke set | Feltet står nu lige efter sætningen med teksten «eller søg» og tydelig kant, ikke oppe i hjørnet. |
| Kortet var for udetaljeret, og man kunne ikke finde sin kommune | Streger mellem regionerne og tydeligere kyst, zoom med + og −, scrollhjul og træk, knapperne «Københavnsområdet» og «Hele Danmark», kommunenavne når man zoomer ind, og boblerne bliver mindre, når man zoomer, så København kan skilles ad. Kommunegrænser kræver rigtige kortdata (fx fra Dataforsyningen) og er ikke med. |
| «Mandater»-fanen var uklar | Hedder nu «Mandatfordeling». |

**Flere valg:** `tools/add_older_elections.py` tilføjer Kommunalvalg 2017 og 2013 (eksempeldata) med afstemningsområder. Tallene for 2025 og 2021 er uændrede, så testopgaverne har de samme svar. Alle versioner bruger de samme data; version A viser de ældre valg i sine lister, men dens design er ikke ændret. Kandidater findes stadig kun for Kommunalvalg 2025.

**Ikke ændret (åbent spørgsmål):** P01 oplevede version D som for tæt («for mange ting, jeg skal forholde mig til på én gang») og foretrak trin. Det er ikke rettet, fordi det rører ved selve konceptet.

Automatisk gennemgang efter rettelserne (Playwright, 1440 og 390 px, 22 adresser i version A–D): ingen scriptfejl, ingen vandret scroll og ingen tomme tal. Det er ikke en brugertest.

**Før version D kan nævnes i rapporten:**
1. Afgrænsningen i rapporten siger, at kandidater, Folketingsvalg og realtid ikke er med. D (og C) har dem, så teksten skal enten rettes eller D beskrives som perspektivering.
2. Log skrifttyperne og eventuelle citater/formuleringer fra rapporten i kildelogen (bilag 14.6).
3. Test D med rigtige brugere, før der skrives om effekt. Tallene er eksempeldata, og designet er ikke testet endnu.

## Brug testpanelet (til dig som facilitator)

Åbn siden med `?test=1`. Panelet i hjørnet viser opgaven, og alt gemmes **kun lokalt i browseren**. Der indsamles ingen personoplysninger – brug et anonymt deltager-id (P01, P02 …).

1. Vælg opgave (T1–T4), læs den højt for deltageren, og tryk **Start**. Siden hopper til forsiden.
2. Deltageren løser opgaven og tænker højt. Panelet måler **tid, klik, sider og blindgyder** automatisk.
3. Tryk **Stop**, vælg udfald (Lykkedes / Delvist / Mislykkedes) og **SEQ 1–7** (hvor let var opgaven?), og skriv noter. Tryk **Gem opgave**.
4. Tryk **Næste** ved ny deltager. **Download CSV** giver alle resultater (åbner i Excel). Kolonner: deltager, opgave, gruppe, udfald, seq, sekunder, klik, sider, blindgyder, sorteringer, eksporter, søgninger, note, rutesti, tidspunkt.

Tip: Skjul panelet (pilen) under skærmdeling, og læs selv opgaven højt.

### ## A/B-test: nuværende struktur mod opgavebaseret

Prototypen har to versioner med samme data, samme sider og samme opgaver:

| Version | Adresse (send til deltageren) | Struktur |
|---|---|---|
| A – nuværende struktur | `https://sinan-polat.github.io/valg.dk/?v=a` | Som den nuværende side: forside med status på optælling og Danmarkskort (klik på kommune), derefter kommune og afstemningsområde. Valgtyper som liste. Sammenlign og Eksport ligger kun under det enkelte valg (og Eksport i footeren). Ingen opgavekort, regioner eller Hent data i menuen. |
| B – opgavebaseret | `https://sinan-polat.github.io/valg.dk/?v=b` (standard) | Opgavekort, kort over Danmark og regioner, Sammenlign og Hent data i hovedmenuen |

Versionen huskes i browserfanen. Del deltagerne ligeligt (fx P01, P03 … får A, P02, P04 … får B), og lad dem løse de samme opgaver. Facilitatoren åbner med `?test=1&v=a` eller `&v=b` og kan også skifte version i testpanelet.

Testpanelet gemmer pr. opgave: version, tid, klik, sider, blindgyder, første klik, udfald og SEQ. Knappen SUS åbner de ti SUS-spørgsmål, som stilles efter alle opgaver; scoren (0–100, 68 er gennemsnit) gemmes sammen med versionen.

Siden `#/testresultater` (kun med `?test=1`) sammenligner A og B pr. opgave med diagram, tabel og SUS, og kan indlæse CSV-filer fra andre enheder og hente en opsummering til Excel. Stikprøverne er små, så brug resultaterne til at pege på mønstre og ikke som statistisk bevis.

Testopgaver og forventede svar

| Id | Brugergruppe | Opgave | Forventet svar |
|---|---|---|---|
| T1 | Borger | Find ud af, hvor mange mandater der er i alt i Hørsholm Kommunes byråd efter Kommunalvalg 2025, og hvilket parti der fik flest. | 19 mandater. Parti C (Konservative) fik flest (7). |
| T2 | Journalist/analytiker | Sammenlign mandatfordelingen i Hørsholm og Ishøj, og hent tallene, så du kan åbne dem i et regneark. | Sammenligningssiden Hørsholm vs. Ishøj og en downloadet fil. |
| T3 | Borger/analytiker | Find ud af, hvilket parti der fik flest mandater i Ishøj, og om partiet fik flere eller færre end ved valget i 2021. | A (Socialdemokratiet), 7 mandater, to færre end 2021 (9). |
| T4 | Journalist/analytiker | Du skal bruge valgtal fra Kommunalvalg 2025 for alle kommuner i Region Hovedstaden i et regneark. Hent dem. | Hent data > Kommunalvalg 2025 > Kommunerne i en region > Region Hovedstaden, 29 kommuner, Excel-fil. |

Forslag til succeskriterier: T1 inden for 30 sekunder uden hjælp; T2 når eksport uden hjælp; T3 inden for 60 sekunder. Brug 3–5 deltagere pr. brugergruppe.

## Hvordan prototypen hænger sammen med opgaven

- **Garrett (struktur/skelet):** forsiden er organiseret efter opgaver, ikke valgtyper. Valgtyperne ligger nederst som sekundær indgang.
- **Yablonski (2. udgave, 2024):** Hicks lov (tre opgavekort på forsiden i version B), Jakobs lov (kendte mønstre i søgning, og version A som kendt baseline), Chunking (Hent data i trin), Progressive disclosure (foldbare sektioner). Mandater øverst og størst er begrundet i interviewene (Marina), ikke i en bestemt lov.
- **Houde & Hill:** prototypen tester primært *role* og *look and feel* – om brugeren forstår strukturen og finder frem. *Implementation* er fingeret (eksempeldata).
- **Empiri (interviews):** ønsker om mandater først, størst-til-mindst, samlet eksport og at dele op efter, hvad man kommer for. Brug citater kun efter aftale med KOMBIT (anonymisering).

### Forslag til tekst i metodeafsnittet (5.6 Prototypeudvikling)

> Prototypen er udviklet som en kodet, klikbar webprototype i HTML, CSS og JavaScript og hostet på GitHub Pages, så den kan testes af brugere på egne enheder. Wireframes og informationsarkitektur er udarbejdet i Figma og dokumenterer designbeslutningerne. Prototypen bruger eksempeldata og er et testredskab for informationsarkitekturen, ikke et færdigt produkt. Udviklingen er sket med AI-assistance (Claude) ud fra mine beslutninger om koncept, brugerflows, indhold og teori. Jeg har gennemgået og tilpasset resultatet.

## Ændringer i forhold til Figma-skærmene

- Valget i prototypen er **Kommunalvalg 2025 og 2021** i stedet for Folketingsvalg, fordi mandater gælder pr. kommune ved kommunalvalg (og det er det, Valg-løsningen blev taget i brug til i november 2025). Folketingsvalg er ikke med.
- Sammenligning kan have op til **tre** områder, og der er fire mål.
- Eksport findes i to formater: **Excel** (semikolon, decimalkomma, åbner direkte i dansk Excel) og **CSV (UTF-8)** (komma, decimalpunktum).

## Hvor tallene kommer fra

`js/data.js` er genereret af `tools/officielle_tal.py` ud fra Danmarks Statistiks tal i `tools/kilder/` (se Runde 10). Ret ikke `js/data.js` i hånden. De ældre scripts (`tools/generate_data.py`, `add_older_elections.py`, `add_all_elections.py`) laver de gamle opdigtede tal og bruges ikke længere.

## Begrænsninger

- Opdateringer og seneste sammenligninger er opdigtede til prototypen.
- Søgning på parti og kandidat er ikke bygget (ender i blindgyde). Det er en bevidst afgrænsning.
- Kun en delmængde af valgtyper er med (se accordion på forsiden).

## Filer

```
index.html            skal + hovednavigation
css/style.css         design (farver som CSS-variabler øverst)
js/app.js             alle skærme, routing, søgeforslag, diagrammer, eksport
js/data.js            valgdata (genereret af tools/officielle_tal.py ud fra tools/kilder/)
js/test-mode.js       testpanel (kun med ?test=1)
js/app-c.js           version C (valgaften, kredse, kandidater) og fælles datalag for C og D
js/app-d.js           version D (Sætningen, Storskærm)
css/style-c.css       version C
css/style-d.css       version D (gælder kun under body[data-ver="d"])
fonts/                skrifttyper til version D (licens: fonts/LICENSES.md)
tools/officielle_tal.py  bygger js/data.js ud fra Danmarks Statistik (tools/kilder/)
tools/generate_data.py  gammelt script med opdigtede tal (bruges ikke)
tools/add_older_elections.py  tilføjer Kommunalvalg 2017 og 2013
.nojekyll             så GitHub Pages serverer filerne uændret
```

## Del, udskriv og gem som billede
Resultat, sammenligning, parti og Hent data har knapperne Kopiér link (adressen uden testparametre) og Udskriv (printvenlig, uden menuer og knapper). Sammenligningsdiagrammet og kortene kan gemmes som PNG med titel, signaturforklaring og kildelinje.

## Stemmeændringer og afstemningsområder
Partitabellerne viser nu ændring i stemmeandel (%-point) og i antal stemmer ift. forrige valg, ud over ændring i mandater. Hver kommune har afstemningsområder (fiktive navne og tal, summerer til kommunens tal), og Hent data kan hente data pr. afstemningsområde.

## Logo
Logoet ligger i `img/valg.svg` (lyst logo til den mørke header/footer) og bruges i `index.html`. Det er dekorativt (`alt=""`); linket har `aria-label`.


### Billeder og video (skal tilføjes manuelt)
Prototypen indeholder bevidst ingen fotos eller videoer, fordi de ikke kunne hentes og licens-tjekkes automatisk. Tilføj egne billeder sådan:
1. Brug kun materiale med fri licens (fx Wikimedia Commons, CC BY/CC0) eller dine egne optagelser. Gem det i `img/`.
2. **Log hvert billede i kildelogen (bilag 14.6):** titel, ophavsperson, URL, licens, dato hentet og hvor det bruges. Skriv kreditering i `alt`-teksten eller i en billedtekst.
3. Billeder skal have meningsfuld `alt`-tekst, og videoer skal have undertekster.
4. Husk at prototypen ikke må kunne forveksles med den officielle valg.dk, så brug ikke officielle logoer eller pressefotos af rigtige politikere uden tilladelse.
## Runde 14 (7.12): Excel-filer, hurtigere kort og kortets farve

- **Excel overalt:** Alle «Hent til Excel»-knapper giver nu et rigtigt regneark (.xlsx) via `XLSX.report` / `xlDownload` i `js/xlsx.js` (før: semikolon-CSV på de fleste sider). Fanerne er: **Overblik** (titel, kilde, dato, nøgletal pr. parti med partifarver og «Sådan bruger du filen»), **Data** (Excel-tabel med fast overskrift, filtre, stribede rækker og talformater – klar til pivottabeller) og, når filen har flere områder, **Andel pr. område** og **Mandater pr. område** (ét område pr. række, ét parti pr. kolonne, farveskala pr. parti). Udskrift: overskriften gentages, siden er tilpasset bredden, og der er sidetal i bunden. CSV-valget i Hent data er uændret.
- **Kortet lagger ikke længere:** Prikkortet tegner ~3.500 prikker som ca. 75 SVG-stier i stedet for ~3.500 `<circle>`-elementer (DOM-elementer i kortet: 4.006 → 544). Zoom og træk opdaterer højst én gang pr. skærmbillede, og kortets størrelse måles ikke længere ved hver bevægelse (det tvang browseren til at genberegne layout).
- **Kortets baggrund** har samme farve som headeren (`--slate`, #3F5061); land, grænser og tekst er justeret, så kontrasten holder.
- **Tal i overskriften** har nu tusindtalsseparator (fx «623 af 2.432 mandater» ved kommunalvalg).
- **Gennemgang før testen 8.12:** `?test=1` uden version åbner nu «Sætningen» (internt `d`, i rapporten version B) – før åbnede den ved et uheld det gamle opgavebaserede design. Det gamle kan stadig åbnes med `?v=b`. Testpanelet tæller nu også søgninger på forsiden og hvert skift i sætningen som en side i rutestien. Partier med lige mange mandater står efter flest stemmer. Procentpoint vises altid med én decimal («+1,0 pp», ikke «+1 pp»). Kommunefeltet i Sammenlign bliver ved feltet, når listen bliver kortere under søgning. På storskærmen får en lille boble aldrig større skrift end en stor, og nederste række skæres ikke af. Andele i Excel-filernes Data-fane vises med to decimaler, så Excel ikke runder anderledes end siden. Nøgletal-feltet «Ændring ift. forrige valg» hedder nu «Ændring i stemmeprocent».
- **Tættere på virkeligheden (8.12):** Folketingsvalg 2026 bruger nu de **92 rigtige opstillingskredse** (folketingsvalgloven, bilag 1) med de rigtige kommuner – før var det ~96 opdigtede kredse (fx «København Midt», «Læsø»). Storkredsenes kredsmandater følger bekendtgørelse nr. 526 af 22.5.2025 (fx København 17, Østjylland 19), og partiernes **kreds- og tillægsmandater pr. storkreds er Danmarks Statistiks officielle tal** (før: en forenklet udjævning, der fx gav Københavns Storkreds 15 tillægsmandater). Stemmerne i kommuner, der er delt mellem flere kredse (København, Frederiksberg, Bornholm, Odense, Esbjerg, Vejle, Kolding, Aarhus, Randers, Viborg, Silkeborg, Herning, Aalborg), er et skøn, der summerer til kommunens officielle tal. **Regionsrådsvalg 2025** har nu fire regioner med de officielle mandater: Region Østdanmark (Hovedstaden + Sjælland) 47, Midtjylland 31, Syddanmark 31, Nordjylland 25 = 134 (før: fem regioner med 41 hver = 205). Hovedstaden/Sjælland ved RV2025 sender videre til Østdanmark; ved alle andre valg findes Østdanmark ikke. Metodesiden (#/metode) forklarer de rigtige regler (d'Hondt i storkredse, 2 %-spærregrænse m.m., Sainte-Laguë og 1-4-7 for tillægsmandater) og siger tydeligt, hvad der er officielt, og hvad der er skønnet. «98 kommuner» ved folketingsvalg er beholdt: Danmarks Statistik offentliggør folketingsvalg pr. kommune (FVKOM), selv om kommunen ikke er et valgniveau – det står i hjælpeteksten.
