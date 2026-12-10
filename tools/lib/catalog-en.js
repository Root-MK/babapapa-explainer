// The English catalog (figures/CATALOG.md): the same content as KATALOG.md with English names
// (from engine/aliases.js) and English descriptions. Figures carry their own "description_en";
// elements and backgrounds are described here, so the engine bundle stays small.

import { ELEMENTS } from '../../engine/elements.js';
import { BACKGROUNDS } from '../../engine/scenery.js';
import { EXPRESSIONS } from '../../engine/face.js';
import { hasFace } from '../../engine/figure.js';
import { EFFECTS } from '../../engine/effects.js';
import { ENTRANCES, SCENE_IN } from '../../engine/story.js';
import { EASE } from '../../engine/util.js';
import { EN, VALUES } from '../../engine/aliases.js';

export const ELEMENT_EN = {
  afgroede: 'A row of wheat with weeds in between, seen from the side. sprayed (0-1) sweeps spray over the row from the left; weeds that are hit wilt. precise: true = only the weeds are hit. ring (0-1) highlights the weeds. weed_list: [index...] decides which plants are weeds.',
  tekst: 'Text in the world. Several lines with \\n. {expressions} are filled in with variables.',
  boks: 'Card/panel with a title and lines. The centre is at (x, y).',
  pil: 'Curved arrow from one point to another. from and to are world coordinates (x and y are 0, so the arrow moves as one) or references like "bat.plus". bend = how much it curves. route: elbow (vertical, then horizontal) or horizontal (horizontal, then vertical) draws it with a right angle. show draws it on.',
  sti: 'Dashed route through points (world coordinates, x and y are 0, or references like "bat.plus"), for example a drone\'s flight path. route: straight, elbow (vertical first), horizontal (horizontal first) or arc. show draws it on.',
  taeller: 'Big number with a unit and a label. value can be an expression ("=litres").',
  soejler: 'Bar chart. data: [{label, value, color}]. With several series: series: [{name, color}] and data: [{label, values: [a, b, ...]}]; stacked: true stacks them, otherwise they stand side by side. The legend is above the chart. The bottom is at y = 0.',
  kurve: 'Line chart. values: [numbers...] and labels: [text...] under the x axis. Several curves: series: [{name, values, color}] with a legend. xaxis and yaxis name the axes. marker (an expression is fine) is a position along x (0 = first value, 1 = next, fractions too); a dot follows the first curve and shows the value. show draws the curves on. The y axis (left edge) is at x = 0 and the bottom at y = 0, so the chart runs from x to x + w (bars, by contrast, are centred on x).',
  molekyle: 'Molecule as balls: CO2, CH4, NH3, N2O, H2O, O2, N2, NO3, NO3-, NH4+, CaCO3, H+, OH-, Ca2+, CO3, CO32-, H2, HCl, NaCl, NaOH, Na+, Cl-, Mg2+, SO42-, PO43-, C6H12O6 and the alkanes C2H6-C12H26. C6H12O6 = glucose/sugar; C8H18 = octane/petrol, C12H26 ≈ diesel. letters: true writes the element in each atom.',
  reaktion: 'Chemical reaction where the atoms swap places. from and to are lists of [formula, count], for example from: [[CO2, 6], [H2O, 6]]. t (0-1) moves the atoms from the left side into the new molecules on the right; bonds break and form again. arrow_label stands above the arrow. The centre is at (x, y).',
  kredsloeb: 'Cycle: nodes in a ring joined by arrows that flow around.',
  regn: 'Rain in an area (w x h) with its top at (x, y).',
  straale: 'Scanner beam from (x, y) downwards, for example from a satellite or a drone.',
  signal: 'Radio waves going out from (x, y) in a direction (degrees, 90 = down).',
  spray: 'Spray nozzles with mist. mask "10110" turns the single nozzles on and off.',
  ring: 'Pulsing ring that highlights something, with an optional label under it.',
  prikker: 'Map pins (shape: naal) or round dots (shape: prik), for example soil samples or drops. points: [[x,y],...] or grid: [cols, rows, w, h]. show makes them pop up one by one.',
  zonekort: 'Field seen from above as a grid. layer: tom, ndvi, ukrudt, jord, behov. show sweeps the layer in diagonally. Top left corner at (x, y).',
  sproejtekort: 'A sprayer driving through the field, seen from above. control: fuld, sektion or dyse. progress (0-1) is how far it has come.',
  roedder: 'Root system growing down from (x, y), for example under a plant. depth and width in world units, branches = side roots, nodules = small nodules on the roots (clover root nodules). show makes the roots grow.',
  skala: 'Horizontal scale with a colour gradient and a marker, for example pH 0-14. value can be an expression, so the marker slides. colors: list of colour keys from left to right. labels: [[value, "text"], ...] under the scale. The centre of the scale is at (x, y).',
  krystal: 'Ionic crystal as a grid of two alternating ions, for example salt (a: Na+, b: Cl-). cols × rows ions centred at (x, y). dissolve (0-1) lets the ions come loose from the outside and drift away, as when salt dissolves in water.',
  flow: 'Something flowing along a route: current in wires (shape: elektron), water in pipes (draabe), data in cables (pakke), heat or blood (prik), direction (pil). points are world coordinates (x and y are 0) as in path, or references like "bat.plus". route: elbow (vertical first) or horizontal (horizontal first) draws the wire with right angles, so two points are enough. leder: true draws the wire/pipe. speed is units per second (negative = backwards, 0 = still). flyd (0-1) sets how many of the particles move, so the flow can be turned on and off. show draws the wire on.',
  boelge: 'Wave from from to to (world coordinates, x and y are 0): sound, light, radio, water waves, oscillations. amplitude and wavelength in units, speed = wavelengths per second (0 = still). show draws the wave on from the start.',
  maaler: 'Round gauge with a needle (speedometer, voltmeter, pressure, temperature). value can be an expression, so the needle follows a slider. The centre (the needle\'s axis) is at (x, y). colors go from low to high.',
  port: 'Logic gate with the standard symbol: type AND, OR, NOT, XOR, NAND, NOR. a and b are the inputs (0 or 1, expressions are fine); the output is computed. Wires with 1 light up, 0 is grey. Centre at (x, y); inputs at (x-80, y-20) and (x-80, y+20) (NOT: (x-80, y)), output at (x+80, y) at scale 1, so flow wires can be attached.',
  gloed: 'Soft glow (radial) centred at (x, y), for example a bulb that turns on (put it at the bulb\'s anchor lys), a screen or a star. strength 0-1 turns it on and off; pulse makes the light flicker.',
  kontakt: 'Switch between two poles: on 0 = open (arm raised), 1 = closed. Slides between steps. The poles are at (x - length/2, y) and (x + length/2, y), so flow wires can be attached; let flyd follow on.',
  cirkel: 'Pie or donut chart for shares. data: [{label, value, color}] (value can be an expression). hole (0-0.8) makes a donut. unit: "%" shows the share in percent, otherwise the value with its unit. show draws the slices on clockwise. Centre at (x, y).',
  tidslinje: 'Horizontal timeline with events: [{year, text}]. Axis from -w/2 to w/2 centred at (x, y); from and to are the years at the ends (default: the first and last event). show draws the axis and the events on from the left. marker: a year (an expression is fine) where a triangle stands.',
  sammenlign: 'Two columns side by side, for example before/after or A/B. titles: [left, right], left and right: lists of lines (text with {expressions} is fine). highlight: [line numbers from 0], which get a coloured background on both sides. show draws the left side first and then the right. Centre at (x, y).',
  zone: 'Area or boundary around a group of figures: VNet, subnet, region, resource group, Kubernetes cluster or trust boundary. A dashed frame with a light fill and a title tab at the top left. Put it first in figures so it lies at the back. Centre at (x, y); w and h can glide between steps. show fades it in.',
  kode: 'Code window (editor or terminal) with lines that are typed in: configuration, Dockerfile, YAML, SQL, commands or logs. lines: [text, ...], title sits at the top of the window (such as a file name). show (0-1) types the lines character by character. highlight: [line numbers from 0] gets a light background and can change between steps. Lines starting with # or // are comments. Text with {expressions} is filled in; write {{ and }} for curly brackets. Centre at (x, y).',
  tabel: 'Table with columns (headings, also with {expressions}) and rows: [[cell, ...], ...]. Cells can be numbers or text with {expressions}, so they follow sliders. highlight: [row numbers from 0]. show reveals the rows one by one. Centre at (x, y).',
};

