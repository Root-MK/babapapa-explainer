# Historieformat (story.yaml)

En explainer er én fil: `explainers/<navn>/story.yaml`. Den beskriver **hvad** der sker; motoren står for tegning, animation, scroll, piletaster, bobler og widgets. Man skriver aldrig SVG eller JavaScript.

```
npm run new -- mit-emne              # opretter explainers/mit-emne/story.yaml fra skabelon
npm run dev -- mit-emne              # live forhåndsvisning, genindlæser ved hver gemning
npm run build -- mit-emne            # dist/mit-emne.html (én selvstændig fil, også gyldig som Claude-artifact)
npm run build -- mit-emne skin=nattemark    # samme historie i backup-stilen
```

Fejl i historien vises med forslag ("mente du ...?") både i `build` og i dev-siden, på historiens sprog (se [Sprog](#sprog-dansk-og-engelsk)). Den engelske udgave af dette dokument er [docs/en/story-format.md](en/story-format.md).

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
| `sprog` | `da` (standard) eller `en`. Sidens faste tekster (knapper, vejledning, quiz-svar), talformatet og `lang` følger det |
| `scener` | Listen af scener |

## Scene

```yaml
- id: marken            # bruges i navigation; skal være unik
  titel: 1 · Bos mark   # vises som lille overskrift over første tekst
  baggrund: flad        # flad (standard), inde, by, printplade, kyst, rum, mark, stald, jordprofil, kort
                        # (se figures/KATALOG.md); med indstillinger: {type: inde, bord: true, tavle: true}
                        # jordprofil med grundvand: {type: jordprofil, grundvand: 1080}
                        # i jordprofil ligger jordoverfladen ved y 262 (mark: y 700)
                        # mark uden baggrundens sol (fx til figuren sol): {type: mark, sol: false}
  tekstplads: bund      # bund (standard), top, venstre, hoejre eller auto (siden, der dækker mindst af figurerne)
  kamera: {x: 800, y: 450, zoom: 1}   # startkamera; {ved: chip, zoom: 3} følger en figur
  laengde: 4            # valgfri: hvor mange skærmhøjder scenen varer (standard 1 + 0,9 pr. trin)
  kun: "styring == 'dyse'"   # valgfri: vis kun scenen når udtrykket er sandt
  ind: fade             # sceneskift: fade (standard), zoom, panorer eller ingen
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
| `effekt` | ingen | `hop`, `ryst`, `pulser`, `drej`, `vip` eller `blink`, også `{type: pulser, styrke: 1, fart: 1}`. Virker på alt, også ting uden led (chip, pære, hjerte). `effekt: ingen` stopper |
| `ved` | – | Stil dig ved en anden figurs anker: `ved: paere.lys` eller `{ved: bat.plus, dx: 0, dy: -20}`. Overskriver `x` og `y` og følger med, når figuren flytter sig. Et senere trin med `x`/`y` slipper den |

Kun figurer: `positur`, `udtryk`, `siger` og `farver` (se nedenfor). Elementernes egne parametre står i `figures/KATALOG.md › Elementer`.

**Hvor ligger (x, y)?** For figurer er det fødderne. For de fleste elementer er det midten. `pil` og `sti` har `x: 0, y: 0` som standard, så `fra`, `til` og `punkter` er verdenskoordinater. Sætter man x og y, flyttes hele pilen. `prikker` har derimod de fælles standarder (x 800, y 700), så dens `punkter` er relative til (x, y). Vil man skrive verdenskoordinater, sætter man `x: 0, y: 0`. `roedder` vokser ned fra (x, y), og `skala` har midten i (x, y). Ankre (fx `plus` på `batteri` eller `lys` på `paere`) bruges med henvisninger, så man aldrig regner dem om i hånden (se næste afsnit). `babapapa koord <navn>` udskriver alle ankre og kasser i verdenskoordinater, og build skriver det samme i `dist/<navn>.koord.txt`.

### Henvisninger i stedet for koordinater

Overalt hvor der står et punkt i `pil.fra/til`, `boelge.fra/til`, `sti.punkter` og `flow.punkter`, kan man skrive en henvisning:

| skrives | betyder |
|---|---|
| `bat.plus` | ankeret `plus` på figuren med id `bat` |
| `bat` | midten af figuren (for et element: dets x, y) |
| `{ved: bat.minus, dx: 0, dy: 140}` | ankeret flyttet 140 ned |
| `sw.venstre` | et elements anker: `kontakt` (venstre, hoejre), `port` (a, b, ud), `boks` (top, bund, venstre, hoejre) |

Henvisninger regnes ved kørsel ud fra figurens aktuelle plads, skala og spejling, så pile og ledninger følger med, når figurer går eller skifter størrelse. Kameraet kan også følge en figur: `kamera: {ved: chip, zoom: 3}`.

**Rute.** `pil`, `sti` og `flow` har `rute: lige` (standard), `vinkel` (først lodret, så vandret), `vandret` (først vandret, så lodret) eller `bue`. Så er to henvisninger nok til en hel ledning:

```yaml
figurer:
  - {id: led1, element: flow, punkter: [bat.plus, sw.venstre], rute: vinkel, flyd: 0}
  - {id: led2, element: flow, punkter: [sw.hoejre, paere.top, paere.sokkel, {ved: paere.sokkel, dy: 140}, {ved: bat.minus, dy: 140}, bat.minus], rute: vandret, flyd: 0}
  - {id: sw, element: kontakt, x: 730, y: 330, laengde: 60, taendt: 1}
  - {id: lys, element: gloed, ved: paere.lys, styrke: 0}
  - {id: bat, figur: batteri, x: 380, y: 640, skala: 1.5}
  - {id: paere, figur: paere, x: 1180, y: 640, skala: 1.5}
```

### Mange ens: gentag

`gentag` laver mange kopier af én linje. Id'erne bliver `id0`, `id1`, ... I alle tekster udfyldes `{i}` (nummeret), `{kol}` og `{raek}`, og et udtryk uden variabler regnes ud med det samme.

```yaml
  - {id: ion, element: molekyle, gentag: {kol: 5, raek: 5, dx: 13, dy: 13}, x: 774, y: 444, r: 4.5,
     formel: '=({kol} + {raek}) % 2 ? "Cl-" : "Na+"'}
  - {id: p, figur: person, gentag: {antal: 4, dx: 160}, x: 300}
trin:
  - tekst: Alle ionerne vises.
    ion*: {vis: 1}             # stjerne rammer alle id'er, der starter med "ion"
    ion12: {vis: 0}            # og en enkelt kan stadig rammes for sig
    p*: {y: "={i} * 10 + 650"} # {i} virker også i stjerne-trin
```

**Farver pr. instans.** `farver: {skjorte: data4, haar: haar2}` på en figur bytter dens farvenøgler for netop den figur, så én `person` kan blive mange forskellige personer. Nøglerne er dem, figuren bruger, og værdierne er skindets farvenøgler (se KATALOG.md).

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

## Systemdiagrammer (IT og arkitektur)

Kategorierne `data`, `it`, `netvaerk`, `sikkerhed` og `drift` har figurer til at tegne systemer: databaser, caches, køer, containere, klynger, serverless-funktioner, Front Door, load balancere, firewalls, Key Vault, pipelines, dashboards og mange flere (se `figures/KATALOG.md`). De har alle ankrene `venstre`, `hoejre`, `top` og `bund`. Sæt dem sammen med `flow` og `zone`:

```yaml
figurer:
  - {id: vnet, element: zone, x: 800, y: 520, w: 1300, h: 520, titel: "VNet · Vesteuropa", farve: kemi}
  - {id: lb, figur: loadbalancer, x: 200, y: 560}
  - {id: c, figur: container, x: 620, y: 420, skala: 0.85, gentag: {antal: 3, dy: 130}}
  - {id: til0, element: flow, punkter: [lb.ud1, c0.venstre], rute: vandret, form: pakke, flyd: 0, vis: 0}
  - {id: cfg, element: kode, x: 1150, y: 300, titel: Dockerfile, linjer: ["FROM node:22", 'CMD ["npm", "start"]'], vis: 0}
trin:
  - tekst: Load balanceren sender kaldet videre.
    til0: {flyd: 1, vis: 1}
    cfg: {vis: 1}
```

`zone` er en stiplet ramme med en titel-fane (VNet, subnet, region, ressourcegruppe eller tillidsgrænse). Læg den først, så den ligger bagerst, og indlejr gerne zoner. `kode` er et kodevindue, hvor linjerne skrives frem med `vis`, og `fremhaev` markerer linjer. Se eksemplet `explainers/systemdesign` og hele guiden i [it-figurer.md](it-figurer.md).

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
- **Ind og ud.** `chip: {ind: skala}` popper chippen frem, og `mia: {ind: venstre}` lader Mia glide ind fra venstre (alpha sættes selv til 1). `ud: hoejre` får hende til at glide ud og forsvinde. Retninger: `venstre`, `hoejre`, `op`, `ned` og `skala`.
- **Tidsforskydning.** `forsinkelse: 0.3` på en figur i et trin får den til at starte senere i overgangen (andel 0-1). Med `gentag: {antal: 8, dx: 100, forskyd: 0.08}` kommer kopierne én efter én, når et trin ændrer dem (`p*: {vis: 1}`).
- **Blødhed.** `blid: inud` (standard), `ind`, `ud`, `lineaer` eller `spring` (skyder lidt over og falder på plads). Det kan sættes på hele trinnet (`blid: spring`) eller på én figur (`chip: {ind: skala, blid: spring}`).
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

## Autoscroll

Forsiden har en **▶ Auto**-knap, og der er en afspil/pause-knap og en tempoknap (0,75×, 1× eller 1,5×) ved pilene nederst. Autoscroll går et trin ad gangen og står stille i læsetid: 1,5 s + 1 s overgang + ordene i tekst og talebobler ÷ læsehastighed. Læsehastigheden følger `maalgruppe`: børn 110, unge 160, voksne 200 og fagfolk 230 ord i minuttet. Ved en skyder venter den 4 s ekstra. Ved en quiz eller et spor stopper den, til seeren har svaret. Musehjul, touch, piletaster og klik på prikkerne sætter den på pause, og mellemrum skifter mellem afspil og pause. Tallene står i `engine/autoscroll.js`. Kortere tekster giver altså også en hurtigere autoscroll.

## Navigation

Seeren scroller, eller bruger piletasterne ↓ → / ↑ ← (også PageDown, PageUp og mellemrum) for at gå et trin frem eller tilbage. Esc lukker en detaljeboks. Prikkerne i højre side hopper til en scene. Animationerne stopper, hvis seeren har slået reduceret bevægelse til.

## Ny figur eller nyt element?

Mangler der en figur, så lav den i registret (se `docs/ny-figur.md`). Så kan den bruges i alle fremtidige explainere.

Mangler der en hel type grafik, så tjek først de generelle elementer: `flow` (alt der strømmer langs en rute: strøm, vand, blod, data, varme), `boelge` (lyd, lys, radio), `maaler`, `skala`, `taeller`, `soejler`, `kurve`, `kredsloeb`, `pil`, `boks`. Er der stadig noget, der mangler, er det et nyt element i `engine/elements.js` med test og katalogeksempel. Det laves af den, der vedligeholder motoren, ikke midt i en explainer.

## Sprog (dansk og engelsk)

`sprog: en` gør sidens faste tekster engelske ("Interactive explainer", "Correct.", "Next step"), og tal skrives 12,345.6 i stedet for 12.345,6. Historien kan skrives med engelske nøgler og navne (`title`, `scenes`, `steps`, `figure: farmer`, `pose: wave`, `background: field`). Danske og engelske navne kan blandes, og en historie med `title` eller `scenes` øverst regnes som engelsk. Alle engelske navne står i `engine/aliases.js` og i `figures/CATALOG.md`.

Fejl og råd skrives på historiens sprog. Vil man have dem på et andet sprog, kan man skrive `sprog=en` på kommandolinjen eller sætte miljøvariablen `BABAPAPA_LANG=en`.

## Råd (lint)

`npm run build` og `npm run tjek` giver råd, der ikke stopper buildet, men som skal rettes, før en explainer er god:

- `maalgruppe` mangler, eller et trin har flere ord end målgruppen tåler.
- En scene har ingen figurer (kun elementer). Giv den en skuespiller.
- Et trin ændrer intet i billedet (ingen figur, intet element, intet kamera, ingen widget).
