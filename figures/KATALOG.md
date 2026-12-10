# Figurkatalog

Autogenereret af `npm run catalog`. Ret ikke i hånden.

Udtryk (alle figurer med ansigt): glad, neutral, begejstret, sur, ligeglad, overrasket, bekymret, taenksom
Skind: nattemark, papirklip

Farvenøgler (til farve, kant, tekstfarve og figurernes "c"): himmel1, himmel2, rum, stjerne, sol, sky, skygge, bakke1, bakke2, mark, raekke, graes, graes2, blad, blad2, straa, straa2, jord, jord2, muld, sten, vand, vand2, hud, hud2, haar, hat, hatbaand, skjorte, skjorte2, overall, bukser, stoevle, kittel, ko, ko2, plet, mule, horn, gris, gris2, faar, faar2, hoene, kam, naeb, orm, bi, bi2, vinge, traktor, traktor2, sproejte, sproejte2, metal, metal2, daek, nav, rude, lys, skaerm, skaerm2, lade, tag, mur, silo, beton, data1, data2, data3, data4, data5, ukrudt, kemi, signal, pil, blaek, hvid, atomC, atomO, atomH, atomN, tekst, panel, panel2, atomCa, atomNa, atomCl, atomS, atomMg, atomP, plade, plade2, kobber, stroem, varme, kulde, vaeg, vaeg2, gulv, bygning, bygning2, vindue, sand, hav, hav2, vej, jakke, haar2, graa

Ankre bruges til at hægte ting på en figur: `i: {figur: traktor, anker: udstoedning}` (følger figuren). Led bruges som `i: {figur: bo, led: armR2}` (følger leddets bevægelse). x og y er så en forskydning.

## Rigs og positurer
- **firbenet**: stille, hvile, gaa, loeb, graes, kig
- **flyver**: stille, flyv, scan, kredse, flaks
- **fugl**: stille, hvile, gaa, pik, flaks
- **maskine**: stille, koer, arbejd, foldet, ryst, start
- **menneske**: stille, hvile, vink, gaa, loeb, peg, taenk, juble, baer, hold, kig_op, bor, traek, sid, skuldertraek, tael, forklar, jubel
- **orm**: stille, kryb, kig
- **plante**: stille, vind, storm, blafre, visne
- **ingen**: ingen positurer (statisk figur)

## Figurer

### bygninger
- `biogasanlaeg` (rig: ingen, højde 190, ankre: top): Biogasanlæg med to grønne gaskupler og en rådnetank.
- `datacenter` (rig: maskine, højde 216, ankre: top, venstre, hoejre, bund): Datacenter eller sky-region (fx en Azure-region): bygning med serverrækker bag vinduerne og blæsere på taget, der snurrer i positur koer.
- `gylletank` (rig: ingen, højde 120, ankre: top, overflade): Åben, rund gyllebeholder af beton set lidt oppefra, fyldt med brun gylle. Gyllelageret ved stalden. Ankre: overflade (midt på gyllen, hvor gas bobler op).
- `laboratorium` (rig: ingen, højde 170, ankre: top): Laboratorium med kolbe-skilt. Her analyseres jordprøver.
- `lade` (rig: ingen, højde 200, ankre: top): Klassisk rød lade med sadeltag og port.
- `silo` (rig: ingen, højde 260, ankre: top): Høj kornsilo med kuppel.
- `stald` (rig: ingen, højde 150, ankre: top): Lang kostald med lyse vægge og ventilationsåbning i taget.

### data
- `backup` (rig: ingen, højde 112, ankre: top, venstre, hoejre, bund): Backup og gendannelse: harddisk med en cirkelpil rundt om. Snapshot, geo-redundans, restore.
- `besked` (rig: ingen, højde 50, ankre: top, venstre, hoejre, bund): Besked eller hændelse som kuvert med rødt segl: en request, et event eller en mail. Lille, så den kan flyttes langs en rute (langs).
- `cache` (rig: ingen, ansigt, højde 104, ankre: top, venstre, hoejre, bund, mund): Cache i hukommelsen, fx Redis: lille orange cylinder med lyn og ansigt. Hurtig, men glemmer ved genstart.
- `database` (rig: ingen, ansigt, højde 140, ankre: top, venstre, hoejre, bund, mund): Database (SQL), fx Azure SQL, PostgreSQL eller SQL Server: blå cylinder med skiver og ansigt. Ankre: venstre, hoejre, top, bund til forbindelser.
- `datavarehus` (rig: ingen, højde 150, ankre: top, venstre, hoejre, bund): Datavarehus og analyse, fx Synapse, Fabric, Databricks eller BigQuery: lagerhal med søjlediagram på facaden.
- `eventbus` (rig: ingen, højde 132, ankre: top, venstre, hoejre, bund, ud1, ud2, ud3): Event-bus eller topic, fx Azure Event Grid, Event Hubs eller Kafka: én hændelse ind, sendt videre til mange abonnenter. Ankre: venstre (ind), hoejre, ud1, ud2, ud3.
- `fil` (rig: ingen, højde 104, ankre: top, venstre, hoejre, bund): Fil eller dokument (konfiguration, logfil, CSV, YAML) med foldet hjørne og tekstlinjer.
- `koe` (rig: ingen, højde 92, ankre: top, venstre, hoejre, bund): Beskedkø, fx Azure Service Bus, Storage Queue, RabbitMQ eller SQS: gennemsigtigt rør med kuverter i rækkefølge. Ankre: venstre (ind) og hoejre (ud).
- `lager` (rig: ingen, højde 116, ankre: top, venstre, hoejre, bund): Blob-/objektlager, fx Azure Storage eller S3: blå kasse fuld af filer, billeder og videoer.
- `nosql` (rig: ingen, højde 132, ankre: top, venstre, hoejre, bund): Dokumentdatabase (NoSQL), fx Cosmos DB eller MongoDB: stak af JSON-dokumenter med { } på en lilla sokkel.
- `soeg` (rig: ingen, højde 116, ankre: top, venstre, hoejre, bund): Søgeindeks, fx Azure AI Search eller Elasticsearch: dokument med et forstørrelsesglas.

