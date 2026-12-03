# Babapapa explainer-motor

Et lokalt system, hvor Claude via en skill hurtigt kan lave interaktive, scroll-animerede explainere med riggede, genbrugelige figurer i en enkel, landbrugsfaglig stil. Resultatet er én selvstændig HTML-fil, der både kan åbnes lokalt uden net og publiceres som Claude-artifact.

## Afklarede beslutninger (bekræftet af brugeren 2026-12-02)

- **Stil:** To skind på samme motor. `papirklip` (C) er standard, `nattemark` (A) er backup. Se `stilgalleri.html` (publiceret: https://claude.ai/artifact/DztmGpbdWbwJ5D933PYBD7). Stilen er original; den må ikke kopiere Kurzgesagts figurer, farver eller motiver.
- **Visning:** Én selvstændig HTML-fil pr. explainer, virker lokalt og som artifact.
- **Navigation:** Scroll styrer animationen flydende; piletaster/klik hopper scene for scene.
- **Figurer:** Et bibliotek i mapper, hvor nye figurer oprettes og gemmes efter behov. Første sæt: mennesker, dyr, mark og planter, maskiner og bygninger, fagdiagrammer.
- **Talebobler:** Skalerer efter indhold.
- **Udtryk:** glad, sur, ligeglad, begejstret på alle figurer med ansigt.
- **Interaktivitet:** Skydere med live tal, klik/hover-detaljer, små quizzer, valg mellem spor.
- **Skill:** Installeres globalt i `C:\Users\ktorp\.claude\skills\`, motor og bibliotek bor i `D:\dev\Babapapa-anim-explainer`.
- **Reference:** Start frisk, intet eksisterende eksempel at matche.

## Arkitektur (besluttet af Claude)

- **Ingen frameworks, ingen runtime-afhængigheder.** Ren JS + SVG. Node 24 bruges kun til build, validering og test (`node --test`).
- **Computeren laver det tunge arbejde, AI'en det kreative.** Claude skriver en historiefil, der henviser til figurer, positurer og udtryk ved navn; et deterministisk build-script tegner, animerer og samler resten. Det sparer tokens som sidegevinst, men lavt token-forbrug er ikke et mål i sig selv (præciseret af brugeren 2026-12-02): historiefilen må være så lang og detaljeret, som en god explainer kræver, og formatet må ikke gøres fattigere for at spare tokens.
- **Mappestruktur:**
  - `engine/` motorens kildekode (renderer, skind, tidslinje, bobler, widgets)
  - `skins/papirklip.json`, `skins/nattemark.json` farver, streg, skygge, baggrund
  - `figures/<kategori>/<navn>.fig.json` én fil pr. figur: former, led, ankerpunkter, udtryk
  - `poses/<rigtype>.json` delte positurer pr. rigtype (`menneske`, `firbenet`, `maskine`)
  - `figures/KATALOG.md` autogenereret, én linje pr. figur; det eneste skill'en læser for at kende biblioteket
  - `explainers/<navn>/story.yaml` historiefiler
  - `dist/<navn>.html` færdige explainere
  - `tools/` `build.mjs`, `validate.mjs`, `catalog.mjs`, `dev.mjs`
  - `skill/` kilden til de globale skills (kopieres til brugerens skills-mappe)
- **HTML-output** skrives uden `<html>/<head>/<body>`-tags og kun med inline CSS/JS, så samme fil opfylder artifact-kontrakten og åbner lokalt.

## For Future Agents
As work proceeds: mark checkboxes `- [x]` as items complete; when a phase is done,
set its status to `Complete` and write its **Phase Summary** (what was done, key
decisions, anything needed to continue with zero context); run the phase's
**Verification Plan** and record the result before moving on. When all phases are
done, fill in **Final Recap** and **Deployment Plan**.

Prototypen i `stilgalleri.html` indeholder allerede en fungerende rig (funktionen `J`, `farmer`, `cow`, `tractor`), fire paletter i `STYLES` og positurerne `hvile`, `vink`, `gaa`, `peg`. Brug den som udgangspunkt, ikke som endeligt format. Svar brugeren på dansk.

## Phase 1: Fundament og formater
Status: Complete

- [x] Kør `git init` i repo-roden, opret `.gitignore` (`node_modules/`, `dist/`) og `package.json` med scripts `build`, `validate`, `catalog`, `dev`, `test`
- [x] Skriv `docs/figurformat.md`: skema for `.fig.json` (felter: `rig`, `size`, `parts` som træ af led med `o` (omdrejningspunkt), `shapes` med farvenøgler i stedet for hex, `anchors` som `hoved`, `mund`, `haand`, `expressions`)
- [x] Skriv `docs/skindformat.md`: farvenøgler, `stroke`, `shadow`, baggrundslag, fonte
- [x] Flyt paletterne C og A fra `stilgalleri.html` til `skins/papirklip.json` og `skins/nattemark.json` med fælles sæt farvenøgler
- [x] Omskriv landmand, ko og traktor fra prototypen til `figures/mennesker/landmand.fig.json`, `figures/dyr/ko.fig.json`, `figures/maskiner/traktor.fig.json`
- [x] Flyt positurerne til `poses/menneske.json` og `poses/firbenet.json` (statiske vinkler plus valgfri svingning: `{led: [vinkel, amplitude, hastighed]}`)
- [x] Skriv `tools/validate.mjs`, der tjekker alle `.fig.json`, skind og positurer mod skemaet og fejler med filnavn og felt

### Verification Plan
- `node tools/validate.mjs` afslutter med kode 0 og udskriver `3 figurer, 2 skind, 2 rigtyper OK`
- Ødelæg midlertidigt en farvenøgle i `ko.fig.json`; `node tools/validate.mjs` skal afslutte med kode 1 og nævne `ko.fig.json` og nøglen. Ret den igen.

### Phase Summary
Repo, `package.json` (build, validate, catalog, dev, new, install-skills, test) og `.gitignore` er på plads. Der er ikke committet noget, fordi brugeren ikke har bedt om det. Formaterne er dokumenteret i `docs/figurformat.md` og `docs/skindformat.md`. Afvigelser fra planen: felterne hedder `hoejde`, `ankre` og `dele` (danske navne), led er `{id, o, indhold}`, og udtryk ligger i motoren (`engine/face.js`) i stedet for i hver figur, så alle figurer får alle 8 udtryk gratis. Valideringen ligger i `tools/lib/validate.js`. Verificeret: `npm run validate` gav `40 figurer, 2 skind, 7 rigtyper, 2 historier OK`, og en ødelagt farvenøgle giver en fejl med filnavn og nøgle (dækket af test).

## Phase 2: Motorens kerne
Status: Complete

- [x] `engine/render.js`: byg SVG fra `.fig.json` + skind (farvenøgler, streg, papirskygge-filter), med unikke id'er pr. instans
- [x] `engine/pose.js`: anvend positur på en rig med blød overgang mellem positurer og løbende svingninger; respekter `prefers-reduced-motion`
- [x] `engine/expression.js`: udtrykkene `glad`, `sur`, `ligeglad`, `begejstret` som udskiftelige øjne/bryn/mund-dele defineret én gang pr. rigtype
- [x] `engine/bubble.js`: taleboble som HTML-lag forankret til en figurs `mund`-anker; bredde og højde følger teksten, halen peger på figuren, boblen holder sig inden for scenen
- [x] `engine/skin.js`: skift skind i en kørende side uden genindlæsning (bruges til A/C-omskifter)
- [x] `test/render.test.mjs` og `test/pose.test.mjs` med `node --test` (ren strenggenerering og vinkelberegning, ingen browser)
- [x] `tools/catalog.mjs`: generér `figures/KATALOG.md` og `dist/katalog.html` (alle figurer i begge skind med positur- og udtryksvælger)

### Verification Plan
- `node --test` afslutter med 0 fejl
- `node tools/catalog.mjs` skriver `dist/katalog.html`; åbn den i browser-panelet, tag ét skærmbillede, og bekræft at landmand, ko og traktor vises i begge skind, at de fire udtryk skifter ansigt, og at konsollen er uden fejl
- I kataloget: en boble med 3 ord og en med 40 ord har tydeligt forskellig størrelse og ingen afskåret tekst

### Phase Summary
Kernen er opdelt i `engine/vnode.js` (virtuelle noder til streng eller DOM med refs), `skin.js`, `figure.js` (render), `face.js` (udtryk og blink), `pose.js` (positurer, svingning, spin og blending), `bubble.js` (placering og markdown) og `catalog.js`. Skindskift sker live i den kørende side og huskes i localStorage. `prefers-reduced-motion` stopper bevægelse. Kataloget (`npm run catalog`) skriver `figures/KATALOG.md` og `dist/katalog.html` med alle figurer, positurer, udtryk og elementer i begge skind. Verificeret i browser-panelet: ingen konsolfejl, og boblerne vokser med teksten.

## Phase 3: Historieformat, scroll og build
Status: Complete

- [x] Skriv `docs/historieformat.md`: `story.yaml` med `titel`, `skin`, `scener[]`; hver scene har `baggrund`, `figurer` (navn, plads, positur, udtryk), `tekst`, `bobler` og `trin` (nøglepunkter 0-1 hvor figurer flytter sig, skifter positur/udtryk, tekst toner ind)
- [x] Vælg og vendor en minimal YAML-parser i `tools/` (ingen runtime-afhængighed i output), eller definér et JSON-kompatibelt undersæt; dokumentér valget
- [x] `engine/timeline.js`: scenefremdrift 0-1 ud fra scrollposition på en sticky scene; interpolation af position, skala, gennemsigtighed og positur mellem trin
- [x] `engine/nav.js`: piletaster, mellemrum og klik hopper til næste/forrige trin med blød scroll; fremdriftsprikker i siden
- [x] `engine/scenery.js`: genbrugelige baggrunde (`mark`, `stald`, `jordprofil`, `himmel`) tegnet fra skindets farver
- [x] `tools/build.mjs <navn> [--skin nattemark]`: validér historien, saml motor + kun de brugte figurer + skind i én fil `dist/<navn>.html` efter artifact-kontrakten (`<title>`, ingen eksterne kald, tema-uafhængigt ensartet udtryk, 16 px sidemargen, virker ved 400 px bredde)
- [x] Fejl i historien giver danske, præcise beskeder: ukendt figur/positur/udtryk med forslag til nærmeste navn
- [x] `tools/dev.mjs <navn>`: lokal server der genbygger og genindlæser ved ændringer i historie, figurer eller skind
- [x] Skriv `explainers/demo-mini/story.yaml` (3 scener: landmand vinker, ko går ind, boble med tekst)

### Verification Plan
- `node tools/build.mjs demo-mini` afslutter med kode 0 og skriver `dist/demo-mini.html` under 300 KB
- `node --test` dækker tidslinje-interpolation (fremdrift 0, 0.5, 1 giver forventede værdier)
- Åbn `dist/demo-mini.html` i browser-panelet: scroll gennem alle scener, tryk pil ned tre gange, og bekræft via skærmbillede og konsol at scenerne skifter og at der ingen fejl er
- `node tools/build.mjs demo-mini --skin nattemark` giver samme historie i det mørke skind
- En historie med en ukendt figur `koo` fejler med en besked, der foreslår `ko`

### Phase Summary
Historier er YAML med en egen lille parser (`tools/lib/yaml.js`, ingen runtime-afhængighed). `engine/story.js` normaliserer historien og giver danske fejl med "mente du"-forslag (levenshtein). `timeline.js` styrer trin, vægt, overgang, interpolation, fletning af objekter og `langs`-ruter. `runtime.js` står for sticky scener, scroll, piletaster, prikker, knapper, bobler, detaljer, widgets og skind. Baggrundene er mark, kort, jordprofil, flad, rum og stald. Verden er 1600×900, og himlen går til y -4200, så kameraet kan panne fra jord til rum med parallakse. `tools/dev.mjs` genbygger og genindlæser. Verificeret: `demo-mini` bygger (104 KB), piletaster og scroll virker, og `koo` foreslår `ko` (test).

## Phase 4: Interaktive byggeklodser
Status: Complete

- [x] `engine/vars.js`: historievariabler og små udtryk (`antal: n / 20`), som figurantal, søjlehøjder, tællere og tekst kan bindes til
- [x] Widget `skyder`: mærkat, enhed, min/max/trin; opdaterer bundne elementer live
- [x] Widget `detalje`: klik eller hover på en figur åbner en forklaringsboble; virker med tastatur og på touch
- [x] Widget `quiz`: spørgsmål med 2-4 svar; rigtige/forkerte svar udløser udtryk (`glad`/`sur`) på en valgt figur og en kort forklaring
- [x] Widget `spor`: valg mellem scenarier (fx konventionel/økologisk), der afgør hvilke efterfølgende scener der vises
- [x] Fagdiagram-dele: `pil`, `kredsloeb` (noder + animerede pile), `soejle`, `taeller`, `molekyle` (CO2, CH4, NH3, N2O, H2O)
- [x] Udvid `docs/historieformat.md` og `validate.mjs` med alle widgets
- [x] `explainers/demo-interaktiv/story.yaml`, der bruger hver widget mindst én gang

### Verification Plan
- `node --test` dækker udtryksberegning i `vars.js` og sporvalg (hvilke scener der er aktive)
- `node tools/build.mjs demo-interaktiv` afslutter med kode 0
- I browser-panelet: flyt skyderen og bekræft at et bundet tal ændrer sig; svar forkert og rigtigt i quizzen og bekræft udtryksskift; vælg begge spor og bekræft forskellige scener; konsollen er uden fejl

### Phase Summary
Variabler, `beregn` og udtryk (`=expr` i værdier, `{expr}` i tekst, `fmt` med dansk talformat) ligger i `engine/expr.js`. Widgets ligger i `engine/widgets.js`: skyder, quiz (med reaktion på en figurs udtryk) og spor (sætter en variabel, og scener med `kun:` vises og skjules). `detalje:` gør figurer klikbare og fokuserbare. Elementerne ligger i `engine/elements.js`: tekst, boks, pil, sti, taeller, soejler, kurve, molekyle, kredsloeb, regn, straale, signal, spray, ring, prikker, zonekort, sproejtekort og afgroede. Der blev ikke lavet en separat `demo-interaktiv`, fordi præcisionssprøjtnings-historien bruger alle widgets (skyder, 2 quizzer, spor og 3 detaljer). Verificeret i browser-panelet: skyderen ændrer tal og søjler live, sporvalget ændrer turen, og quizzen skifter udtryk.

## Phase 5: Figurbibliotek, første sæt
Status: Complete

- [x] Mennesker (rig `menneske`): landmand, landmand 2 (anden krop/hat), rådgiver/konsulent, dyrlæge, barn
- [x] Positurer til `menneske`: `hvile`, `vink`, `gaa`, `peg`, `taenk`, `juble`, `baer`, `sid`
- [x] Dyr: ko, kalv, gris, får, høne (rig `firbenet`/`fugl`), regnorm, bi
- [x] Positurer til `firbenet`: `hvile`, `gaa`, `graes`, `kig`
- [x] Mark og planter: korn, majs, roe, kløver, træ, jordprofil med rødder, sol, sky, regn
- [x] Maskiner og bygninger: traktor, mejetærsker, gyllevogn, sprøjte, stald, silo, biogasanlæg
- [x] Hver figur får `anchors` og, hvis den har ansigt, de fire udtryk
- [x] Skriv `docs/ny-figur.md`: opskrift på at tilføje en figur (kopiér nærmeste skabelon, genbrug rigtype, kør validate + catalog)
- [x] Kør `node tools/catalog.mjs` og gennemgå hele kataloget i begge skind

### Verification Plan
- `node tools/validate.mjs` afslutter med kode 0 og tæller mindst 28 figurer
- `figures/KATALOG.md` nævner hver figur med rigtype, positurer og udtryk
- Skærmbillede af `dist/katalog.html` i begge skind: ingen figur har dele uden for sin ramme, og konsollen er uden fejl

### Phase Summary
Registret har 40 figurer i 6 kategorier: 6 mennesker, 7 dyr, 7 planter, 3 natur, 12 maskiner og redskaber (bl.a. drone, drone_oppefra, satellit, jordbor, sprøjte i frontvisning og tablet) og 5 bygninger. Der er 7 rigs (menneske, firbenet, fugl, maskine, flyver, plante, orm) med 42 positurer i alt, fx `kig_op`, `bor`, `scan`, `ryst` og `visne`. De fleste figurer er genereret af små Python-scripts; kun landmand, ko og traktor er håndskrevne. `docs/ny-figur.md` beskriver opskriften. Verificeret: validate er OK, og KATALOG.md lister rig, positurer og udtryk.

## Phase 6: Skills og demo-explainer
Status: Complete

- [x] `skill/explainer/SKILL.md`: arbejdsgang = læs `figures/KATALOG.md` og `docs/historieformat.md`, skriv `story.yaml`, kør build, vis resultat, tilbyd publicering som artifact. Forbyder at skrive SVG/JS i hånden.
- [x] `skill/explainer/snydeark.md`: historieformatet på én side med ét komplet eksempel
- [x] `skill/figur/SKILL.md`: arbejdsgang for ny figur efter `docs/ny-figur.md`, så manglende figurer oprettes og gemmes i biblioteket
- [x] `tools/install-skills.mjs`: kopiér begge skills til `C:\Users\ktorp\.claude\skills\` med absolut sti til repoet
- [x] Lav en rigtig explainer med motoren. Brugerens /goal erstattede kvælstof-emnet med **præcisionssprøjtning** (satellit, drone, jordprøver), se `explainers/praecisionssproejtning/story.yaml`
- [x] Notér til orientering i Phase Summary, hvor meget Claude selv måtte skrive og læse for at lave den. Der er ingen token-grænse; pointen er kun at tjekke, at det tunge arbejde faktisk lå hos build-scriptet
- [x] Publicér demoen som artifact, og åbn samme fil lokalt
- [x] Skriv `README.md`: sådan laver du en explainer, skifter skind, tilføjer figur

### Verification Plan
- `node tools/install-skills.mjs` afslutter med kode 0, og `ls ~/.claude/skills` viser `explainer` og `figur`
- `node tools/build.mjs kvaelstof` og `node tools/build.mjs kvaelstof --skin nattemark` afslutter begge med kode 0
- `node --test` og `node tools/validate.mjs` afslutter med kode 0
- Demoen i browser-panelet ved 400 px og 1280 px bredde: ingen vandret scroll, alle scener nås med piletaster, konsollen er uden fejl
- Den publicerede artifact-URL åbner og viser samme indhold som den lokale fil

### Phase Summary
Skillsene er `skill/explainer/SKILL.md` + `snydeark.md` og `skill/figur/SKILL.md`. De er installeret med `npm run install-skills` i `C:/Users/ktorp/.claude/skills/` med absolut repo-sti. Snydearkets eksempel er bygget fejlfrit som en rigtig historie. Explaineren `praecisionssproejtning` har 12 scener og 40 trin: marken, kamera-pan op til satellitten, NDVI-kort, drone, ukrudtskort, jordprøver, jorden, kortene lægges sammen, dyserne (sektion eller dyse), sprøjteturen (styres af spor-valget), regnestykke med skyder, og gevinst med quiz. Ny motorfunktionalitet undervejs: `langs`-ruter, `afgroede`-element, `ryst`-positur, runde prikker, `kontur`-former, kontrol af reserverede id'er, viewport-meta, widgets nederst til venstre ved `tekstplads: venstre`, og talebobler ankret ved `top`. Arbejdsdelingen holdt: Claude skrev kun YAML (ca. 650 linjer) og registertilføjelser, mens build-scriptet laver de 143 KB HTML. Verificeret: `npm test` gav 89/89 og 100 % linjer, grene og funktioner. Begge skind bygger. Browser-panelet ved 1200 px og 390 px viste ingen vandret scroll og ingen konsolfejl.

## Final Recap
Systemet er færdigt. Det består af en afhængighedsfri motor (`engine/`), et figurregister (40 figurer, 7 rigs, 42 positurer, 2 skind), værktøjer (build, dev, validate, catalog, new, install-skills), dokumentation (`docs/`, `README.md`) og to globale Claude-skills (`explainer`, `figur`). En explainer er én `story.yaml`. Motoren laver animation, kamera, bobler, widgets og validering og skriver én selvstændig HTML-fil, der virker lokalt og som artifact. Testsuiten (89 tests) kræver 100 % coverage af `engine/` og `tools/lib/`. Den første serie, *Sprøjt kun dér, hvor ukrudtet står* (præcisionssprøjtning med satellit, drone og jordprøver), ligger i `dist/praecisionssproejtning.html` og `dist/praecisionssproejtning-nattemark.html`.

## Deployment Plan
1. `npm test` skal give 0 fejl og 100 %, og `npm run validate` skal være OK.
2. `npm run install-skills` er allerede kørt. Kør den igen, hvis repoet flytter, eller hvis skills ændres.
3. Byg med `npm run build -- <navn>` (og evt. `--skin nattemark`). Filen i `dist/` kan sendes, åbnes lokalt eller publiceres som Claude-artifact uden ændringer.
4. Ny explainer: bed Claude om "en explainer om X". Skillen `explainer` gør resten, og manglende figurer tilføjes registret via `figur`.
5. Versionsstyring: repoet er `git init`'et, men intet er committet. Commit, når brugeren ønsker det (`dist/` er i `.gitignore`).
