# Babapapa-explainer v2: plugin, mindre håndregning, bedre animation, tosproget

Gør babapapa-explainer til et værktøj, andre kan installere og holde opdateret som Claude Code-plugin (MIT). Målet er, at AI'en regner mindre i hånden, at explainerne animerer bedre og får flere visualiseringer, og at alt virker på dansk og engelsk. Kvaliteten skal sikres automatisk (CI, regression). Til sidst laves en explainer om babapapa-explainer med skillen selv og vises i README.

## For Future Agents
As work proceeds: mark checkboxes `- [x]` as items complete; when a phase is done,
set its status to `Complete` and write its **Phase Summary** (what was done, key
decisions, anything needed to continue with zero context); run the phase's
**Verification Plan** and record the result before moving on. When all phases are
done, fill in **Final Recap** and **Deployment Plan**.

**Kontekst uden forhistorie:**
- Repo: https://github.com/Root-MK/babapapa-explainer (offentligt). Lokalt: `D:\dev\Babapapa-anim-explainer`. Node 20+, ingen afhængigheder.
- `npm test` kræver 100 % coverage (linjer, grene og funktioner) for `engine/**` og `tools/lib/**`. `tools/browser/` og `tools/*.mjs` testes ved brug.
- Motoren er rene ES-moduler i `engine/`, og historier er YAML i `explainers/<navn>/story.yaml`. Registret består af `figures/`, `poses/` og `skins/`, og skills ligger i `skills/` (efter fase 1).
- Værktøjer: `npm run build|tjek|ark|maal|validate|catalog -- <navn>`. Flag skrives `navn=værdi` eller som bare ord, fordi PowerShell æder `--flag`.
- Brugerens beslutninger (2026-12-03):
  - **Brugere:** andre skal kunne installere. Systemet pakkes som Claude Code-plugin under **MIT**, og det skal være let at holde opdateret.
  - **Arbejdsmappe:** brugerens explainere og egne figurer ligger i brugerens projekt. Motoren og de indbyggede figurer kommer fra plugin'et.
  - **Bidrag:** egne figurer forbliver lokale. Der er ingen PR-flow til fællesregistret.
  - **Sprog:** fuldt tosproget, dansk og engelsk. Det gælder sidens tekster, fejl og råd, docs og skills, og engelske aliaser for YAML-nøgler, elementer, parametre, figurer, positurer, udtryk og baggrunde.
  - **README-demo:** en animeret GIF/WebP i README med link til den interaktive version på GitHub Pages. GitHub fjerner scripts og iframes fra README.
  - **Rækkefølge:** explaineren om babapapa-explainer laves *med skillen* til sidst, efter forbedringerne.
  - **Levering (2026-12-03):** ingen commits eller push undervejs. Først når alle faser er lavet og rettet, og en subagent-test har vist, at det virker bedre, committes alt på en gren og pushes som **én PR** med version **0.2.0** (ikke 2.0.0). Pages-deploy og release sker først, når PR'en er merget.
  - **Autoscroll:** en "Auto"-knap på forsiden scroller langsomt gennem explaineren i et tempo, man kan nå at læse og forstå i (fase 3).
- Agentmålinger før v2, til sammenligning:
  - fotosyntese: 230k tokens, inklusive arbejde på motoren
  - forbrænding: 109k
  - kalk: 132k
  - kvælstof: 137k
  - biogas: 125k
  - salt: 150k
  - chip: 119k tokens, 4 builds, 10 tjek-kørsler og 4 ark-kørsler. Det dyreste var at regne ankerkoordinater i hånden og læse kontaktark.

## Phase 1: Fundament: projekt adskilt fra motor, plugin, licens og versionering
Status: Complete

- [x] Indfør to rødder i `tools/lib/registry.js`: `engineRoot` (plugin/repo med `engine/`, `figures/`, `poses/`, `skins/`) og `projectRoot` (brugerens mappe med `explainers/` og valgfri `figures/`, `poses/` og `skins/`). `loadRegistry` fletter dem, og en figur i projektet med samme navn som en indbygget figur skal give en klar fejl.
- [x] Lav ét CLI-indgangspunkt `tools/babapapa.mjs` med underkommandoerne `build`, `new`, `tjek`, `ark`, `maal`, `validate`, `catalog`, `dev` og `video` (fase 7). Det bruger `process.cwd()` som projectRoot og sin egen placering som engineRoot. `package.json` får `"bin": {"babapapa": "tools/babapapa.mjs"}`, og de eksisterende `npm run`-scripts kalder det.
- [x] `gennemgang.mjs` og `maal.mjs` bruger projectRoot til `dist/` og `explainers/` i stedet for den hårdkodede `process.cwd()`-logik.
- [x] `npm run new -- <navn>` i en tom mappe opretter `explainers/<navn>/story.yaml` og en `.gitignore` med `dist/`.
- [x] Plugin: `.claude-plugin/plugin.json` (navn `babapapa-explainer`, version, beskrivelse, forfatter) og `.claude-plugin/marketplace.json`, så `/plugin marketplace add Root-MK/babapapa-explainer` og `/plugin install babapapa-explainer` virker. Skills flyttes til `skills/explainer` og `skills/figur` efter plugin-konventionen og peger på motoren via `${CLAUDE_PLUGIN_ROOT}` i stedet for `{{REPO}}`.
- [x] `npm run install-skills` beholdes som alternativ uden plugin. Det skal virke på Windows, macOS og Linux med rigtige stier og skrive en `.babapapa-version`, så skillen kan se, at installationen er forældet.
- [x] Versionering: `package.json` og `plugin.json` holdes synkrone af `tools/lib/version.js`, `npm run version -- patch|minor|major` opdaterer begge, og `CHANGELOG.md` følger Keep a Changelog. Skillen skriver i sin afrapportering, hvilken motorversion explaineren er bygget med, og den byggede HTML får `<meta name="generator" content="babapapa-explainer X.Y.Z">`.
- [x] Opdatering dokumenteres i README: `/plugin marketplace update babapapa-explainer`, eller `git pull` + `npm run install-skills`. Skillen tjekker ved start `version` mod `CHANGELOG.md` og nævner nye elementer siden sidst.
- [x] `LICENSE` med MIT, copyright Root-MK. Feltet `"license": "MIT"` i `package.json`.
- [x] Tests for flettet register (projektfigur, navnekonflikt, manglende projektmapper), versionssynk og den nye install-logik, så coverage forbliver 100 %.

### Verification Plan
- `npm test`: alle tests består, og coverage er 100 % i alle tre kolonner.
- I en tom temp-mappe: `node D:/dev/Babapapa-anim-explainer/tools/babapapa.mjs new demo` og derefter `... build demo`. Det skal skrive `dist/demo.html` i temp-mappen og ikke i repoet.
- Læg `figures/ting/minfigur.fig.json` i temp-mappen og brug den i `demo`. Build skal lykkes, og `catalog` i temp-mappen skal vise figuren.
- `node -e "const a=require('./package.json'),b=require('./.claude-plugin/plugin.json');process.exit(a.version===b.version?0:1)"` giver exit 0.
- `claude plugin validate .` (eller tilsvarende plugin-tjek) godkender `.claude-plugin/`.

