# Figurformat (.fig.json)

En figur er en JSON-fil i `figures/<kategori>/<navn>.fig.json`. Den tegnes én gang og genbruges i alle explainere og i begge skind.

```json
{
  "navn": "landmand",
  "kategori": "mennesker",
  "rig": "menneske",
  "beskrivelse": "Landmand med stråhat, skjorte og overalls.",
  "hoejde": 146,
  "ankre": { "top": [0, -146], "mund": [2, -104], "haand": [17, -84] },
  "dele": [ ... ]
}
```

| felt | betydning |
|---|---|
| `navn` | Skal være det samme som filnavnet |
| `kategori` | Skal være det samme som mappen: mennesker, dyr, planter, natur, maskiner, bygninger eller en ny |
| `rig` | Hvilken rig (`poses/<rig>.json`) figuren bruger, eller `ingen` |
| `beskrivelse` | Én sætning. Står i kataloget, som AI'en læser |
| `hoejde` | Ca. højde i pixels ved skala 1 |
| `ankre` | Navngivne punkter. `top` bruges til talebobler og detaljebokse |
| `dele` | Tegningen: former og led |

## Koordinater

`(0, 0)` er figurens fødder/bundmidte. Negativ `y` er opad. Tegn figuren cirka i den størrelse, den har ved `skala: 1` (et menneske er ca. 150 høj, en traktor ca. 200 bred).

## Former

Hver form har én formnøgle og en farvenøgle `c` fra skindet (aldrig hex):

| form | værdi |
|---|---|
| `rect` | `[x, y, w, h, hjørneradius]` |
| `circle` | `[cx, cy, r]` |
| `ellipse` | `[cx, cy, rx, ry]` |
| `path` | SVG-sti, fx `"M0,0 Q10,-20 20,0 Z"` |
| `poly` | `[x1, y1, x2, y2, ...]` |
| `line` | `[x1, y1, x2, y2]` med `w` = stregbredde |
| `text` | `[x, y, størrelse]` med `t` = teksten |

Valgfrit på alle former:

- `ns: true`: ingen skygge eller streg. Bruges til små detaljer som knapper og øjne.
- `o`: gennemsigtighed (0-1).
- `rot`: `[grader, cx, cy]`.
- `kontur`: tegner kun omridset med denne bredde, fx et rat eller briller.

## Led (rig)

Et led er et objekt med `id`, omdrejningspunkt `o: [x, y]` og `indhold` (former, under-led og ansigt). Leddet drejer om `o`, og alt i `indhold` følger med. **Koordinaterne i `indhold` er relative til `o`**: `o` flytter leddet, så `[0, 0]` i indholdet ligger præcis i omdrejningspunktet. Et under-leds `o` er tilsvarende relativt til forældreleddets `o`. Rækkefølgen er tegnerækkefølgen: det første ligger bagerst.

```json
{ "id": "armR", "o": [17, -44], "indhold": [
  { "rect": [-5.5, -5, 11, 29, 5.5], "c": "skjorte" },
  { "id": "armR2", "o": [0, 21], "indhold": [
    { "rect": [-5.5, -5, 11, 26, 5.5], "c": "skjorte" },
    { "circle": [0, 23, 6.5], "c": "hud" }
  ] }
] }
```

Ledenes id'er skal matche rig'ens `led` (se `poses/<rig>.json`). Så virker alle rig'ens positurer automatisk. Et figur-led, rig'en ikke kender, står bare stille. Et `root`-led om hele kroppen er praktisk.

## Ansigt

Motoren tegner ansigtet, så alle figurer får alle udtryk (glad, neutral, begejstret, sur, ligeglad, overrasket, bekymret, taenksom) og blinker:

```json
{ "ansigt": [x, y, skala], "oejne": 5 }
```

`oejne` er den halve øjenafstand. Læg ansigtet inde i hoved-leddet, så det følger med, når hovedet drejer.

## Rigs og positurer

`poses/<rig>.json` har `led` (liste) og `positurer`. En positur er vinkler pr. led:

```json
"vink": { "armR": -150, "armR2": [-30, 25, 6], "bob": [0, 2, 3] }
```

- tal: fast vinkel i grader
- `[basis, udsving, fart, fase]`: svinger (sinus) omkring basis
- `{ "spin": grader_pr_sekund }`: drejer rundt, fx hjul og rotorer
- `bob`: lodret op-og-ned-bevægelse af hele figuren

Skift mellem positurer blendes blødt af motoren.

## Tjek

```
npm run validate   # tjekker alle figurer, rigs, skind og historier
npm run catalog    # opdaterer figures/KATALOG.md og dist/katalog.html (visuelt katalog)
```
