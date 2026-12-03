---
name: explainer
description: Lav en interaktiv, scroll-animeret explainer om et hvilket som helst emne (naturvidenskab, teknik, computere, sundhed, økonomi, historie, samfund, landbrug ...) med animerede figurer, kamera-zoom, talebobler, quiz, skydere og forgreninger i en flad, venlig papirklip-stil, på dansk eller engelsk. Brug når brugeren vil have en explainer, animeret forklaring, scroll-historie, "Kurzgesagt-agtig" præsentation eller animationsserie. Make an interactive, scroll-animated explainer in Danish or English about any topic, with animated figures, camera zoom, speech bubbles, quizzes, sliders and branches; use when the user asks for an explainer, animated explanation or scrollytelling page. Output er én selvstændig HTML-fil, der også kan publiceres som Claude-artifact.
---

# Explainer

> **Første handling, altid:** spørg brugeren om **målgruppe** og **vinkel** (afsnit 0), før du læser filer, planlægger eller skriver YAML. Spring det kun over, hvis brugerens egen besked selv nævner begge. Det gælder også midt i en lang session, hvor du har fået lov at arbejde uden at spørge: den tilladelse gælder ikke en ny explainer. / **First action, always:** ask the user for **audience** and **angle** (section 0) before reading files, planning or writing YAML, unless the user's own message names both.

Motoren ligger i `${CLAUDE_PLUGIN_ROOT}`. Explaineren laves i **brugerens projekt** (den mappe, I står i): `explainers/<navn>/story.yaml`, `dist/` og evt. egne figurer i `figures/`. Alle kommandoer køres derfra med
```
node "${CLAUDE_PLUGIN_ROOT}/tools/babapapa.mjs" <kommando>
```
(herunder forkortet `bp <kommando>`). Du skriver **kun YAML** (og må lægge nye figurer i projektets `figures/`). Motoren tegner, animerer, styrer scroll og piletaster og laver bobler, widgets og validering. Motoren er generel: den passer lige så godt til computerchips, hjertet, renters rente eller vulkaner som til landbrug.

## Sprog / Language

Skriv explaineren på **brugerens sprog**. Skriver brugeren engelsk, så:

- sæt `language: en` øverst og skriv historien med engelske nøgler og navne (`title`, `scenes`, `steps`, `figure: farmer`, `pose: wave`). Danske navne virker også, så det er ikke en fejl at blande.
- læs `figures/CATALOG.md` (engelske navne) i stedet for KATALOG.md, `cheatsheet.md` i stedet for `snydeark.md` og `docs/en/story-format.md` i stedet for `docs/historieformat.md`.
- fejl og råd kommer på engelsk, fordi historien er engelsk. Målgrupperne hedder `kids`, `teens`, `adults` og `experts`.
- svar brugeren på engelsk.

In short, for English users: first ask for audience and angle (section 0), then write `language: en` and English keys, read `CATALOG.md`, `cheatsheet.md` and `docs/en/story-format.md`, and reply in English. The steps below are the same in both languages.

## 0. Spørg om målgruppe og vinkel (obligatorisk)

To ting bestemmer alt andet: **hvem det er til** (sprog, dybde, tal, fagord) og **hvilken vinkel** emnet får (hvad historien handler om, og hvad den udelader). De er brugerens valg, ikke dine.

- **Spring kun over**, når brugerens egen besked nævner begge, fx "forklar min 8-årige, hvordan en chip regner" eller "til vores ingeniørteam: hvordan vores eval scorer". Kontekst tæller ikke: at emnet er brugerens eget system, eller at brugeren er udvikler, siger ikke, hvem explaineren er til.
- **Ellers spørg** i **ét** `AskUserQuestion`-kald med to spørgsmål, som det første, du gør (før katalog, kode og planlægning):
  1. **Målgruppe**: Børn (6-11), Unge (12-18), Voksne, Fagfolk. Sig gerne, hvem du ville gætte på, og hvorfor.
  2. **Vinkel/område**: 2-3 konkrete bud ud fra emnet (fx for "computerchips": "Hvordan en chip regner med strøm", "Hvordan chips bliver lavet", "Chips i hverdagen"), plus brugerens eget.
  Gæt aldrig landbrug, bare fordi eksemplerne i repoet handler om det.
