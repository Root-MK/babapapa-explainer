# IT-figurer: sådan forklarer du IT, arkitektur og systemdesign

Denne guide er til explainere om software, cloud og arkitektur: hvordan en request finder vej, hvorfor der er en cache, hvad en kø løser, hvor hemmelighederne ligger, og hvordan kode kommer i drift. Den er skrevet til både mennesker og skillen `explainer`.

Se dem i brug:

- [`explainers/it-byggeklodser`](../explainers/it-byggeklodser/story.yaml): alle figurer og elementer, kategori for kategori, med navnet under hver. Brug den som visuelt opslag.
- [`explainers/systemdesign`](../explainers/systemdesign/story.yaml): en hel webshop sat sammen (DNS, Front Door, WAF, VNet, containere, cache, database, kø, funktion, Key Vault, pipeline og review-tjekliste).

## Opskriften

1. **Find rejsen.** Skriv den vej, data tager, som en sætning: "browser → Front Door → WAF → load balancer → container → cache → database". Hver pil bliver et `flow`, og hvert led bliver et eller to trin.
2. **Én ting pr. trin.** Et trin tænder ét flow, viser én ny figur eller ændrer ét udtryk. Svarer trinnets tekst på "hvorfor er den her?", er det godt.
3. **Zoner først.** Grænser (region, VNet, subnet, tillidsgrænse) er `zone`-elementer. De står først i `figurer`, så de ligger bagerst, og de tegnes frem i det første trin.
4. **Forbind med ankre.** Alle IT-figurer har `venstre`, `hoejre`, `top` og `bund`. Skriv `punkter: [lb.ud1, c0.venstre]` og `rute: vandret`. Regn aldrig koordinater ud.
5. **Skjul ledninger, til de bruges.** Giv hvert flow `flyd: 0, vis: 0`, og tænd det med `{flyd: 1, vis: 1}`. Ellers står der grå rør over det hele fra første trin.
6. **Lad ansigterne fortælle.** Database, cache, container, funktion, mikrotjeneste, firewall, bot og bug har ansigter. En overbelastet database er `bekymret`, en blokeret angriber `sur`, og en ny container `begejstret`.
7. **Tjek og se.** `bp tjek <navn>`, `bp tjek <navn> mobil` og `bp ark <navn> stor`. Kig især efter flows, der krydser figurer, og tekst i tabeller.

## Figurerne

### Netværk og kant (`netvaerk`)

| figur | engelsk | hvad den er | ekstra ankre | ansigt | bevægelse |
|---|---|---|---|---|---|
| `api_gateway` | `api_gateway` | API-gateway, fx Azure API Management eller Kong: billetbod med bom, der tjekker nøgler og kvoter. Bommen går op med positur foldet og ned med stille. | – | – | foldet (bommen op), stille (ned) |
| `cdn` | `cdn` | CDN (indholdsnetværk): globus med kant-lokationer rundt om, der gemmer kopier tæt på brugerne. | – | – | – |
| `dns` | `dns` | DNS: vejskilt, der oversætter et navn til en IP-adresse (app.dk → 10.0.0.4). | – | – | – |
| `frontdoor` | `front_door` | Global indgang ved kanten af nettet, fx Azure Front Door eller CloudFront: port i en bue med en globus over. Fordeler trafik til den nærmeste region. | globus | – | – |
| `internetsky` | `internet` | Internettet: stor blå sky med www. Brug den som "resten af verden" uden for dit system. | – | – | – |
| `loadbalancer` | `load_balancer` | Load balancer, fx Azure Load Balancer eller Application Gateway: kasse, der deler trafikken ud på flere servere. | ud1, ud2, ud3 | – | – |
| `netswitch` | `network_switch` | Netværksswitch: lang flad boks med porte og lamper, hvor serverne sættes i. | – | – | – |
| `router` | `router` | Router eller wifi-router: flad boks med antenner og blinkende lamper. Sender pakker videre mellem net. | – | – | – |
| `vpn` | `vpn` | VPN eller privat forbindelse, fx Azure VPN Gateway eller ExpressRoute: tunnel med hængelås foran. Krypteret trafik mellem kontor og sky. | – | – | – |
| `webhook` | `webhook` | Webhook: en krog, der kalder et andet system, når noget sker (fx et push til GitHub eller en betaling). | – | – | – |

### Sikkerhed og identitet (`sikkerhed`)

