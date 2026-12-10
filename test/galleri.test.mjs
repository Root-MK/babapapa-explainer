// Fase 7: galleriet til GitHub Pages (siderne og linktjekket; stillbillederne kræver Chrome).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { galleryEntries, galleryHtml, brokenLinks, themeLabel, esc, REPO, HIDDEN } from '../tools/lib/gallery.js';
import { getLang } from '../engine/util.js';
import { tmpdir, ROOT } from './helpers.mjs';

test('galleri: explainere fra projektet', () => {
  const all = galleryEntries(ROOT);
  assert.deepEqual(all.errors, []);
  assert.ok(!all.entries.some((e) => HIDDEN.includes(e.navn)));
  const chip = all.entries.find((e) => e.navn === 'chip');
  assert.equal(chip.sprog, 'da');
  assert.equal(chip.maalgruppe, 'unge');
  assert.ok(chip.trin > chip.scener && chip.scener > 1);
  assert.equal(all.entries.find((e) => e.navn === 'demo-en').sprog, 'en');
  assert.equal(getLang(), 'da');
  // Et projekt med en fejl, en mappe uden historie og en skjult explainer.
  const proj = tmpdir();
  for (const n of ['god', 'fejl', 'tom', 'demo-mini']) fs.mkdirSync(path.join(proj, 'explainers', n), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'explainers', 'demo-en', 'story.yaml'), path.join(proj, 'explainers', 'god', 'story.yaml'));
  fs.copyFileSync(path.join(ROOT, 'explainers', 'demo-en', 'story.yaml'), path.join(proj, 'explainers', 'demo-mini', 'story.yaml'));
  fs.writeFileSync(path.join(proj, 'explainers', 'fejl', 'story.yaml'), 'titel: x\nscener: 7\n');
  // Uden emne og undertitel.
  const bare = fs.readFileSync(path.join(ROOT, 'explainers', 'demo-en', 'story.yaml'), 'utf8').replace(/^(theme|subtitle):.*$/gm, '');
  fs.mkdirSync(path.join(proj, 'explainers', 'bar'));
  fs.writeFileSync(path.join(proj, 'explainers', 'bar', 'story.yaml'), bare);
  const r =galleryEntries({ engine: ROOT, project: proj });
  assert.deepEqual(r.entries.map((e) => e.navn), ['bar', 'god']);
  assert.deepEqual([r.entries[0].tema, r.entries[0].undertitel], ['', '']);
  assert.match(r.errors[0], /^fejl: /);
  assert.equal(galleryEntries({ engine: ROOT, project: proj }, []).entries.length, 3);
  assert.deepEqual(galleryEntries({ engine: ROOT, project: tmpdir() }).entries, []);
});

test('galleri: sider på engelsk og dansk', () => {
  const e = [
    { navn: 'a', titel: 'A & B', undertitel: 'Sub <i>', sprog: 'da', maalgruppe: 'unge', tema: 'kemi', scener: 1, trin: 3 },
    { navn: 'b', titel: 'Bee', undertitel: '', sprog: 'en', maalgruppe: '', tema: 'farming', scener: 2, trin: 5 },
  ];
  const en = galleryHtml(e, 'en', { version: '9.9.9', stills: { a: 'still/a.jpg' }, demo: 'media/chip.gif' });
  assert.match(en, /<html lang="en">/);
  assert.match(en, /A &amp; B/);
  assert.match(en, /Sub &lt;i&gt;/);
  assert.match(en, /<img src="still\/a\.jpg" alt="Still from &quot;A &amp; B&quot;"/);
  assert.match(en, /<span>Teens<\/span><span>chemistry<\/span><span>Danish<\/span><span>1 scene · 3 steps<\/span>/);
  assert.match(en, /<span>farming<\/span><span>English<\/span><span>2 scenes · 5 steps<\/span>/);
  assert.match(en, /href="catalog\.html"/);
  assert.match(en, /href="da\.html"/);
  assert.match(en, /media\/chip\.gif/);
  assert.match(en, /babapapa-explainer 9\.9\.9/);
  assert.ok(en.includes(REPO));
  const da = galleryHtml(e, 'da');
  assert.match(galleryHtml(e, 'da', { stills: { b: 'b.jpg' } }), /alt="Billede fra &quot;Bee&quot;"/);
  assert.match(da, /<html lang="da">/);
  assert.match(da, /<span>Unge<\/span><span>kemi<\/span><span>Dansk<\/span><span>1 scene · 3 trin<\/span>/);
  assert.match(da, /<span>landbrug<\/span><span>Engelsk<\/span><span>2 scener · 5 trin<\/span>/);
  assert.match(da, /href="katalog\.html"/);
  assert.match(da, /href="index\.html"/);
  assert.doesNotMatch(da, /<img|<figure/);
  assert.match(da, /babapapa-explainer 0\.0\.0/);
  assert.equal(themeLabel('', 'en'), '');
  assert.equal(themeLabel('rumfart', 'en'), 'rumfart');
  assert.equal(themeLabel('space', 'da'), 'space');
  assert.equal(esc('"<&>'), '&quot;&lt;&amp;&gt;');
});

test('galleri: linktjek', () => {
  const dir = tmpdir();
  fs.mkdirSync(path.join(dir, 'still'));
  fs.writeFileSync(path.join(dir, 'still', 'a b.jpg'), '');
  fs.writeFileSync(path.join(dir, 'a.html'), '');
  fs.writeFileSync(path.join(dir, 'noter.txt'), 'href="mangler.html"');
  fs.writeFileSync(
    path.join(dir, 'index.html'),
    '<a href="a.html#x">a</a> <a href="a.html?v=1">a</a> <img src="still/a%20b.jpg"> <a href="https://x.y">x</a> <a href="#top">t</a> <a href="mailto:x@y">m</a> <script src="//cdn.x/y.js"></script> <a href="mangler.html">m</a> <img src="still/nej.jpg">',
  );
  assert.deepEqual(brokenLinks(dir), ['index.html: mangler.html', 'index.html: still/nej.jpg']);
});