- **Tilladelser til at arbejde uden at spørge** fra tidligere i samtalen gælder ikke her. En ny explainer er en ny opgave.
- Har du intet `AskUserQuestion`-værktøj (fx som subagent), så spørg i tekst og stop. Er der ingen at spørge, så vælg selv, og skriv øverst i afrapporteringen: "Målgruppe og vinkel er gættet, ikke valgt af brugeren".
- Skriv svaret øverst i historien: `maalgruppe: unge` og `tema: elektronik`. Build og tjek bruger det.

| målgruppe | sprog og dybde | tal | ord pr. trin (tjekkes) |
|---|---|---|---|
| `boern` | Hverdagsord, sammenligninger ("som en vandslange"), én idé ad gangen, ingen formler. Figurer med følelser bærer historien. | Få, runde tal ("tusind") | højst 25 |
| `unge` | Fagord indføres med det samme forklaret, simple formler/ligninger er ok, gerne "hvorfor"-spørgsmål og quiz. | Rigtige tal, afrundet | højst 35 |
| `voksne` | Præcist men uden jargon, forbinder til hverdag, økonomi og konsekvenser. | Rigtige tal, regnestykker med skyder | højst 45 |
| `fagfolk` | Fagsprog uden forklaring af basics, mekanismer i dybden, kilder, forbehold og størrelsesordener. | Præcise tal, enheder, intervaller | højst 60 |

## 1. Regler

- **Rør ikke motoren.** Ret aldrig i `engine/`, `tools/`, `skins/` eller `docs/` (heller ikke nye farver: brug skindets farvenøgler fra KATALOG.md), og skriv aldrig SVG, CSS eller JavaScript. Brug de elementer, der findes (se ordbogen nedenfor). Mangler der virkelig en grafiktype, så brug det nærmeste, og skriv det under **"Mangler i motoren"** i din afrapportering, så det kan bygges ordentligt én gang.
- **Figurer i hver scene, bevægelse i hvert trin.** Hver scene skal have mindst én figur (en person, en ting, et dyr, en maskine), og hvert trin skal ændre noget synligt: en figur flytter sig eller skifter positur/udtryk, et element tegnes frem, et flow tændes, kameraet zoomer. `build` og `tjek` giver **råd**, når det mangler. Ret dem.
- **Genbrug, ellers opret.** Find figurerne i kataloget. Findes der ingen passende, så lav en ny med skillen `figur` (den lægges i projektets `figures/`, og næste explainer i projektet får den gratis). En chip, et hjerte eller en vulkan skal være en figur med ansigt, ikke en grå boks.
- **Kort tekst, lad animationen forklare.** 1-2 sætninger pr. trin efter målgruppens grænse. Seeren kan trykke **▶ Auto**, og så står hvert trin i læsetid, der beregnes ud fra antallet af ord. Lange tekster gør altså også autoscroll langsom.
- **Scener glider over i hinanden** (`ind: fade` er standard). Brug `ind: zoom` når næste scene er et nærbillede, og `panorer` når handlingen flytter sig.

## 2. Visuel ordbog: begreb → element