export const BACKGROUND_EN = {
  mark: 'Field with hills, sky, sun and clouds; the sky goes on up into space (y -4200). The ground is at y 700.',
  kort: 'Field seen from above with trees and a road.',
  jordprofil: 'Cut through the soil: grass at y 262, topsoil, layers and stones; groundwater: y adds a water layer.',
  flad: 'Calm single-colour background (default). Good for diagrams, molecules and anything abstract.',
  rum: 'Space with stars and the Earth.',
  stald: 'Inside a cowshed: beams, a window and straw on the floor (y 680).',
  by: 'Town with houses and windows in two layers, pavement and road at y 700.',
  inde: 'An indoor room: wall, floor at y 700; window, table (top at y 520), board and shelves can be turned on. Classroom, office, lab, kitchen.',
  printplade: 'Circuit board seen from above with copper tracks. Electronics, chips, data.',
  kyst: 'Beach with the sea from x = sea and out; sand and water at y 700.',
};

const en = (da) => EN[da] || da;
// Value names have their own table (a figure's English name is not the same as a key's).
const valueEn = (kind, da) => Object.keys(VALUES[kind]).find((k) => VALUES[kind][k] === da) || da;
// `farmer` (landmand), or just `silo` when the names are the same.
const named = (kind, da) => {
  const name = valueEn(kind, da);
  return `\`${name}\`${name !== da ? ` (${da})` : ''}`;
};