### drift
- `alarm` (rig: ingen, højde 116, ankre: top, venstre, hoejre, bund): Alarm eller notifikation: klokke med rødt mærke. Giv den effekt ryst, når noget går galt.
- `bog` (rig: ingen, højde 110, ankre: top, venstre, hoejre, bund): Dokumentation, runbook eller wiki: åben bog med tekst og et bogmærke.
- `bug` (rig: ingen, ansigt, højde 92, ankre: top, venstre, hoejre, bund, mund): Fejl i koden (en bug): rød bille med prikker og ansigt. Giv den udtryk sur eller overrasket, og fang den med en test.
- `dashboard` (rig: ingen, højde 160, ankre: top, venstre, hoejre, bund, skaerm): Overvågning og dashboard, fx Azure Monitor, Application Insights eller Grafana: skærm med kurve, søjler og en måler.
- `featureflag` (rig: ingen, højde 140, ankre: top, venstre, hoejre, bund): Feature flag: flag på en stang med en kontakt i foden. Slå en funktion til og fra uden at udrulle igen.
- `git` (rig: ingen, højde 112, ankre: top, venstre, hoejre, bund): Kode-repository, fx Git, GitHub eller Azure Repos: mappe med en gren, der går ud og merges tilbage.
- `pakke` (rig: ingen, højde 100, ankre: top, venstre, hoejre, bund): Pakke eller artefakt fra et build: papkasse med tape og etiket (container-image, npm-/NuGet-pakke, release).
- `pipeline` (rig: maskine, højde 96, ankre: top, venstre, hoejre, bund): CI/CD-pipeline, fx GitHub Actions eller Azure DevOps: transportbånd, der kører kode fra build til test til udrulning. Rullerne kører i positur koer.
- `terminal` (rig: ingen, højde 116, ankre: top, venstre, hoejre, bund, skaerm): Terminal eller kommandolinje: mørkt vindue med prompt og kommandoer. Brug elementet kode til rigtig tekst.
- `ur` (rig: maskine, højde 112, ankre: top, venstre, hoejre, bund): Ur: tid, latens, timeout eller planlagte job (cron). Viserne snurrer i positur koer (hurtigt) eller arbejd.

### dyr
- `bi` (rig: flyver, ansigt, højde 40, ankre: mund, top): Honningbi med striber og gennemsigtige vinger.
- `faar` (rig: firbenet, ansigt, højde 88, ankre: mund, top): Uldent får med mørkt hoved og tynde ben.
- `gris` (rig: firbenet, ansigt, højde 78, ankre: mund, top): Lyserød gris med krøllehale og tryne.
- `hoene` (rig: fugl, ansigt, højde 74, ankre: mund, top): Brun høne med rød kam. Kan gå, pikke og flakse.
- `jordbakterie` (rig: orm, ansigt, højde 32, ankre: top, mund): Lille stavformet jordbakterie med ansigt og svirpende hale (svøbe), set kraftigt forstørret. Fx kvælstofbindende bakterier i kløverrødder. Positur kryb svirper med halen; brug svaev til at få den til at svæve.
- `kalv` (rig: firbenet, ansigt, højde 64, ankre: mund, top): Lille kalv uden horn. Samme rig som koen.
- `ko` (rig: firbenet, ansigt, højde 100, ankre: mund, top): Sortbroget malkeko med horn og lyserød mule.
- `regnorm` (rig: orm, ansigt, højde 20, ankre: mund, top): Regnorm i fire led. Kan krybe og kigge op.