| det du vil vise | brug |
|---|---|
| noget der strømmer: elektrisk strøm, vand i rør, blod, data, varme, trafik, ioner | `flow` (form: elektron, draabe, pakke, prik, pil) langs en rute; `flyd: 0→1` tænder strømmen, `fart` styrer tempoet |
| elektronik og logik: kredsløb, kontakter, porte, bits | `flow` (strøm), `kontakt` (afbryder, `taendt: 0→1`), `port` (OG, ELLER, IKKE, XOR, NAND, NOR med 0/1 på ledningerne), figurerne `batteri`, `paere`, `chip`, `transistor` |
| noget der lyser, tænder eller gløder | `gloed` ved figurens anker (fx pærens `lys`), `styrke: 0→1`, `puls` for blafren |
| bølger: lyd, lys, radio, wifi, jordskælv | `boelge` (fart, boelgelaengde, amplitude) eller `signal` (cirkler fra en kilde) |
| en måling: spænding, fart, tryk, temperatur, puls | `maaler` (viser), `taeller` (stort tal), `skala` (pH, temperaturskala) |
| sammenligning og udvikling | `soejler` (også `serier` + `stablet: true`), `kurve` (flere `serier`, `xakse`/`yakse`, `markoer: "=x"` der følger en skyder) |
| andele af en helhed (energimix, budget, sammensætning) | `cirkel` (`hul: 0.45` giver donut, værdier kan være udtryk) |
| en historie, udvikling over år | `tidslinje` (`begivenheder: [{aar, tekst}]`, `markoer: "=aar"`) |
| før/efter, A mod B, myte mod fakta | `sammenlign` (`titler`, `venstre`, `hoejre`, `fremhaev`) |
| mange tal på én gang | `tabel` (`kolonner`, `raekker`, celler med `{udtryk}`, `fremhaev`) |
| en proces eller årsagskæde | `pil` mellem figurer, `boks` med punkter, `kredsloeb` for cyklusser |
| atomer, molekyler, kemi | `molekyle`, `reaktion`, `krystal` (opløsning) |
| zoom ind i noget (en celle, en chip, et blad) | kamera-zoom (fx `zoom: 6`) mod figuren, evt. ny scene på `flad` eller `printplade` |
| steder og kort | `zonekort`, `prikker` (kortnåle), baggrund `kort` |
| fremhæv | `ring`, kamera-zoom, talebobler |
| tal der følger seerens valg | `skyder`-widget + `"=udtryk"` på elementer, `{fmt(x)}` i tekst |
| forbind ting: ledning, pil, rør mellem figurer | henvisninger i stedet for tal: `punkter: [bat.plus, sw.venstre]`, `til: chip.venstre`, `ved: paere.lys`, `{ved: bat.minus, dy: 140}`, og `rute: vinkel` (lodret først) eller `vandret` for rette knæk |
| mange ens (ioner, personer, celler, bits) | `gentag: {antal: 8, dx: 120}` eller `{kol: 5, raek: 5, dx: 50, dy: 50}`; `{i}`, `{kol}`, `{raek}` i værdier; ram alle i et trin med `id*: {...}` |
| forskellige personer af samme figur | `farver: {skjorte: data4, haar: haar2}` |
| liv i ting uden led (chip, pære, hjerte, celle) | `effekt: pulser` (også hop, ryst, drej, vip, blink); slå fra med `effekt: ingen` |
| noget nyt dukker op eller forsvinder | `ind: skala` (pop), `ind: venstre` (glid ind), `ud: hoejre`, med `blid: spring` for lidt fjeder |
| en række, der kommer én efter én | `gentag: {antal: 6, dx: 120, forskyd: 0.1}` og `id*: {vis: 1}` |
| IT, arkitektur og systemdesign: hvad taler med hvad | figurer i kategorierne `data` (database, cache, nosql, lager, koe, eventbus, datavarehus, fil, besked, soeg, backup), `it` (browser, desktop, webapp, mikrotjeneste, api, container, pod, klynge, vm, funktion, ai_model, gpu, iot, bot, tandhjul), `netvaerk` (internetsky, dns, frontdoor, cdn, loadbalancer, api_gateway, router, netswitch, vpn, webhook), `sikkerhed` (firewall, waf, noegleboks, noegle, laas, identitet, token, certifikat) og `drift` (git, pipeline, pakke, dashboard, alarm, terminal, ur, bug, featureflag, bog), plus `datacenter`. Alle har ankrene `venstre`, `hoejre`, `top` og `bund`, så `flow` (form: `pakke`) forbinder dem: `punkter: [lb.ud1, c0.venstre], rute: vandret`. Giv flows `vis: 0` og tænd dem med `{flyd: 1, vis: 1}` |
| grupper og grænser: VNet, subnet, region, ressourcegruppe, klynge, tillidsgrænse | `zone` (stiplet ramme med titel-fane, `farve`, `fyld`); læg den først i `figurer`, så den ligger bagerst, og indlejr zoner i hinanden |
| kode, konfiguration, kommandoer, logs | `kode` (`titel: Dockerfile`, `linjer: [...]` skrives frem med `vis`, `fremhaev: [1]` kan skifte mellem trin) |
| følelser og handling | positurer: `jubel`, `skuldertraek`, `tael`, `forklar`, `loeb`, `sid`, `peg`, `taenk` |

Baggrunde: `flad` (standard, abstrakt), `inde` (klasselokale, kontor, lab: vindue, bord, tavle, hylder), `by`, `printplade` (elektronik), `kyst`, `rum`, `mark`, `stald`, `jordprofil`, `kort`.

**Regn aldrig koordinater i hånden.** Brug henvisninger (`bat.plus`) og `gentag`, og kør `bp koord <navn> [scene]`, når du skal vide, hvor noget står. Sæt `tekstplads: auto` på en scene, hvis du er i tvivl om, hvor tekstkortet dækker mindst.

