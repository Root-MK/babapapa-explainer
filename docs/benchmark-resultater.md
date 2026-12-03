# Benchmark-resultater

Opgaver og målemetode står i [benchmark.md](benchmark.md).

## Før v0.2 (v0.1)

Tallene er målt, mens eksemplerne blev lavet med v0.1-skills. De er ikke kørt som et kontrolleret benchmark, men de er det bedste udgangspunkt, der findes.

| explainer | tokens | builds | tjek | ark | motor rørt | bemærkning |
|---|---|---|---|---|---|---|
| fotosyntese (B1) | 230.310 | ? | ? | ? | ja | 8 scener, 27 trin, 99 værktøjskald, 13,5 min. Under halvdelen gik til selve historien. Resten gik til nye figurer, motorrettelser, fejlfinding og en midlertidig headless Chrome til skærmbilleder. |
| chip (B3) | 119.000 | 4 | 10 | 4 | nej | Det dyreste var at regne ankerkoordinater i hånden og at læse kontaktark. |
| forbrænding | 109.000 | ? | ? | ? | nej | |
| kalk | 132.000 | ? | ? | ? | nej | |
| kvælstof | 137.000 | ? | ? | ? | nej | |
| biogas | 125.000 | ? | ? | ? | nej | |
| salt | 150.000 | ? | ? | ? | nej | |

B2 (renters rente) fandtes ikke før v0.2 og har ingen før-tal.

## Efter v0.2 (2026-12-03)

Kørt som beskrevet i [benchmark.md](benchmark.md): én subagent pr. opgave uden samtalens kontekst, hver i sin egen tomme projektmappe, med v0.2-skills installeret i en separat mappe og uden adgang til eksemplerne. Builds, tjek og ark er agenternes egne tal. Råd og problemer ved levering er kontrolleret bagefter med `build`, `tjek` og `tjek mobil`. Tokens og værktøjskald er værktøjets egne tal.

| opgave | tokens | værktøjskald | builds | tjek | ark | råd ved første build | råd og problemer ved levering | motor rørt | nye figurer | tid |
|---|---|---|---|---|---|---|---|---|---|---|
| B1 fotosyntese (børn) | 104.618 | 21 | 4 | 8 (4 + 4 mobil) | 3 | 0 | 0 | nej | ingen | 2,7 min |
| B2 renters rente (voksne) | 123.743 | 29 | 5 | 6 (3 + 3 mobil) | 3 | 0 | 0 | nej | `sparegris`, `moent` | 4,5 min |
| B3 computerchip (unge) | 100.833 | 14 | 2 | 2 (1 + 1 mobil) | 1 | 0 | 0 | nej | ingen | 2,3 min |

Resultatet: B1 er 7 scener og 22 trin, B2 er 8 scener og 26 trin, og B3 er 8 scener og 28 trin.

### Sammenlignet med v0.1

| opgave | tokens før → efter | ændring | builds | tjek | ark |
|---|---|---|---|---|---|
| B1 fotosyntese | 230.310 → 104.618 | **−55 %** | ? → 4 | ? → 8 | ? → 3 |
| B3 computerchip | 119.000 → 100.833 | **−15 %** | 4 → 2 | 10 → 2 | 4 → 1 |
| B2 renters rente | (ny) → 123.743 | | | | |

Succeskriterierne for v0.2:

- **Ingen ændringer i motoren:** opfyldt i alle tre. B2 lavede sine to nye figurer i projektets `figures/`, som skillen foreskriver.
- **Færre builds og tjek:** opfyldt for B3 (4 → 2 builds, 10 → 2 tjek). For B1 findes der ingen før-tal for builds og tjek.
- **0 råd og 0 problemer ved levering:** opfyldt i alle tre, på desktop og mobil.
- **Mindst 15 % færre tokens:** opfyldt for B1 (−55 %) og B3 (−15,3 %).

Forbehold: før-tallene er ikke et kontrolleret benchmark (se ovenfor). B1 v0.1 omfattede desuden motorrettelser og nye figurer. Hver opgave er kørt én gang, så tallene svinger.

### Det, agenterne stødte på, og hvad der er rettet

- **YAML over flere linjer** (B2 og B3 fik hver en fejlet build): `{...}` og `[...]` kunne kun stå på én linje. Nu må de fortsætte over flere linjer (`tools/lib/yaml.js`).
- **To sole** (B1): baggrunden `mark` har sin egen sol, som kom til syne bag figuren `sol`. Nu fjerner `{type: mark, sol: false}` den.
- **`kurve` har x i venstre kant** (B2): det stod ikke i kataloget. Nu står det i begge kataloger, at y-aksen ligger ved x og søjler er centreret.
- **Kamera-zoom skubbede personer ud af billedet** (B2): `tjek` melder ikke figurer, der er uden for billedet. Agenten fandt det i kontaktarket. Det er ikke rettet i v0.2.