### Phase Summary
- **To rødder:** `tools/lib/roots.js` giver `{engine, project, same}` ud fra én sti eller `{engine, project}`. Alle funktioner i `tools/lib` (registry, build, catalog, dev, scaffold) tager begge former. `run(cmd, argv, io, root, project = root)`.
- **Flettet register:** `loadInto` i `registry.js` sætter `_src: motor|projekt` på skind, rigs og figurer. Samme navn to steder kaster "Navnet X findes to gange: … og projektets …". `pickData` fjerner `_src`.
- **CLI:** `tools/babapapa.mjs` (bin `babapapa`) kører `run` med motor = mappen over filen og projekt = `process.cwd()`. `tjek`, `ark` og `maal` spawner `gennemgang.mjs`/`maal.mjs` med cwd = projekt. De gamle `tools/build.mjs`, `validate.mjs`, `catalog.mjs`, `dev.mjs`, `new.mjs` og `install-skills.mjs` er slettet, og alle `npm run`-scripts kalder `babapapa.mjs`. `catalog` har aliasset `katalog` og skriver `KATALOG.md` i projektets `figures/`.
- **`new`** skriver `.gitignore` med `dist/`, hvis der ikke er en. Skabelonen bruger nu `person` på `flad` med `maalgruppe` og `tema`, ikke landbrug.
- **Plugin:** `.claude-plugin/plugin.json` og `marketplace.json` (plugin `babapapa-explainer`, `source: "./"`). `skill/` er flyttet til `skills/` (`git mv`). Skills bruger `${CLAUDE_PLUGIN_ROOT}`, som ifølge docs udfyldes i SKILL.md, men ikke som miljøvariabel i Bash. Derfor står hele stien i kommandoerne: `node "${CLAUDE_PLUGIN_ROOT}/tools/babapapa.mjs" …` ("bp"). Explainere og nye figurer lægges i brugerens projekt.
- **Manuel install:** `install-skills` kopierer fra `skills/`, erstatter `${CLAUDE_PLUGIN_ROOT}` og `{{REPO}}` med repoets sti (med `/`) og skriver `.babapapa-version`.
- **Version:** `tools/lib/version.js` har `readVersion`, `nextVersion`, `setVersion`, `versionProblems`, `changelogHas` og `changelogLatest`. `babapapa version` viser versionen, det nyeste CHANGELOG-afsnit og en advarsel, hvis de manuelt installerede skills er ældre. `babapapa version patch|minor|major|X.Y.Z` sætter versionen. `validate` i motorens egen mappe melder, hvis package.json og plugin.json er uenige. Versionen er nu **0.1.0** og hæves til 0.2.0 i fase 8. Build skriver `<meta name="generator" content="babapapa-explainer X.Y.Z">`.
- LICENSE (MIT, Root-MK), CHANGELOG.md (Keep a Changelog, `[Unreleased]` samler v0.2), og README har installations- og opdateringsafsnit.
- **Tests:** `test/projekt.test.mjs`. **Verifikation:**
  - `npm test`: 129/129 og 100/100/100.
  - I en temp-mappe gav new, build, catalog og tjek `dist/demo.html` i temp-mappen og intet i repoet, og projektfiguren `minfigur` stod i KATALOG.md.
  - Versionstjekket gav exit 0.
  - `claude plugin validate .` kunne ikke køres, fordi `claude`-CLI'en ikke er på PATH i denne shell. Manifesterne følger i stedet docs' felter og tjekkes af en test. Kør `claude plugin validate .` før PR'en, hvis CLI'en er tilgængelig.

## Phase 2: Mindre håndregning
Status: Complete

- [x] **Ankerreferencer.** Overalt hvor der i dag står et punkt `[x, y]` (`pil.fra/til`, `sti.punkter`, `flow.punkter`, `boelge.fra/til`, `kamera.x/y`), kan man også skrive `"bat.plus"` (figur-id.anker) eller `{ved: "bat.plus", dx: 0, dy: -20}`. Det løses ved kørsel ud fra figurens aktuelle x, y, skala og flip i `engine/timeline.js`, så pile følger figurer, der bevæger sig. Build validerer id og anker med hint.
- [x] **Automatisk ledningsføring.** `flow`, `sti` og `pil` får `rute: lige|vinkel|bue`. `vinkel` laver vandret-lodret-vandret mellem to punkter eller ankre, så kredsløb og diagrammer ikke kræver mellempunkter.
- [x] **`gentag` på figurer og elementer.** `gentag: {antal: 4, dx: 160, dy: 0}` eller `{kol: 5, raek: 5, dx: 50, dy: 50}` udvider til id'erne `p0..pN`. Parametre kan bruge `{i}`, `{kol}` og `{raek}` i udtryk (fx `vis: "=n >= {i}"`, `formel: "={i} % 2 ? 'Cl-' : 'Na+'"`). Trin kan ramme alle med `p*: {vis: 1}` eller én med `p2: {...}`.
- [x] **Farver pr. instans.** `farver: {skjorte: data4, haar: haar2}` på en figur bytter farvenøgler kun for den instans, så én `person` kan blive mange forskellige personer uden nye filer. Valideres mod skindets nøgler.
- [x] **Koordinatoversigt.** `npm run koord -- <navn> [scene]` udskriver hver figurs ankre i verdenskoordinater og hvert elements kasse pr. scene. Den samme tabel skrives som kommentar i `dist/<navn>.koord.txt` ved build.
- [x] **Placering i forhold til tekstfeltet.** `tekstplads: auto` vælger den side (bund, top, venstre, højre), hvor tekstkortet dækker mindst af figurerne i trinnet. Det beregnes ved build ud fra kasser, ikke i browseren.
- [x] Opdatér `docs/historieformat.md`, snydearket og skillens "visuelle ordbog" med ankerreferencer, `rute`, `gentag` og `farver`. Ét fuldt eksempel bruger dem.
- [x] Tests for ankeropløsning (flip, skala, figur der bevæger sig), rutning, `gentag` med udtryk og stjerne-trin, farve-overrides og `tekstplads: auto`.

### Verification Plan
- `npm test`: 100 % coverage.
- Skriv chip-explainerens kredsløbsscene (`explainers/chip/story.yaml`, scenen "stroem") om, så den bruger `"bat.plus"` og `rute: vinkel` uden tal-koordinater i flow. `npm run tjek -- chip` skal give 0 problemer.
- Skriv salt-explainerens krystalscene om med `gentag` i stedet for 41 håndskrevne linjer. Antallet af linjer i scenen skal falde med mindst 70 %, og `npm run tjek -- salt` skal give 0.
- `npm run koord -- chip stroem` udskriver ankre for batteri, pære og chip.

