# Babapapa anim-explainer

En lokal motor til interaktive, scroll-animerede explainere. Den bruger genbrugelige, riggede figurer i en flad, venlig papirklip-stil og kan forklare alt fra computerchips og hjertet til renter og landbrug. En historie er én YAML-fil, og resultatet er én selvstændig HTML-fil, der virker lokalt, kan sendes rundt og kan publiceres direkte som Claude-artifact.

Computeren laver det tunge arbejde: tegning, animation, overgange, kamera, bobler, widgets og validering. Derfor skal en AI (eller et menneske) kun skrive en kort YAML-fil.

## Kom i gang

Kræver Node 20 eller nyere. Der er ingen afhængigheder at installere.

```
npm run build -- praecisionssproejtning     # dist/praecisionssproejtning.html
npm run new -- mit-emne                     # ny historie fra skabelon
npm run dev -- mit-emne                     # live forhåndsvisning
npm run catalog                             # figures/KATALOG.md + dist/katalog.html
npm run validate                            # tjek figurer, rigs, skind og historier
npm run tjek -- mit-emne                    # layoutfejl i alle trin (headless Chrome, uden billeder)
npm run ark -- mit-emne                     # kontaktark: alle trin på dist/ark/mit-emne-*.jpg, 12 pr. ark
npm run maal -- mit-emne [mobil] [gpu]      # ydelse: fps, hak, glathed ved musehjul, tid pr. billede
npm test                                    # alle tests, kræver 100 % coverage
npm run install-skills                      # installér Claude-skills globalt (~/.claude/skills)
```

## Indhold

| mappe | indhold |
|---|---|
| `engine/` | Motoren (rene ES-moduler, ingen afhængigheder): figurer, rigs, ansigter, skind, baggrunde, elementer, tidslinje, runtime |
| `figures/` | Figurregistret (60+ figurer: personer, ting og elektronik, dyr, maskiner, bygninger, planter, natur) og det autogenererede `KATALOG.md` |
| `poses/` | Rigs og positurer: menneske, firbenet, fugl, maskine, flyver, plante, orm |
| `skins/` | `papirklip` (standard) og `nattemark` (backup) |
| `explainers/` | Eksempler: kemi (fotosyntese, forbrænding, salt, biogas, kalk, kvælstof), landbrug (præcisionssprøjtning) og software (motor-2) |
| `tools/` | Byg, dev-server, katalog, validering, skabeloner og installation af skills. `tools/browser/` er en lille Chrome DevTools-klient til tjek, ark og måling (testes ved brug, ikke i coverage) |
| `skill/` | Claude-skills: `explainer` (lav en explainer) og `figur` (udvid registret) |
| `docs/` | Formater: historie, figur, skind og ny figur |
| `test/` | node:test med en lille falsk DOM |

## Dokumentation

- [Historieformat](docs/historieformat.md): alt om scener, trin, kamera, widgets og udtryk
- [Figurformat](docs/figurformat.md): former, led, ansigter, rigs og positurer
- [Skindformat](docs/skindformat.md): paletter og stil
- [Ny figur](docs/ny-figur.md): sådan udvider du registret

## Med Claude

Når `npm run install-skills` er kørt, kan man i et hvilket som helst projekt bede om fx "lav en explainer om hvordan en computerchip virker". Skillen `explainer` spørger om målgruppe og vinkel, hvis den ikke kan udlede dem, læser kataloget, skriver YAML, bygger, retter fejl og råd og tilbyder at publicere. Den ændrer ikke motoren. Mangler der en figur, laver skillen `figur` den i registret, så den kan genbruges næste gang.

## Ydelse

Motoren er bygget til at tegne hurtigt også på telefoner:

- Den viste fremdrift følger scrollen med en blød fjeder (85 ms), så musehjul og piletaster giver glidende bevægelser i stedet for ryk.
- Står alt stille, tegnes kun 30 billeder i sekundet. Det er nok til åndedræt og blink, og halverer malearbejdet.
- Hvert billede læser først al geometri og skriver bagefter, og der skrives kun attributter, der har ændret sig.
- Papirskyggen ligger én gang pr. figur, ikke pr. form, og aldrig på baggrunde eller store elementer. Elementer, der er hægtet på et led (fx en stråle), tegnes uden for figurens filter, men følger leddet.
- Scener uden for skærmen springes over (`content-visibility`), og motorkoden minificeres ved build.

Mål selv med `npm run maal`. Resultater gemmes med `gem=navn` i `dist/maal/`. Flag skrives som `navn=værdi` eller bare ord (`mobil`), fordi PowerShell lader npm æde `--flag`. `--flag` virker stadig, når node kaldes direkte.
