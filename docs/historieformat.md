# Historieformat (story.yaml)

En explainer er én fil: `explainers/<navn>/story.yaml`. Den beskriver **hvad** der sker; motoren står for tegning, animation, scroll, piletaster, bobler og widgets. Man skriver aldrig SVG eller JavaScript.

```
npm run new -- mit-emne              # opretter explainers/mit-emne/story.yaml fra skabelon
npm run dev -- mit-emne              # live forhåndsvisning, genindlæser ved hver gemning
npm run build -- mit-emne            # dist/mit-emne.html (én selvstændig fil, også gyldig som Claude-artifact)
npm run build -- mit-emne skin=nattemark    # samme historie i backup-stilen
```

Fejl i historien vises på dansk med forslag ("mente du ...?") både i `build` og i dev-siden.

## Øverste niveau

| nøgle | betydning |
|---|---|
| `titel` | Sidens titel (krævet) |
| `maalgruppe` | `boern`, `unge`, `voksne` eller `fagfolk`. Styrer tekstgrænsen i råd (25/35/45/60 ord pr. trin) og bør styre sprog og dybde |
| `tema` | Frit ord om området (fx `elektronik`, `biologi`, `økonomi`). Til planlægning og overblik |
| `undertitel` | Én sætning under titlen |
| `intro` | Tekst over første scene (markdown: `**fed**`, `*kursiv*`, tom linje = nyt afsnit) |
| `afslutning` | Tekst efter sidste scene |
| `kilder` | Liste af kildetekster, vises nederst |
| `skin` | `papirklip` (standard) eller `nattemark`. Seeren kan altid skifte i toppen |
| `variabler` | Tal og tekster widgets kan ændre, fx `andel: 18` |
| `beregn` | Afledte tal, fx `sparet: liter_fuld - liter_plet`. Genberegnes ved hver ændring |
| `scener` | Listen af scener |

## Scene

```yaml
- id: marken            # bruges i navigation; skal være unik
  titel: 1 · Bos mark   # vises som lille overskrift over første tekst
  baggrund: flad        # flad (standard), inde, by, printplade, kyst, rum, mark, stald, jordprofil, kort
                        # (se figures/KATALOG.md); med indstillinger: {type: inde, bord: true, tavle: true}
                        # jordprofil med grundvand: {type: jordprofil, grundvand: 1080}
                        # i jordprofil ligger jordoverfladen ved y 262 (mark: y 700)
  tekstplads: bund      # bund (standard), top, venstre, hoejre
  kamera: {x: 800, y: 450, zoom: 1}   # startkamera
  laengde: 4            # valgfri: hvor mange skærmhøjder scenen varer (standard 1 + 0,9 pr. trin)
  kun: "styring == 'dyse'"   # valgfri: vis kun scenen når udtrykket er sandt
  figurer: [...]
  trin: [...]
```

Baggrund med parametre: `baggrund: {type: flad, farve: jord2}` eller `{type: kort, mark: [200,130,1200,620]}`.

**Verden og kamera.** Verden er 1600 × 900. Jorden ligger ved `y: 700`. Himlen fortsætter opad: skyer omkring `y: -400`, atmosfæren omkring `y: -1800` og rummet med stjerner fra cirka `y: -3000` til `-4200`. Kameraet `{x, y, zoom}` peger på et punkt i verden, og baggrundslagene følger med parallakse. Et kamera-pan fra marken op til en satellit er derfor bare:

```yaml
trin:
  - tekst: Bo kigger op.
    kamera: {y: -1400, zoom: 0.8}
  - tekst: Helt oppe i rummet.
    kamera: {y: -3600}
```

## Figurer i en scene

Alt, der bevæger sig, står i `figurer`. Hver har et `id` og enten `figur` (en tegnet figur fra registret) eller `element` (en indbygget grafik, som kort, pile og diagrammer).

```yaml
figurer:
  - id: bo
    figur: landmand        # navn fra figures/KATALOG.md
    x: 520
    skala: 1.6
    positur: vink          # fra figurens rig (KATALOG.md › Rigs og positurer)
    udtryk: glad           # glad, neutral, begejstret, sur, ligeglad, overrasket, bekymret, taenksom
    siger: "Hej!"          # taleboble i første trin
    detalje: "Bo har drevet gården i 20 år."   # klik/hover viser en lille boks
  - id: pil1
    element: pil
    fra: [300, 400]
    til: [700, 300]
    bue: 60
    vis: 0                 # tegnes frem senere med vis: 1
```

