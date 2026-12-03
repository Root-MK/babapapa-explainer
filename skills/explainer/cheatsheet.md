# Cheat sheet: story.yaml (English)

**Before anything else:** unless the user named both audience and angle, ask for both (SKILL.md section 0).

The Danish sister is `snydeark.md`. English and Danish names can be mixed; every English name is in `figures/CATALOG.md`.

```yaml
language: en                # en | da: the page's buttons, guide, quiz feedback and number format
audience: teens             # kids | teens | adults | experts (sets language, depth and text length)
theme: electronics          # free word: the area the topic belongs to
title: Short title
subtitle: What the reader learns.
intro: One or two lines above the first scene.
outro: "**In short:** ..."
sources: ["Source 1", "Source 2"]
variables: {ha: 120, share: 18}
compute: {saved: ha * (1 - share / 100)}

scenes:
  - id: start                 # unique
    title: 1 · Heading
    background: flat          # flat | indoor | city | circuitboard | coast | space | field | cowshed | soil | map
                              # {type: indoor, table: true, board: true}, {type: coast, sea: 1000}, {type: soil, groundwater: 1080}, {type: field, sun: false}
    caption: auto             # bottom | top | left | right | auto (covers least)
    enter: fade               # scene change: fade | zoom | pan | none
    camera: {x: 800, y: 450, zoom: 1}
    figures:
      - {id: mia, figure: teen, x: 500, scale: 1.6, says: "Hi!"}
      - {id: chip, figure: chip, x: 1200, y: 600, scale: 1.5, alpha: 0, detail: "Click info"}
      - {id: bat, figure: battery, x: 800, y: 640}
      - {id: current, element: flow, points: [bat.plus, chip.left], route: elbow, form: elektron, flyd: 0}
      - {id: p, element: arrow, from: mia.mouth, to: {at: chip.top, dy: -10}, bend: 40, show: 0}
      - {id: bit, element: text, text: "{i}", repeat: {count: 4, dx: 80}, x: 900, y: 200, show: 0}
      - {id: friend, figure: person, x: 200, colors: {skjorte: data4, haar: haar2}}
      - {id: phone1, figure: phone, attach: {figure: mia, joint: armR2}, y: 30, scale: 0.3}
      - {id: dr, figure: drone, x: 300, y: 200, along: {points: [[0,0],[800,0]], t: 0, drej: false}}
    steps:
      - text: First point.
      - text: Next point.
        mia: {pose: point, expression: excited, says: "Look there!"}
        chip: {enter: scale, easing: spring, effect: pulse}
        current: {flyd: 1}
        p: {show: 1}
        bit*: {show: 1}
        dr: {along: {t: 1}}
        camera: {x: 900, zoom: 1.5}
        transition: 0.6
      - text: "Bo saves {fmt(saved)} litres."
        widget: {type: slider, var: share, min: 0, max: 100, label: "Share", unit: "%"}
```

The ground is at y 700. The sky goes up to y -1800, and space is from about y -3000 to -4200. The world is 1600 × 900.

**Coordinates:** figures stand with their feet at (x, y). Most elements have their centre at (x, y). `arrow` and `path` use world coordinates in `from`/`to`/`points` (their x and y are 0). `dots.points` are relative to x, y (set `x: 0, y: 0` for world coordinates).

**Don't compute by hand:** write `bat.plus` (figure id.anchor), `bat` (the middle) or `{at: bat.minus, dx: 0, dy: 140}` in `from`, `to` and `points`. `at: bulb1.lys` puts an element/figure on an anchor, and `camera: {at: chip, zoom: 3}` follows a figure. Element anchors: `switch` (left, right), `gate` (a, b, ud), `box` (top, bund, left, right). `route: elbow` (vertical first), `horizontal` or `arc`. `bp koord <name> [scene]` shows every anchor in world coordinates.

**Motion without a rig:** `effect: bounce | shake | pulse | spin | tilt | blink` (or `{type: pulse, strength: 2, speed: 1}`, `effect: none` stops it). **Enter/exit in a step:** `enter: left | right | up | down | scale`, `exit: ...`, `delay: 0.3`, `easing: inout | in | out | linear | spring` (also on the whole step). `repeat: {..., stagger: 0.1}` lets copies come one by one.

