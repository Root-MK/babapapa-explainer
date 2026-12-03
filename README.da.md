# Babapapa explainer

[English](README.md) · **Dansk** · [Galleri](https://root-mk.github.io/babapapa-explainer/da.html)

[![Fra en sætning til en animeret explainer: Claude skriver en kort YAML-fil, og motoren tegner, animerer og tjekker den](docs/media/about-babapapa.gif)](https://root-mk.github.io/babapapa-explainer/om-babapapa.html)

En lokal motor til interaktive, scroll-animerede explainere. Den bruger genbrugelige, riggede figurer i en flad, venlig papirklip-stil og kan forklare alt fra computerchips og hjertet til renter og landbrug. En historie er én YAML-fil, og resultatet er én selvstændig HTML-fil, der virker lokalt, kan sendes rundt og kan publiceres direkte som Claude-artifact.

Computeren laver det tunge arbejde: tegning, animation, overgange, kamera, bobler, widgets og validering. Derfor skal en AI (eller et menneske) kun skrive en kort YAML-fil.

## Installér

**Som Claude Code-plugin** (anbefalet, kan opdateres):

```
/plugin marketplace add Root-MK/babapapa-explainer
/plugin install babapapa-explainer@babapapa-explainer
```

Opdatér senere med `/plugin marketplace update babapapa-explainer` (eller `claude plugin update babapapa-explainer@babapapa-explainer`). Bed derefter Claude om en explainer i et hvilket som helst projekt. Dine explainere, `dist/` og egne figurer ligger i projektets mappe, mens motoren og de indbyggede figurer kommer fra plugin'et.

**Manuelt** (uden plugin): klon repoet og kør `npm run install-skills`. Skills kopieres til `~/.claude/skills` med repoets sti skrevet ind. Opdatér med `git pull` og `npm run install-skills` igen. `node tools/babapapa.mjs version` fortæller, om kopien er forældet.

## Kom i gang

Fra en hvilken som helst projektmappe virker `node <repo>/tools/babapapa.mjs <kommando>` (eller `npx babapapa <kommando>`, når pakken er linket). I repoet selv er der genveje:

Kræver Node 20 eller nyere. Der er ingen afhængigheder at installere.

```
npm run build -- praecisionssproejtning     # dist/praecisionssproejtning.html
npm run new -- mit-emne                     # ny historie fra skabelon
npm run dev -- mit-emne                     # live forhåndsvisning
npm run catalog                             # figures/KATALOG.md, CATALOG.md + dist/katalog.html, catalog.html
npm run validate                            # tjek figurer, rigs, skind og historier
npm run tjek -- mit-emne                    # layoutfejl i alle trin (headless Chrome, uden billeder)
npm run ark -- mit-emne                     # kontaktark: alle trin på dist/ark/mit-emne-*.jpg, 12 pr. ark
npm run maal -- mit-emne [mobil] [gpu]      # ydelse: fps, hak, glathed ved musehjul, tid pr. billede
npm run figurark -- landmand                # alle positurer og udtryk: dist/ark/figur-landmand.jpg
npm run regression                          # hvert trin mod test/golden/ (opdater godkender nye billeder)
npm run video -- mit-emne [trin=1-6]        # animeret GIF i dist/video/ (format=webm giver video)
npm run galleri                             # galleriet til GitHub Pages i dist/site/, med linktjek
npm test                                    # alle tests, kræver 100 % coverage
npm run install-skills                      # installér Claude-skills globalt (~/.claude/skills)
npm run version -- patch                    # hæv versionen i package.json og plugin.json
```

## Eksempler

Se dem alle i [galleriet](https://root-mk.github.io/babapapa-explainer/da.html). Hver er én YAML-fil i `explainers/`:

- [Fra en sætning til en animeret explainer](https://root-mk.github.io/babapapa-explainer/om-babapapa.html) om motoren selv (engelsk: `about-babapapa`)
- IT og arkitektur: [Hvad sker der, når du trykker "Køb"?](https://root-mk.github.io/babapapa-explainer/systemdesign.html), en webshop i skyen lag for lag, bygget af IT-figurerne
- Kemi og biologi: fotosyntese, forbrænding, salt, biogas, kalk og kvælstof
- Elektronik: hvordan en chip regner. Landbrug: præcisionssprøjtning. Software: motor-2
- Engelsk: `demo-en` (Meet Bo)

## Egne figurer

Bed Claude om en figur, der mangler ("tilføj et hjerte med ansigt"). Så tegner, rigger og validerer skillen `figur` den i **dit projekts** `figures/`. Motorens indbyggede figurer ændres aldrig, og alle senere explainere i projektet kan bruge den nye figur. `npm run figurark -- <figur>` viser alle positurer og udtryk på ét ark, og [figurformatet](docs/figurformat.md) forklarer former, led og ansigter, hvis du vil rette i hånden.

## Indhold

| mappe | indhold |
|---|---|
| `engine/` | Motoren (rene ES-moduler, ingen afhængigheder): figurer, rigs, ansigter, skind, baggrunde, elementer, tidslinje, runtime |
| `figures/` | Figurregistret (120 figurer: personer, ting og elektronik, dyr, maskiner, bygninger, planter, natur, og IT- og cloud-arkitektur: databaser, køer, containere, Front Door, firewalls, Key Vault, pipelines og mere) og de autogenererede `KATALOG.md` (dansk) og `CATALOG.md` (engelsk) |
| `poses/` | Rigs og positurer: menneske, firbenet, fugl, maskine, flyver, plante, orm |
| `skins/` | `papirklip` (standard) og `nattemark` (backup) |
| `explainers/` | Eksempler: `om-babapapa` og `about-babapapa` (om motoren selv), `demo-en` (engelsk), kemi (fotosyntese, forbrænding, salt, biogas, kalk, kvælstof), landbrug (præcisionssprøjtning) og software (motor-2) |
| `tools/` | Byg, dev-server, katalog, validering, skabeloner og installation af skills. `tools/browser/` er en lille Chrome DevTools-klient til tjek, ark og måling (testes ved brug, ikke i coverage) |
| `skills/` | Claude-skills: `explainer` (lav en explainer) og `figur` (udvid registret) |
| `.claude-plugin/` | Plugin- og marketplace-manifest |
| `docs/` | Formater: historie, figur, skind og ny figur. `docs/en/` har de engelske udgaver |
| `test/` | node:test med en lille falsk DOM |

## Dokumentation

- [Historieformat](docs/historieformat.md): alt om scener, trin, kamera, widgets og udtryk
- [IT-figurer](docs/it-figurer.md): sådan forklarer du IT, cloud, arkitektur og systemdesign
- [Figurformat](docs/figurformat.md): former, led, ansigter, rigs og positurer
- [Skindformat](docs/skindformat.md): paletter og stil
- [Ny figur](docs/ny-figur.md): sådan udvider du registret

## Dansk og engelsk

En historie kan skrives på dansk eller engelsk. `sprog: en` (eller `language: en`) giver engelske knapper, vejledning, quiz-svar og talformat, og nøgler og navne kan skrives på engelsk (`title`, `scenes`, `figure: farmer`). Fejl og råd kommer på historiens sprog, eller med `sprog=en` på kommandolinjen. Se [docs/historieformat.md](docs/historieformat.md#sprog-dansk-og-engelsk).

## Med Claude

Når plugin'et er installeret (eller `npm run install-skills` er kørt), kan man i et hvilket som helst projekt bede om fx "lav en explainer om hvordan en computerchip virker". Skillen `explainer` spørger om målgruppe og vinkel, hvis den ikke kan udlede dem, læser kataloget, skriver YAML, bygger, retter fejl og råd og tilbyder at publicere. Den ændrer ikke motoren. Mangler der en figur, laver skillen `figur` den i projektets `figures/`, så den kan genbruges næste gang.

## Ydelse

Motoren er bygget til at tegne hurtigt også på telefoner:

- Den viste fremdrift følger scrollen med en blød fjeder (85 ms), så musehjul og piletaster giver glidende bevægelser i stedet for ryk.
- Står alt stille, tegnes kun 30 billeder i sekundet. Det er nok til åndedræt og blink, og halverer malearbejdet.
- Hvert billede læser først al geometri og skriver bagefter, og der skrives kun attributter, der har ændret sig.
- Papirskyggen ligger én gang pr. figur, ikke pr. form, og aldrig på baggrunde eller store elementer. Elementer, der er hægtet på et led (fx en stråle), tegnes uden for figurens filter, men følger leddet.
- Scener uden for skærmen springes over (`content-visibility`), og motorkoden minificeres ved build.

Mål selv med `npm run maal`. Resultater gemmes med `gem=navn` i `dist/maal/`. Flag skrives som `navn=værdi` eller bare ord (`mobil`), fordi PowerShell lader npm æde `--flag`. `--flag` virker stadig, når node kaldes direkte.

## Kvalitet

Hver pull request kører testene på Node 20 og 22, validerer registret, bygger alle eksempler, tjekker hvert trin på desktop og mobil, sammenligner hvert trin med et godkendt billede (visuel regression) og bygger galleriet med linktjek. Galleriet lægges ud fra `main` af [.github/workflows/pages.yml](.github/workflows/pages.yml).

[Agent-benchmarket](docs/benchmark-resultater.md) måler, hvad det koster en agent at lave en explainer. Med v0.2 brugte de samme opgaver 15-55 % færre tokens end med v0.1, uden ændringer i motoren og uden råd ved levering.

## Licens

MIT, se [LICENSE](LICENSE). Ændringer står i [CHANGELOG.md](CHANGELOG.md).
