# Story format (story.yaml)

An explainer is one file: `explainers/<name>/story.yaml`. It describes **what** happens; the engine takes care of drawing, animation, scrolling, arrow keys, speech bubbles and widgets. You never write SVG or JavaScript.

```
npm run new -- my-topic                # creates explainers/my-topic/story.yaml from a template
npm run dev -- my-topic                # live preview, reloads on every save
npm run build -- my-topic              # dist/my-topic.html (one self-contained file, also valid as a Claude artifact)
npm run build -- my-topic skin=nattemark    # the same story in the backup style
```

Errors in the story are shown with suggestions ("Did you mean ...?") in `build` and on the dev page, in the story's language (see [Language](#language)). The Danish version of this document is [docs/historieformat.md](../historieformat.md).

The engine's own names are Danish. Every key and name in this document is the English alias, and the Danish name works too: `title` and `titel` are the same key, `figure: farmer` and `figur: landmand` are the same figure. All aliases are in `engine/aliases.js`, and the figures, poses and elements with their English names are in `figures/CATALOG.md`.

## Top level

| key | meaning |
|---|---|
| `title` | Page title (required) |
| `language` | `en` or `da`. The page's fixed texts (buttons, guide, quiz feedback), the number format and `lang` follow it. A story with `title` or `scenes` at the top counts as English |
| `audience` | `kids`, `teens`, `adults` or `experts`. Sets the text limit in the advice (25/35/45/60 words per step) and should set language and depth |
| `theme` | Free word for the area (such as `electronics`, `biology`, `economics`). For planning and overview |
| `subtitle` | One sentence under the title |
| `intro` | Text above the first scene (markdown: `**bold**`, `*italic*`, empty line = new paragraph) |
| `outro` | Text after the last scene |
| `sources` | List of sources, shown at the bottom |
| `skin` | `papirklip` (paper cut, default) or `nattemark` (night field). The reader can always switch at the top |
| `variables` | Numbers and texts that widgets can change, such as `share: 18` |
| `compute` | Derived numbers, such as `saved: litres_full - litres_spot`. Recomputed on every change |
| `scenes` | The list of scenes |

## Scene

```yaml
- id: field             # used in navigation; must be unique
  title: 1 · Bo's field # shown as a small heading above the first text
  background: flat      # flat (default), indoor, city, circuitboard, coast, space, field, cowshed, soil, map
                        # (see figures/CATALOG.md); with settings: {type: indoor, table: true, board: true}
                        # soil with groundwater: {type: soil, groundwater: 1080}
                        # in soil the surface is at y 262 (field: y 700)
                        # a field without its own sun (e.g. for the sun figure): {type: field, sun: false}
  caption: bottom       # bottom (default), top, left, right or auto (the side that covers the figures least)
  camera: {x: 800, y: 450, zoom: 1}   # starting camera; {at: chip, zoom: 3} follows a figure
  length: 4             # optional: how many screen heights the scene lasts (default 1 + 0.9 per step)
  only: "control == 'dyse'"   # optional: show the scene only when the expression is true
  enter: fade           # scene change: fade (default), zoom, pan or none
  figures: [...]
  steps: [...]
```

Background with parameters: `background: {type: flat, color: jord2}` or `{type: map, field: [200,130,1200,620]}`.

**World and camera.** The world is 1600 × 900. The ground is at `y: 700`. The sky goes on upwards: clouds around `y: -400`, the atmosphere around `y: -1800` and space with stars from about `y: -3000` to `-4200`. The camera `{x, y, zoom}` points at a spot in the world, and the background layers follow with parallax. A camera pan from the field up to a satellite is just:

```yaml
steps:
  - text: Bo looks up.
    camera: {y: -1400, zoom: 0.8}
  - text: Far up in space.
    camera: {y: -3600}
```

## Figures in a scene

Everything that moves is in `figures`. Each has an `id` and either `figure` (a drawn figure from the registry) or `element` (built-in graphics such as maps, arrows and charts).

```yaml
figures:
  - id: bo
    figure: farmer         # name from figures/CATALOG.md
    x: 520
    scale: 1.6
    pose: wave             # from the figure's rig (CATALOG.md › Rigs and poses)
    expression: happy      # happy, neutral, excited, angry, meh, surprised, worried, thoughtful
    says: "Hi!"            # speech bubble in the first step
    detail: "Bo has run the farm for 20 years."   # click/hover shows a small box
  - id: arrow1
    element: arrow
    from: [300, 400]
    to: [700, 300]
    bend: 60
    show: 0                # drawn on later with show: 1
```

Properties all figures and elements have:

| property | default | meaning |
|---|---|---|
| `x`, `y` | 800, 700 | Position in the world. For figures `y` is the feet |
| `scale` | 1 | Size |
| `rotate` | 0 | Rotation in degrees |
| `flip` | false | Mirror (look left) |
| `sy`, `skx` | 1, 0 | Vertical stretch and skew (squash, jump, wind) |
| `alpha` | 1 | Opacity, 0 = invisible |
| `float` | 0 | Hovering motion in pixels (clouds, drones, satellites) |
| `along` | – | Follow a route, see below |
| `effect` | none | `bounce`, `shake`, `pulse`, `spin`, `tilt` or `blink`, also `{type: pulse, strength: 1, speed: 1}`. Works on everything, also things without joints (chip, bulb, heart). `effect: none` stops it |
| `at` | – | Stand at another figure's anchor: `at: bulb1.lys` or `{at: bat.plus, dx: 0, dy: -20}`. Overrides `x` and `y` and follows when the figure moves. A later step with `x`/`y` lets go |

Figures only: `pose`, `expression`, `says` and `colors` (see below). The elements' own parameters are in `figures/CATALOG.md › Elements`.

**Where is (x, y)?** For figures it is the feet. For most elements it is the centre. `arrow` and `path` have `x: 0, y: 0` by default, so `from`, `to` and `points` are world coordinates. Setting x and y moves the whole arrow. `dots` instead has the common defaults (x 800, y 700), so its `points` are relative to (x, y); to write world coordinates, set `x: 0, y: 0`. `roots` grow down from (x, y), and `scale` (the element) is centred at (x, y). Anchors (such as `plus` on `battery` or `lys` on `bulb`) are used with references, so you never compute them by hand (see the next section). `babapapa koord <name>` prints all anchors and boxes in world coordinates, and build writes the same to `dist/<name>.koord.txt`.

### References instead of coordinates

Anywhere a point goes in `arrow.from/to`, `wave.from/to`, `path.points` and `flow.points`, you can write a reference:

| written | means |
|---|---|
| `bat.plus` | the anchor `plus` on the figure with id `bat` |
| `bat` | the middle of the figure (for an element: its x, y) |
| `{at: bat.minus, dx: 0, dy: 140}` | the anchor moved 140 down |
| `sw.left` | an element's anchor: `switch` (left, right), `gate` (a, b, ud), `box` (top, bund, left, right) |

Anchor names come from the catalog and are Danish; `left`, `right`, `mouth`, `hand` and a few more also work in English. References are computed while the page runs from the figure's current place, scale and mirroring, so arrows and wires follow when figures walk or change size. The camera can follow a figure too: `camera: {at: chip, zoom: 3}`.

**Route.** `arrow`, `path` and `flow` have `route: straight` (default), `elbow` (vertical first, then horizontal), `horizontal` (horizontal first, then vertical) or `arc`. Two references are then enough for a whole wire:

```yaml
figures:
  - {id: wire1, element: flow, points: [bat.plus, sw.left], route: elbow, flyd: 0}
  - {id: wire2, element: flow, points: [sw.right, bulb1.top, bulb1.sokkel, {at: bulb1.sokkel, dy: 140}, {at: bat.minus, dy: 140}, bat.minus], route: horizontal, flyd: 0}
  - {id: sw, element: switch, x: 730, y: 330, length: 60, on: 1}
  - {id: light, element: glow, at: bulb1.lys, strength: 0}
  - {id: bat, figure: battery, x: 380, y: 640, scale: 1.5}
  - {id: bulb1, figure: bulb, x: 1180, y: 640, scale: 1.5}
```

### Many alike: repeat

`repeat` makes many copies of one line. The ids become `id0`, `id1`, ... In all texts `{i}` (the number), `{kol}` and `{raek}` (column and row) are filled in, and an expression without variables is computed straight away.

```yaml
  - {id: ion, element: molecule, repeat: {cols: 5, rows: 5, dx: 13, dy: 13}, x: 774, y: 444, r: 4.5,
     formula: '=({kol} + {raek}) % 2 ? "Cl-" : "Na+"'}
  - {id: p, figure: person, repeat: {count: 4, dx: 160}, x: 300}
steps:
  - text: All the ions appear.
    ion*: {show: 1}            # a star hits every id that starts with "ion"
    ion12: {show: 0}           # and a single one can still be hit on its own
    p*: {y: "={i} * 10 + 650"} # {i} works in star steps too
```

**Colours per instance.** `colors: {skjorte: data4, haar: haar2}` on a figure swaps its colour keys for that figure only, so one `person` can become many different people. The keys are the ones the figure uses, and the values are the skin's colour keys (see CATALOG.md).