### Phase Summary
- **Henvisninger:** de ligger i det nye modul `engine/refs.js`.
  - `parseRef` kører ved build og laver `"bat.plus"`/`"bat"`/`{ved, dx, dy}` om til `{'@': id, a: [ax, ay], dx, dy}`. Ankeret slås op i figuren eller i elementets `ankre(p)`. Uden anker bruges midten (figur: `[0, -hoejde/2]`).
  - `convertRefs` dækker `ved`, `POINT_PARAMS` (pil og boelge: fra/til) og `LIST_PARAMS` (sti og flow: punkter).
  - Ved kørsel regner `sceneState` først alle aktører og derefter aktører med `refs: true` igen med `resolveRefs` (punkter bliver relative til aktørens x, y og skala). Kameraet regnes til sidst med `resolveCam`.
  - `buildActor` tegner første gang med `stripRefs` ([0, 0]).
  - Et trin med x/y slipper `ved` (`ved: null`), og det samme gælder kameraet. `COMMON` har fået `ved: null`.
- **Element-ankre:** `ankre(p)` på `kontakt`, `port` og `boks`.
- **Rute:** `routePts` og `RUTER` i `elements.js`.
  - `vinkel` er L-form (lodret først), `vandret` er vandret først, og `bue` er en kvadratisk bue pr. stykke.
  - Det virker i pil, sti og flow. Flow måler ruten igen og sætter ledningens `d`, når punkterne flytter sig.
  - Beslutning: L-form i stedet for Z-form, fordi ledninger fra figurers top/bund og sider så kun behøver to punkter.
- **gentag:** `expandGentag` og `fillIndex` i `story.js` udvides før aktørløkken.
  - Konstante udtryk efter udfyldning regnes ud, fx `formel`.
  - Kopierne får `gentag: {fra, i, kol, raek, forskyd}` (`forskyd` bruges i fase 3).
  - Stjerne-nøgler i trin rammer id-præfiks, og `{i}` udfyldes pr. mål.
- **farver:** valideres mod figurens egne nøgler (`colorKeys`) og skindets nøgler. Det er en meta-nøgle kun for figurer, fordi elementer har deres egen `farver`-parameter. `instanceSkin` i `actor.js` står for byttet.
- **tekstplads: auto:** `engine/layout.js` står for den.
  - `actorBox` bruger figurrammer og omtrentlige rammer for tekst, taeller, molekyle, ring, boks, maaler, port og kontakt.
  - `stepStates` og `autoTextPlace` bruger kortpladserne `CARD` fra css og kører i `normalizeStory`, når der ikke er fejl. Runtime bundler ikke `layout.js`, fordi runtime ikke importerer `story.js`.
- **koord:** `tools/lib/koord.js` står for den, med CLI-kommandoen `koord` og `npm run koord`. Build skriver `dist/<navn>.koord.txt`.
- **Eksempler:**
  - Chip-scenen "stroem" bruger nu `bat.plus`, `sw.venstre/hoejre`, `paere.top/sokkel/lys` og `rute: vinkel/vandret`. Den bruger `kontakt` og `gloed` i stedet for sti og ring, og der er ingen tal-koordinater i flow.
  - Salt: 41 molekyle-linjer er blevet til 2 `gentag`-linjer, og id'er i opløsningen er omdøbt til `i0..i15`. Pilen til Cl⁻ peger nu rigtigt.
- **Docs:** historieformat ("Henvisninger i stedet for koordinater", "Mange ens: gentag", farver og `ved`), snydearket og skillens ordbog er opdateret.
- **Tests:** `test/haandregning.test.mjs`.
- **Verifikation:**
  - `npm test`: 138/138 og 100 % i alle tre kolonner.
  - `tjek chip` og `tjek salt` gav 0 problemer. Salt har stadig de gamle råd om scener uden figurer, som fase 5 retter.
  - `koord chip stroem` viser ankrene for bat, paere og sw.

## Phase 3: Bedre animation
Status: Complete

- [x] **Skift mellem scener.** Scenens nøgle `ind: fade|zoom|panorer|ingen` (standard `fade`). De sidste ~15 % af en scene og de første ~15 % af den næste blendes, så der ikke er hårde klip. Det implementeres i `engine/runtime.js` med opacity og transform på `.stage`, og når to scener er synlige, tegnes kun den aktive fuldt. Ydelsen måles før og efter.
- [x] **Effekter på alle figurer og elementer**, uafhængigt af rig: `effekt: hop|ryst|pulser|drej|vip|blink` med `styrke` og `fart`. Det lægges som en ekstra transform i `engine/actor.js`. Ting med `rig: ingen` (chip, pære, hjerte) kan dermed udtrykke noget.
- [x] **Ind- og udgange.** `ind: {fra: venstre|hoejre|op|ned|skala}` og `ud:` på aktører i et trin, så figurer glider ind eller poppes frem uden manuel x-animation.
- [x] **Tidsforskydning i et trin.** `forsinkelse: 0-1` pr. aktør i et trin (andel af overgangen), og `gentag` får `forskyd: 0.1`, så rækker animerer én efter én.
- [x] **Easing pr. trin eller aktør.** `blid: ind|ud|inud|spring|lineaer`. I dag er der én fast easing.
- [x] **Flere positurer.** `menneske`: `jubel`, `skuldertraek`, `tael_paa_fingre`, `loeb`, `sid` (kræver ny figur-del eller root-offset). `maskine`: `ryst` og `start`. Positurerne dokumenteres i kataloget.
- [x] **Autoscroll ("Auto"-knap).** Brugerens ønske 2026-12-03: forsiden får en tydelig knap "▶ Auto" ved siden af vejledningen, og et lille afspil/pause-panel ved de faste ↑↓-knapper. Den scroller selv langsomt gennem hele explaineren, trin for trin.
  - **Fart der kan læses:** hvert trin står stille i læsetid = 1,5 s grundtid + overgangens varighed + ordene i trin-tekst og talebobler ÷ læsehastighed. Læsehastigheden følger `maalgruppe`: boern 110, unge 160, voksne 200 og fagfolk 230 ord/min. Tallene ligger i én tabel i `engine/autoscroll.js`, så de kan justeres.
  - **Bevægelse:** mellem trin glider scrollen med samme fjeder som piletasterne, så animationerne afspilles i normal fart.
  - **Widgets:** ved en quiz eller et spor stopper autoscroll, og knappen viser "▶ Fortsæt". Ved en skyder venter den ekstra 4 s.
  - **Brugeren styrer:** musehjul, touch, piletaster, klik på en prik eller en widget pauser med det samme. Mellemrum og knappen skifter mellem afspil og pause. Valget mellem tempo 0,75×, 1× og 1,5× huskes i localStorage med try/catch.
  - **Tilgængelighed:** knappen har aria-pressed, og "Spiller automatisk" annonceres via aria-live. Ved `prefers-reduced-motion` springes der stadig trin for trin, men uden glidende scroll.
  - Når den når slutningen, stopper den ved afslutningen. Den starter aldrig af sig selv. Teksterne findes på begge sprog (fase 6).