**Poses (person):** still, rest, wave, walk, run, point, think, cheer, celebrate, carry, hold, look_up, drill, pull, sit, shrug, count and explain. **Machine:** drive, work, folded, shake and start.

**Many alike:** `repeat: {count: 4, dx: 160}` or `{cols: 5, rows: 5, dx: 50, dy: 50}` gives id0, id1, ...; `{i}`, `{kol}`, `{raek}` are filled in; `id*: {...}` in a step hits them all.

**YAML trap:** a text with a comma in a `[...]` list must be in quotes, or it becomes two items: `answers: ["CO₂, water and light", "Soil"]`. A `{...}` or `[...]` may continue over several lines.

**Common properties:** x, y, at, scale, rotate, flip, sy, skx, alpha, float and along. **Figures only:** pose, expression, says and colors.

**Expressions (faces):** happy, neutral, excited, angry, meh, surprised, worried, thoughtful.

**Widgets:**
- slider: `var`, `min`, `max`, `step`, `label`, `unit`, `decimals`
- quiz: `id`, `question`, `answers` (2-4), `correct`, `explanation`, `reaction: {figure, correct, wrong}`
- branch: `var`, `question`, `choices: [{value, text}]`. Scenes are shown and hidden with `only: "var == 'x'"`

**Expressions in values:** `"=a * b"`, also colours, pose and expression: `color: "=n > 50 ? 'data1' : 'data5'"` (computed values use the Danish names). **In text:** `{fmt(a, 1)}` (also `box.title`). Literal curly brackets are written `{{` and `}}`. **Functions:** min, max, abs, floor, ceil, round, clamp, pow, sqrt, log10 and fmt. When a step changes a text/colour on an element (such as `formula`), it redraws by itself.

**Charts:** `pie` (`data: [{label, value, color}]`, `hole: 0.45`), `bars` (`data` or `series: [{name, color}]` + `data: [{label, values: [..]}]`, `stacked: true`), `curve` (`values` or `series: [{name, values, color}]`, `xaxis`, `yaxis`, `marker`), `timeline` (`events: [{year, text}]`, `marker`), `compare` (`titles: [a, b]`, `left`, `right`, `highlight`), `table` (`columns`, `rows`, `highlight`). All are drawn on with `show: 0→1`.

**IT and system design:** the figures in `data`, `it`, `netvaerk`, `sikkerhed` and `drift` (see CATALOG.md: database, cache, queue, container, cluster, function, front_door, load_balancer, firewall, waf, key_vault, pipeline, dashboard and many more) have the anchors left, right, top and bottom. `zone` groups them (`{id: vnet, element: zone, x: 800, y: 500, w: 1200, h: 500, title: "VNet", color: kemi}`, put it first). `code` shows configuration (`{element: code, title: app.yaml, lines: ["port: 80"], highlight: [0]}`). `load_balancer` and `event_bus` have the anchors out1, out2 and out3. Flows between services: `form: pakke`, and `show: 0` until they are switched on. The full guide: `docs/en/it-figures.md`.

**Chemistry:** `molecule` (formulas in the catalog, also ions like `NO3-`, `NH4+`, `Ca2+`, `SO42-` with a charge sign, and salts like `NaCl`), `crystal` (ion lattice that dissolves with `dissolve: 0→1`), `reaction` (balanced equation), `scale` (pH and the like with a marker) and `roots` (root system with nodules). In `soil` the surface is at y 262.

**Check other values:** `bp tjek <name> salt=9` sets a variable before the check (such as a slider's extreme). Every branch is checked by itself.

**Flags in PowerShell:** write `skin=nattemark` and `mobil` instead of `--skin nattemark` and `--mobil`. `sprog=en` gives errors and advice in English.

**Attach to a figure:** `attach: {figure: mia, joint: armR2}` follows a joint (hand, arm); `attach: {figure: tractor, anchor: udstoedning}` follows an anchor (see "anchors" in the catalog). x, y, rotate and scale are an offset.

**Remove a speech bubble:** `mia: {says: null}` (otherwise `says` only applies in the step it is in).

**Reserved ids:** text, widget, camera, transition, weight, easing (and their Danish names tekst, kamera, overgang, vaegt, blid).

Poses per rig and the elements' parameters are in `figures/CATALOG.md`.