**YAML trap:** in a list in square brackets, commas separate the items. A text with a comma must therefore be in quotes: `answers: ["CO₂, water and light", "Soil and manure"]`.

**Attached to another figure.** `attach: {figure: bo, joint: armR2}` puts, for example, a soil auger in Bo's hand. `x` and `y` are then an offset from the joint, in the parent figure's own (scaled) coordinates, and the thing follows when Bo moves (`rotate`, `scale` and `flip` also work as offsets). It works for figures and elements, such as a beam from a satellite. Instead of a joint you can attach to a fixed point, an anchor: `attach: {figure: tractor, anchor: udstoedning}`. The figures' anchors are in the catalog.

**Follow a route.** `along` moves the figure along points, relative to its `x`, `y`. You animate `t` from 0 to 1 in the steps. `drej: true` turns the figure in the direction of travel.

```yaml
  - id: drone
    figure: drone_top
    x: 200
    y: 200
    along: {points: [[0,0], [1200,0], [1200,120], [0,120]], t: 0, drej: true}
steps:
  - text: The drone flies over the field.
    drone: {along: {t: 1}}    # only t changes; the points are remembered
```

### Reserved ids

A figure may not be called `tekst`, `widget`, `kamera`, `overgang`, `vaegt` or `blid` (or their English names `text`, `camera`, `transition`, `weight`, `easing`), because steps use those words. Call a camera beam `lens`, for example.

## System diagrams (IT and architecture)

The categories `data`, `it`, `netvaerk` (network), `sikkerhed` (security) and `drift` (operations) have figures for drawing systems: databases, caches, queues, containers, clusters, serverless functions, Front Door, load balancers, firewalls, Key Vault, pipelines, dashboards and many more (see `figures/CATALOG.md`). They all have the anchors `left`, `right`, `top` and `bottom`. Put them together with `flow` and `zone`:

```yaml
figures:
  - {id: vnet, element: zone, x: 800, y: 520, w: 1300, h: 520, title: "VNet · West Europe", color: kemi}
  - {id: lb, figure: load_balancer, x: 200, y: 560}
  - {id: c, figure: container, x: 620, y: 420, scale: 0.85, repeat: {count: 3, dy: 130}}
  - {id: to0, element: flow, points: [lb.out1, c0.left], route: horizontal, form: pakke, flyd: 0, show: 0}
  - {id: cfg, element: code, x: 1150, y: 300, title: Dockerfile, lines: ["FROM node:22", 'CMD ["npm", "start"]'], show: 0}
steps:
  - text: The load balancer passes the call on.
    to0: {flyd: 1, show: 1}
    cfg: {show: 1}
```

`zone` is a dashed frame with a title tab (VNet, subnet, region, resource group or trust boundary). Put it first so it lies at the back, and feel free to nest zones. `code` is a code window whose lines are typed in with `show`, and `highlight` marks lines. See the example `explainers/systemdesign` and the full guide in [it-figures.md](it-figures.md).

## Steps

Each step is one stop when you scroll or press the arrow keys. A step changes only what it mentions. Everything else stays as it was in the step before. The engine glides smoothly between steps.

```yaml
steps:
  - text: The cow walks in.               # the narration (markdown)
    cow: {x: 900, pose: walk}
    bo: {pose: point, expression: excited, says: "Look!"}
    camera: {x: 900, zoom: 1.4}
    transition: 0.5  # how much of the step the movement takes (0-1, default 0.5)
    weight: 1        # the step's length compared to the others (default 1)
```

- **Numbers and lists of numbers** glide (are interpolated). Texts, colour keys, yes/no values and poses switch halfway through the transition. When a step changes a text or colour parameter of an element (such as `color`, `formula`, `letters`, `title` or the number of points), the element is redrawn automatically. `box` can also glide in `w` and `h`.
- **Enter and exit.** `chip: {enter: scale}` pops the chip in, and `mia: {enter: left}` slides Mia in from the left (alpha is set to 1 by itself). `exit: right` makes her slide out and disappear. Directions: `left`, `right`, `up`, `down` and `scale`.
- **Delay.** `delay: 0.3` on a figure in a step makes it start later in the transition (share 0-1). With `repeat: {count: 8, dx: 100, stagger: 0.08}` the copies come one by one when a step changes them (`p*: {show: 1}`).
- **Easing.** `easing: inout` (default), `in`, `out`, `linear` or `spring` (overshoots a little and settles). It can be set on the whole step (`easing: spring`) or on one figure (`chip: {enter: scale, easing: spring}`).
- **`says`** only applies in the step it is in. The bubble grows with the text and stays inside the picture.
- **Elements are animated with `show`.** For example `arrow1: {show: 1}` draws the arrow on, and `zonemap: {layer: ukrudt}` switches layer.