- [x] Tests for autoscroll med fakedom: læsetiden beregnes rigtigt pr. målgruppe og tempo, pause ved hjul/tast/touch, stop ved quiz og fortsæt efter svar, slutningen nås og stopper, og localStorage, der kaster, ødelægger ikke noget.
- [x] Mål med `npm run maal -- praecisionssproejtning mobil gem=v2-anim` og sammenlign med `dist/maal/slut-praecisionssproejtning-mobil.json`. Hovedtråd pr. billede må højst stige 10 %, og musehjul-"ryk" skal forblive 0 %.
- [x] Tests for scene-blend (to synlige scener), effekter, ind/ud, forsinkelse og easing.

### Verification Plan
- `npm test`: 100 % coverage.
- `npm run maal -- praecisionssproejtning mobil gem=v2-anim`: "ryk 0 %" og "hovedtråd i alt" ≤ 1,1 × værdien i `slut-praecisionssproejtning-mobil.json`.
- `npm run ark -- chip stor`: på arkene ses en effekt (pulser) på chip-figuren og en ind-animation i et trin, der er skrevet om til demo.
- `npm run tjek -- $(ls explainers)` (desktop og mobil): 0 layoutproblemer, som før.
- Autoscroll i headless Chrome via et CDP-script: klik "▶ Auto" i `dist/chip.html` og mål tiden mellem trin-skift. Trin 1 (ca. 25 ord, unge) skal stå 1,5 + overgang + 25/160·60 ≈ 12 s (±15 %). Et `Input.dispatchMouseEvent` af typen mouseWheel skal stoppe autoscroll inden for ét billede, og i et quiz-trin skal scrollen stå stille, indtil der klikkes på et svar.

### Phase Summary
- **Sceneskift:** `sceneFx` i `runtime.js` lægger opacity og transform på scenens `.box`. Den regner ud fra sektionens rect: `ein = 1 - top/vh` og `eout = bottom/vh`.
  - zoom bruger `scale(0.9+0.1e)` og panorer `translateX(±(1-e)·12 %)`.
  - Den første scene toner ikke ind, og den sidste toner ikke ud. Der skrives kun, når nøglen ændres, og ved e = 1 nulstilles stilen, så tjek og ark ser ren tilstand.
  - Beslutning: ingen ægte overlap af to scener (sektionerne ligger under hinanden). Begge scener toner i stedet, så der ikke er hårde klip.
- **Effekter:** `engine/effects.js` har `EFFECTS`, `normEffect` og `effect(e, t, cy)`. Effekten lægges efter `translate(x,y)` i `actorTransform`, og blink ganger alpha. Figurer pulserer og drejer om deres midte (`-hoejde/2·skala`). `COMMON.effekt = NO_EFFECT`, så `styrke` kan glide.
- **ind/ud, forsinkelse og blid:** `story.js` trækker dem ud af trin-egenskaberne til `step.fx[id]`.
  - `ind` sætter alpha 1, og `ud` sætter alpha 0, hvis de ikke er givet.
  - `gentag.forskyd` bliver til forsinkelse `i·forskyd` (højst 0,9).
  - `step.blid` er standard `inud`.
- **Timeline:** `sceneState` har `trOf(f)` pr. aktør og `entrance()` (900 til siden og 700 op/ned, eller skala ×0,01). `EASE` ligger i `util.js`.
- **Positurer:** `skuldertraek`, `tael`, `forklar` og `jubel` (menneske) og `start` (maskine). `loeb` og `sid` fandtes i forvejen. Kataloget har fået afsnittet "Bevægelse".
- **Autoscroll:** `engine/autoscroll.js` har WPM-tabellen, GRUNDTID 1,5, OVERGANG 1, SKYDER 4, `dwell` og tempo i localStorage. Runtime står for resten:
  - `S.auto` med tilstandene fra, spiller, pause og venter, og `stops()`, `advance`, `toggleAuto`, `answered` (widget-set), `autoTick` i `frame` og `pauseAuto` (hjul, touch, piletaster, knapper og prikker). Mellemrum skifter, når autoscroll er i gang.
  - Knapperne er `.vejledning .auto.stor` og `.knapper .auto` plus `.tempo`. aria-live står i `.sr`.
- **Chip:** chippen dukker op med `ind: skala, blid: spring, effekt: pulser`.
- **Verifikation:**
  - `npm test`: 146/146 og 100 % i alle tre kolonner.
  - `maal praecisionssproejtning mobil gem=v2-anim` gav 2,59 ms hovedtråd pr. billede (før: 2,77) og ryk 0 %.
  - `tjek` på alle 10 eksempler, desktop og mobil, gav 0 problemer.
  - Autoscroll i headless Chrome (scratchpad-scriptet `autotest.mjs`):
    - Trin 1 i chip (20 ord, unge) stod i 10,06 s. Det beregnede er 1,5 + 1 + 20/160·60 = 10,0 s.
    - Et mouseWheel gav straks `pause`.
    - Ved quizzen stod scrollen stille (y uændret i 3 s, `venter`), og efter et klik på et svar var den `spiller`. Der var ingen konsolfejl.

## Phase 4: Flere visualiseringer
Status: Complete

- [x] Elementet `cirkel` er et cirkel- og donutdiagram: `data: [{etiket, vaerdi, farve}]`, `hul: 0-0.8` og `vis` tegner sektorerne frem. Værdier kan være udtryk.
- [x] `soejler` udvides med `stablet: true` og `serier`, så der kan laves stablede og grupperede søjler med en forklaring (legende).
- [x] Elementet `tidslinje` er en vandret akse med begivenheder `[{aar, tekst}]`. `vis` tegner frem, og der er en markør, der kan følge en variabel.
- [x] Elementet `sammenlign` viser to kolonner side om side ("før/efter", "A/B") med titel og linjer pr. side og fremhævning af forskelle.
- [x] Elementet `tabel` har rækker og kolonner. Celler kan være `{udtryk}`, og rækker kan fremhæves.
- [x] `kurve` udvides med flere serier, akseetiketter og en punkt-markør, der kan følge en variabel.
- [x] Hvert nyt element får `beskrivelse`, `params`, `tjek()` med danske og engelske hints, en `DEMO` i `engine/catalog.js` og tests.
- [x] Skillens visuelle ordbog opdateres (andel → `cirkel`, historie → `tidslinje`, før/efter → `sammenlign`, mange tal → `tabel`).

### Verification Plan
- `npm test`: 100 % coverage.
- `npm run catalog` skriver `KATALOG.md` med alle nye elementer, og `dist/katalog.html` viser dem uden konsolfejl. Kontrollér med `node tools/gennemgang.mjs`-mønsteret eller et lille CDP-script, der læser `page.errors`, som skal være tom.
- En prøvehistorie i en temp-projektmappe bruger alle nye elementer. `babapapa build` giver 0 fejl, og `babapapa tjek` giver 0 problemer.