| figur | engelsk | hvad den er | ekstra ankre | ansigt | bevægelse |
|---|---|---|---|---|---|
| `certifikat` | `certificate` | Certifikat (TLS/SSL): dokument med rødt segl og bånd. Beviser, at en server er den, den siger. | – | – | – |
| `firewall` | `firewall` | Firewall, fx Azure Firewall eller en NSG: murstensmur med flammer og ansigt. Stopper trafik, reglerne ikke tillader. | – | ja | – |
| `identitet` | `identity` | Identitet og login, fx Microsoft Entra ID, Okta eller OAuth: ID-kort med billede, navn og roller. | – | – | – |
| `laas` | `lock` | Hængelås: kryptering, TLS/HTTPS, låst adgang. | – | – | – |
| `noegle` | `key` | Nøgle: API-nøgle, adgangsnøgle, hemmelighed eller krypteringsnøgle. | – | – | – |
| `noegleboks` | `key_vault` | Boks til hemmeligheder, fx Azure Key Vault eller HashiCorp Vault: pengeskab med drejeskive (snurrer i positur arbejd) og en nøgle på låget. | – | – | arbejd (skiven drejer) |
| `token` | `token` | Adgangstoken, fx en JWT: billet i tre farvede dele (header, payload, signatur), der sendes med hvert kald. | – | – | – |
| `waf` | `waf` | Web Application Firewall (WAF), fx i Application Gateway eller Front Door: skjold med </>, der stopper angreb som SQL-injection. | – | – | – |

### Klienter, compute og AI (`it`)

| figur | engelsk | hvad den er | ekstra ankre | ansigt | bevægelse |
|---|---|---|---|---|---|
| `ai_model` | `ai_model` | AI-model eller sprogmodel (LLM), fx Azure OpenAI eller Claude: lilla kvadrat med et lille neuralt netværk og en gnist. | – | – | – |
| `api` | `api` | API eller endpoint (REST, GraphQL): stikkontakt-plade med { } og API. Det sted, andre systemer kobler sig på. | – | – | – |
| `bot` | `bot` | Chatbot eller AI-agent: lille robot med antenne og ansigt. Sæt effekt blink på antennen ved at lægge en gloed ved ankeret antenne. | antenne | ja | – |
| `browser` | `browser` | Webbrowser med faner, adresselinje og en side: frontend, webapp eller SPA set fra brugeren. Anker skaerm er sidens midte. | skaerm | – | – |
| `container` | `container` | Container (fx Docker, Azure Container Apps): orange skibscontainer med ribber og ansigt. Samme pakke kører ens overalt. | – | ja | – |
| `desktop` | `desktop` | Stationær computer med skærm, fod og tastatur: klient, arbejdsstation eller udviklerens maskine. | skaerm | – | – |
| `funktion` | `function` | Serverless-funktion, fx Azure Functions eller AWS Lambda: gul kugle med lyn og ansigt mellem krøllede parenteser. Kører kun, når der sker noget. | – | ja | – |
| `gpu` | `gpu` | Grafikkort (GPU) til AI-træning og beregninger: kort med to blæsere (snurrer i positur koer) og guldkontakter. | – | – | koer (blæserne) |
| `iot` | `iot` | IoT-enhed eller sensor (fx med Azure IoT Hub): lille boks med display, antenne og signal. | antenne | – | – |
| `klynge` | `cluster` | Container-klynge, fx Kubernetes/AKS: kontrolplan øverst, der styrer tre noder på en fælles platform. | – | – | – |
| `mikrotjeneste` | `microservice` | Mikrotjeneste eller backend-service: grøn sekskant med ansigt og et tandhjul, der snurrer i positur koer eller arbejd. | – | ja | koer, arbejd (tandhjulet drejer) |
| `pod` | `pod` | Kubernetes-pod: kapsel med to små containere, der deles om netværk og lager. | – | – | – |
| `tandhjul` | `gear` | Tandhjul: konfiguration, indstillinger, en proces der kører. Snurrer i positur koer eller arbejd. | – | – | koer, arbejd |
| `vm` | `vm` | Virtuel maskine (VM), fx en Azure VM eller EC2: server i en stiplet ramme, der viser, at den kører på delt hardware. | – | – | – |
| `webapp` | `web_app` | Webapp eller webserver, fx Azure App Service eller Static Web Apps: blå server med et browservindue på fronten. | – | – | – |

