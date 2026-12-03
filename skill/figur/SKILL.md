---
name: figur
description: Tilføj eller ret en genbrugelig, rigget figur (person, dyr, maskine, bygning, plante, redskab), en positur eller et skind i explainer-motorens figurregister. Brug når en explainer mangler en figur eller bevægelse, eller når brugeren beder om en ny figur, karakter eller stil til explainerne.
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
   Kopiér gerne en lignende figur som udgangspunkt. Fx bygger `landmand2` og `raadgiver` på samme krop som `landmand`.
4. Tegn med få runde, flade former og farvenøgler (aldrig hex). Fødder i (0, 0), og opad er negativ y. Ledenes id'er skal matche rig'en, så alle positurer virker. Sæt et ansigt med `{"ansigt": [x, y, s], "oejne": e}` og ankre (mindst `top`).
5. Tjek:
   ```
   npm run validate
   npm run catalog
   ```
   Åbn `dist/katalog.html` og se figuren i begge skind og i alle positurer. Ret proportioner, og tjek at led drejer om det rigtige punkt.

## Stil

Flad, enkel og venlig, Kurzgesagt-inspireret uden at kopiere: runde hjørner, få detaljer og tydelige silhuetter, med en landbrugsfaglig verden. Hold figurens højde nogenlunde realistisk i forhold til andre (menneske ca. 150, ko ca. 130, traktor ca. 200 bred ved skala 1).

## Positurer og skind

- Ny positur: tilføj den under `positurer` i `poses/<rig>.json`. Et tal er en fast vinkel, `[basis, udsving, fart, fase]` svinger, `{"spin": grader_pr_sek}` drejer rundt, og `bob` flytter hele figuren op og ned.
- Ny farve: tilføj nøglen i **alle** `skins/*.json`.
- Nyt skind: kopiér `skins/papirklip.json` (se `docs/skindformat.md`).