### Phase Summary
- **Nye elementer i `elements.js`:**
  - `cirkel` bruger `arcPath(r, indre, a0, a1)` og starter ved 0° = op, med uret. Etiketter vises, når sektoren er > 12° og 60 % tegnet. Med `enhed: '%'` vises andelen i procent.
  - `tidslinje`: årene skaleres mellem `fra`/`til` (standard min/max). Begivenhederne står skiftevis over og under, og en markør kan vises.
  - `sammenlign`: to paneler, der toner ind efter hinanden, med fremhævede linjer og skabeloner.
  - `tabel`: rammen og overskrifterne (skabeloner) toner ind, og rækkerne kommer én efter én.
  - Alle har `tjek` og `DEMO` i `catalog.js`.
- **Udvidelser:** `soejler` har fået `serier` og `stablet` med forklaring (`legend()`), og `tjek` kræver lige mange værdier. `kurve` har fået `serier`, `xakse`, `yakse` og `markoer` (interpoleret prik med værdi). Akserne på kurve og tabel toner nu ind med `vis`, hvilket er en lille ændring i de gamle eksempler: en skjult kurve viser ikke længere tomme akser.
- `layout.js` har kasser for de nye elementer (`tekstplads: auto` og `koord`).
- Engelske hints udskydes til fase 6 sammen med alle andre beskeder.
- **Skill:** ordbogen og snydearket er opdateret.
- **Tests:** `test/diagrammer.test.mjs`.
- **Verifikation:**
  - `npm test`: 154/154 og 100 % i alle tre kolonner.
  - `npm run catalog` skrev KATALOG.md med de 4 nye elementer. `dist/katalog.html` viste 95 svg i headless Chrome og ingen konsolfejl.
  - En prøvehistorie i en temp-projektmappe brugte alle nye elementer og serier: `babapapa build` gav 0 fejl, og `babapapa tjek` gav 0 problemer.

## Phase 5: Kvalitetssikring
Status: Complete

- [x] **`tjek`: widgets og tekstkort over indhold i verden.** Alle elementer under en vis størrelse (tekst, taeller, molekyle, port, maaler, prikker osv.), som en synlig widget eller et kort dækker mere end 20 %, meldes. Det kommer fra chip-agentens fund, hvor quizzen dækkede "gate (styreben)".
- [x] **Figur-preview.** `npm run figurark -- <figur|kategori>` laver et ark pr. figur med alle positurer og udtryk i begge skind (`dist/ark/figur-<navn>.jpg`). Figur-skillen bruger det i stedet for kataloget.
- [x] **Visuel regression.** `npm run regression` bygger alle eksempler, tager ét billede pr. trin (deterministisk: `t` låst og ingen åndedræt) og sammenligner pixel for pixel med `test/golden/<navn>/<scene>-<trin>.png` med en tolerance. Afvigelser skrives som diff-billeder i `dist/regression/`, og `npm run regression -- opdater` godkender nye billeder. Fil-afvigelse beregnes uden afhængigheder (PNG-dekodning via CDP-screenshot i rå RGBA, eller sammenligning i browseren via canvas).
- [x] **Eksemplerne gøres rene for råd.** Det gælder motor-2, præcisionssprøjtning, fotosyntese, kalk, kvælstof, salt, forbrænding og demo-mini: figurer i alle scener, bevægelse i alle trin og målgruppe sat. Brug de nye værktøjer fra fase 2-4, hvor det forenkler.
- [x] **CI** i `.github/workflows/ci.yml` på ubuntu-latest med Node 20 og 22:
  1. `npm test`
  2. `npm run validate`
  3. byg alle eksempler
  4. `tjek` desktop og mobil for alle (Chrome findes på runneren)
  5. `npm run regression`

  Fejl i trin 4 eller 5 uploades som artefakter (kontaktark og diff).
- [x] **Agent-benchmark.** `docs/benchmark.md` beskriver en fast opgave (fx "explainer om fotosyntese til børn", "om renters rente til voksne") og hvad der skal måles (tokens, tool-kald, builds, råd ved første build, om motoren blev rørt). Resultater gemmes i `docs/benchmark-resultater.md`, før og efter v2.

### Verification Plan
- `npm test`: 100 % coverage.
- `node tools/gennemgang.mjs tjek $(ls explainers)` og samme med `mobil`: 0 problemer og 0 råd for alle eksempler (exit 0).
- `npm run regression`: 0 afvigelser på en ren checkout. Flyt én figur 20 px i en kopi af en historie, og regression skal fejle med et diff-billede.
- `npm run figurark -- chip` skriver `dist/ark/figur-chip.jpg`.
- Push til en gren: GitHub Actions-jobbet `ci` er grønt (`gh run list --workflow ci.yml --limit 1` viser `completed success`).

### Phase Summary
- **tjek:** `tools/gennemgang.mjs` bruger motor-roden til registret og springer usynlige aktører over. Små elementer (under 15 % af rammen) må højst være 20 % dækket af tekstkort eller widget, figurer højst 35 %. Råd tæller med i exit-koden.
- **Eksemplerne:**
  - Alle 10 explainere giver 0 problemer og 0 råd i `tjek` på desktop og mobil.
  - motor-2 har fået ingeniøren `ing` i alle diagramscener. Han står i den frie plads (synsfeltet er 1600 × 900) og skifter positur og udtryk pr. trin.
  - Præcisionssprøjtning har fået satellitten `sat` i satellitkort og Bo i lagene, turen og regnestykket.
  - Salt, kalk, kvælstof, forbrænding, fotosyntese og biogas er rettet tidligere i fasen.
- **figurark:**
  - `engine/catalog.js` har fået `mountFigurark` med `FIGURARK_CSS`, og `pageHtml` har fået `mount`.
  - `tools/lib/catalog.js` har fået `selectFigures` (navn eller kategori) og `figurarkPages`.
  - `tools/figurark.mjs` fotograferer siden til `dist/ark/figur-<navn>.jpg`.
  - Figur-skillen bruger figurarket.
- **regression:**
  - `tools/lib/regression.js`:
    - `compareRGBA` sammenligner i 4×4-blokke. En blok tæller, når gennemsnitsforskellen er over 24 pr. kanal, og et trin afviger ved mere end 2 blokke.
    - Derudover `regressionTargets`, `goldenFile`, `diffFile`, `staleGoldens` og `verdict`.
  - `tools/regression.mjs`:
    - Bygger hver explainer og skjuler tekst, kort, bobler og knapper. Tiden låses med `stop()` + `frame(0)`.
    - Tager ét PNG på 384 × 216 pr. trin (clip i dokumentkoordinater) og sammenligner i browseren via canvas med data-URL'er.
    - `opdater` godkender nye billeder og fjerner gamle goldens.
  - 262 goldens fylder 3 MB i `test/golden/`.
- **build alle:** `run('build', ['alle'])` bygger alle explainere i projektet og fortsætter efter en fejl.
- **CI:** `.github/workflows/ci.yml`:
  - Jobbet `test` kører på Node 20 og 22. Node 22 kører `npm test` med coverage, og Node 20 kører `node --test`, fordi coverage-flagene kræver Node 22. Begge kører validate og build alle.
  - Jobbet `browser` kører på Node 22. Det kører `ark` på desktop og mobil for alle, plus regression, og uploader `dist/ark` og `dist/regression` ved fejl.
  - `chrome.mjs` tilføjer `--no-sandbox`, når `CI` er sat.
