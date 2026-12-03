# Skindformat (skins/*.json)

Et skind er en palet plus nogle få stilvalg. Figurer og elementer bruger kun farvenøgler, så et nyt skind giver alle figurer et nyt udseende uden at nogen figur skal ændres.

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

| felt | betydning |
|---|---|
| `streg` | `null`, eller `{ "farve": "#...", "bredde": 2 }` for en tegneserie-kontur på alle former |
| `skygge` | `papir` (blød papirskygge under figurer) eller `ingen` |
| `font` | Google Fonts-forespørgsel plus fontstakke til overskrifter og brødtekst |
| `side` | Farverne til siden: baggrund, tekstkort, knapper og bobler |
| `farver` | Alle farvenøgler. **Alle skind skal have præcis de samme nøgler.** `npm run validate` tjekker det |

Farvenøglerne står i `skins/papirklip.json`. Grupperne er himmel og natur, mennesker, dyr, maskiner, bygninger, data (`data1`-`data5`, `ukrudt`, `kemi`, `signal`, `pil`), molekyle-atomer og tekst/paneler.

Nyt skind: kopiér `papirklip.json`, ret farverne og `navn`, og kør `npm run validate`. Skindet dukker op som knap i toppen af alle explainere og kan vælges med `skin=<navn>` ved build eller `skin:` i historien.

Ny farvenøgle: tilføj den til **alle** skind. Først derefter må figurer bruge den.
