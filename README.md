# Babapapa explainer

**English** · [Dansk](README.da.md) · [Gallery](https://root-mk.github.io/babapapa-explainer/)

[![From one sentence to an animated explainer: Claude writes a short YAML file and the engine draws, animates and checks it](docs/media/about-babapapa.gif)](https://root-mk.github.io/babapapa-explainer/about-babapapa.html)

A local engine for interactive, scroll-animated explainers. It uses reusable, rigged figures in a flat, friendly paper-cut style and can explain anything from computer chips and the heart to interest rates and farming. A story is one YAML file, and the result is one self-contained HTML file that works offline, can be passed around and can be published directly as a Claude artifact. Stories can be written in English or Danish.

The computer does the heavy lifting: drawing, animation, transitions, camera, speech bubbles, widgets and validation. So an AI (or a person) only has to write a short YAML file.

## Install

**As a Claude Code plugin** (recommended, can be updated):

```
/plugin marketplace add Root-MK/babapapa-explainer
/plugin install babapapa-explainer@babapapa-explainer
```

Update later with `/plugin marketplace update babapapa-explainer` (or `claude plugin update babapapa-explainer@babapapa-explainer`). Then ask Claude for an explainer in any project. Your explainers, `dist/` and your own figures live in the project's folder, while the engine and the built-in figures come from the plugin.

**By hand** (without the plugin): clone the repo and run `npm run install-skills`. The skills are copied to `~/.claude/skills` with the repo's path filled in. Update with `git pull` and `npm run install-skills` again. `node tools/babapapa.mjs version` tells you if your copy is out of date.

## Quick start

From any project folder, `node <repo>/tools/babapapa.mjs <command>` works (or `npx babapapa <command>` when the package is linked). In the repo itself there are shortcuts.

Needs Node 20 or newer. There are no dependencies to install.

```
npm run build -- demo-en                    # dist/demo-en.html
npm run build -- alle                       # every explainer in explainers/
npm run new -- my-topic                     # new story from a template
npm run dev -- my-topic                     # live preview
npm run catalog                             # figures/KATALOG.md, CATALOG.md + dist/katalog.html, catalog.html
npm run validate                            # check figures, rigs, skins and stories
npm run tjek -- my-topic                    # layout problems in every step (headless Chrome, no pictures)
npm run ark -- my-topic                     # contact sheet: every step in dist/ark/my-topic-*.jpg, 12 per sheet
npm run maal -- my-topic [mobil] [gpu]      # performance: fps, jank, smoothness on mouse wheel, time per frame
npm run figurark -- farmer                  # every pose and expression: dist/ark/figur-landmand.jpg
npm run regression                          # every step against test/golden/ (opdater approves new pictures)
npm run video -- my-topic [trin=1-6]        # animated GIF in dist/video/ (format=webm for video)
npm run galleri                             # the GitHub Pages gallery in dist/site/, with a link check
npm test                                    # all tests, 100 % coverage required
npm run install-skills                      # install the Claude skills globally (~/.claude/skills)
npm run version -- patch                    # bump the version in package.json and plugin.json
```

The command names are Danish (`tjek` = check, `ark` = sheet, `maal` = measure, `opdater` = update). Flags are written `name=value` or as plain words (`mobil`), because PowerShell lets npm swallow `--flag`. `sprog=en` gives errors and advice in English.

A minimal English story:

```yaml
language: en
audience: adults
title: Meet Bo
scenes:
  - id: hello
    background: field
    figures:
      - {id: bo, figure: farmer, x: 520}
      - {id: cow, figure: cow, x: 1500, flip: true}
    steps:
      - text: This is **Bo**.
        bo: {pose: wave, says: "Hello there!"}
      - text: The cow walks onto the field.
        cow: {x: 900, pose: walk}
```

## Examples

See them all in the [gallery](https://root-mk.github.io/babapapa-explainer/). Each one is a single YAML file in `explainers/`:

- [From one sentence to an animated explainer](https://root-mk.github.io/babapapa-explainer/about-babapapa.html) (English, about the engine itself; Danish: `om-babapapa`)
- [Meet Bo](https://root-mk.github.io/babapapa-explainer/demo-en.html) (English, the smallest example)
- Danish: [What happens when you press "Buy"?](https://root-mk.github.io/babapapa-explainer/systemdesign.html), a web shop in the cloud layer by layer (DNS, Front Door, WAF, VNet, containers, cache, database, queue, Key Vault, pipeline), built from the IT figures
- Danish examples: how a chip computes, photosynthesis, combustion, salt, biogas, lime, nitrogen, precision spraying and the engine roadmap (`motor-2`)

## Your own figures

Ask Claude for a figure that is missing ("add a heart with a face"), and the `figur` skill draws, rigs and validates it in **your project's** `figures/` folder. The engine's built-in figures are never changed, and every later explainer in the project can use the new figure. `npm run figurark -- <figure>` shows every pose and expression on one sheet, and the [figure format](docs/en/figure-format.md) explains shapes, joints and faces if you want to edit by hand.

## Contents

| folder | contents |
|---|---|
| `engine/` | The engine (plain ES modules, no dependencies): figures, rigs, faces, skins, backgrounds, elements, timeline, runtime, English aliases and UI texts |
| `figures/` | The figure registry (120 figures: people, things and electronics, animals, machines, buildings, plants, nature, and IT and cloud architecture: databases, queues, containers, Front Door, firewalls, Key Vault, pipelines and more) and the generated `CATALOG.md` (English) and `KATALOG.md` (Danish) |
| `poses/` | Rigs and poses: person, four-legged, bird, machine, flyer, plant, worm |
| `skins/` | `papirklip` (paper cut, default) and `nattemark` (night field, backup) |
| `explainers/` | Examples: `about-babapapa` and `demo-en` (English), `om-babapapa`, chemistry (photosynthesis, combustion, salt, biogas, lime, nitrogen), farming (precision spraying), electronics (chip) and software (motor-2) |
| `tools/` | Build, dev server, catalog, validation, templates, regression and skill install. `tools/browser/` is a small Chrome DevTools client for checks, sheets and measurements |
| `skills/` | Claude skills: `explainer` (make an explainer) and `figur` (extend the registry) |
| `.claude-plugin/` | Plugin and marketplace manifest |
| `docs/` | Formats in Danish; `docs/en/` has the English versions |
| `test/` | node:test with a small fake DOM, and the visual regression's approved pictures in `test/golden/` |

## Documentation

- [Story format](docs/en/story-format.md): scenes, steps, camera, widgets, expressions and language
- [IT figures](docs/en/it-figures.md): explaining IT, cloud, architecture and system design
- [Figure format](docs/en/figure-format.md): shapes, joints, faces, rigs and poses
- [Skin format](docs/en/skin-format.md): palettes and style
- [New figure](docs/en/new-figure.md): how to extend the registry
- [Agent benchmark](docs/benchmark.md) (Danish): how the cost of making an explainer is measured

## With Claude

Once the plugin is installed (or `npm run install-skills` has run), you can ask in any project for something like "make an explainer about how a computer chip works". The `explainer` skill asks about the audience and angle if it cannot work them out, reads the catalog, writes the YAML in your language, builds, fixes errors and advice, and offers to publish. It does not change the engine. If a figure is missing, the `figur` skill makes it in the project's `figures/`, so it can be reused next time.

## Performance

The engine is built to draw fast, also on phones:

- The shown progress follows the scroll with a soft spring (85 ms), so the mouse wheel and arrow keys give gliding movement instead of jumps.
- When everything stands still, only 30 frames per second are drawn. That is enough for breathing and blinking, and halves the painting work.
- Each frame first reads all geometry and then writes, and only attributes that changed are written.
- The paper shadow is applied once per figure, not per shape, and never on backgrounds or large elements.
- Scenes outside the screen are skipped (`content-visibility`), and the engine code is minified at build.

Measure it yourself with `npm run maal`. Results are saved with `gem=name` in `dist/maal/`.

## Quality

Every pull request runs the tests on Node 20 and 22, validates the registry, builds every example, checks every step on desktop and mobile, compares every step with an approved picture (visual regression) and builds the gallery with a link check. See [.github/workflows/ci.yml](.github/workflows/ci.yml). The gallery is published from `main` by [.github/workflows/pages.yml](.github/workflows/pages.yml).

The [agent benchmark](docs/benchmark-resultater.md) measures what it costs an agent to make an explainer. With v0.2, the same tasks took 15-55 % fewer tokens than with v0.1, with no changes to the engine and no advice left at delivery.

## License

MIT, see [LICENSE](LICENSE). Changes are listed in [CHANGELOG.md](CHANGELOG.md).