- **Benchmark:** `docs/benchmark.md` har opgaverne B1-B3 og målene. `docs/benchmark-resultater.md` har før-tallene fra v0.1, og efter-tallene kommer i fase 8.
- **Tests:** `test/kvalitet.test.mjs`.
- **Verifikation:**
  - `npm test`: 159/159 og 100 % i alle tre kolonner.
  - `tjek` og `tjek mobil` for alle 10 explainere: 0 problemer og 0 råd.
  - `regression`: 0 afvigelser i alle 10.
  - Chips `mia` flyttet 20 px gav 3 afvigende trin, exit 1, og et diff-billede i `dist/regression/chip/start-1.png`. Historien blev sat tilbage, og regression gav 0 igen.
  - `figurark chip` skrev `dist/ark/figur-chip.jpg`.
  - Mangler: CI på GitHub ses først, når PR'en pushes til sidst (leveringsreglen).

## Phase 6: Tosproget (dansk og engelsk)
Status: Complete

- [x] **Sidens tekster.** Alle UI-strenge i `engine/runtime.js`, `engine/widgets.js` og `engine/catalog.js` samles i `engine/i18n.js` (`{da: {...}, en: {...}}`), fx "Interaktiv explainer", vejledningen, knappernes aria-labels, "Rigtigt."/"Ikke helt." og "Vis detaljer". Historien får `sprog: da|en` (standard `da`), og `<html lang>` sættes efter det.
- [x] **Talformat.** `fmt()` følger sproget (da: 12.345,6 og en: 12,345.6), og det samme gør `decimaler` i widgets.
- [x] **Fejl og råd** fra `engine/story.js`, `tools/lib/lint.js`, `tools/lib/validate.js` og `tjek` flyttes til nøglebaserede beskeder i `tools/lib/messages.js`. Sproget vælges med `sprog=en` på kommandolinjen, med historiens `sprog` eller med miljøvariablen `BABAPAPA_LANG`.
- [x] **Engelske aliaser for YAML** i en central tabel, `engine/aliases.js`:
  - Øverste niveau, scene, trin og widgets: title, subtitle, scenes, steps, figures, text, camera, widget, slider, quiz, branch, audience, theme, language ...
  - Fælles egenskaber: scale, flip, alpha, float, along ...
  - Elementnavne og parametre: arrow, path, counter, bars, curve, molecule, reaction, cycle, rain, beam, flow, wave, gauge, gate, glow, switch, crystal, scale/meter ...
  - Baggrunde: field, map, soil, flat, space, barn, city, indoor, circuitboard, coast.
  - Figurnavne: person, farmer, child, teen, elder, teacher, engineer, chip, battery, bulb ...
  - Positurer og udtryk: wave, point, walk, happy, sad ...
  - Målgrupper: kids, teens, adults, experts.

  `normalizeStory` oversætter aliaser til de danske kanoniske navne, før den validerer. Hints foreslår navne på det sprog, brugeren skriver.
- [x] **Kataloget** findes på begge sprog: `KATALOG.md` og `CATALOG.md`, hvor det engelske bruger engelske navne og beskrivelser. Figurer og elementer får et valgfrit `description_en`, og validate advarer, når det mangler.
- [x] **Docs og skills på engelsk.** `docs/en/` får story-format, figure-format, skin-format og new-figure. Skillen `explainer` bliver tosproget: den skriver på brugerens sprog og bruger de tilsvarende nøgler og katalog. `snydeark.md` får en engelsk søster, `cheatsheet.md`.
- [x] **README** bliver engelsk først, med en dansk sektion eller `README.da.md`.
- [x] Tests: hvert alias oversættes (tabeldrevet test, der løber hele `aliases.js` igennem), en engelsk historie bygger og giver samme resultat som den danske tvilling, og beskeder findes på begge sprog (test der fejler, hvis en nøgle mangler på ét sprog).

### Verification Plan
- `npm test`: 100 % coverage.
- `explainers/demo-en/story.yaml` er skrevet udelukkende med engelske nøgler og navne. Build giver 0 fejl, og den byggede side har `lang="en"`, engelsk vejledning og engelske quiz-svar. Den synlige tekst i headless Chrome (`document.body.innerText`) indeholder ingen danske UI-tekster. (Ændret fra `grep -c "Interaktiv"`, fordi bundlen bevidst indeholder begge sprogs UI-tabel, som kun fylder få KB.)
- `node tools/babapapa.mjs build demo-en sprog=en` med en bevidst fejl (`scenes: [{steps: [{txt: hi}]}]`) giver en engelsk fejl med forslaget `Did you mean "text"?`.
- `npm run catalog` skriver både `figures/KATALOG.md` og `figures/CATALOG.md`.

### Phase Summary
- **UI:** `engine/i18n.js` har `UI.da`/`UI.en` og `ui(lang)` og `skinTitle`. Runtime, widgets (`api.lang`), katalog og figurark bruger det. Autoscrollens knaptekster er flyttet derind (`autoscroll.js` har kun `STATES`). Runtime sætter `lang` på `<html>`. Build sætter `lang` på `#app` og en `noscript` på sproget. Et eget `<html>`-tag er ikke tilladt i artifacts, og en test håndhæver det.
- **Talformat:** `setLang`/`getLang` i `util.js` styrer `fmt` (da 12.345,6, en 12,345.6). Runtime sætter sproget fra `story.sprog`.
- **Beskeder:**
  - `engine/messages.js` har `MSG.da`/`MSG.en` og `m(key, ...)`, med alle fejl fra story, refs og effekter (`normEffect` giver nu koderne `form`/`ukendt`/`tal`), råd fra lint, tjek-beskeder og de vigtigste CLI-linjer.
  - Afvigelse fra planen: filen ligger i `engine/` og ikke i `tools/lib/`, fordi `story.js` er motor.
  - `hint` foreslår engelske navne på engelsk via `setNames(EN)`.
  - Sproget vælges sådan:
    - `sprog=en` på kommandolinjen, ellers `BABAPAPA_LANG`, ellers historiens eget sprog.
    - Historiens sprog er `sprog`/`language`. Er det ikke sat, regnes historien som engelsk, når der står `title` eller `scenes` øverst.
  - tjek-siden returnerer koder, som Node oversætter. registry/validate-fejl (til figurforfattere) er stadig danske.
- **Aliaser:** `engine/aliases.js`:
  - Tabellerne er `KEYS`, kontekstnøglerne `IN` (gentag, i, reaktion, krystal, serier, begivenheder), `VALUES` pr. dansk nøgle (element, figur, positur, udtryk, målgruppe, tekstplads, ind/ud, effekt, blid, rute, type) og `ANCHORS`.
  - `toDanish` arbejder efter kontekst: aktør-id'er i trin oversættes aldrig, og frie navne (variabler, beregn, farver) røres ikke.
  - `barn` er bevidst ikke et alias for laden, fordi "barn" er dansk for et barn. Laden hedder `farm_barn`.
