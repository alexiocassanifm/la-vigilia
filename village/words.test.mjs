import assert from 'node:assert/strict';
import { initialLanguage, translate as tr, english } from './words.js';
import { lines, sentenceStart, speechAt } from './santa.js';
import { labels, nearby, Walk } from './trails.js';
import it from './Voci/Piazza/lines.json';
import en from './Voci/en/Piazza/lines.json';
import voicesIT from './Voci/takes.json';
import voicesEN from './Voci/en/takes.json';
import { readFileSync, statSync } from 'node:fs';

const home = 'file:///village.html';
const blocked = () => {
  throw new Error('Storage disabled');
};
assert.equal(initialLanguage(home, blocked), 'en');
assert.equal(
  initialLanguage(home, () => 'en'),
  'en',
);
assert.equal(
  initialLanguage(home, () => 'unsupported'),
  'en',
);
assert.equal(initialLanguage(home + '?lang=en#voci', blocked), 'en');
assert.equal(
  initialLanguage(home + '#voices', () => null),
  'en',
);
assert.equal(
  initialLanguage(home, () => 'it'),
  'it',
);
assert.equal(initialLanguage(home + '?lang=it', blocked), 'it');
assert.equal(
  initialLanguage(home + '#en', () => 'it'),
  'en',
);
assert.equal(
  initialLanguage(home + '?lang=it', () => 'en'),
  'it',
);
for (const source of [...Object.values(labels), ...Object.values(nearby), 'Ricambia il saluto']) {
  assert.equal(tr(source, 'it'), source);
  assert.notEqual(tr(source, 'en'), source);
}
for (const [a, b] of Object.entries(english)) {
  assert.equal(tr(a), a);
  assert.equal(tr(a, 'en'), b);
  assert.ok(b.trim().length);
}
const places = new Set();
for (let x = -28; x < 28; x++)
  for (let y = -22; y < 24; y++) {
    const place = Walk.prototype.place.call({ s: { x, y } });
    assert.ok(english[place], place);
    places.add(place);
  }
const html = ['./page.html', './soundroom.html']
  .map((path) => readFileSync(new URL(path, import.meta.url), 'utf8'))
  .join('')
  .replace(/<(noscript|script|svg|style)\b[^>]*>[\s\S]*?<\/\1>/g, '');
const fixed =
  /^(Christmas Eve · Fire and Snow|W A S D|Timo|Nora|Esc|Shift|Italiano|English|Silent Night, Almost|[A-Z]{1,2}|(Ash|Cedar|Ballad)( \(\d\))?)$/;
const check = (literal) => {
  if (/[a-zA-Z]/.test(literal) && !fixed.test(literal))
    assert.ok(Object.hasOwn(english, literal), 'Translate ' + literal);
};
for (const [, literal] of html.matchAll(/(?:aria-label|alt|title|download)="([^"]+)"/g)) check(literal);
for (const node of html.split(/<[^>]+>/g)) check(node.trim());
let spoken = 0;
assert.deepEqual(Object.keys(it).sort(), Object.keys(en).sort());
for (const [speaker, rows] of Object.entries(it)) {
  assert.deepEqual(Object.keys(rows).sort(), Object.keys(en[speaker]).sort());
  for (const key of Object.keys(rows)) {
    assert.notEqual(rows[key], en[speaker][key]);
    for (const directory of ['Voci', 'Voci/en']) {
      const file = new URL('./' + directory + '/Piazza/' + speaker + '-' + key + '.mp3', import.meta.url);
      assert.ok(statSync(file).size > 5000);
      spoken++;
    }
  }
}
assert.equal(voicesIT.length, 3);
assert.equal(voicesIT.length, voicesEN.length);
for (const [source, dest] of [
  [voicesIT, voicesEN],
  [voicesEN, voicesIT],
]) {
  for (let i = 0; i < source.length; i++) {
    const take = source[i],
      next = dest[i];
    assert.ok(Math.abs(take.curve.length - take.seconds * 60) < 2);
    assert.equal(take.cues.length, lines.it.length + 1);
    assert.equal(lines.en.length, lines.it.length);
    assert.equal(take.cues.at(-1), take.seconds);
    assert.equal(sentenceStart(take, next, take.seconds), next.seconds);
    for (let n = 0; n < lines.it.length; n++) {
      const start = take.cues[n],
        end = take.cues[n + 1];
      assert.ok(end > start + 0.3);
      for (const time of [start, start + 0.15, (start + end) * 0.5, end - 0.001]) {
        const target = sentenceStart(take, next, time);
        assert.equal(target, next.cues[n]);
        assert.equal(speechAt(next, target).part, n);
        assert.ok(speechAt(next, target).jaw >= 0);
      }
    }
  }
}
console.log(
  'Languages',
  Object.keys(english).length,
  'places',
  places.size,
  'outdoor recordings',
  spoken,
  'workshop voices',
  voicesIT.length + voicesEN.length,
);
