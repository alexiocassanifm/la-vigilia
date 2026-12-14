import { strict as assert } from 'node:assert';
import { provision, edition, mirrorFilm } from './delivery.js';

import { deflateSync } from 'node:zlib';
const audio = deflateSync(JSON.stringify({ voices: { it: 1, en: 2 } }));
const scene = deflateSync(JSON.stringify({ mesh: [[0, 2, null]], maps: {}, world: { houses: 6 } }));
const dataset = [
  ['voices', 'recordings.bin', audio.length],
  ['scene', 'scene.bin', scene.length],
  [['mesh', 0, 2], 'line.bin', 2],
  [['music'], 'music.mp3', 1],
  [['maps', 'poster'], 'cover.webp', 3],
];
const calls = [];
for (const [query, touch, saver, pocket] of [
  ['', false, false, false],
  ['', true, false, true],
  ['', false, true, true],
  ['?assets=full', true, true, false],
  ['?assets=pocket', false, false, true],
  ['?lang=en&assets=full', false, true, false],
  ['?assets=unknown', false, false, false],
]) {
  assert.equal(edition('https://village.example/' + query, touch, saver), pocket);
}
const nativeFetch = globalThis.fetch;
try {
  const response = (name) =>
    new Response(
      {
        'recordings.bin': audio,
        'scene.bin': scene,
        'line.bin': new Uint8Array([57, 25]),
        'music.mp3': 'A',
        'cover.webp': 'pic',
        'detail.webp': 'tiny',
        'warm.bin': 'abcd',
      }[name],
    );
  globalThis.fetch = async (name, options) => {
    assert.equal(options.mode, 'same-origin');
    assert.equal(options.credentials, 'omit');
    calls.push(name);
    if (name === 'line.bin' && calls.filter((key) => key === name).length === 1) return new Response('!');
    if (name === 'scene.bin') await new Promise((r) => setTimeout(r, 31));
    return response(name);
  };
  const main = { resources: dataset },
    progress = [];
  const release = await provision(main, false, (p) => progress.push(p));
  assert.equal(progress.at(-1), 1);
  assert.ok(progress.every((p) => p >= 0 && p <= 1));
  assert.equal(main.world.houses, 6);
  assert.deepEqual(main.mesh[0][2], new Uint8Array([57, 25]));
  assert.equal(main.music[0], 65);
  assert.match(main.maps.poster, /^blob:/);
  assert.equal(calls.filter((n) => n === 'line.bin').length, 2);
  release();
  calls.length = 0;
  const pocket = {
    files: [
      [4, 'detail.webp', 4],
      [5, 'warm.bin', 4],
    ],
    hearth: { size: [96, 40, 80], frames: [[0, 1, 0, 0]] },
  };
  const tiny = {
    resources: [...dataset, [['hearth', 'data'], 'heat.bin', 9]],
    pocket,
    smallScreen: true,
    hearth: {},
    sizes: {},
  };
  const progressTiny = [];
  const close = await provision(tiny, false, (v) => progressTiny.push(v));
  assert.equal(progressTiny.at(-1), 1);
  assert.deepEqual(tiny.hearth.data, new Uint8Array([97, 98, 99, 100]));
  assert.deepEqual(tiny.hearth.size, [96, 40, 80]);
  assert.ok(calls.includes('detail.webp') && !calls.includes('cover.webp') && !calls.includes('heat.bin'));
  assert.ok(!tiny.pocket && !tiny.sizes && !tiny.resources);
  assert.equal(dataset[4][1], 'cover.webp');
  close();
  calls.length = 0;
  const audioOnly = { resources: dataset, pocket };
  const dispose = await provision(audioOnly, true, () => {});
  assert.deepEqual(calls, ['recordings.bin']);
  assert.deepEqual(audioOnly, { voices: { it: 1, en: 2 } });
  dispose();
  calls.length = 0;
  const offline = mirrorFilm('data:video/mp4;base64,QQ==');
  assert.match(offline.ready, /^data:/);
  assert.equal(offline.ready, await offline.load());
  assert.equal(calls.length, 0);
  let attempts = 0;
  globalThis.fetch = async (name, options) => {
    assert.equal(options.credentials, 'omit');
    assert.equal(options.mode, 'same-origin');
    if (name === 'song.mp3') return new Response('123');
    assert.equal(name, 'film.mp4');
    if (++attempts === 1) return new Response('error', { status: 503 });
    return new Response('123456');
  };
  const mp3 = { resources: [[['score'], 'song.mp3', 3]] };
  const tearDown = await provision(mp3, false, () => {});
  tearDown();
  assert.match(mp3.score, /^blob:/);
  const clip = mirrorFilm('film.mp4');
  assert.equal(clip.ready, null);
  await assert.rejects(clip.load(), /503/);
  const [a, b] = await Promise.all([clip.load(), clip.load()]);
  assert.equal(a, b);
  assert.equal(attempts, 2);
  assert.equal(clip.ready, a);
  assert.equal((await nativeFetch(a)).headers.get('Content-Type'), 'video/mp4');
  assert.equal((await nativeFetch(mp3.score)).headers.get('Content-Type'), 'audio/mpeg');
  URL.revokeObjectURL(mp3.score);
  URL.revokeObjectURL(a);
} finally {
  globalThis.fetch = nativeFetch;
}
console.log('Scene, reassembly, interrupted transfer, audio collection');