- **Katalog:**
  - Alle 63 figurer har `description_en`, og `validate` advarer, når den mangler.
  - `tools/lib/catalog-en.js` har engelske element- og baggrundstekster og `catalogMarkdownEn`.
  - `catalog` skriver `KATALOG.md`, `CATALOG.md`, `dist/katalog.html` og `dist/catalog.html`.
  - `figurark` forstår engelske figurnavne.
- **Docs og skills:**
  - `docs/en/` har story-format, figure-format, skin-format og new-figure, og `docs/historieformat.md` har et sprogafsnit.
  - Explainer-skillen er tosproget (beskrivelse og afsnittet "Sprog / Language"). `skills/explainer/cheatsheet.md` er nyt, og figur-skillen beder om `description_en`.
  - README er engelsk med et minimalt eksempel, og den danske ligger i `README.da.md`.
- **Eksempel:** `explainers/demo-en`, to scener med figurer, tæller, søjler, skyder og quiz. Det har fået goldens.
- **Tests:** `test/sprog.test.mjs`:
  - Paritet: alle nøgler i UI og MSG findes på begge sprog med samme form, og alle beskeder kaldes på begge sprog.
  - Alle aliaser er testet i en tabeldrevet test.
  - En dansk og en engelsk tvillinghistorie giver identisk `normalizeStory`.
  - Runtime, katalog, CATALOG.md, CLI, build og begge snydeark er testet på engelsk.
- **Verifikation:**
  - `npm test`: 170/170 og 100 % i alle tre kolonner.
  - `build demo-en` gav 0 fejl.
  - Siden i headless Chrome har `lang` "en" og teksten "INTERACTIVE EXPLAINER … Paper cut, Night field …" uden konsolfejl.
  - `{txt: hi}` gav fejlen `Scene 1, step 1: "txt" is neither a figure in the scene nor a step key. Did you mean "text"?`. Den danske udgave gav `Mente du "tekst"?`.
  - `catalog` skrev begge kataloger.
  - tjek desktop og mobil for alle 11 explainere: 0 problemer.
  - regression for alle 11: 0 afvigelser.

## Phase 7: Deling: Pages-galleri og video/GIF-eksport
Status: Complete (Pages slås til efter merge)

- [x] **Optager.** `npm run video -- <navn> [format=gif|webp|webm] [bredde=800] [trin=1-6]` kører explaineren trin for trin i headless Chrome med deterministisk tid og frames fra CDP (`HeadlessExperimental.beginFrame` eller `Page.screencastFrame`).
  - GIF kodes med en indbygget LZW-encoder uden afhængigheder: `tools/lib/gif.js` med palette pr. frame (median cut) og frame-differencer.
  - WebM/WebP via Chrome's `MediaRecorder` i siden, hvor det er muligt.
  - Fil i `dist/video/<navn>.<format>`. Mål: under 5 MB for 6 trin ved 800 px.
- [x] **Galleri.** `npm run galleri` bygger `dist/site/` med en forside (titel, beskrivelse og et stillbillede pr. eksempel), alle eksempler, `katalog.html` og en `.nojekyll`. Forsiden findes på dansk og engelsk.
- [x] **GitHub Pages-workflow** i `.github/workflows/pages.yml`. Ved push til `main` køres `npm run galleri`, og `dist/site` deployes med `actions/deploy-pages`. Pages slås til i repoets indstillinger (source: GitHub Actions). Det gøres med `gh api` efter bekræftelse fra brugeren.
- [x] Tests for GIF-encoderen (LZW-roundtrip mod en lille kendt GIF, header, palette og frame-delay) og for galleriets HTML-generator.

### Verification Plan
- `npm test`: 100 % coverage (`tools/lib/gif.js` og galleri-generatoren er dækket).
- `npm run video -- chip format=gif trin=1-6` skriver en GIF under 5 MB, og `node -e` læser headeren `GIF89a` og antallet af frames, som skal være > 20.
- `npm run galleri` skriver `dist/site/index.html` med links til alle eksempler, og alle links peger på eksisterende filer (lille node-script, der tjekker).
- Efter push: `gh api repos/Root-MK/babapapa-explainer/pages` viser `status: built`, og `curl -s -o /dev/null -w "%{http_code}" https://root-mk.github.io/babapapa-explainer/` giver 200.

### Phase Summary
- **Video:** `tools/video.mjs` + `tools/lib/video.js` (flag og billedplan), `tools/lib/png.js` (PNG-dekoder) og `tools/lib/gif.js` (median cut, frame-differencer mod sidst kodede kildefarver, LZW, `readGif`). Tiden låses med `__explainer.frame(t)`, og billederne tages med `Page.captureScreenshot` i stedet for beginFrame/screencast (enklere og deterministisk). Hvert trin holdes 1,2 s og glider 0,8 s til det næste ved 10 fps; flag `hold`, `flyt` og `fps`. `format=webm` optager et lærred med MediaRecorder. Animeret webp kan Chrome ikke optage, så `format=webp` giver en fejl med forklaring.
- **Resultat:** `npm run video -- chip trin=1-6` giver `dist/video/chip.gif` på 0,51 MB, 800×450 og 112 frames (GIF89a, uendelig gentagelse). WebM af 3 trin: 0,21 MB. Kopien `docs/media/chip.gif` bruges i README og galleriet.
- **Galleri:** `tools/lib/gallery.js` (`galleryEntries`, `galleryHtml` på da/en, `brokenLinks`) og `tools/galleri.mjs`. `dist/site/` har index.html (engelsk), da.html, 10 explainere (demo-mini er skjult), katalog.html, catalog.html, stillbilleder (midt i første scene, 640×360 jpg), media/chip.gif og `.nojekyll`. Linktjekket kører til sidst (0 brudte). Stillbilleder tages uden `captureBeyondViewport`, som ellers lægger siden om, så klæbende scener forsvinder.
- **Workflows:** `.github/workflows/pages.yml` (push til main eller manuelt: galleri → upload-pages-artifact → deploy-pages). CI kører nu også `npm run galleri` i browser-jobbet.
- **Tests:** `test/video.test.mjs` (PNG med alle filtre, RGB/RGBA og fejl, farvereduktion, LZW-rundtur, dekoder uden clear op til 4096 koder, kendt 1×1-GIF, GIF87a, frame-differencer og sammenlagte forsinkelser, flag og billedplan) og `test/galleri.test.mjs`. 182 tests, 100 %.
- **Mangler efter merge:** Pages slås til (source: GitHub Actions) med `gh api` efter brugerens bekræftelse, og derefter tjekkes status og 200 på https://root-mk.github.io/babapapa-explainer/.

## Phase 8: Explaineren om babapapa-explainer, ny README og slutmåling
Status: Complete (push, PR og Pages: se Deployment Plan)

