# Skin format (skins/*.json)

A skin is a palette plus a few style choices. Figures and elements only use colour keys, so a new skin gives every figure a new look without changing any figure. The keys in skin files are Danish; this page explains them. The Danish version is [docs/skindformat.md](../skindformat.md).

```json
{
  "navn": "papirklip",
  "titel": "Papirklip",
  "beskrivelse": "Lyse papirfarver med blød skygge.",
  "streg": null,
  "skygge": "papir",
  "font": { "google": "family=Fredoka:wght@500;600&family=Nunito:wght@400;600;700", "display": "\"Fredoka\", system-ui, sans-serif", "tekst": "\"Nunito\", system-ui, sans-serif" },
  "side": { "bg": "#e7ede6", "fg": "#2f2a26", "kort": "#fbfaf6", "kortTekst": "#2f2a26", "accent": "#3f7359", "accentTekst": "#fff", "daempet": "#6b645c", "linje": "#d3d6c9", "boble": "#fff", "bobleTekst": "#2f2a26", "skygge": "0 6px 18px rgba(0,0,0,.16)" },
  "farver": { "himmel1": "#...", "mark": "#...", "hud": "#...", ... }
}
```

| field | meaning |
|---|---|
| `navn`, `titel` | Name (same as the file name) and the title on the skin button. English button titles are in `engine/i18n.js` (`skins`) |
| `streg` (stroke) | `null`, or `{ "farve": "#...", "bredde": 2 }` for a cartoon outline on every shape |
| `skygge` (shadow) | `papir` (soft paper shadow under figures) or `ingen` (none) |
| `font` | Google Fonts query plus font stacks for headings (`display`) and body text (`tekst`) |
| `side` (page) | The page colours: background, text card (`kort`), buttons and bubbles (`boble`) |
| `farver` (colours) | All colour keys. **All skins must have exactly the same keys.** `npm run validate` checks it |

The colour keys are in `skins/papirklip.json`. The groups are sky and nature, people, animals, machines, buildings, data (`data1`-`data5`, `ukrudt`, `kemi`, `signal`, `pil`), molecule atoms and text/panels.

New skin: copy `papirklip.json`, change the colours and `navn`, and run `npm run validate`. The skin shows up as a button at the top of every explainer and can be chosen with `skin=<name>` at build or `skin:` in the story.

New colour key: add it to **all** skins. Only then may figures use it.
