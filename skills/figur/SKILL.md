---
name: figur
description: Tilføj eller ret en genbrugelig, rigget figur (person, dyr, ting, elektronik, organ, maskine, bygning, plante, redskab), en positur eller et skind i explainer-motorens figurregister. Brug når en explainer mangler en figur eller bevægelse, eller når brugeren beder om en ny figur, karakter eller stil til explainerne.
---

# Figur til registret

De indbyggede figurer ligger i motoren, `${CLAUDE_PLUGIN_ROOT}`. **Nye figurer lægges i brugerens projekt** (den mappe, I står i) under `figures/<kategori>/<navn>.fig.json`. Motoren fletter dem med de indbyggede, så de kan bruges i alle projektets explainere. Et navn, der allerede findes i motoren, giver en fejl: vælg et andet. Rigs og positurer ligger i `poses/<rig>.json`, og skind i `skins/*.json`.

Kommandoerne køres fra projektmappen med `node "${CLAUDE_PLUGIN_ROOT}/tools/babapapa.mjs" <kommando>` (herunder `bp <kommando>`).

## Arbejdsgang

1. Læs `${CLAUDE_PLUGIN_ROOT}/figures/KATALOG.md`. Findes figuren allerede, eller noget der ligner, som kan kopieres?
2. Læs formatet i `${CLAUDE_PLUGIN_ROOT}/docs/figurformat.md` og trinene i `${CLAUDE_PLUGIN_ROOT}/docs/ny-figur.md`.
3. Opret figuren (i projektmappen):
   ```
   bp new figur <navn> kategori=<kategori> rig=<rig|ingen>
   ```
   Kopiér gerne en lignende figur som udgangspunkt. Alle personer (`person`, `ung`, `aeldre`, `laerer`, `ingenioer`, `landmand` ...) har samme krop og rig, så man skifter bare tøj, hår og tilbehør. Ting (`chip`, `batteri`, `paere`, `hjerte` ...) ligger i kategorien `ting`. IT-figurer (`data`, `it`, `netvaerk`, `sikkerhed`, `drift`) skal have ankrene `venstre`, `hoejre`, `top` og `bund`; se stilen i `${CLAUDE_PLUGIN_ROOT}/docs/it-figurer.md`.
4. Tegn kun med farvenøgler fra skindet (se listen i KATALOG.md). Rør ikke motoren (`engine/`, `tools/` og de indbyggede figurer i `${CLAUDE_PLUGIN_ROOT}`). Tegn med få runde, flade former og farvenøgler (aldrig hex). Fødder i (0, 0), og opad er negativ y. Ledenes id'er skal matche rig'en, så alle positurer virker. Sæt et ansigt med `{"ansigt": [x, y, s], "oejne": e}` og ankre (mindst `top`). Skriv `beskrivelse` på dansk og `description_en` på engelsk (én sætning hver), så figuren står i både KATALOG.md og CATALOG.md.
5. Tjek:
   ```
   bp validate
   bp figurark <navn>
   bp catalog
   ```
   `figurark` tegner figuren i alle positurer og udtryk i begge skind som ét billede (`dist/ark/figur-<navn>.jpg`). Læs det med Read i stedet for at klikke rundt i kataloget. Ret proportioner, og tjek at led drejer om det rigtige punkt. Flere på én gang: `bp figurark mennesker ko` (kategori eller navne). `catalog` opdaterer KATALOG.md, så explainer-skillen kender figuren.

## Stil

Flad, enkel og venlig, Kurzgesagt-inspireret uden at kopiere: runde hjørner, få detaljer og tydelige silhuetter. Giv gerne ting og organer et ansigt (`ansigt`), så de kan reagere med udtryk. Sæt ankre, hvor andre ting skal hægtes på eller flow skal starte (fx `plus`/`minus` på et batteri, `venstre`/`hoejre` på en chip). Hold figurens højde nogenlunde realistisk i forhold til andre (menneske ca. 150, ko ca. 130, traktor ca. 200 bred ved skala 1).

## Positurer og skind

- Ny positur er motorarbejde (de ligger i `${CLAUDE_PLUGIN_ROOT}/poses/<rig>.json`). Mangler en, så skriv det i afrapporteringen. Vedligeholderen tilføjer den under `positurer`. Et tal er en fast vinkel, `[basis, udsving, fart, fase]` svinger, `{"spin": grader_pr_sek}` drejer rundt, og `bob` flytter hele figuren op og ned.
- Ny farve er motorarbejde: brug skindets eksisterende farvenøgler (listen står i KATALOG.md). Kun den, der vedligeholder motoren, tilføjer nøgler i **alle** `skins/*.json`.
- Nyt skind: kopiér `${CLAUDE_PLUGIN_ROOT}/skins/papirklip.json` til projektets `skins/` med et nyt navn (se `docs/skindformat.md`). Det skal have alle farvenøgler.