- [x] Lav explaineren **med skillen** som en almindelig bruger: målgruppe `voksne`, vinkel "Fra en sætning til en animeret explainer". Den laves på dansk og engelsk (`explainers/om-babapapa` og `explainers/about-babapapa`). Den viser, hvordan en AI skriver YAML, motoren tegner, `tjek` finder fejl, figurer genbruges, og seeren scroller. Den skal bruge de nye værktøjer: ankerreferencer, `gentag`, effekter, scene-skift og mindst ét nyt diagram.
- [x] Optag en README-GIF/WebP med `npm run video -- about-babapapa format=webp bredde=800`. Den lægges i `docs/media/` og vises øverst i README, linket til Pages-versionen.
- [x] Skriv README om (engelsk først, dansk sektion eller `README.da.md`):
  - hvad det er og en demo
  - installation (plugin og manuel)
  - hurtig start
  - opdatering
  - eksempler (links til galleriet)
  - hvordan man laver egne figurer i sit projekt
  - licens
- [x] Kør agent-benchmarket fra fase 5 igen med samme opgaver efter v0.2, og skriv tallene i `docs/benchmark-resultater.md`. Succes betyder:
  - ingen ændringer i motoren
  - færre builds/tjek-kørsler end før
  - 0 råd ved levering
  - tokens mindst 15 % under v1-tallene for samme opgave
- [x] Sæt version til 0.2.0 og opdater `CHANGELOG.md`. Commit alt på grenen `v0.2`, push og opret én PR mod `main`. Tag og release `v0.2.0` laves efter merge.

### Verification Plan
- `npm run build -- about-babapapa` og `om-babapapa`: 0 fejl og 0 råd. `npm run tjek -- about-babapapa` og `mobil`: 0 problemer.
- `grep -q "docs/media/" README.md` og billedfilen findes. Linket i README giver 200 med `curl`.
- `docs/benchmark-resultater.md` har før- og efter-tal for alle benchmark-opgaver, og succeskriterierne er opfyldt eller begrundet.
- `gh pr view v0.2 --json state,title` viser en åben PR. Efter merge giver `/plugin marketplace update babapapa-explainer` version 0.2.0 i en ren installation.

### Phase Summary
- **Explainerne:** `explainers/om-babapapa` (dansk) og `explainers/about-babapapa` (engelsk) er lavet efter skillens arbejdsgang. De har 7 scener og 20 trin om Sara, der beder Claude om en explainer: YAML-filen, motoren tegner (printplade, flow med `bat.plus`/`chip.venstre`, `gentag` med `forskyd`), figurer genbruges (`gentag` af køer, `taeller`), `tjek` (det nye diagram `sammenlign`), eleverne scroller og prøv selv (skyder med læsetid efter motorens formel og quiz). Bruger `ind: zoom|panorer|fade`, `effekt`, `ind:`/`ud:` pr. figur og `blid: spring`. Begge: 0 fejl, 0 råd, 0 tjek-problemer på desktop og mobil. Goldens er godkendt.
- **README-GIF:** animeret webp kan Chrome ikke optage, så det blev GIF: `npm run video -- about-babapapa trin=1-12 hold=1.5` gav `docs/media/about-babapapa.gif` (GIF89a, 800×450, 237 frames, 1,29 MB). Den vises øverst i README.md og README.da.md, linket til Pages-versionen, og øverst i galleriet.
- **README:** engelsk README.md og dansk README.da.md har galleri-link, eksempler, egne figurer, video/galleri-kommandoer, kvalitet og benchmark. Installation, hurtig start og opdatering var der i forvejen.
- **Benchmark:** B1-B3 er kørt med tre subagenter i hver sin tomme projektmappe med v0.2-skills. B1 gav −55 % tokens (104.618 mod 230.310), og B3 gav −15 % (100.833 mod 119.000, 4→2 builds, 10→2 tjek, 4→1 ark). B2 brugte 123.743 tokens og er ny. Alle havde 0 råd/problemer ved levering, motoren var urørt, og det er kontrolleret bagefter. Detaljer står i `docs/benchmark-resultater.md`.
- **Rettet ud fra benchmarket:** YAML `{...}`/`[...]` over flere linjer, `mark` med `sol: false`, og `kurve`s x-forankring står i katalogerne. Desuden: `tekstplads: hoejre` lå oven på knapperne (fundet i om-babapapa), og kortet er nu løftet over dem (CSS og `CARD` i layout.js).
- **Ikke rettet:** `tjek` melder ikke figurer, som kameraet har skubbet ud af billedet (B2 og om-babapapa så det i kontaktarket).
- **Version:** 0.2.0 i package.json og plugin.json, og CHANGELOG har `[0.2.0] - 2026-12-03`.

## Final Recap
v0.2 gør babapapa-explainer til et installerbart Claude Code-plugin med motor og projekt adskilt (MIT, versionering, `babapapa`-CLI). Agenten regner mindre i hånden: ankerreferencer, `gentag`, `tekstplads: auto` og `koord`. Der er autoscroll med læsetid efter målgruppen, sceneskift, effekter, ind/ud pr. figur og nye positurer, og de nye diagrammer er cirkel, tidslinje, sammenlign, tabel samt serier i søjler og kurver. Kvalitetssikringen har figurark, visuel regression med 351 goldens, `build alle` og CI på Node 20/22 med tjek og regression i browser. Motoren er tosproget (dansk/engelsk), både i historier, fejl, UI, katalog, docs og skills. Der er GIF/WebM-eksport uden afhængigheder og et GitHub Pages-galleri med linktjek. Det hele er vist i en explainer om motoren selv (dansk og engelsk). Et IT-kit med 57 figurer, `zone` og `kode`, guiden `docs/it-figurer.md` og eksemplerne `systemdesign` og `it-byggeklodser` gør det muligt at forklare IT, cloud og arkitektur (120 figurer i alt). Benchmarket viser 15-55 % færre tokens for samme opgaver med 0 råd ved levering. Tests: 185, 100 % linjer, grene og funktioner.

## Deployment Plan
1. Commit alt på grenen `v0.2` (én commit), push og opret én PR mod `main`. CI (`ci.yml`) kører tests, validate, build alle, tjek desktop/mobil, regression og galleri.
2. Når CI er grøn og PR'en er merget: slå GitHub Pages til med kilden "GitHub Actions" (efter brugerens bekræftelse): `gh api -X POST repos/Root-MK/babapapa-explainer/pages -f build_type=workflow`. Kør derefter `pages`-workflowet (`gh workflow run pages.yml`), eller vent på push til main.
3. Tjek: `gh api repos/Root-MK/babapapa-explainer/pages` viser status `built`, og `curl -s -o /dev/null -w "%{http_code}" https://root-mk.github.io/babapapa-explainer/` giver 200. README-linkene til galleriet virker så.
4. Tag og release efter merge: `git tag v0.2.0 && git push origin v0.2.0` og `gh release create v0.2.0 --notes-file <uddrag af CHANGELOG [0.2.0]>`.
5. Brugere opdaterer med `/plugin marketplace update babapapa-explainer`, eller med `git pull` + `npm run install-skills` ved manuel installation.
