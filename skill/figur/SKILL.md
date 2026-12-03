---
name: figur
description: Tilføj eller ret en genbrugelig, rigget figur (person, dyr, ting, elektronik, organ, maskine, bygning, plante, redskab), en positur eller et skind i explainer-motorens figurregister. Brug når en explainer mangler en figur eller bevægelse, eller når brugeren beder om en ny figur, karakter eller stil til explainerne.
---

# Figur til registret

Registret ligger i `{{REPO}}`. Figurer er JSON i `figures/<kategori>/<navn>.fig.json`, rigs og positurer ligger i `poses/<rig>.json`, og skind i `skins/*.json`.

## Arbejdsgang

1. Læs `{{REPO}}/figures/KATALOG.md`. Findes figuren allerede, eller noget der ligner, som kan kopieres?
2. Læs formatet i `{{REPO}}/docs/figurformat.md` og trinene i `docs/ny-figur.md`.
3. Opret figuren:
   ```
   cd {{REPO}}
   npm run new -- figur <navn> kategori=<kategori> rig=<rig|ingen>
   ```
   Kopiér gerne en lignende figur som udgangspunkt. Alle personer (`person`, `ung`, `aeldre`, `laerer`, `ingenioer`, `landmand` ...) har samme krop og rig, så man skifter bare tøj, hår og tilbehør. Ting (`chip`, `batteri`, `paere`, `hjerte` ...) ligger i kategorien `ting`.
4. Tegn kun med farvenøgler fra skindet (se listen i KATALOG.md). Rør ikke motoren (`engine/`, `tools/`). Tegn med få runde, flade former og farvenøgler (aldrig hex). Fødder i (0, 0), og opad er negativ y. Ledenes id'er skal matche rig'en, så alle positurer virker. Sæt et ansigt med `{"ansigt": [x, y, s], "oejne": e}` og ankre (mindst `top`).
5. Tjek:
   ```
   npm run validate
   npm run catalog
   ```
   Åbn `dist/katalog.html` og se figuren i begge skind og i alle positurer. Ret proportioner, og tjek at led drejer om det rigtige punkt.

## Stil

Flad, enkel og venlig, Kurzgesagt-inspireret uden at kopiere: runde hjørner, få detaljer og tydelige silhuetter. Giv gerne ting og organer et ansigt (`ansigt`), så de kan reagere med udtryk. Sæt ankre, hvor andre ting skal hægtes på eller flow skal starte (fx `plus`/`minus` på et batteri, `venstre`/`hoejre` på en chip). Hold figurens højde nogenlunde realistisk i forhold til andre (menneske ca. 150, ko ca. 130, traktor ca. 200 bred ved skala 1).

## Positurer og skind

- Ny positur: tilføj den under `positurer` i `poses/<rig>.json`. Et tal er en fast vinkel, `[basis, udsving, fart, fase]` svinger, `{"spin": grader_pr_sek}` drejer rundt, og `bob` flytter hele figuren op og ned.
- Ny farve er motorarbejde: brug skindets eksisterende farvenøgler (listen står i KATALOG.md). Kun den, der vedligeholder motoren, tilføjer nøgler i **alle** `skins/*.json`.
- Nyt skind: kopiér `skins/papirklip.json` (se `docs/skindformat.md`).
