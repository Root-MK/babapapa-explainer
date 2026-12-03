---
name: explainer
description: Lav en interaktiv, scroll-animeret explainer om et hvilket som helst emne (naturvidenskab, teknik, computere, sundhed, økonomi, historie, samfund, landbrug ...) med animerede figurer, kamera-zoom, talebobler, quiz, skydere og forgreninger i en flad, venlig papirklip-stil. Brug når brugeren vil have en explainer, animeret forklaring, scroll-historie, "Kurzgesagt-agtig" præsentation eller animationsserie. Output er én selvstændig HTML-fil, der også kan publiceres som Claude-artifact.
---

# Explainer

Motoren ligger i `{{REPO}}`. Du skriver **kun YAML** (og må tilføje figurer og positurer til registret). Motoren tegner, animerer, styrer scroll og piletaster og laver bobler, widgets og validering. Motoren er generel: den passer lige så godt til computerchips, hjertet, renters rente eller vulkaner som til landbrug.

## 0. Afklar tema og målgruppe først

To ting bestemmer alt andet: **hvilket område** emnet hører til (figurer, baggrunde, eksempler, fagord) og **hvem det er til** (sprog, dybde, tal).

- Kan du udlede begge med sikkerhed fra brugerens besked ("forklar min 8-årige hvordan …", "til vores ingeniørteam …"), så gå videre.
- Ellers: spørg i **ét** `AskUserQuestion`-kald med to spørgsmål, før du skriver noget:
  1. **Målgruppe**: Børn (6-11), Unge (12-18), Voksne, Fagfolk.
  2. **Vinkel/område**: 2-3 konkrete bud ud fra emnet (fx for "computerchips": "Hvordan en chip regner med strøm", "Hvordan chips bliver lavet", "Chips i hverdagen"), plus brugerens eget.
  Gæt aldrig landbrug, bare fordi eksemplerne i repoet handler om det.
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
- **Genbrug, ellers opret.** Find figurerne i kataloget. Findes der ingen passende, så lav en ny med skillen `figur` (den kommer i registret, og næste explainer får den gratis). En chip, et hjerte eller en vulkan skal være en figur med ansigt, ikke en grå boks.
- **Kort tekst, lad animationen forklare.** 1-2 sætninger pr. trin efter målgruppens grænse.

## 2. Visuel ordbog: begreb → element

| det du vil vise | brug |
|---|---|
| noget der strømmer: elektrisk strøm, vand i rør, blod, data, varme, trafik, ioner | `flow` (form: elektron, draabe, pakke, prik, pil) langs en rute; `flyd: 0→1` tænder strømmen, `fart` styrer tempoet |
| elektronik og logik: kredsløb, kontakter, porte, bits | `flow` (strøm), `kontakt` (afbryder, `taendt: 0→1`), `port` (OG, ELLER, IKKE, XOR, NAND, NOR med 0/1 på ledningerne), figurerne `batteri`, `paere`, `chip`, `transistor` |
| noget der lyser, tænder eller gløder | `gloed` ved figurens anker (fx pærens `lys`), `styrke: 0→1`, `puls` for blafren |
| bølger: lyd, lys, radio, wifi, jordskælv | `boelge` (fart, boelgelaengde, amplitude) eller `signal` (cirkler fra en kilde) |
| en måling: spænding, fart, tryk, temperatur, puls | `maaler` (viser), `taeller` (stort tal), `skala` (pH, temperaturskala) |
| sammenligning og udvikling | `soejler`, `kurve` |
| en proces eller årsagskæde | `pil` mellem figurer, `boks` med punkter, `kredsloeb` for cyklusser |
| atomer, molekyler, kemi | `molekyle`, `reaktion`, `krystal` (opløsning) |
| zoom ind i noget (en celle, en chip, et blad) | kamera-zoom (fx `zoom: 6`) mod figuren, evt. ny scene på `flad` eller `printplade` |
| steder og kort | `zonekort`, `prikker` (kortnåle), baggrund `kort` |
| fremhæv | `ring`, kamera-zoom, talebobler |
| tal der følger seerens valg | `skyder`-widget + `"=udtryk"` på elementer, `{fmt(x)}` i tekst |

Baggrunde: `flad` (standard, abstrakt), `inde` (klasselokale, kontor, lab: vindue, bord, tavle, hylder), `by`, `printplade` (elektronik), `kyst`, `rum`, `mark`, `stald`, `jordprofil`, `kort`.

Personer: `person`, `person2`, `ung`, `barn`, `aeldre`, `laerer`, `ingenioer`, `laborant`, `dyrlaege`, `landmand` (kun når emnet er landbrug). Vælg en hovedperson, der passer til tema og målgruppe, og giv den et navn i teksten.

## 3. Arbejdsgang

1. **Læs registret** (ét opslag): `{{REPO}}/figures/KATALOG.md` lister figurer, positurer, udtryk, elementer og baggrunde. Formatet står i `{{REPO}}/docs/historieformat.md`, og `snydeark.md` ligger ved siden af denne fil.
2. **Planlæg** 5-10 scener med 2-5 trin. Én pointe pr. trin. Start konkret (en person med et problem eller et spørgsmål), zoom ind i mekanismen, zoom ud til konsekvensen. Brug interaktion, hvor den hjælper forståelsen: skyder til tal, quiz til at tjekke forståelse, spor til valg.
3. **Opret og skriv:**
   ```
   cd {{REPO}}
   npm run new -- <navn>          # explainers/<navn>/story.yaml
   ```
4. **Byg og ret**, til der hverken er fejl eller råd:
   ```
   npm run build -- <navn>        # dist/<navn>.html; fejl og råd på dansk med forslag
   ```
5. **Tjek og se den, billigt.** Brug ikke browser-panelet trin for trin.
   ```
   npm run tjek -- <navn>          # layoutfejl uden billeder + råd: bobler under tekst, figurer og molekyler
                                   # dækket af tekst, trin uden bevægelse, scener uden figurer, for lange tekster
   npm run tjek -- <navn> mobil    # samme ved telefonbredde
   npm run ark -- <navn>           # kontaktark, 12 trin pr. billede → dist/ark/<navn>-1.jpg ...
   npm run ark -- <navn> stor      # 6 trin pr. billede i dobbelt størrelse, når små detaljer (ansigter, tal) skal ses
   npm run tjek -- <navn> x=9      # sæt en variabel først (fx skyderens yderpunkt)
   ```
   Alle spor (`kun:`) gennemgås automatisk. Ret, til `tjek` er tomt, og læs så arkene med Read og ret det, der ser forkert ud.
6. **Levér.** Fortæl hvor filen ligger, og tilbyd at publicere den som artifact (`file_path` = `dist/<navn>.html`). Nævn nye figurer, du har lagt i registret, og eventuelle "Mangler i motoren". Hvis brugeren har bedt dig om ikke at publicere, så lad være. Flag skrives som `navn=værdi` eller bare ord (`mobil`), fordi PowerShell lader npm æde `--flag`.

## Stil

- Papirklip er standard, Nattemark er backup; seeren kan skifte i toppen.
- Figurerne er skuespillere: udtryk og positurer viser følelser og handling, så teksten ikke skal.
- Kameraet fortæller: zoom ind på detaljer, pan mellem steder, følg det der bevæger sig.
- Tal i tekster laves med `{fmt(variabel)}`, så de følger skyderne.
