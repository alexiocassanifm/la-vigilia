import assert from 'node:assert/strict';
import { archive } from './filmstrip.js';
import {
  filmRate,
  filmTime,
  totalFrames,
  cameraCuts,
  printFrame,
  vignette,
  closingFrame,
  shutterFrame,
} from './epilogue.js';
import { findLead, geometry } from './cinematograph.js';
import { titleForFrame, lineBreaks } from './cinema.js';
import { sampleRate, sampleCount, dub } from './soundtrack.js';
import { postalShot } from './postroad.js';
import { lines } from './phrasing.js';
import { prelude } from './origami.js';
import { requests } from './letterpress.js';
import it from './Voci/takes.json';
import en from './Voci/en/takes.json';
import wordsIT from './Voci/Piazza/lines.json';
import wordsEN from './Voci/en/Piazza/lines.json';
assert.equal(filmTime, 45);
assert.equal(totalFrames, 1080);
assert.equal(sampleCount, 2160000);
assert.equal(filmRate, 24);
assert.equal(vignette(totalFrames - 1), 1);
assert.ok(vignette(0) > 0.671);
assert.equal(vignette(900), 0);
for (const q of [720, 1080, 2160]) {
  for (const tall of [true, false]) {
    const { width: w, height: h } = geometry(q, tall);
    assert.equal(w / h, tall ? 9 / 16 : 16 / 9);
    assert.equal(Math.min(w, h), q);
  }
}
let count = 0;
for (const [lang, takes, notes] of [
  ['it', it, wordsIT],
  ['en', en, wordsEN],
]) {
  const bank = { takes, piazza: { Nora: { got: { text: notes.Nora.got, seconds: 2.683, motion: [] } } } };
  for (const [index, take] of takes.entries()) {
    const cuts = cameraCuts(take);
    assert.equal(cuts.length, 15);
    assert.equal(cuts[0], 0);
    assert.equal(cuts.at(-2), closingFrame(take));
    assert.equal(cuts.at(-1), totalFrames);
    for (let j = 1; j < cuts.length; j++) assert.ok(cuts[j] - cuts[j - 1] >= 20);
    const titles = new Set();
    const trigger = (t, aspect, still, voice) => {
      if (t < 0) return { scene: { quillAt: t + prelude, paper: true } };
      const route = { sample: () => ({ x: 1, y: 2 }), stops: { shop: 34, post: 2 } };
      const shot = postalShot(route, bank, lang, t, aspect, still, voice);
      shot.scene.cut = shot.cut;
      return shot;
    };
    for (let f = 0; f < totalFrames; f++) {
      const label = titleForFrame(f, bank, index, lang);
      if (label) titles.add(label);
      for (const size of [1, 2, 4, 8]) {
        let first = null;
        for (let j = 0; j < size; j++) {
          const at = shutterFrame(f, j, size);
          assert.ok(at > f && at < f + 1);
          const image = printFrame(at, 16 / 9, index, bank, trigger, 'clear');
          const id = image.paper ? -1 : image.correspondence ? image.cut : 11;
          if (j === 0) first = id;
          else assert.equal(id, first, 'Exposure crosses a shot boundary at ' + f);
          if (f >= 612 && f < cuts.at(-2)) {
            const expected = cuts.findLastIndex((i) => i <= f);
            const map = [7, 8, 9, 10, 9];
            assert.equal(id, map[expected - 8], lang + ' ' + index + ' ' + f);
          }
          ++count;
        }
      }
    }
    assert.deepEqual([...titles], [notes.Nora.got, ...lines[lang]]);
    for (const title of titles) {
      const measure = (t) => t.length;
      const wrapped = lineBreaks(title, measure, 22);
      assert.equal(wrapped.join(' '), title);
      assert.ok(wrapped.length <= 3 && wrapped.every((x) => x.length <= 22));
    }
    for (const mode of requests.map((r) => r.mode))
      for (const aspect of [9 / 16, 16 / 9]) {
        for (let f = cuts.at(-2); f < totalFrames; f++) {
          const scene = printFrame(f + 0.5, aspect, index, bank, trigger, mode);
          for (const prop of ['x', 'y', 'z', 'yaw', 'pitch', 'fov', 'focus', 't'])
            assert.ok(Number.isFinite(scene[prop]), prop);
          assert.equal(scene.forecast.mode, mode === 'midnight' ? 'clear' : mode);
          assert.equal(!!scene.midnight, mode === 'midnight');
          assert.equal(!!scene.wishAt, mode === 'clear');
        }
      }
  }
}
console.log(count, 'camera samples');

