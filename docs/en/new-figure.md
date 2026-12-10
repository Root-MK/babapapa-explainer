# New figure for the registry

If an explainer needs a figure (a new machine, an animal or a building), it is made once in the registry and can then be used everywhere. In your own project, new figures go in the project's `figures/` folder, not in the engine. The Danish version is [docs/ny-figur.md](../ny-figur.md).

1. **Find a starting point.** Look in `figures/CATALOG.md`. If something already looks like the new figure, copy its file. Otherwise:
   ```
   npm run new -- figur minkat kategori=dyr rig=firbenet
   ```
   This creates `figures/dyr/minkat.fig.json` from a template.
2. **Pick a rig.** If the figure should move, use an existing rig and name the joints as in `poses/<rig>.json` (for example `root, head, tail, legF1, legF2, legB1, legB2` for `firbenet`, four-legged). Then the figure gets every pose for free. Static things use `"rig": "ingen"`.
3. **Draw with few, simple shapes.** Use round corners and flat colours, about 10-40 shapes. Only use colour keys from the skin, see [skin-format.md](skin-format.md). The face is set with `{ "ansigt": [x, y, s], "oejne": e }`.
4. **Set anchors.** Set at least `top` (above the head, for speech bubbles). Preferably also `mund` (mouth) and `haand` (hand), or for example `dyse` (nozzle) on a sprayer.
5. **Describe it in both languages.** `beskrivelse` in Danish and `description_en` in English, one sentence each.
6. **Check it and look at it:**
   ```
   npm run validate
   npm run figurark -- minkat   # one picture with every pose and expression in both skins
   npm run catalog              # updates KATALOG.md and CATALOG.md
   ```
7. **New movement?** Add a pose in `poses/<rig>.json`. It works at once for every figure with that rig. If the figure needs a completely new kind of movement, make a new rig file.

Tip: generate many similar figures with a small script rather than writing JSON by hand. For example, all people can share one body with different clothes and hair.

The full format is in [figure-format.md](figure-format.md).