**Handler emnet om IT, cloud, arkitektur, review eller systemdesign, så læs `${CLAUDE_PLUGIN_ROOT}/docs/it-figurer.md` først** (engelsk: `docs/en/it-figures.md`). Den har alle IT-figurerne med ankre og bevægelser, elementerne `zone` og `kode`, mønstre med YAML (requestens vej, skalering, cache, kø, hemmeligheder, CI/CD) og faldgruber. Se `explainers/systemdesign` for et helt system og `explainers/it-byggeklodser` for alle figurerne med navn.

Personer: `person`, `person2`, `ung`, `barn`, `aeldre`, `laerer`, `ingenioer`, `laborant`, `dyrlaege`, `landmand` (kun når emnet er landbrug). Vælg en hovedperson, der passer til tema og målgruppe, og giv den et navn i teksten.

## 3. Arbejdsgang

0. **Målgruppe og vinkel** er afklaret med brugeren (afsnit 0). Er de ikke, så stop og spørg nu.
1. **Version** (ét kald): `bp version`. Skriv motorversionen i din afrapportering. Viser den nyheder fra CHANGELOG, som er relevante, så brug dem. Siger den, at skills er forældede, så sig det til brugeren.
2. **Læs registret** (ét opslag): `${CLAUDE_PLUGIN_ROOT}/figures/KATALOG.md` lister de indbyggede figurer, positurer, udtryk, elementer og baggrunde. Har projektet egne figurer (`figures/` i projektet), så kør `bp catalog` og læs projektets `figures/KATALOG.md`, der viser begge dele. Formatet står i `${CLAUDE_PLUGIN_ROOT}/docs/historieformat.md`, og `snydeark.md` ligger ved siden af denne fil.
3. **Planlæg** 5-10 scener med 2-5 trin. Én pointe pr. trin. Start konkret (en person med et problem eller et spørgsmål), zoom ind i mekanismen, zoom ud til konsekvensen. Brug interaktion, hvor den hjælper forståelsen: skyder til tal, quiz til at tjekke forståelse, spor til valg.
4. **Opret og skriv** (i projektmappen):
   ```
   bp new <navn>                   # explainers/<navn>/story.yaml (+ .gitignore med dist/)
   ```
5. **Byg og ret**, til der hverken er fejl eller råd:
   ```
   bp build <navn>                 # dist/<navn>.html; fejl og råd på historiens sprog med forslag
   ```
6. **Tjek og se den, billigt.** Brug ikke browser-panelet trin for trin.
   ```
   bp tjek <navn>                  # layoutfejl uden billeder + råd: bobler under tekst, figurer og molekyler
                                   # dækket af tekst, trin uden bevægelse, scener uden figurer, for lange tekster
   bp tjek <navn> mobil            # samme ved telefonbredde
   bp ark <navn>                   # kontaktark, 12 trin pr. billede → dist/ark/<navn>-1.jpg ...
   bp ark <navn> stor              # 6 trin pr. billede i dobbelt størrelse, når små detaljer (ansigter, tal) skal ses
   bp tjek <navn> x=9              # sæt en variabel først (fx skyderens yderpunkt)
   bp figurark <figur>             # alle positurer og udtryk for én figur → dist/ark/figur-<figur>.jpg
   bp video <navn> [trin=1-6]      # animeret GIF til README, mail eller chat → dist/video/<navn>.gif
   ```
   Alle spor (`kun:`) gennemgås automatisk. Ret, til `tjek` er tomt, og læs så arkene med Read og ret det, der ser forkert ud.
7. **Levér.** Fortæl hvor filen ligger, hvilken målgruppe og vinkel brugeren valgte, hvilken motorversion den er bygget med, og tilbyd at publicere den som artifact (`file_path` = `dist/<navn>.html`). Nævn nye figurer, du har lagt i projektets `figures/`, og eventuelle "Mangler i motoren". Hvis brugeren har bedt dig om ikke at publicere, så lad være. Flag skrives som `navn=værdi` eller bare ord (`mobil`), fordi PowerShell lader npm æde `--flag`.

## Stil

- Papirklip er standard, Nattemark er backup; seeren kan skifte i toppen.
- Figurerne er skuespillere: udtryk og positurer viser følelser og handling, så teksten ikke skal.
- Kameraet fortæller: zoom ind på detaljer, pan mellem steder, følg det der bevæger sig.
- Tal i tekster laves med `{fmt(variabel)}`, så de følger skyderne.