### it
- `ai_model` (rig: ingen, højde 120, ankre: top, venstre, hoejre, bund): AI-model eller sprogmodel (LLM), fx Azure OpenAI eller Claude: lilla kvadrat med et lille neuralt netværk og en gnist.
- `api` (rig: ingen, højde 112, ankre: top, venstre, hoejre, bund): API eller endpoint (REST, GraphQL): stikkontakt-plade med { } og API. Det sted, andre systemer kobler sig på.
- `bot` (rig: ingen, ansigt, højde 160, ankre: top, venstre, hoejre, bund, mund, antenne): Chatbot eller AI-agent: lille robot med antenne og ansigt. Sæt effekt blink på antennen ved at lægge en gloed ved ankeret antenne.
- `browser` (rig: ingen, højde 132, ankre: top, venstre, hoejre, bund, skaerm): Webbrowser med faner, adresselinje og en side: frontend, webapp eller SPA set fra brugeren. Anker skaerm er sidens midte.
- `container` (rig: ingen, ansigt, højde 104, ankre: top, venstre, hoejre, bund, mund): Container (fx Docker, Azure Container Apps): orange skibscontainer med ribber og ansigt. Samme pakke kører ens overalt.
- `desktop` (rig: ingen, højde 156, ankre: top, venstre, hoejre, bund, skaerm): Stationær computer med skærm, fod og tastatur: klient, arbejdsstation eller udviklerens maskine.
- `funktion` (rig: ingen, ansigt, højde 124, ankre: top, venstre, hoejre, bund, mund): Serverless-funktion, fx Azure Functions eller AWS Lambda: gul kugle med lyn og ansigt mellem krøllede parenteser. Kører kun, når der sker noget.
- `gpu` (rig: maskine, højde 84, ankre: top, venstre, hoejre, bund): Grafikkort (GPU) til AI-træning og beregninger: kort med to blæsere (snurrer i positur koer) og guldkontakter.
- `iot` (rig: ingen, højde 120, ankre: top, venstre, hoejre, bund, antenne): IoT-enhed eller sensor (fx med Azure IoT Hub): lille boks med display, antenne og signal.
- `klynge` (rig: ingen, højde 176, ankre: top, venstre, hoejre, bund): Container-klynge, fx Kubernetes/AKS: kontrolplan øverst, der styrer tre noder på en fælles platform.
- `mikrotjeneste` (rig: maskine, ansigt, højde 120, ankre: top, venstre, hoejre, bund, mund): Mikrotjeneste eller backend-service: grøn sekskant med ansigt og et tandhjul, der snurrer i positur koer eller arbejd.
- `pod` (rig: ingen, højde 104, ankre: top, venstre, hoejre, bund): Kubernetes-pod: kapsel med to små containere, der deles om netværk og lager.
- `tandhjul` (rig: maskine, højde 104, ankre: top, venstre, hoejre, bund): Tandhjul: konfiguration, indstillinger, en proces der kører. Snurrer i positur koer eller arbejd.
- `vm` (rig: ingen, højde 136, ankre: top, venstre, hoejre, bund): Virtuel maskine (VM), fx en Azure VM eller EC2: server i en stiplet ramme, der viser, at den kører på delt hardware.
- `webapp` (rig: ingen, højde 134, ankre: top, venstre, hoejre, bund): Webapp eller webserver, fx Azure App Service eller Static Web Apps: blå server med et browservindue på fronten.

### maskiner
- `dieseldunk` (rig: ingen, højde 96, ankre: top): Brændstofdunk (20 liter) med håndtag, tud og skilt. Til diesel, benzin eller olie.
- `drone` (rig: flyver, højde 70, ankre: top, kamera): Drone med kamera, set fra siden. Positur flyv eller scan (kameraet drejer).
- `drone_oppefra` (rig: flyver, højde 160, ankre: top): Drone set oppefra med fire snurrende rotorer. Til scener på kort.
- `gasmotor` (rig: maskine, højde 190, ankre: top, skorsten, gas, varme): Gasmotor med generator (kraftvarmeenhed) i en container: skorsten på taget, svinghjul der snurrer (positur koer eller arbejd), lyn-skilt for strøm og et rødt varmerør. Brænder biogas eller naturgas og laver strøm og varme. Ankre: skorsten (røgen ud), gas (gasrøret ind til venstre), varme (varmerøret til højre).
- `gyllevogn` (rig: maskine, højde 110, ankre: top): Gyllevogn med rund tank. Stil den bag traktoren.
- `jordbor` (rig: ingen, højde 110, ankre: top): Jordbor til jordprøver. Origo er håndtaget, så det kan sidde i en hånd (i: {figur, led: armR2, y: 23}).
- `kalkspreder` (rig: maskine, højde 130, ankre: top, skive): Bugseret kalkspreder (centrifugalspreder) med tragt fuld af hvid kalk og to spredeskiver bagpå (rotor og rotor2 snurrer i positur arbejd). Stil den bag traktoren (x - 180); skiverne sidder ved x -79, y -34.
- `mejetaersker` (rig: maskine, højde 200, ankre: top): Mejetærsker set fra siden med skærebord og haspel (rotor drejer).
- `proevepose` (rig: ingen, højde 50, ankre: top): Pose med en jordprøve og nummerseddel.
- `satellit` (rig: flyver, højde 120, ankre: top, kamera): Jordobservations-satellit med solpaneler og kamera, der peger nedad. Positur kredse.
- `skaerm` (rig: ingen, højde 150, ankre: top): Computerskærm på fod med et kort over marken.
- `sproejte` (rig: maskine, højde 170, ankre: top, bom): Selvkørende marksprøjte set forfra med bom og 17 dyser (40 enheder mellem dem, fra x = -320 til 320, y = -54). Bommen kan foldes (positur foldet).
- `sproejtevogn` (rig: maskine, højde 110, ankre: top, dyse): Bugseret marksprøjte set fra siden: tank på hjul med bom bagpå. Stil den bag traktoren (x - 150).
- `tablet` (rig: ingen, højde 56, ankre: top): Tablet med sprøjtekort på skærmen. Origo er midten, så den kan holdes i en hånd.
- `traktor` (rig: maskine, højde 98, ankre: top, bag, foer, udstoedning): Lille traktor med førerhus, set fra siden. Kører mod højre.