export function catalogMarkdownEn(reg) {
  const L = [];
  L.push('# Figure catalog');
  L.push('');
  L.push('Generated by `npm run catalog`. Do not edit by hand. The Danish version is KATALOG.md; Danish names work everywhere too.');
  L.push('');
  L.push(`Expressions (all figures with a face): ${EXPRESSIONS.map((e) => valueEn('udtryk', e)).join(', ')}`);
  L.push(`Skins: ${Object.keys(reg.skins).join(', ')}`);
  L.push('');
  L.push(`Colour keys (for color, text_color, border and the figures' "c"): ${Object.keys(Object.values(reg.skins)[0].farver).join(', ')}`);
  L.push('');
  L.push('Anchors hook things onto a figure: `attach: {figure: tractor, anchor: udstoedning}` (follows the figure). Joints are used as `attach: {figure: bo, joint: armR2}` (follows the joint). x and y are then an offset. Anchor names are Danish; left, right, mouth, hand and a few more also work in English.');
  L.push('');
  L.push('## Rigs and poses');
  for (const r of Object.values(reg.rigs)) L.push(`- **${r.rig}**: ${Object.keys(r.positurer).map((p) => valueEn('positur', p)).join(', ')}`);
  L.push('- **ingen**: no poses (static figure)');
  L.push('');
  L.push('## Figures');
  const figs = Object.values(reg.figures).sort((a, b) => (a.kategori + a.navn).localeCompare(b.kategori + b.navn));
  let cat = '';
  for (const f of figs) {
    if (f.kategori !== cat) {
      cat = f.kategori;
      L.push('');
      L.push(`### ${cat}`);
    }
    const anchors = Object.keys(f.ankre).join(', ');
    L.push(`- ${named('figur', f.navn)} (rig: ${f.rig}${hasFace(f) ? ', face' : ''}, height ${f.hoejde}, anchors: ${anchors || 'none'}): ${f.description_en || f.beskrivelse}`);
  }
  L.push('');
  L.push('## Elements');
  for (const [n, e] of Object.entries(ELEMENTS)) {
    L.push(`- ${named('element', n)}: ${ELEMENT_EN[n]} Parameters: ${Object.entries(e.params).map(([k, v]) => `${en(k)}=${JSON.stringify(v)}`).join(', ')}`);
  }
  L.push('');
  L.push('## Motion');
  L.push(`- Effects (on all figures and elements): ${EFFECTS.filter((e) => e !== 'ingen').map((e) => `\`${valueEn('effekt', e)}\``).join(', ')}. Write \`effect: pulse\` or \`effect: {type: bounce, strength: 1, speed: 1}\`, and \`effect: none\` stops it.`);
  L.push(`- Enter and exit in a step: \`enter:\`/\`exit:\` ${ENTRANCES.map((e) => `\`${valueEn('ind', e)}\``).join(', ')}. \`delay: 0-1\` and \`repeat: {stagger: 0.1}\` offset them.`);
  L.push(`- Easing (\`easing\`) per step or figure: ${Object.keys(EASE).map((e) => `\`${valueEn('blid', e)}\``).join(', ')}.`);
  L.push(`- Scene change (\`enter\` on the scene): ${SCENE_IN.map((e) => `\`${valueEn('ind', e)}\``).join(', ')}.`);
  L.push('');
  L.push('## Backgrounds');
  for (const [n, b] of Object.entries(BACKGROUNDS)) {
    const params = Object.entries(b.params).map(([k, v]) => `${en(k)}=${JSON.stringify(v)}`).join(', ');
    L.push(`- ${named('type', n)}${params ? ` (${params})` : ''}: ${BACKGROUND_EN[n]}`);
  }
  L.push('');
  return L.join('\n');
}
