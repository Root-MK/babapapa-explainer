---
name: explainer
description: Lav en interaktiv, scroll-animeret explainer (slideshow med animerede figurer, kamera-pan, talebobler, quiz, skydere og forgreninger) i en flad, landbrugsfaglig tegnestil. Brug når brugeren vil have en explainer, animeret forklaring, scroll-historie, "Kurzgesagt-agtig" præsentation eller animationsserie om et emne. Output er én selvstændig HTML-fil, der også kan publiceres som Claude-artifact.
---

# Explainer

Motoren ligger i `{{REPO}}`. Du skriver **kun YAML**. Motoren tegner, animerer, styrer scroll og piletaster og laver bobler og widgets. Skriv aldrig SVG, CSS eller JavaScript til en explainer. Mangler der noget, så udvid registret (figur, positur eller element) som beskrevet nederst.

## Arbejdsgang

1. **Læs registret først** (billigt, ét opslag): `{{REPO}}/figures/KATALOG.md`. Den lister alle figurer, rigs/positurer, udtryk, elementer og baggrunde. Formatet står i `{{REPO}}/docs/historieformat.md`, og der er et kort `snydeark.md` ved siden af denne fil.
2. **Planlæg** 5-12 scener med 2-5 trin hver. Én pointe pr. trin, korte sætninger og hverdagssprog. Brug interaktion, hvor den hjælper forståelsen: skyder til tal, quiz til at tjekke forståelse, spor til valg.
3. **Opret og skriv:**
   ```
   cd {{REPO}}
   npm run new -- <navn>          # explainers/<navn>/story.yaml
   ```
   Skriv historien i den fil. Se `explainers/praecisionssproejtning/story.yaml` for et fuldt eksempel med kamera-pan til rummet, kort, ruter, widgets og regnestykker.
4. **Byg og ret:**
   ```
   npm run build -- <navn>        # dist/<navn>.html; fejl kommer på dansk med forslag
   npm run dev -- <navn>          # live forhåndsvisning med genindlæsning (valgfrit)
   ```
   Ret fejlene og byg igen, indtil den er ren.
5. **Tjek og se den, billigt.** Brug ikke browser-panelet til at gennemgå trin for trin. Det koster et skærmbillede pr. trin. I stedet:
   ```
   npm run tjek -- <navn>          # finder layoutfejl uden billeder: bobler under tekst eller uden for billedet,
                                   # figurer dækket af tekst, for lange tekster, JavaScript-fejl. Exit 1 ved fejl.
   npm run ark -- <navn>           # kontaktark: alle trin som små billeder, 12 pr. ark → dist/ark/<navn>-1.jpg ...
   npm run tjek -- <navn> mobil    # samme tjek ved telefonbredde (ark virker også med mobil)
   # tjek og ark gennemgår også scener på andre spor (kun:), så du ikke skal skifte standardvalget
   ```
   Ret, til `tjek` er tomt. Læs derefter arkene med Read (ét billede = 12 trin) og ret det, der ser forkert ud: placering, størrelse, kamera, tekstplads. Trin med fejl har rød kant på arket. Kræver Chrome eller Edge (eller `CHROME_PATH`).
6. **Levér.** Fortæl hvor filen ligger, og tilbyd at publicere den som artifact. Filen overholder allerede artifact-kontrakten, så den kan publiceres direkte med `file_path` = `dist/<navn>.html`. Nattemark-versionen bygges med `npm run build -- <navn> skin=nattemark`. Skriv flag som `navn=værdi` eller bare ord (`mobil`): PowerShell lader npm æde `--flag`.

## Stilregler

- Papirklip er standard. Nattemark er backup, og seeren kan skifte i toppen.
- Brug figurerne som skuespillere. Bo (`landmand`) er seriens hovedperson. Brug udtryk og positurer til at vise følelser og handling i stedet for at forklare dem i teksten.
- Brug kameraet: zoom ind på detaljer, pan op (y negativ) mod himmel og rum, og følg en maskine med x.
- Tal i tekster laves med `{fmt(variabel)}`, så de følger skyderne.
- Hold teksterne korte (1-2 sætninger pr. trin) og lad animationen fortælle resten.

## Når noget mangler

- **Figur mangler** (ny maskine, et dyr, et redskab): lav den i registret efter `{{REPO}}/docs/ny-figur.md` og `docs/figurformat.md`. Den skal kunne genbruges, så navngiv den generelt. Kør `npm run validate` og `npm run catalog`.
- **Bevægelse mangler**: tilføj en positur i `poses/<rig>.json`.
- **Grafiktype mangler** (nyt diagram, kort eller effekt): tilføj et element i `engine/elements.js` med `beskrivelse`, `params`, `render`, `update` og eventuelt `tjek(params)`, som returnerer danske fejlbeskeder til build (fx en ukendt formel). Tilføj også et eksempel i `DEMO` i `engine/catalog.js` og tests, så `npm test` holder 100 % coverage.
- **Farve mangler**: tilføj nøglen i alle skind (`skins/*.json`).

Byg aldrig en engangsløsning inde i en historie. Alt nyt går i registret, så næste explainer får det gratis.