### mennesker
- `aeldre` (rig: menneske, ansigt, højde 146, ankre: mund, top, haand): Ældre person med gråt hår, briller og cardigan. Bedsteforælder, pensionist.
- `barn` (rig: menneske, ansigt, højde 107.1, ankre: mund, top, haand): Barn i T-shirt og bukser. Mindre krop, større hoved.
- `dyrlaege` (rig: menneske, ansigt, højde 146, ankre: mund, top, haand): Dyrlæge i hvid kittel med krøllet hår.
- `ingenioer` (rig: menneske, ansigt, højde 146, ankre: mund, top, haand): Ingeniør/tekniker med sikkerhedshjelm og refleksvest.
- `laborant` (rig: menneske, ansigt, højde 146, ankre: mund, top, haand): Laborant i kittel med briller og knold. Analyserer jordprøver.
- `laerer` (rig: menneske, ansigt, højde 146, ankre: mund, top, haand): Lærer/forsker med briller, skjorte og krøllet hår. Forklarer og viser.
- `landmand` (rig: menneske, ansigt, højde 146, ankre: mund, top, haand): Landmand med stråhat, skjorte og overalls. Seriens hovedperson.
- `landmand2` (rig: menneske, ansigt, højde 146, ankre: mund, top, haand): Landmand med kasket og hestehale. God som Bos kollega eller nabo.
- `person` (rig: menneske, ansigt, højde 146, ankre: mund, top, haand): Voksen i t-shirt og jeans med kort hår. Neutral hovedperson til alle emner.
- `person2` (rig: menneske, ansigt, højde 146, ankre: mund, top, haand): Voksen med langt hår, jakke og bukser. Neutral hovedperson nr. 2.
- `raadgiver` (rig: menneske, ansigt, højde 146, ankre: mund, top, haand): Planteavlskonsulent med briller, skjorte og lange bukser.
- `ung` (rig: menneske, ansigt, højde 146, ankre: mund, top, haand): Ung/teenager i hættetrøje med rygsæk og hår i knold. Elev, studerende.

### natur
- `flamme` (rig: plante, højde 110, ankre: top): Flamme i tre lag (rød, gul, lys kerne). Brug positur blafre, så den flakker. Til forbrænding, bål og motorer.
- `regnsky` (rig: ingen, højde 70, ankre: top): Grå regnsky. Brug elementet regn under den.
- `sky` (rig: ingen, højde 70, ankre: top): Hvid sky.
- `sol` (rig: ingen, ansigt, højde 160, ankre: mund, top): Smilende sol med stråler.

### netvaerk
- `api_gateway` (rig: maskine, højde 150, ankre: top, venstre, hoejre, bund): API-gateway, fx Azure API Management eller Kong: billetbod med bom, der tjekker nøgler og kvoter. Bommen går op med positur foldet og ned med stille.
- `cdn` (rig: ingen, højde 150, ankre: top, venstre, hoejre, bund): CDN (indholdsnetværk): globus med kant-lokationer rundt om, der gemmer kopier tæt på brugerne.
- `dns` (rig: ingen, højde 176, ankre: top, venstre, hoejre, bund): DNS: vejskilt, der oversætter et navn til en IP-adresse (app.dk → 10.0.0.4).
- `frontdoor` (rig: ingen, højde 176, ankre: top, venstre, hoejre, bund, globus): Global indgang ved kanten af nettet, fx Azure Front Door eller CloudFront: port i en bue med en globus over. Fordeler trafik til den nærmeste region.
- `internetsky` (rig: ingen, højde 126, ankre: top, venstre, hoejre, bund): Internettet: stor blå sky med www. Brug den som "resten af verden" uden for dit system.
- `loadbalancer` (rig: ingen, højde 84, ankre: top, venstre, hoejre, bund, ud1, ud2, ud3): Load balancer, fx Azure Load Balancer eller Application Gateway: kasse, der deler trafikken ud på flere servere. Ankre: venstre (ind), hoejre og ud1, ud2, ud3.
- `netswitch` (rig: ingen, højde 52, ankre: top, venstre, hoejre, bund): Netværksswitch: lang flad boks med porte og lamper, hvor serverne sættes i.
- `router` (rig: ingen, højde 112, ankre: top, venstre, hoejre, bund): Router eller wifi-router: flad boks med antenner og blinkende lamper. Sender pakker videre mellem net.
- `vpn` (rig: ingen, højde 124, ankre: top, venstre, hoejre, bund): VPN eller privat forbindelse, fx Azure VPN Gateway eller ExpressRoute: tunnel med hængelås foran. Krypteret trafik mellem kontor og sky.
- `webhook` (rig: ingen, højde 120, ankre: top, venstre, hoejre, bund): Webhook: en krog, der kalder et andet system, når noget sker (fx et push til GitHub eller en betaling).