### Data og beskeder (`data`)

| figur | engelsk | hvad den er | ekstra ankre | ansigt | bevægelse |
|---|---|---|---|---|---|
| `backup` | `backup` | Backup og gendannelse: harddisk med en cirkelpil rundt om. Snapshot, geo-redundans, restore. | – | – | – |
| `besked` | `message` | Besked eller hændelse som kuvert med rødt segl: en request, et event eller en mail. Lille, så den kan flyttes langs en rute (langs). | – | – | – |
| `cache` | `cache` | Cache i hukommelsen, fx Redis: lille orange cylinder med lyn og ansigt. Hurtig, men glemmer ved genstart. | – | ja | – |
| `database` | `sql_database` | Database (SQL), fx Azure SQL, PostgreSQL eller SQL Server: blå cylinder med skiver og ansigt. | – | ja | – |
| `datavarehus` | `data_warehouse` | Datavarehus og analyse, fx Synapse, Fabric, Databricks eller BigQuery: lagerhal med søjlediagram på facaden. | – | – | – |
| `eventbus` | `event_bus` | Event-bus eller topic, fx Azure Event Grid, Event Hubs eller Kafka: én hændelse ind, sendt videre til mange abonnenter. | ud1, ud2, ud3 | – | – |
| `fil` | `file` | Fil eller dokument (konfiguration, logfil, CSV, YAML) med foldet hjørne og tekstlinjer. | – | – | – |
| `koe` | `queue` | Beskedkø, fx Azure Service Bus, Storage Queue, RabbitMQ eller SQS: gennemsigtigt rør med kuverter i rækkefølge. | – | – | – |
| `lager` | `blob_storage` | Blob-/objektlager, fx Azure Storage eller S3: blå kasse fuld af filer, billeder og videoer. | – | – | – |
| `nosql` | `document_db` | Dokumentdatabase (NoSQL), fx Cosmos DB eller MongoDB: stak af JSON-dokumenter med { } på en lilla sokkel. | – | – | – |
| `soeg` | `search` | Søgeindeks, fx Azure AI Search eller Elasticsearch: dokument med et forstørrelsesglas. | – | – | – |

### Udvikling og drift (`drift`)

| figur | engelsk | hvad den er | ekstra ankre | ansigt | bevægelse |
|---|---|---|---|---|---|
| `alarm` | `alarm` | Alarm eller notifikation: klokke med rødt mærke. Giv den effekt ryst, når noget går galt. | – | – | – |
| `bog` | `book` | Dokumentation, runbook eller wiki: åben bog med tekst og et bogmærke. | – | – | – |
| `bug` | `bug` | Fejl i koden (en bug): rød bille med prikker og ansigt. Giv den udtryk sur eller overrasket, og fang den med en test. | – | ja | – |
| `dashboard` | `monitoring` | Overvågning og dashboard, fx Azure Monitor, Application Insights eller Grafana: skærm med kurve, søjler og en måler. | skaerm | – | – |
| `featureflag` | `feature_flag` | Feature flag: flag på en stang med en kontakt i foden. Slå en funktion til og fra uden at udrulle igen. | – | – | – |
| `git` | `git_repo` | Kode-repository, fx Git, GitHub eller Azure Repos: mappe med en gren, der går ud og merges tilbage. | – | – | – |
| `pakke` | `package` | Pakke eller artefakt fra et build: papkasse med tape og etiket (container-image, npm-/NuGet-pakke, release). | – | – | – |
| `pipeline` | `pipeline` | CI/CD-pipeline, fx GitHub Actions eller Azure DevOps: transportbånd, der kører kode fra build til test til udrulning. Rullerne kører i positur koer. | – | – | koer (rullerne) |
| `terminal` | `terminal` | Terminal eller kommandolinje: mørkt vindue med prompt og kommandoer. Brug elementet kode til rigtig tekst. | skaerm | – | – |
| `ur` | `clock` | Ur: tid, latens, timeout eller planlagte job (cron). Viserne snurrer i positur koer (hurtigt) eller arbejd. | – | – | koer, arbejd (viserne) |

Også: `datacenter` (bygninger) til en region eller et datacenter, hvor blæserne drejer i `koer`. `server`, `laptop`, `telefon`, `chip` og `skaerm` (ting og maskiner) passer også ind. Personerne (`person`, `person2`, `ung`, `ingenioer`, `laerer` ...) er brugere, udviklere og driftsfolk. `betalingskort` og `indkoebskurv` (ting) er gode til domæneeksempler som en webshop.

