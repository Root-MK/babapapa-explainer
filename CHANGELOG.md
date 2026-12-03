# Changelog

Alle vigtige ændringer i babapapa-explainer. Formatet følger [Keep a Changelog](https://keepachangelog.com/da/1.1.0/), og versionerne følger [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.2.0] - 2026-12-03

### Tilføjet
- Claude Code-plugin (`.claude-plugin/`) med skills i `skills/`. Installér med `/plugin marketplace add Root-MK/babapapa-explainer` og `/plugin install babapapa-explainer@babapapa-explainer`.
- Ét CLI-indgangspunkt, `tools/babapapa.mjs` (`babapapa build|new|tjek|ark|maal|dev|validate|catalog|version|install-skills`).
- Motor og projekt er adskilt: explainere, `dist/` og egne figurer ligger i brugerens mappe, og motoren og de indbyggede figurer kommer fra plugin'et eller repoet.
- `babapapa version` viser motorversionen og nyheder. Den byggede HTML har `<meta name="generator">`.
- MIT-licens.
- Henvisninger i stedet for koordinater: `bat.plus`, `chip` eller `{ved: bat.minus, dy: 140}` i `pil`, `sti`, `flow` og `boelge`. `ved:` sætter en aktør på et anker, og `kamera: {ved: chip}` følger en figur. Elementerne `kontakt`, `port` og `boks` har ankre.
- `rute: vinkel|vandret|bue` på `pil`, `sti` og `flow`.
- `gentag: {antal|kol, raek, dx, dy}` med `{i}`, `{kol}` og `{raek}`, og stjerne-trin (`ion*: {vis: 1}`).
- `farver: {skjorte: data4}` pr. figur-instans.
- `tekstplads: auto` vælger siden, hvor tekstkortet dækker mindst.
- `babapapa koord <navn> [scene]` og `dist/<navn>.koord.txt` med ankre og kasser i verdenskoordinater.
- **Autoscroll.** "▶ Auto" på forsiden og en afspil/pause- og tempoknap (0,75×, 1× og 1,5×) ved pilene. Læsetiden følger målgruppen. Autoscroll stopper ved quiz og spor, og hjul, touch og taster sætter den på pause.
- Sceneskift: `ind: fade|zoom|panorer|ingen` på scener.
- `effekt: hop|ryst|pulser|drej|vip|blink` på alle figurer og elementer.
- `ind`/`ud` (venstre, hoejre, op, ned, skala), `forsinkelse` og `blid` (inud, ind, ud, lineaer, spring) pr. figur i et trin. `gentag` har fået `forskyd`.
- Positurer: `skuldertraek`, `tael`, `forklar` og `jubel` (menneske) og `start` (maskine).
- Nye diagrammer: `cirkel` (cirkel/donut), `tidslinje`, `sammenlign` (før/efter) og `tabel`. `soejler` har fået `serier` og `stablet`, og `kurve` har fået `serier`, `xakse`, `yakse` og `markoer`. Akserne på kurver og tabeller toner nu ind med `vis`.

- `babapapa figurark <figur|kategori>`: alle positurer og udtryk i begge skind som ét billede (`dist/ark/figur-<navn>.jpg`).
- `babapapa regression [opdater]`: ét billede pr. trin sammenlignes med `test/golden/` (tiden låst, tekst skjult, blokvis tolerance). Afvigelser gemmes som diff i `dist/regression/`.
- `babapapa build alle` bygger alle explainere i projektet.
- CI (`.github/workflows/ci.yml`): tests på Node 20 og 22, validate, build af alle eksempler, tjek desktop og mobil og visuel regression. Kontaktark og diff gemmes, når noget fejler.
- Agent-benchmark: `docs/benchmark.md` og `docs/benchmark-resultater.md`.

- **Engelsk.** `sprog: en` (eller `language: en`) giver engelske knapper, vejledning, quiz-svar og talformat (12,345.6). Historier kan skrives med engelske nøgler og navne (`title`, `scenes`, `figure: farmer`, `pose: wave`), også blandet med danske. Fejl, forslag og råd kommer på historiens sprog, eller med `sprog=en` / `BABAPAPA_LANG=en`.
- `babapapa video <navn> [format=gif|webm] [trin=1-6] [bredde=800]`: explaineren som animeret GIF (indbygget koder uden afhængigheder) eller WebM i `dist/video/`.
- `babapapa galleri`: galleri til GitHub Pages i `dist/site/` (engelsk og dansk forside, alle eksempler, figurkataloget og stillbilleder) med linktjek. `.github/workflows/pages.yml` lægger det ud fra `main`.
- Explaineren om motoren selv: `om-babapapa` (dansk) og `about-babapapa` (engelsk), og en animeret GIF af den øverst i README.
- `{type: mark, sol: false}` fjerner baggrundens sol, så figuren `sol` kan stå alene på himlen.
- YAML: `{...}` og `[...]` må fortsætte over flere linjer.
- Agent-benchmark efter v0.2 i `docs/benchmark-resultater.md`: 15-55 % færre tokens end v0.1, 0 råd ved levering og ingen ændringer i motoren.
- **IT-kit:** 57 nye figurer til IT, cloud og systemdesign i kategorierne `data`, `it`, `netvaerk`, `sikkerhed` og `drift` (database, cache, kø, container, klynge, funktion, Front Door, load balancer, API gateway, firewall, WAF, Key Vault, identitet, pipeline, dashboard og mange flere) plus `datacenter`, `betalingskort` og `indkoebskurv`. De har ankrene `venstre`, `hoejre`, `top` og `bund`, flere har ansigt, og nogle bevæger sig (tandhjul, blæsere, bom, ur). Alle har engelske navne (`load_balancer`, `key_vault` ...).
- Nye elementer: `zone` (stiplet grænse med titel: region, VNet, subnet) og `kode` (kodevindue, der skrives frem, med fremhævede linjer og bevaret indrykning).
- `tabel` giver en fejl, når en række har flere celler end kolonner (typisk et komma uden anførselstegn).
- Guiden `docs/it-figurer.md` (engelsk: `docs/en/it-figures.md`) og eksemplerne `systemdesign` (en webshop i skyen) og `it-byggeklodser` (alle IT-figurerne med navn).
- `figures/CATALOG.md` og `dist/catalog.html` på engelsk, `description_en` på alle figurer, `docs/en/`, `skills/explainer/cheatsheet.md` og eksemplet `demo-en`. README er nu engelsk, og den danske ligger i `README.da.md`.

### Ændret
- Skillen `explainer` spørger altid om målgruppe og vinkel først, medmindre brugeren selv har nævnt begge. Tidligere "arbejd uden at spørge" gælder ikke en ny explainer.
- `tekstplads: hoejre` lægger kortet over knapperne (▶ Auto, tempo, pile) i stedet for oven på dem.
- Kataloget siger nu, at `kurve` har y-aksen ved x (venstre kant), mens `soejler` er centreret.
- `tjek` melder små elementer (tekst, tal, molekyler, porte ...), som tekstkortet eller en widget dækker mere end 20 %, og figurer over 35 %.
- Alle eksempler er rene for råd: figurer i hver scene og bevægelse i hvert trin.

### Rettet
- Salt: pilen til Cl⁻ pegede på en Na⁺-ion.

## [0.1.0] - 2026-12-03

### Tilføjet
- Motor, figurregister, skind Papirklip og Nattemark, værktøjerne build/tjek/ark/maal og skills `explainer` og `figur`.
- Eksempler: præcisionssprøjtning, motor-2, fotosyntese, kvælstof, kalk, salt, biogas, forbrænding og chip.
- Målgruppe (`maalgruppe`) og tema, råd fra build og tjek, flow, kontakt, port, gloed, boelge og maaler.
