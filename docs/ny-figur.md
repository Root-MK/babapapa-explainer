# Ny figur til registret

Mangler en explainer en figur (en ny maskine, et dyr eller en bygning), så laves den én gang i registret og kan derefter bruges overalt.

1. **Find et udgangspunkt.** Se `figures/KATALOG.md`. Ligner noget allerede den nye figur, så kopiér filen. Ellers:
   ```
   npm run new -- figur minkat kategori=dyr rig=firbenet
   ```
   Det opretter `figures/dyr/minkat.fig.json` med en skabelon.
2. **Vælg rig.** Skal figuren bevæge sig, så brug en eksisterende rig og navngiv leddene som i `poses/<rig>.json` (fx `root, head, tail, legF1, legF2, legB1, legB2` for firbenet). Så får figuren alle positurer gratis. Statiske ting bruger `"rig": "ingen"`.
3. **Tegn med få, enkle former.** Brug runde hjørner og flade farver, cirka 10-40 former. Brug kun farvenøgler fra skindet, se `docs/skindformat.md`. Ansigtet sættes med `{ "ansigt": [x, y, s], "oejne": e }`.
4. **Sæt ankre.** Sæt mindst `top` (over hovedet, til talebobler). Gerne også `mund` og `haand`, eller fx `dyse` på en sprøjte.
5. **Tjek og se den:**
   ```
   npm run validate
   npm run catalog     # åbn dist/katalog.html og se figuren i begge skind og alle positurer
   ```
6. **Ny bevægelse?** Tilføj en positur i `poses/<rig>.json`. Den virker straks for alle figurer med den rig. Kræver figuren en helt ny slags bevægelse, så lav en ny rig-fil.

Tip: generér mange ensartede figurer med et lille script frem for at skrive JSON i hånden. Fx kan alle mennesker deles om én krop med forskelligt tøj og hår.