const packet = (n) => Uint8Array.of(...Array.from({ length: 7 + (n % 7) }, (_, i) => (i + 13 * n) % 256));
const video = {
  width: 1920,
  height: 1080,
  keys: [1, 25, 48],
  samples: Array.from({ length: 48 }, (_, i) => packet(i)),
  description: Uint8Array.of(1, 100, 0, 42),
};
const audio = {
  samples: Array.from({ length: 95 }, (_, i) => packet(72 + i)),
  skip: 1024,
  bitrate: 192000,
  description: Uint8Array.of(17, 144),
};
const source = { video, audio, lang: 'it', seconds: 2 };
const file = archive(source);
const media = new Uint8Array(await file.arrayBuffer());
assert.equal(file.type, 'video/mp4');
const stream = new DataView(media.buffer);
const decoder = new TextDecoder();
function tree(offset, len) {
  const rows = [];
  let at = offset;
  while (at < offset + len) {
    const size = stream.getUint32(at);
    assert.ok(size >= 8 && at + size <= offset + len);
    const name = decoder.decode(media.slice(at + 4, at + 8));
    const row = { name, at: at + 8, n: size - 8 };
    if (['moov', 'trak', 'mdia', 'minf', 'edts', 'stbl'].includes(name)) row.children = tree(row.at, row.n);
    rows.push(row);
    at += size;
  }
  assert.equal(at, offset + len);
  return rows;
}
const boxes = tree(0, media.length);
assert.deepEqual(
  boxes.map((t) => t.name),
  ['ftyp', 'moov', 'mdat'],
);
const tracks = boxes[1].children.filter((t) => t.name === 'trak');
assert.equal(tracks.length, 2);
function table(track, ...names) {
  let part = track;
  for (const key of names) part = part.children.find((t) => t.name === key);
  return part.at;
}
for (const [i, t] of tracks.entries()) {
  const track = i > 0 ? audio : video;
  const start = table(t, 'mdia', 'minf', 'stbl', 'stco');
  const sizes = table(t, 'mdia', 'minf', 'stbl', 'stsz');
  const edit = table(t, 'edts', 'elst');
  assert.equal(stream.getUint32(edit + 8), 96000);
  assert.equal(stream.getUint32(edit + 12), track.skip || 0);
  assert.equal(stream.getUint32(start + 4), 2);
  assert.equal(stream.getUint32(sizes + 8), track.samples.length);
  for (const [j, packet] of track.samples.entries())
    assert.equal(stream.getUint32(sizes + 12 + 4 * j), packet.length);
  for (let j = 0; j < 2; j++) {
    const off = stream.getUint32(start + 8 + 4 * j);
    const limit = j * (i === 0 ? 24 : 48);
    const first = track.samples[limit];
    assert.ok(off >= boxes[2].at);
    assert.deepEqual(media.slice(off, off + first.length), first);
  }
}
assert.throws(() => archive({ ...source, seconds: 3 }));
assert.throws(() => archive({ ...source, audio: { ...audio, samples: audio.samples.slice(0, 80) } }));
assert.throws(() => archive({ ...source, video: { ...video, keys: [2] } }));
console.log('Frame indexes, audio edit, media offsets and damaged streams');
const silence = new Float32Array(sampleCount);
const speech = new Float32Array(2 * sampleRate);
for (let i = 0; i < speech.length; i++) speech[i] = Math.sin(i * 0.1223) * 0.125;
const buffer = (channel) => ({
  sampleRate,
  numberOfChannels: 1,
  length: channel.length,
  getChannelData: () => channel,
});
const score = dub(buffer(silence), buffer(speech), buffer(speech));
assert.equal(score.length, 2 * sampleCount);
let peak = 0,
  stereo = 0;
for (let i = 0; i < sampleCount; i++) {
  const l = score[2 * i],
    r = score[2 * i + 1];
  peak = Math.max(peak, Math.abs(l), Math.abs(r));
  if (l !== r) ++stereo;
  if (i < 506000 || (i > 606956 && i < 1224000) || i > 1326000) assert.equal(l + r, 0);
}
assert.ok(peak > 0.15 && peak < 0.36 && stereo > 100000);
console.log('Dialogue timing, headroom and stereo reflections');
const master = new Float32Array(40000 * 2);
for (let i = 0; i < 40000; i++) {
  master[i * 2] =
    0.04 * Math.sin(i * 0.036) + 0.02 * Math.cos(i * i * 1.72e-5) + 0.01 * Math.sin(i * 0.094);
  master[i * 2 + 1] = Math.sin(i * 0.692);
}
for (const lead of [0, 512, 960, 1024, 1600, 2048, 2112, 2349, 3072]) {
  const decoded = new Float32Array(40000);
  for (let i = lead; i < decoded.length; i++)
    decoded[i] = master[(i - lead) * 2] * 0.85 + 0.0015 * Math.sin(i * 0.237);
  assert.equal(findLead(master, decoded, 256), lead);
}
assert.equal(findLead(master, new Float32Array(128), 41), 41);
assert.equal(findLead(master, new Float32Array(40000), 98), 98);
assert.equal(findLead(new Float32Array(80000), master, 37), 37);
console.log('Measured AAC priming from the overture and timestamp fallback');
