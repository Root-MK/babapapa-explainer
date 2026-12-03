# Snydeark: story.yaml

**Før alt andet:** har brugeren ikke selv nævnt målgruppe og vinkel, så spørg om begge (SKILL.md afsnit 0).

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
                              # {type: inde, bord: true, tavle: true}, {type: kyst, hav: 1000}, {type: jordprofil, grundvand: 1080}, {type: mark, sol: false}
    tekstplads: auto          # bund | top | venstre | hoejre | auto (dækker mindst)
    ind: fade                 # sceneskift: fade | zoom | panorer | ingen
    kamera: {x: 800, y: 450, zoom: 1}
    figurer:
      - {id: mia, figur: ung, x: 500, skala: 1.6, siger: "Hej!"}
      - {id: chip, figur: chip, x: 1200, y: 600, skala: 1.5, alpha: 0, detalje: "Klik-info"}
      - {id: bat, figur: batteri, x: 800, y: 640}
      - {id: strom, element: flow, punkter: [bat.plus, chip.venstre], rute: vinkel, form: elektron, flyd: 0}
      - {id: p, element: pil, fra: mia.mund, til: {ved: chip.top, dy: -10}, bue: 40, vis: 0}
      - {id: bit, element: tekst, tekst: "{i}", gentag: {antal: 4, dx: 80}, x: 900, y: 200, vis: 0}
      - {id: ven, figur: person, x: 200, farver: {skjorte: data4, haar: haar2}}
      - {id: tlf, figur: telefon, i: {figur: mia, led: armR2}, y: 30, skala: 0.3}
      - {id: dr, figur: drone, x: 300, y: 200, langs: {punkter: [[0,0],[800,0]], t: 0, drej: false}}
    trin:
      - tekst: Første pointe.
      - tekst: Næste pointe.
        mia: {positur: peg, udtryk: begejstret, siger: "Se der!"}
        chip: {ind: skala, blid: spring, effekt: pulser}
        strom: {flyd: 1}
        p: {vis: 1}
        bit*: {vis: 1}
        dr: {langs: {t: 1}}
        kamera: {x: 900, zoom: 1.5}
        overgang: 0.6
      - tekst: "Bo sparer {fmt(sparet)} liter."
        widget: {type: skyder, var: andel, min: 0, max: 100, etiket: "Andel", enhed: "%"}