**Ankre:** alle har `top`, `venstre`, `hoejre` og `bund` (midt på hver side). Figurer med ansigt har også `mund` (talebobler). `loadbalancer` og `eventbus` har `ud1`, `ud2` og `ud3` til at fordele til tre modtagere. `browser`, `desktop`, `terminal` og `dashboard` har `skaerm`. `frontdoor` har `globus`, og `bot` og `iot` har `antenne` (læg en `gloed` der).

**Skala:** figurerne er tegnet til `skala: 1` ved 1600 × 900. Fem figurer på en række kræver ca. 300 enheders afstand ved skala 0,8-1,1. Brede figurer (`pipeline`, `datacenter`, `koe`, `internetsky`, `api_gateway`) er 200-280 brede. `besked` og `noegle` er små og kan godt være 1,2-1,5.

## Elementerne til systemer

| element | brug | vigtigste parametre |
|---|---|---|
| `zone` | grænser: region, VNet, subnet, ressourcegruppe, Kubernetes-klynge, tillidsgrænse | `w`, `h`, `titel`, `farve` (fx kemi, data4, atomNa, metal2), `fyld` (0-1), `stiplet`, `vis` |
| `kode` | konfiguration, Dockerfile, Bicep/Terraform, SQL, kommandoer og logs | `titel` (filnavn), `linjer`, `fremhaev: [nr]`, `vis` skriver frem, `w`, `str` |
| `flow` | trafik og data: `form: pakke` for requests og beskeder, `prik` for læsninger, `pil` for retning | `punkter` med ankre, `rute: vandret` eller `vinkel`, `flyd`, `vis`, `fart` |
| `pil` | afhængigheder og "kalder" (statisk) | `fra`, `til` med ankre, `bue`, `stiplet: true` for asynkront |
| `ring` | fremhæv en figur (`etiket: blokeret`) | `ved: waf`, `r`, `farve` |
| `taeller`, `maaler` | målinger: kald pr. sekund, latens, fejlrate, CPU | `vaerdi: "=udtryk"`, `enhed`, `etiket` |
| `tabel` | review-tjekliste, sammenligning af tjenester | `kolonner`, `raekker` (tekst med komma i anførselstegn) |
| `sammenlign` | før/efter-arkitektur, monolit mod mikrotjenester | `titler`, `venstre`, `hoejre`, `fremhaev` |
| `kurve`, `soejler` | belastning over tid, omkostninger | se kataloget |

## Mønstre

### Requestens vej

```yaml
figurer:
  - {id: web, figur: browser, x: 200, y: 600}
  - {id: fd, figur: frontdoor, x: 620, y: 640}
  - {id: app, figur: webapp, x: 1040, y: 620}
  - {id: db, figur: database, x: 1400, y: 640}
  - {id: f1, element: flow, punkter: [web.hoejre, fd.venstre], rute: vandret, form: pakke, flyd: 0, vis: 0}
  - {id: f2, element: flow, punkter: [fd.hoejre, app.venstre], rute: vandret, form: pakke, flyd: 0, vis: 0}
  - {id: f3, element: flow, punkter: [app.hoejre, db.venstre], rute: vandret, form: prik, flyd: 0, vis: 0}
trin:
  - tekst: Browseren sender kaldet til Front Door.
    f1: {flyd: 1, vis: 1}
  - tekst: Front Door sender det videre til appen i den nærmeste region.
    f2: {flyd: 1, vis: 1}
  - tekst: Appen henter data i databasen.
    f3: {flyd: 1, vis: 1}
    db: {udtryk: glad}
```

### Skalering bag en load balancer

`gentag` laver ens kopier (`c0`, `c1`, `c2`), og `ud1`-`ud3` fordeler til dem. En skyder kan styre antallet i teksten:

