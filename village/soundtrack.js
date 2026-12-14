import { prelude } from './origami.js';
import { pickup, atTheDesk } from './postroad.js';
import { filmTime } from './epilogue.js';

const { round, sqrt, max, min, abs, tanh } = Math;
export const sampleRate = 48000;
export const sampleCount = sampleRate * filmTime;

// WebAudio takes ownership of the supplied ArrayBuffer. Retain the source for replay.
function clone(raw) {
  if (typeof raw !== 'string') return raw.slice().buffer;
  const data = raw.substring(raw.indexOf(',') + 1);
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(data).buffer;
  const b = atob(data),
    bytes = new Uint8Array(b.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = b.charCodeAt(i);
  return bytes.buffer;
}
export function audioLibrary(score) {
  const ready = new Map();
  const marker = { src: score };
  function get(cue) {
    if (!cue) return Promise.resolve(null);
    if (!ready.has(cue)) {
      const decoding = (async () => {
        const Decoder = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
        const context = new Decoder(2, 1, sampleRate);
        return context.decodeAudioData(clone(cue.src || cue.clip));
      })();
      ready.set(cue, decoding);
      decoding.catch(() => ready.delete(cue));
    }
    return ready.get(cue);
  }
  function music() {
    return score ? get(marker) : Promise.resolve(null);
  }
  async function soundtrack(voices, index) {
    const buffers = await Promise.all([music(), get(voices.piazza.Nora.got), get(voices.takes[index])]);
    return dub(...buffers);
  }
  return { get, music, soundtrack };
}

// Interleaved float stereo at 48 kHz. Keep both voices centred. A pair of
// early reflections gives the room width without shifting the consonants.
export function dub(bed, nora, santa) {
  if (!bed || bed.sampleRate !== sampleRate || bed.length < sampleCount - sampleRate * 0.06)
    throw Error('Missing soundtrack');
  const out = new Float32Array(sampleCount * 2);
  for (let ch = 0; ch < 2; ch++) {
    const channel = bed.getChannelData(min(ch, bed.numberOfChannels - 1));
    for (let i = 0, end = min(channel.length, sampleCount); i < end; i++) out[2 * i + ch] = channel[i];
  }
  for (const [clip, at, target] of [
    [nora, prelude + pickup, 0.122],
    [santa, prelude + atTheDesk, 0.117],
  ]) {
    if (!clip || clip.sampleRate !== sampleRate) throw Error('Missing voice');
    const start = round(at * sampleRate),
      mono = clip.getChannelData(0);
    let power = 0;
    for (let i = 0; i < mono.length; i++) power += mono[i] * mono[i];
    if (!(power > 1)) throw Error('Silent voice');
    const gain = target * sqrt(mono.length / power);
    for (let ch = 0; ch < 2; ch++) {
      const a = round((ch === 0 ? 0.037 : 0.0517) * sampleRate);
      const b = round((ch === 0 ? 0.083 : 0.0961) * sampleRate);
      if (start + b + mono.length > sampleCount) throw Error('Voice exceeds the picture');
      for (let j = 0; j < mono.length; j++) {
        const v = mono[j] * gain,
          index = (start + j) * 2 + ch;
        out[index] += v;
        out[index + 2 * a] += v * 0.047;
        out[index + 2 * b] += v * 0.025;
      }
    }
  }
  for (let i = 0; i < out.length; i += 2) {
    const peak = max(abs(out[i]), abs(out[i + 1]));
    if (peak <= 0.648) continue;
    const boost = (0.648 + 0.163 * tanh((peak - 0.648) / 0.163)) / peak;
    out[i] *= boost;
    out[i + 1] *= boost;
  }
  return out;
}
