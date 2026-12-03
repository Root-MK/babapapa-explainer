# Figure format (.fig.json)

A figure is a JSON file in `figures/<category>/<name>.fig.json`. It is drawn once and reused in every explainer and in both skins. The keys in figure files are Danish (the engine's own names); this page explains each one. The Danish version is [docs/figurformat.md](../figurformat.md).

```json
{
  "navn": "landmand",
  "kategori": "mennesker",
  "rig": "menneske",
  "beskrivelse": "Landmand med stråhat, skjorte og overalls.",
  "description_en": "Farmer with a straw hat, shirt and overalls.",
  "hoejde": 146,
  "ankre": { "top": [0, -146], "mund": [2, -104], "haand": [17, -84] },
  "dele": [ ... ]
}
```

| field | meaning |
|---|---|
| `navn` (name) | Must be the same as the file name |
| `kategori` (category) | Must be the same as the folder: mennesker (people), dyr (animals), planter (plants), natur (nature), maskiner (machines), bygninger (buildings), ting (things) or a new one |
| `rig` | Which rig (`poses/<rig>.json`) the figure uses, or `ingen` (none) |
| `beskrivelse` | One sentence in Danish. Goes into KATALOG.md, which the AI reads |
| `description_en` | One sentence in English for CATALOG.md. `npm run validate` warns when it is missing |
| `hoejde` (height) | Roughly the height in pixels at scale 1 |
| `ankre` (anchors) | Named points. `top` is used for speech bubbles and detail boxes |
| `dele` (parts) | The drawing: shapes and joints |

To give a figure an English name in stories, add it to `VALUES.figur` in `engine/aliases.js` (for example `farmer: 'landmand'`). Without it, the Danish name works in English stories too.

## Coordinates

`(0, 0)` is the figure's feet/bottom centre. Negative `y` is up. Draw the figure at about the size it has at `scale: 1` (a person is about 150 tall, a tractor about 200 wide).

## Shapes

Each shape has one shape key and a colour key `c` from the skin (never hex):

| shape | value |
|---|---|
| `rect` | `[x, y, w, h, corner radius]` |
| `circle` | `[cx, cy, r]` |
| `ellipse` | `[cx, cy, rx, ry]` |
| `path` | SVG path, such as `"M0,0 Q10,-20 20,0 Z"` |
| `poly` | `[x1, y1, x2, y2, ...]` |
| `line` | `[x1, y1, x2, y2]` with `w` = stroke width |
| `text` | `[x, y, size]` with `t` = the text |

Optional on all shapes:

- `ns: true`: no shadow or stroke. For small details like buttons and eyes.
- `o`: opacity (0-1).
- `rot`: `[degrees, cx, cy]`.
- `kontur`: draws only the outline with this width, such as a steering wheel or glasses.

## Joints (rig)

A joint is an object with `id`, pivot `o: [x, y]` and `indhold` (contents: shapes, sub-joints and a face). The joint turns around `o`, and everything in `indhold` follows. **The coordinates in `indhold` are relative to `o`**: `o` moves the joint, so `[0, 0]` in the contents is exactly at the pivot. A sub-joint's `o` is likewise relative to the parent joint's `o`. The order is the drawing order: the first is at the back.

```json
{ "id": "armR", "o": [17, -44], "indhold": [
  { "rect": [-5.5, -5, 11, 29, 5.5], "c": "skjorte" },
  { "id": "armR2", "o": [0, 21], "indhold": [
    { "rect": [-5.5, -5, 11, 26, 5.5], "c": "skjorte" },
    { "circle": [0, 23, 6.5], "c": "hud" }
  ] }
] }
```

The joints' ids must match the rig's `led` (see `poses/<rig>.json`). Then all the rig's poses work automatically. A joint the rig does not know just stands still. A `root` joint around the whole body is handy.

## Face

The engine draws the face, so every figure gets every expression (happy, neutral, excited, angry, meh, surprised, worried, thoughtful) and blinks:

```json
{ "ansigt": [x, y, scale], "oejne": 5 }
```

`oejne` (eyes) is half the distance between the eyes. Put the face inside the head joint, so it follows when the head turns.

## Rigs and poses

`poses/<rig>.json` has `led` (a list of joints) and `positurer` (poses). A pose is angles per joint:

```json
"vink": { "armR": -150, "armR2": [-30, 25, 6], "bob": [0, 2, 3] }
```

- a number: fixed angle in degrees
- `[base, swing, speed, phase]`: swings (sine) around the base
- `{ "spin": degrees_per_second }`: turns around, such as wheels and rotors
- `bob`: vertical up-and-down movement of the whole figure

Changes between poses are blended smoothly by the engine. To give a new pose an English name, add it to `VALUES.positur` in `engine/aliases.js`.

## Check

```
npm run validate             # checks all figures, rigs, skins and stories
npm run figurark -- <name>   # all poses and expressions in both skins: dist/ark/figur-<name>.jpg
npm run catalog              # updates figures/KATALOG.md, figures/CATALOG.md and dist/catalog.html
```