```yaml
variabler: {brugere: 2000}
beregn: {containere: "max(2, ceil(brugere / 800))"}
figurer:
  - {id: lb, figur: loadbalancer, x: 200, y: 600}
  - {id: c, figur: container, x: 640, y: 470, skala: 0.85, gentag: {antal: 3, dy: 130}}
  - {id: t0, element: flow, punkter: [lb.ud1, c0.venstre], rute: vandret, form: pakke, flyd: 0, vis: 0}
  - {id: t1, element: flow, punkter: [lb.ud2, c1.venstre], rute: vandret, form: pakke, flyd: 0, vis: 0}
  - {id: t2, element: flow, punkter: [lb.ud3, c2.venstre], rute: vandret, form: pakke, flyd: 0, vis: 0}
trin:
  - tekst: "Ved {fmt(brugere)} brugere skal der {containere} containere til."
    widget: {type: skyder, var: brugere, min: 200, max: 8000, trin: 200, etiket: Brugere}
    t0: {flyd: 1, vis: 1}
    t1: {flyd: 1, vis: 1}
    t2: {flyd: 1, vis: 1}
```

### Cache foran databasen

Vis hitraten som et tal, der følger en skyder (`taeller` med `vaerdi: "=db_kald"`), og giv databasen udtrykket `bekymret`, når hitraten er lav. Se scene 3 i `systemdesign`.

### Asynkront med kø og funktion

`koe` har `venstre` (ind) og `hoejre` (ud). En `besked` kan glide hen over køen ved at ændre `x` fra trin til trin, og `funktion` vågner (`ind: skala`, `udtryk: begejstret`), når der er noget at lave. Til hændelser med mange modtagere bruges `eventbus` og `ud1`-`ud3`.

### Hemmeligheder og identitet

Vis den dårlige version først med `kode` (en adgangskode i konfigurationen, `fremhaev: [1]`). Skift så linjen i næste trin (`cfg: {linjer: [...]}`), og vis `identitet` → `token` → `noegleboks` med `pil`. `noegleboks: {positur: arbejd}` drejer skiven.

### Grænser og zero trust

Indlejr zoner, fx en region med et VNet og to subnets. Sæt `firewall` eller `waf` på grænsen, og fremhæv det, der blokeres, med `ring` (`farve: data1, etiket: blokeret`). En `bug` med `udtryk: sur` er en fin angriber.

### Fra kode til drift

`git` → `pipeline` (`positur: koer`) → `pakke` → `klynge` eller `datacenter`. En `bug` med `effekt: ryst` stopper pipelinen (`positur: stille`). `dashboard` og `alarm` (`effekt: ryst`) viser overvågning og rollback.

### Review og beslutninger

`tabel` med kolonnerne egenskab, løsning og spørgsmål fungerer som tjekliste. `sammenlign` viser to arkitekturer side om side, og en `quiz` til sidst tjekker forståelsen.

## Layout

- Verden er 1600 × 900. Med `tekstplads: top` er y 380-880 frit. To rækker figurer ved y ca. 450 og 760 (fødderne) fungerer godt.
- Hold flows vandrette (`rute: vandret`), og læg figurerne, der forbindes, i samme højde, så rørene bliver rette.
- Zoner skal have 40-60 enheders luft rundt om figurerne. Titelfanen sidder øverst til venstre, så sæt ikke en figur lige der.
- Kameraet kan zoome ind på en detalje (`kamera: {x, y, zoom: 1.3}`), men tjek, at figurer i siden ikke ender under tekstkortet.
- Mange ens (replikaer, noder, partitioner): `gentag` med `dx` eller `dy`, og ram dem alle med `c*: {...}`.

## Faldgruber

- **Komma i tabelceller og lister:** `[Tilgængelighed, "Hvad sker der, når én dør?"]`. Uden anførselstegn bliver det to celler (`tabel` giver en fejl).
- **Krøllede parenteser i `kode`:** `{udtryk}` udfyldes, så JSON skrives `{{` og `}}`.
- **Indrykning i `kode`** bevares (mellemrum forrest).
- **Ens navne på figur-id'er:** id'et `db` og figuren `database` er to ting. Id'er bruges i trin, figurnavne i `figur:`.
- **Engelsk:** alle figurer har engelske navne (`load_balancer`, `key_vault`, `queue`, `front_door` ...), og ankrene hedder `left`, `right`, `top`, `bottom`, `out1`-`out3`. Se `figures/CATALOG.md`.

## Mangler der noget?

Lav figuren med skillen `figur` i dit projekts `figures/`. Hold dig til stilen: flade former, skindets farvenøgler, ankrene `venstre`/`hoejre`/`top`/`bund` og gerne et ansigt på "aktører". Brug `bp figurark <navn>` til at se den i begge skind.
