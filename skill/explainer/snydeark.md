# Snydeark: story.yaml

```yaml
maalgruppe: unge            # boern | unge | voksne | fagfolk (styrer sprog, dybde og tekstlængde)
tema: elektronik            # frit ord: hvilket område emnet hører til
titel: Kort titel
undertitel: Hvad seeren lærer.
intro: Én-to linjer over første scene.
afslutning: "**Kort fortalt:** ..."
kilder: ["Kilde 1", "Kilde 2"]
variabler: {ha: 120, andel: 18}
beregn: {sparet: ha * (1 - andel / 100)}

scener:
  - id: start                 # unik
    titel: 1 · Overskrift
    baggrund: flad            # flad | inde | by | printplade | kyst | rum | mark | stald | jordprofil | kort
                              # {type: inde, bord: true, tavle: true}, {type: kyst, hav: 1000}, {type: jordprofil, grundvand: 1080}
    tekstplads: bund          # bund | top | venstre | hoejre
    kamera: {x: 800, y: 450, zoom: 1}
    figurer:
      - {id: mia, figur: ung, x: 500, skala: 1.6, siger: "Hej!"}
      - {id: chip, figur: chip, x: 1200, y: 600, skala: 1.5, detalje: "Klik-info"}
      - {id: strom, element: flow, punkter: [[700, 400], [1107, 400], [1107, 519]], form: elektron, flyd: 0}
      - {id: p, element: pil, fra: [600, 400], til: [900, 300], bue: 40, vis: 0}
      - {id: tlf, figur: telefon, i: {figur: mia, led: armR2}, y: 30, skala: 0.3}
      - {id: dr, figur: drone, x: 300, y: 200, langs: {punkter: [[0,0],[800,0]], t: 0, drej: false}}
    trin:
      - tekst: Første pointe.
      - tekst: Næste pointe.
        mia: {positur: peg, udtryk: begejstret, siger: "Se der!"}
        strom: {flyd: 1}
        p: {vis: 1}
        dr: {langs: {t: 1}}
        kamera: {x: 900, zoom: 1.5}
        overgang: 0.6
      - tekst: "Bo sparer {fmt(sparet)} liter."
        widget: {type: skyder, var: andel, min: 0, max: 100, etiket: "Andel", enhed: "%"}
```

Jorden ligger ved y 700. Himlen går op til y -1800, og rummet fra cirka y -3000 til -4200. Verden er 1600 × 900.

**Koordinater:** figurer står med fødderne i (x, y). De fleste elementer har midten i (x, y). `pil` og `sti` bruger verdenskoordinater i `fra`/`til`/`punkter` (deres x og y er 0). `prikker.punkter` er relative til x, y (sæt `x: 0, y: 0` for verdenskoordinater).

**YAML-fælde:** en tekst med komma i en `[...]`-liste skal i anførselstegn, ellers bliver den til to elementer: `svar: ["CO₂, vand og lys", "Jord"]`.

**Fælles egenskaber:** x, y, skala, rot, flip, sy, skx, alpha, svaev og langs. **Kun figurer:** positur, udtryk og siger.

**Udtryk:** glad, neutral, begejstret, sur, ligeglad, overrasket, bekymret, taenksom.

**Widgets:**
- skyder: `var`, `min`, `max`, `trin`, `etiket`, `enhed`, `decimaler`
- quiz: `id`, `spoergsmaal`, `svar` (2-4), `rigtigt`, `forklaring`, `reaktion: {figur, rigtig, forkert}`
- spor: `var`, `spoergsmaal`, `valg: [{vaerdi, tekst}]`. Scener vises og skjules med `kun: "var == 'x'"`

**Udtryk i værdier:** `"=a * b"`, også farver, positur og udtryk: `farve: "=n > 50 ? 'data1' : 'data5'"`. **I tekst:** `{fmt(a, 1)}` (også `boks.titel`). Ordrette krøllede parenteser skrives `{{` og `}}`. **Funktioner:** min, max, abs, floor, ceil, round, clamp, pow, sqrt, log10 og fmt. Skifter et trin en tekst/farve på et element (fx `formel`), tegnes det om af sig selv.

**Kemi:** `molekyle` (formler i kataloget, også ioner som `NO3-`, `NH4+`, `Ca2+`, `SO42-` med ladningsskilt, og salte som `NaCl`), `krystal` (iongitter der opløses med `oploes: 0→1`), `reaktion` (afstemt ligning), `skala` (pH o.l. med markør) og `roedder` (rodnet med knolde). I `jordprofil` er overfladen ved y 262.

**Tjek andre værdier:** `npm run tjek -- <navn> salt=9` sætter en variabel før gennemgangen (fx skyderens yderpunkt). Alle spor gennemgås af sig selv.

**Flag i PowerShell:** skriv `skin=nattemark` og `mobil` i stedet for `--skin nattemark` og `--mobil`.

**Hægt på en figur:** `i: {figur: mia, led: armR2}` følger et led (hånd, arm); `i: {figur: traktor, anker: udstoedning}` følger et anker (se "ankre" i kataloget). x, y, rot og skala er en forskydning.

**Taleboble væk igen:** `mia: {siger: null}` (ellers gælder `siger` kun i det trin, den står i).

**Reserverede id'er:** tekst, widget, kamera, overgang og vaegt.

Positurer pr. rig og elementernes parametre står i `figures/KATALOG.md`.