Egenskaber, alle figurer og elementer har:

| egenskab | standard | betydning |
|---|---|---|
| `x`, `y` | 800, 700 | Position i verden. For figurer er `y` fødderne |
| `skala` | 1 | Størrelse |
| `rot` | 0 | Rotation i grader |
| `flip` | false | Spejlvend (kig mod venstre) |
| `sy`, `skx` | 1, 0 | Lodret stræk og skævvridning (squash, hop, vind) |
| `alpha` | 1 | Gennemsigtighed, 0 = usynlig |
| `svaev` | 0 | Svævebevægelse i pixels (skyer, droner, satellitter) |
| `langs` | – | Følg en rute, se nedenfor |

Kun figurer: `positur`, `udtryk`, `siger`. Elementernes egne parametre står i `figures/KATALOG.md › Elementer`.

**Hvor ligger (x, y)?** For figurer er det fødderne. For de fleste elementer er det midten. `pil` og `sti` har `x: 0, y: 0` som standard, så `fra`, `til` og `punkter` er verdenskoordinater. Sætter man x og y, flyttes hele pilen. `prikker` har derimod de fælles standarder (x 800, y 700), så dens `punkter` er relative til (x, y). Vil man skrive verdenskoordinater, sætter man `x: 0, y: 0`. `roedder` vokser ned fra (x, y), og `skala` har midten i (x, y). Ankre ud over `top` og `mund` (fx `spalte` på `blad` eller `dyse` på en sprøjte) er kun oplysninger om, hvor punktet sidder i figuren; man regner selv verdenskoordinaten ud som `x + ankerX · skala`, `y + ankerY · skala`.

**YAML-fælde:** i en liste i firkantede parenteser deler komma elementerne. En tekst med komma skal derfor i anførselstegn: `svar: ["CO₂, vand og lys", "Jord og gødning"]`.

**Sidde fast i en anden figur.** `i: {figur: bo, led: armR2}` sætter fx en jordbor i Bos hånd. `x` og `y` er så en forskydning i forhold til leddet, målt i forældrefigurens egne (skalerede) koordinater, og tingen følger med, når Bo bevæger sig (også `rot`, `skala` og `flip` virker som forskydning). Det virker for både figurer og elementer, fx en stråle fra en satellit. I stedet for et led kan man hægte på et fast punkt, et anker: `i: {figur: traktor, anker: udstoedning}`. Figurernes ankre står i kataloget.

**Følg en rute.** `langs` flytter figuren langs punkter, relativt til dens `x`, `y`. Man animerer `t` fra 0 til 1 i trinene. `drej: true` drejer figuren i kørselsretningen.

```yaml
  - id: drone
    figur: drone_oppefra
    x: 200
    y: 200
    langs: {punkter: [[0,0], [1200,0], [1200,120], [0,120]], t: 0, drej: true}
trin:
  - tekst: Dronen flyver marken af.
    drone: {langs: {t: 1}}    # kun t ændres; punkterne huskes
```

### Reserverede id'er

En figur må ikke hedde `tekst`, `widget`, `kamera`, `overgang` eller `vaegt`, fordi de ord bruges i trin. Kald fx en kamerastråle `linse`.

## Trin

Hvert trin er ét stop, når man scroller eller trykker på piletasterne. Et trin ændrer kun det, det nævner. Alt andet bliver, som det var i trinnet før. Motoren glider blødt mellem trinene.

```yaml
trin:
  - tekst: Koen kommer gående ind.        # fortællerteksten (markdown)
    ko: {x: 900, positur: gaa}
    bo: {positur: peg, udtryk: begejstret, siger: "Se!"}
    kamera: {x: 900, zoom: 1.4}
    overgang: 0.5    # hvor stor en del af trinnet bevægelsen varer (0-1, standard 0.5)
    vaegt: 1         # trinnets længde i forhold til de andre (standard 1)
```

- **Tal og tallister** glider (interpoleres). Tekster, farvenøgler, ja/nej-værdier og positurer skifter halvvejs i overgangen. Ændrer et trin en tekst- eller farveparameter på et element (fx `farve`, `formel`, `bogstaver`, `titel` eller antallet af punkter), tegnes elementet automatisk om. `boks` kan også glide i `w` og `h`.
- **`siger`** gælder kun i det trin, den står i. Boblen vokser med teksten og bliver inde i billedet.
- **Elementer animeres med `vis`.** Fx `pil1: {vis: 1}` tegner pilen frem, og `zonekort: {lag: ukrudt}` skifter lag.