### planter
- `blad` (rig: plante, højde 180, ankre: top, spalte): Ét stort blad set tæt på, med stilk, ribber og tre små spalteåbninger (ankeret spalte), hvor luften går ind og ud. Til nærbilleder af fotosyntese. Svajer med positur vind.
- `hvede` (rig: plante, højde 92, ankre: top): Ung, grøn hvedeplante med aks. Afgrøden i marken.
- `kamille` (rig: plante, højde 48, ankre: top): Lille ukrudtsplante med hvide kronblade og gul midte.
- `kloever` (rig: plante, højde 52, ankre: top): Kløver med tre blade og lyserød blomst. Binder kvælstof.
- `kloroplast` (rig: ingen, ansigt, højde 110, ankre: top, mund): Grønkorn (kloroplast) med ansigt: det lille grønne korn inde i bladet, hvor fotosyntesen sker. Stakkene af grønne skiver fanger lyset.
- `majs` (rig: plante, højde 190, ankre: top): Høj majsplante med brede blade og kolbe.
- `roe` (rig: plante, højde 70, ankre: top): Sukkerroe: blade over jorden og hvid rod, der stikker op.
- `trae` (rig: plante, højde 240, ankre: top): Løvtræ med rund krone. Svajer i vinden.
- `ukrudt` (rig: plante, højde 70, ankre: top): Bredbladet ukrudt (fx agertidsel) med lilla blomst. Skal bekæmpes.

### sikkerhed
- `certifikat` (rig: ingen, højde 120, ankre: top, venstre, hoejre, bund): Certifikat (TLS/SSL): dokument med rødt segl og bånd. Beviser, at en server er den, den siger.
- `firewall` (rig: ingen, ansigt, højde 158, ankre: top, venstre, hoejre, bund, mund): Firewall, fx Azure Firewall eller en NSG: murstensmur med flammer og ansigt. Stopper trafik, reglerne ikke tillader.
- `identitet` (rig: ingen, højde 96, ankre: top, venstre, hoejre, bund): Identitet og login, fx Microsoft Entra ID, Okta eller OAuth: ID-kort med billede, navn og roller.
- `laas` (rig: ingen, højde 112, ankre: top, venstre, hoejre, bund): Hængelås: kryptering, TLS/HTTPS, låst adgang.
- `noegle` (rig: ingen, højde 56, ankre: top, venstre, hoejre, bund): Nøgle: API-nøgle, adgangsnøgle, hemmelighed eller krypteringsnøgle.
- `noegleboks` (rig: maskine, højde 128, ankre: top, venstre, hoejre, bund): Boks til hemmeligheder, fx Azure Key Vault eller HashiCorp Vault: pengeskab med drejeskive (snurrer i positur arbejd) og en nøgle på låget.
- `token` (rig: ingen, højde 64, ankre: top, venstre, hoejre, bund): Adgangstoken, fx en JWT: billet i tre farvede dele (header, payload, signatur), der sendes med hvert kald.
- `waf` (rig: ingen, højde 136, ankre: top, venstre, hoejre, bund): Web Application Firewall (WAF), fx i Application Gateway eller Front Door: skjold med </>, der stopper angreb som SQL-injection.

### ting
- `batteri` (rig: ingen, højde 120, ankre: top, plus, minus): Batteri med plus og minus. Ankre: plus (top) og minus (bund) til flow-ledninger.
- `betalingskort` (rig: ingen, højde 92, ankre: top, venstre, hoejre, bund): Betalingskort (kreditkort): til betaling, webshop og betalingstjenester (fx Stripe eller MobilePay).
- `chip` (rig: ingen, ansigt, højde 110, ankre: top, mund, venstre, hoejre): Computerchip (mikroprocessor) med ben på siderne og ansigt; kan være glad, stresset osv. Ankre: venstre og hoejre (benene) til flow-ledninger.
- `hjerte` (rig: ingen, ansigt, højde 110, ankre: top, mund): Hjerte (organ, forenklet) med ansigt. Pulserer med positur slag hvis rig plante bruges; ellers brug svaev/skala.
- `indkoebskurv` (rig: ingen, højde 112, ankre: top, venstre, hoejre, bund): Indkøbskurv: webshop, ordrer og e-handel. God til eksempler på et system (kurv, ordre, betaling, lager).
- `kolbe` (rig: ingen, højde 140, ankre: top, aabning): Laboratoriekolbe med væske (farve kemi). Til kemi, forsøg, opløsninger.
- `laptop` (rig: ingen, højde 120, ankre: top, skaerm): Bærbar computer, åben, med kode på skærmen.
- `paere` (rig: ingen, højde 130, ankre: top, lys, sokkel): Elpære. Læg elementet ring eller signal ved ankeret lys, når den lyser. Ankre: lys (glasset) og sokkel.
- `server` (rig: ingen, højde 200, ankre: top, front): Server/datacenter-skab med blinkende lamper. Internet, cloud, data.
- `telefon` (rig: ingen, højde 150, ankre: top, skaerm): Smartphone med skærm og apps. Ankre: skaerm.
- `transistor` (rig: ingen, ansigt, højde 104, ankre: top, mund, venstre, hoejre, gate): Transistor (elektronisk kontakt) med ansigt: sort krop, ben til venstre (ind) og højre (ud) og et styreben (gate) på toppen. Tænd/sluk vises med flow gennem benene og udtryk. Ankre: venstre, hoejre og gate til flow-ledninger.