```

Jorden ligger ved y 700. Himlen går op til y -1800, og rummet fra cirka y -3000 til -4200. Verden er 1600 × 900.

**Koordinater:** figurer står med fødderne i (x, y). De fleste elementer har midten i (x, y). `pil` og `sti` bruger verdenskoordinater i `fra`/`til`/`punkter` (deres x og y er 0). `prikker.punkter` er relative til x, y (sæt `x: 0, y: 0` for verdenskoordinater).

**Regn ikke i hånden:** skriv `bat.plus` (figur-id.anker), `bat` (midten) eller `{ved: bat.minus, dx: 0, dy: 140}` i `fra`, `til` og `punkter`. `ved: paere.lys` sætter et element/en figur på et anker, og `kamera: {ved: chip, zoom: 3}` følger en figur. Element-ankre: `kontakt` (venstre, hoejre), `port` (a, b, ud), `boks` (top, bund, venstre, hoejre). `rute: vinkel` (lodret først), `vandret` eller `bue`. `bp koord <navn> [scene]` viser alle ankre i verdenskoordinater.

**Bevægelse uden rig:** `effekt: hop | ryst | pulser | drej | vip | blink` (eller `{type: pulser, styrke: 2, fart: 1}`, `effekt: ingen` stopper). **Ind/ud i et trin:** `ind: venstre | hoejre | op | ned | skala`, `ud: ...`, `forsinkelse: 0.3`, `blid: inud | ind | ud | lineaer | spring` (også på hele trinnet). `gentag: {..., forskyd: 0.1}` lader kopier komme én efter én.

**Positurer (menneske):** stille, hvile, vink, gaa, loeb, peg, taenk, juble, jubel, baer, hold, kig_op, bor, traek, sid, skuldertraek, tael og forklar. **Maskine:** koer, arbejd, foldet, ryst og start.

**Mange ens:** `gentag: {antal: 4, dx: 160}` eller `{kol: 5, raek: 5, dx: 50, dy: 50}` giver id0, id1, ...; `{i}`, `{kol}`, `{raek}` udfyldes; `id*: {...}` i et trin rammer dem alle.

**YAML-fælde:** en tekst med komma i en `[...]`-liste skal i anførselstegn, ellers bliver den til to elementer: `svar: ["CO₂, vand og lys", "Jord"]`. En `{...}` eller `[...]` må gerne fortsætte over flere linjer.

**Fælles egenskaber:** x, y, ved, skala, rot, flip, sy, skx, alpha, svaev og langs. **Kun figurer:** positur, udtryk, siger og farver.

**Udtryk:** glad, neutral, begejstret, sur, ligeglad, overrasket, bekymret, taenksom.

**Widgets:**
- skyder: `var`, `min`, `max`, `trin`, `etiket`, `enhed`, `decimaler`
- quiz: `id`, `spoergsmaal`, `svar` (2-4), `rigtigt`, `forklaring`, `reaktion: {figur, rigtig, forkert}`
- spor: `var`, `spoergsmaal`, `valg: [{vaerdi, tekst}]`. Scener vises og skjules med `kun: "var == 'x'"`

**Udtryk i værdier:** `"=a * b"`, også farver, positur og udtryk: `farve: "=n > 50 ? 'data1' : 'data5'"`. **I tekst:** `{fmt(a, 1)}` (også `boks.titel`). Ordrette krøllede parenteser skrives `{{` og `}}`. **Funktioner:** min, max, abs, floor, ceil, round, clamp, pow, sqrt, log10 og fmt. Skifter et trin en tekst/farve på et element (fx `formel`), tegnes det om af sig selv.

**Diagrammer:** `cirkel` (`data: [{etiket, vaerdi, farve}]`, `hul: 0.45`), `soejler` (`data` eller `serier: [{navn, farve}]` + `data: [{etiket, vaerdier: [..]}]`, `stablet: true`), `kurve` (`vaerdier` eller `serier: [{navn, vaerdier, farve}]`, `xakse`, `yakse`, `markoer`), `tidslinje` (`begivenheder: [{aar, tekst}]`, `markoer`), `sammenlign` (`titler: [a, b]`, `venstre`, `hoejre`, `fremhaev`), `tabel` (`kolonner`, `raekker`, `fremhaev`). Alle tegnes frem med `vis: 0→1`.

**IT og systemdesign:** figurerne i `data`, `it`, `netvaerk`, `sikkerhed` og `drift` (se KATALOG.md) har ankrene venstre, hoejre, top og bund. `zone` grupperer (`{id: vnet, element: zone, x: 800, y: 500, w: 1200, h: 500, titel: "VNet", farve: kemi}`, læg den først). `kode` viser konfiguration (`{element: kode, titel: app.yaml, linjer: ["port: 80"], fremhaev: [0]}`). `loadbalancer` og `eventbus` har ankrene ud1, ud2 og ud3. Flows mellem tjenester: `form: pakke`, og `vis: 0`, til de tændes. Hele guiden: `docs/it-figurer.md`.

**Kemi:** `molekyle` (formler i kataloget, også ioner som `NO3-`, `NH4+`, `Ca2+`, `SO42-` med ladningsskilt, og salte som `NaCl`), `krystal` (iongitter der opløses med `oploes: 0→1`), `reaktion` (afstemt ligning), `skala` (pH o.l. med markør) og `roedder` (rodnet med knolde). I `jordprofil` er overfladen ved y 262.

**Tjek andre værdier:** `bp tjek <navn> salt=9` sætter en variabel før gennemgangen (fx skyderens yderpunkt). Alle spor gennemgås af sig selv.

**Flag i PowerShell:** skriv `skin=nattemark` og `mobil` i stedet for `--skin nattemark` og `--mobil`.

**Hægt på en figur:** `i: {figur: mia, led: armR2}` følger et led (hånd, arm); `i: {figur: traktor, anker: udstoedning}` følger et anker (se "ankre" i kataloget). x, y, rot og skala er en forskydning.

**Taleboble væk igen:** `mia: {siger: null}` (ellers gælder `siger` kun i det trin, den står i).

**Reserverede id'er:** tekst, widget, kamera, overgang og vaegt.

Positurer pr. rig og elementernes parametre står i `figures/KATALOG.md`.