## Udtryk og variabler

Alle værdier, der starter med `=`, regnes ud: `vaerdi: "=sparet_kr"`, `hoejde: "=andel * 3"`. Det gælder alle egenskaber, også farver, positurer og udtryk: `farve: "=valg == 'meget' ? 'data1' : 'data5'"`, `udtryk: "=nitrat > 50 ? 'bekymret' : 'glad'"`. Udtryk kan give tekst, så længe teksten står i enkelte anførselstegn. I tekster bruges `{...}`: `"Bo sparer {fmt(sparet_kr)} kr."`. Skal en tekst vise krøllede parenteser ordret, skrives de dobbelt: `{{` og `}}`. Det gælder også tekster i elementer (fx `tekst`, `boks.titel`, `boks.linjer`, `taeller.etiket`, `skala.titel`), som tjekkes ved build. Farvenøgler tjekkes også ved build mod skindet (se farverne i KATALOG.md).

Operatorer: `+ - * / %`, sammenligninger, `&&`, `||` og `a ? b : c`. Funktioner: `min`, `max`, `abs`, `floor`, `ceil`, `round`, `clamp(v, lo, hi)`, `pow(a, b)`, `sqrt`, `log10` (fx pH = `-log10(h)`) og `fmt(v, decimaler)`, som giver dansk talformat (12.345,6). Division med 0 giver 0.

## Widgets

Et trin kan have én `widget`. Den vises kun, mens trinnet er aktivt.

**Skyder**, som ændrer en variabel, så alt der afhænger af den, opdateres med det samme:

```yaml
widget: {type: skyder, var: andel, min: 5, max: 100, trin: 1, etiket: "Andel med ukrudt", enhed: "%", decimaler: 0}
```

**Quiz**. Nummeret på det valgte svar gemmes i variablen `id` (0 = ikke svaret endnu). Så kan fx `kun: "q1 == 1"` eller en tekst reagere på svaret. `reaktion` får en figur til at skifte udtryk:

```yaml
widget:
  type: quiz
  id: q1
  spoergsmaal: Hvad ser satellitten?
  svar: [Hvor planterne vokser godt, Hver enkelt ukrudtsplante, Jordtypen]
  rigtigt: 1
  forklaring: Satellitten ser 10 × 10 meter pr. pixel.
  reaktion: {figur: bo, rigtig: begejstret, forkert: sur}
```

**Spor** (forgrening). Variablen sættes til det valgte, og scener med `kun:` dukker op eller forsvinder:

```yaml
widget:
  type: spor
  var: styring
  spoergsmaal: Vælg styring
  valg:
    - {vaerdi: dyse, tekst: "Enkeltdyse"}
    - {vaerdi: fuld, tekst: "Ingen styring"}
```

**Detaljer**: `detalje: "tekst"` på en figur gør den klikbar (og fokuserbar med Tab). Seeren får en lille forklaringsboks.

## Navigation

Seeren scroller, eller bruger piletasterne ↓ → / ↑ ← (også PageDown, PageUp og mellemrum) for at gå et trin frem eller tilbage. Esc lukker en detaljeboks. Prikkerne i højre side hopper til en scene. Animationerne stopper, hvis seeren har slået reduceret bevægelse til.

## Ny figur eller nyt element?

Mangler der en figur, så lav den i registret (se `docs/ny-figur.md`). Så kan den bruges i alle fremtidige explainere.

Mangler der en hel type grafik, så tjek først de generelle elementer: `flow` (alt der strømmer langs en rute: strøm, vand, blod, data, varme), `boelge` (lyd, lys, radio), `maaler`, `skala`, `taeller`, `soejler`, `kurve`, `kredsloeb`, `pil`, `boks`. Er der stadig noget, der mangler, er det et nyt element i `engine/elements.js` med test og katalogeksempel. Det laves af den, der vedligeholder motoren, ikke midt i en explainer.

## Råd (lint)

`npm run build` og `npm run tjek` giver råd, der ikke stopper buildet, men som skal rettes, før en explainer er god:

- `maalgruppe` mangler, eller et trin har flere ord end målgruppen tåler.
- En scene har ingen figurer (kun elementer). Giv den en skuespiller.
- Et trin ændrer intet i billedet (ingen figur, intet element, intet kamera, ingen widget).