## Elementer
- `afgroede`: Række af hvede med ukrudt imellem, set fra siden. sproejtet (0-1) fejer sprøjtemiddel over rækken fra venstre; ramt ukrudt visner. praecis: true = kun ukrudtet rammes. ring (0-1) fremhæver ukrudtet. ukrudtliste: [indeks...] bestemmer selv, hvilke planter der er ukrudt. Parametre: bredde=1200, antal=30, hoejde=90, ukrudt=0.2, ukrudtliste=null, froe=3, sproejtet=0, praecis=false, ring=0, vis=1
- `tekst`: Tekst i verden. Flere linjer med \n. {udtryk} udfyldes med variabler. Parametre: tekst="", str=40, farve="tekst", anker="middle", vis=1
- `boks`: Kort/panel med titel og linjer. Midten ligger i (x, y). Parametre: w=360, h=180, titel="", linjer=[], farve="panel", kant="panel2", tekstfarve="tekst", str=26, vis=1
- `pil`: Buet pil fra et punkt til et andet. fra og til er verdenskoordinater (x og y er 0, så pilen kan flyttes samlet) eller henvisninger som "bat.plus". bue = hvor meget den bøjer. rute: vinkel (lodret, så vandret) eller vandret (vandret, så lodret) tegner den med et ret knæk. vis tegner den frem. Parametre: x=0, y=0, fra=[0,0], til=[200,0], bue=0, rute="lige", vis=1, farve="pil", bredde=7, stiplet=false, hoved=true
- `sti`: Stiplet rute gennem punkter (verdenskoordinater, x og y er 0, eller henvisninger som "bat.plus"), fx en drones flyverute. rute: lige, vinkel (lodret først), vandret (vandret først) eller bue. vis tegner den frem. Parametre: x=0, y=0, punkter=[[0,0],[200,0]], rute="lige", vis=1, farve="pil", bredde=5, stiplet=true
- `taeller`: Stort tal med enhed og etiket. vaerdi kan være et udtryk ("=liter"). Parametre: vaerdi=0, decimaler=0, enhed="", etiket="", str=72, farve="tekst", vis=1
- `soejler`: Søjlediagram. data: [{etiket, vaerdi, farve}]. Med flere serier: serier: [{navn, farve}] og data: [{etiket, vaerdier: [a, b, ...]}]; stablet: true stabler dem, ellers står de side om side. Forklaringen står over diagrammet. Bunden ligger ved y = 0. Parametre: data=[], serier=[], stablet=false, max=100, w=520, h=300, enhed="", decimaler=0, vis=1
- `kurve`: Linjediagram. vaerdier: [tal...] og etiketter: [tekst...] under x-aksen. Flere kurver: serier: [{navn, vaerdier, farve}] med forklaring. xakse og yakse er aksernes navne. markoer (gerne et udtryk) er en position langs x (0 = første værdi, 1 = næste, også kommatal); en prik følger den første kurve og viser værdien. vis tegner kurverne frem. Y-aksen (venstre kant) ligger ved x = 0 og bunden ved y = 0, så diagrammet går fra x til x + w (søjler er derimod centreret om x). Parametre: vaerdier=[], etiketter=[], serier=[], max=100, w=600, h=300, farve="data5", xakse="", yakse="", markoer=null, decimaler=0, enhed="", vis=1
- `molekyle`: Molekyle som kugler: CO2, CH4, NH3, N2O, H2O, O2, N2, NO3, NO3-, NH4+, CaCO3, H+, OH-, Ca2+, CO3, CO32-, H2, HCl, NaCl, NaOH, Na+, Cl-, Mg2+, SO42-, PO43-, C6H12O6, C2H6, C3H8, C4H10, C5H12, C6H14, C7H16, C8H18, C9H20, C10H22, C11H24, C12H26. C6H12O6 = glukose/sukker; C2H6-C12H26 er kulbrinte-kæder (C8H18 = oktan/benzin, C12H26 ≈ diesel). bogstaver: true skriver grundstoffet i hvert atom. Parametre: formel="CO2", r=24, vis=1, etiket=true, bogstaver=false, ladning=true
- `reaktion`: Kemisk reaktion, hvor atomerne bytter plads. fra og til er lister af [formel, antal], fx fra: [[CO2, 6], [H2O, 6]]. t (0-1) flytter atomerne fra venstre side over i de nye molekyler til højre; bindingerne slippes og dannes igen. Atomer parres grundstof for grundstof, så en afstemt reaktion bruger dem alle. piltekst står over pilen. Midten ligger i (x, y). Parametre: fra=[["CO2",6],["H2O",6]], til=[["C6H12O6",1],["O2",6]], t=0, r=13, afstand=760, kolonner=3, piltekst="", bogstaver=true, etiket=true, vis=1
- `kredsloeb`: Kredsløb: noder i en ring forbundet af pile, der flyder rundt. Parametre: noder=["Luft","Plante","Jord"], r=220, vis=1, farve="pil", str=28
- `regn`: Regn i et område (w x h) med toppen i (x, y). Parametre: w=600, h=400, taethed=40, vis=1
- `straale`: Scanner-stråle fra (x, y) og nedad, fx fra satellit eller drone. Parametre: laengde=800, bredde=320, vis=1, farve="signal"
- `signal`: Radiobølger der udgår fra (x, y) i retning (grader, 90 = ned). Parametre: retning=90, vis=1, farve="signal", antal=3, str=90
- `spray`: Sprøjtedyser med tåge. maske "10110" tænder/slukker de enkelte dyser. Parametre: dyser=8, afstand=40, hoejde=90, maske="", taend=1, farve="kemi"
- `ring`: Pulserende ring der fremhæver noget, med valgfri etiket under. Parametre: r=46, etiket="", farve="ukrudt", vis=1, str=24
- `prikker`: Kortnåle (form: naal) eller runde prikker (form: prik), fx jordprøver eller dråber. punkter: [[x,y],...] eller gitter: [kol, raek, w, h]. vis får dem til at poppe op én for én. Parametre: punkter=[], gitter=null, vis=1, farve="signal", nummer=true, r=15, froe=3, form="naal"
- `zonekort`: Mark set oppefra som gitter. lag: tom, ndvi, ukrudt, jord, behov. vis fejer laget ind diagonalt. Øverste venstre hjørne i (x, y). Parametre: kol=24, raek=12, w=1200, h=600, froe=7, lag="ndvi", vis=1, taerskel=0.5, legende=true
- `sproejtekort`: Sprøjte der kører marken igennem oppefra. styring: fuld, sektion eller dyse. koer (0-1) er hvor langt den er nået. Parametre: kol=24, raek=12, w=1200, h=600, froe=7, taerskel=0.5, koer=0, styring="dyse", bom=4, sektion=2, info=true
- `roedder`: Rodnet der vokser ned fra (x, y), fx under en plante. dybde og bredde i verdensenheder, grene = sidegrene, knolde = små knolde på rødderne (kløverens rodknolde). vis får rødderne til at vokse. Parametre: dybde=260, bredde=240, grene=6, knolde=0, froe=4, tyk=8, farve="straa2", knoldfarve="data3", vis=1
- `skala`: Vandret skala med farveforløb og en markør, fx pH 0-14. vaerdi kan være et udtryk, så markøren glider. farver: liste af farvenøgler fra venstre mod højre. etiketter: [[værdi, "tekst"], ...] under skalaen. Midten af skalaen ligger i (x, y). Parametre: min=0, max=14, vaerdi=7, w=800, h=44, trin=1, decimaler=1, enhed="", titel="", farver=["data1","data3","data5"], etiketter=[], str=24, vis=1
- `krystal`: Ionkrystal som gitter af to ioner på skift, fx salt (a: Na+, b: Cl-). kol × raek ioner med midten i (x, y). oploes (0-1) lader ionerne løsne sig udefra og drive væk, som når salt opløses i vand. Parametre: a="Na+", b="Cl-", kol=5, raek=5, r=18, afstand=2.5, oploes=0, spred=9, froe=2, ladning=true, vis=1
- `flow`: Noget der strømmer langs en rute: strøm i ledninger (form: elektron), vand i rør (draabe), data i kabler (pakke), varme eller blod (prik), retning (pil). Former: elektron, prik, draabe, pakke, pil. punkter er verdenskoordinater (x og y er 0) som i sti, eller henvisninger som "bat.plus". rute: vinkel (lodret først) eller vandret (vandret først) trækker ledningen med rette knæk, så to punkter er nok. leder: true tegner ledningen/røret (tyk, lederfarve). fart er enheder pr. sekund (negativ = baglæns, 0 = står stille). flyd (0-1) styrer hvor stor en del af partiklerne der løber, så strømmen kan tændes og slukkes. vis tegner ledningen frem. Parametre: x=0, y=0, punkter=[[0,0],[400,0]], rute="lige", leder=true, tyk=16, lederfarve="metal2", farve="stroem", form="elektron", antal=12, fart=120, r=9, flyd=1, vis=1
- `boelge`: Bølge fra fra til til (verdenskoordinater, x og y er 0): lyd, lys, radio, vandbølger, svingninger. amplitude og boelgelaengde i enheder, fart = bølgelængder pr. sekund (0 = står stille). vis tegner bølgen frem fra start. Parametre: x=0, y=0, fra=[0,0], til=[600,0], amplitude=40, boelgelaengde=120, fart=1, farve="signal", bredde=6, vis=1
- `maaler`: Rund måler med nål (speedometer, voltmeter, tryk, temperatur). vaerdi kan være et udtryk, så nålen følger en skyder. Midten (nålens akse) ligger i (x, y). farver går fra lav til høj. Parametre: min=0, max=100, vaerdi=50, r=120, enhed="", etiket="", decimaler=0, farver=["data5","data3","data1"], str=30, vis=1
- `port`: Logisk port med standardsymbol: type OG, ELLER, IKKE, XOR, NAND, NOR. a og b er indgange (0 eller 1, gerne udtryk); udgangen regnes ud. Ledninger med 1 lyser (farve), 0 er grå. Midten i (x, y); indgange i (x-80, y-20) og (x-80, y+20) (IKKE: (x-80, y)), udgang i (x+80, y) ved skala 1, så flow-ledninger kan sættes på. Parametre: type="OG", a=0, b=0, farve="stroem", etiket=true, vis=1
- `gloed`: Blødt lysskær (radial glød) med midten i (x, y), fx en pære der tænder (læg den ved pærens anker lys), en skærm eller en stjerne. styrke 0-1 tænder og slukker; puls får lyset til at blafre/pulsere. Parametre: r=110, farve="lys", styrke=1, puls=0
- `kontakt`: Afbryder (kontakt) mellem to poler: taendt 0 = åben (armen løftet), 1 = lukket. Glider mellem trin. Polerne ligger i (x - laengde/2, y) og (x + laengde/2, y), så flow-ledninger kan sættes på; lad flyd følge taendt. Parametre: taendt=0, laengde=90, farve="metal2", vis=1
- `cirkel`: Cirkel- eller donutdiagram for andele. data: [{etiket, vaerdi, farve}] (vaerdi kan være et udtryk). hul (0-0.8) laver en donut. enhed: "%" viser andelen i procent, ellers selve værdien med enheden. vis tegner sektorerne frem med uret. Midten i (x, y). Parametre: data=[], r=180, hul=0, enhed="%", decimaler=0, etiketter=true, str=26, vis=1
- `tidslinje`: Vandret tidslinje med begivenheder: [{aar, tekst}]. Akse fra -w/2 til w/2 med midten i (x, y); fra og til er årene i enderne (standard: første og sidste begivenhed). vis tegner aksen og begivenhederne frem fra venstre. markoer: et år (gerne et udtryk), hvor en trekant står. Parametre: begivenheder=[], w=1200, fra=null, til=null, markoer=null, str=24, farve="pil", vis=1
- `sammenlign`: To kolonner side om side, fx før/efter eller A/B. titler: [venstre, højre], venstre og hoejre: lister af linjer (tekst med {udtryk} er ok). fremhaev: [linjenumre fra 0], som får en farvet baggrund på begge sider. vis tegner venstre side frem først og så højre. Midten i (x, y). Parametre: titler=["Før","Efter"], venstre=[], hoejre=[], fremhaev=[], w=900, h=380, farver=["data2","data5"], str=26, vis=1
- `tabel`: Tabel med kolonner (overskrifter, også med {udtryk}) og raekker: [[celle, ...], ...]. Celler kan være tal eller tekst med {udtryk}, så de følger skydere. fremhaev: [rækkenumre fra 0]. vis viser rækkerne én efter én. Midten i (x, y). Parametre: kolonner=[], raekker=[], fremhaev=[], w=760, str=26, decimaler=0, farve="panel", vis=1
- `zone`: Område eller grænse om en gruppe af figurer: VNet, subnet, region, ressourcegruppe, Kubernetes-klynge eller tillidsgrænse. Stiplet ramme med let fyld og en titel-fane øverst til venstre. Læg den først i figurer, så den ligger bagerst. Midten i (x, y); w og h kan glide mellem trin. vis toner den frem. Parametre: w=600, h=360, titel="", farve="kemi", fyld=0.12, stiplet=true, str=24, vis=1
- `kode`: Kodevindue (editor eller terminal) med linjer, der skrives frem: konfiguration, Dockerfile, YAML, SQL, kommandoer eller logs. linjer: [tekst, ...], titel står i vinduets top (fx et filnavn). vis (0-1) skriver linjerne frem tegn for tegn. fremhaev: [linjenumre fra 0] får en lys baggrund og kan skifte mellem trin. Linjer med # eller // forrest er kommentarer. Tekst med {udtryk} udfyldes; skriv {{ og }} for krøllede parenteser. Midten i (x, y). Parametre: linjer=[], titel="", w=620, str=24, fremhaev=[], vis=1