## Expressions and variables

Every value that starts with `=` is computed: `value: "=saved_kr"`, `height: "=share * 3"`. That goes for every property, also colours, poses and expressions: `color: "=choice == 'much' ? 'data1' : 'data5'"`, `expression: "=nitrate > 50 ? 'bekymret' : 'glad'"` (computed values use the Danish names). Expressions can give text, as long as the text is in single quotes. In texts you use `{...}`: `"Bo saves {fmt(saved_kr)} kr."`. To show curly brackets literally, double them: `{{` and `}}`. This also applies to texts in elements (such as `text`, `box.title`, `box.lines`, `counter.label`, `scale.title`), which are checked at build. Colour keys are also checked at build against the skin (see the colours in CATALOG.md).

Operators: `+ - * / %`, comparisons, `&&`, `||` and `a ? b : c`. Functions: `min`, `max`, `abs`, `floor`, `ceil`, `round`, `clamp(v, lo, hi)`, `pow(a, b)`, `sqrt`, `log10` (for example pH = `-log10(h)`) and `fmt(v, decimals)`, which follows the story's language (12,345.6 in English, 12.345,6 in Danish). Division by 0 gives 0.

## Widgets

A step can have one `widget`. It is shown only while the step is active.

**Slider**, which changes a variable, so everything that depends on it updates at once:

```yaml
widget: {type: slider, var: share, min: 5, max: 100, step: 1, label: "Share with weeds", unit: "%", decimals: 0}
```

**Quiz**. The number of the chosen answer is stored in the variable `id` (0 = not answered yet). Then `only: "q1 == 1"` or a text can react to the answer. `reaction` makes a figure change expression:

```yaml
widget:
  type: quiz
  id: q1
  question: What does the satellite see?
  answers: [Where the plants grow well, Every single weed, The soil type]
  correct: 1
  explanation: The satellite sees 10 × 10 metres per pixel.
  reaction: {figure: bo, correct: excited, wrong: angry}
```

**Branch**. The variable is set to the choice, and scenes with `only:` appear or disappear:

```yaml
widget:
  type: branch
  var: control
  question: Pick a control
  choices:
    - {value: dyse, text: "Single nozzle"}
    - {value: fuld, text: "No control"}
```

**Details**: `detail: "text"` on a figure makes it clickable (and focusable with Tab). The reader gets a small explanation box.

## Autoplay

The front page has a **▶ Auto** button, and there is a play/pause button and a speed button (0.75×, 1× or 1.5×) by the arrows at the bottom. Autoplay goes one step at a time and pauses for reading time: 1.5 s + 1 s transition + the words in the text and speech bubbles ÷ reading speed. The reading speed follows `audience`: kids 110, teens 160, adults 200 and experts 230 words per minute. At a slider it waits 4 s extra. At a quiz or a branch it stops until the reader has answered. The mouse wheel, touch, arrow keys and clicks on the dots pause it, and space toggles play and pause. The numbers are in `engine/autoscroll.js`. Shorter texts also give a faster autoplay.

## Navigation

The reader scrolls, or uses the arrow keys ↓ → / ↑ ← (also PageDown, PageUp and space) to go one step forward or back. Esc closes a detail box. The dots on the right jump to a scene. Animations stop if the reader has turned on reduced motion.

## Language

`language: en` makes the page's fixed texts English ("Interactive explainer", "Correct.", "Next step"), and numbers are written 12,345.6. `language: da` gives Danish texts and 12.345,6. English and Danish keys and names can be mixed in one story.

Errors and advice are written in the story's language. To get them in another language, add `sprog=en` (or `sprog=da`) on the command line or set the environment variable `BABAPAPA_LANG=en`.

## New figure or new element?

If a figure is missing, make it in the registry (see [new-figure.md](new-figure.md)). Then it can be used in every future explainer.

If a whole kind of graphics is missing, first check the general elements: `flow` (anything flowing along a route: current, water, blood, data, heat), `wave` (sound, light, radio), `gauge`, `scale`, `counter`, `bars`, `curve`, `cycle`, `arrow`, `box`, `pie`, `timeline`, `compare` and `table`. If something is still missing, it is a new element in `engine/elements.js` with a test and a catalog example. That is made by whoever maintains the engine, not in the middle of an explainer.

## Advice (lint)

`npm run build` and `npm run tjek` give advice that does not stop the build, but must be fixed before an explainer is good:

- `audience` is missing, or a step has more words than the audience can take.
- A scene has no figures (only elements). Give it an actor.
- A step changes nothing in the picture (no figure, no element, no camera, no widget).