## Bevægelse
- Effekter (på alle figurer og elementer): `hop`, `ryst`, `pulser`, `drej`, `vip`, `blink`. Skriv `effekt: pulser` eller `effekt: {type: hop, styrke: 1, fart: 1}`, og `effekt: ingen` stopper den.
- Ind og ud i et trin: `ind:`/`ud:` `venstre`, `hoejre`, `op`, `ned`, `skala`. `forsinkelse: 0-1` og `gentag: {forskyd: 0.1}` forskyder.
- Blødhed (`blid`) pr. trin eller figur: `inud`, `ind`, `ud`, `lineaer`, `spring`.
- Sceneskift (`ind` på scenen): `fade`, `zoom`, `panorer`, `ingen`.

## Baggrunde
- `mark` (lade=true, sol=true): Mark med bakker, himmel, sol og skyer (sol: false fjerner solen, fx til figuren sol); himlen fortsætter op i rummet (y -4200). Jorden ved y 700.
- `kort` (mark=[200,130,1200,620], lade=true): Mark set oppefra med træer og vej.
- `jordprofil` (grundvand=null): Snit gennem jorden: græs ved y 262, muld, jordlag og sten; grundvand: y giver et vandlag.
- `flad` (farve="himmel2"): Rolig ensfarvet flade (standard). Godt til diagrammer, molekyler og alt det abstrakte.
- `rum`: Verdensrummet med stjerner og Jorden.
- `stald`: Inde i en stald: bjælker, vindue og halm på gulvet (y 680).
- `by`: By med huse og vinduer i to lag, fortov og vej ved y 700.
- `inde` (vindue=true, bord=false, tavle=false, hylder=false): Et rum indendørs: væg, gulv ved y 700; vindue, bord (bordplade y 520), tavle og hylder kan slås til. Klasselokale, kontor, lab, køkken.
- `printplade`: Printkort set oppefra med kobberbaner. Elektronik, chips, data.
- `kyst` (hav=1000): Strand med hav fra x = hav og ud; sand og vand ved y 700.
