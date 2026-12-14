import { archive } from './filmstrip.js';
import { filmRate, filmTime, totalFrames } from './epilogue.js';
import { sampleRate, sampleCount } from './soundtrack.js';

const { round, min, max, ceil, abs } = Math;
const wait = (milliseconds = 0) => new Promise((resolve) => setTimeout(resolve, milliseconds));
export async function visible(signal) {
  signal.throwIfAborted();
  if (document.hidden)
    await new Promise((ok, fail) => {
      function check() {
        if (!document.hidden) {
          clear();
          ok();
        }
      }
      function cancel() {
        clear();
        fail(signal.reason);
      }
      function clear() {
        document.removeEventListener('visibilitychange', check);
        signal.removeEventListener('abort', cancel);
      }
      signal.addEventListener('abort', cancel, { once: true });
      document.addEventListener('visibilitychange', check);
    });
}
const stereo = { codec: 'mp4a.40.2', sampleRate, numberOfChannels: 2, bitrate: 192000 };
async function supported(Encoder, config) {
  try {
    return (await Encoder.isConfigSupported(config)).supported;
  } catch {
    return false;
  }
}
export async function available() {
  if (
    !globalThis.VideoEncoder ||
    !globalThis.VideoFrame ||
    !globalThis.AudioEncoder ||
    !globalThis.AudioData ||
    !AbortSignal.prototype.throwIfAborted
  )
    return false;
  return supported(AudioEncoder, stereo);
}
export function geometry(height, portrait) {
  const wide = (height * 16) / 9;
  return portrait ? { width: height, height: wide } : { width: wide, height };
}
export async function codec(height, portrait) {
  const big = height >= 2160;
  const cfg = {
    ...geometry(height, portrait),
    framerate: filmRate,
    bitrate: big ? 51000000 : height === 1080 ? 16800000 : 8350000,
    avc: { format: 'avc' },
    latencyMode: 'realtime',
    bitrateMode: 'variable',
  };
  for (const codec of big
    ? ['avc1.640034', 'avc1.640033']
    : ['avc1.64002A', 'avc1.4D4028', 'avc1.420028']) {
    const config = { ...cfg, codec };
    if (await supported(VideoEncoder, config)) return config;
  }
  return null;
}
function copy(frame) {
  const packet = new Uint8Array(frame.byteLength);
  frame.copyTo(packet);
  return packet;
}
function configuration(current, next) {
  if (!next) return current;
  const bytes = new Uint8Array(next);
  if (current && (current.length !== bytes.length || current.some((v, i) => bytes[i] !== v)))
    throw Error('Codec parameters changed');
  return bytes;
}
// The packet timestamp need not include the platform AAC encoder's
// priming interval. Align a decoded fragment of the overture with the
// source stereo mix before trimming the media timeline.
export function findLead(source, decoded, estimate = 0) {
  const limit = 3072,
    stop = min(source.length >> 1, decoded.length - limit, 34000);
  if (stop < 14000) return estimate;
  let energy = 0;
  for (let p = 3072; p < stop; p += 41) energy += source[p * 2] * source[p * 2];
  if (energy < 1e-6) return estimate;
  let peak = 0,
    best = estimate;
  for (let offset = 0; offset <= limit; offset++) {
    let mix = 0,
      square = 0;
    for (let p = 3072; p < stop; p += 41) {
      const v = decoded[p + offset];
      mix += v * source[p * 2];
      square += v * v;
    }
    if (mix <= 0 || square < 1e-9) continue;
    const confidence = (mix * mix) / (square * energy);
    if (confidence > peak) {
      best = offset;
      peak = confidence;
    }
  }
  return peak > 0.76 ? best : estimate;
}

async function alignSound(track, pcm) {
  if (!globalThis.AudioDecoder || !globalThis.EncodedAudioChunk) return track.skip;
  let decoder;
  try {
    const enough = 38,
      frames = new Float32Array(enough * 1024);
    let at = 0,
      invalid = false;
    decoder = new AudioDecoder({
      output(data) {
        try {
          if (data.sampleRate !== sampleRate || at + data.numberOfFrames > frames.length) invalid = true;
          else {
            data.copyTo(frames.subarray(at), { format: 'f32-planar', planeIndex: 0 });
            at += data.numberOfFrames;
          }
        } catch {
          invalid = true;
        } finally {
          data.close();
        }
      },
      error() {
        invalid = true;
      },
    });
    decoder.configure({
      codec: stereo.codec,
      sampleRate,
      numberOfChannels: 2,
      description: track.description,
    });
    for (let j = 0; j < enough; j++) {
      const a = round((j * 1024e6) / sampleRate);
      const b = round(((j + 1) * 1024e6) / sampleRate);
      decoder.decode(
        new EncodedAudioChunk({ type: 'key', timestamp: a, duration: b - a, data: track.samples[j] }),
      );
    }
    await decoder.flush();
    if (!invalid) return findLead(pcm, frames.subarray(0, at), track.skip);
  } catch {
    // Some platforms can write AAC but only expose playback through a media element.
  } finally {
    if (decoder && decoder.state !== 'closed') decoder.close();
  }
  return track.skip;
}
async function encodeSound(pcm, signal) {
  const track = { samples: [], skip: 0, bitrate: stereo.bitrate };
  let problem;
  const encoder = new AudioEncoder({
    error: (e) => {
      problem = e;
    },
    output(packet, meta) {
      try {
        track.description = configuration(track.description, meta?.decoderConfig?.description);
        if (!track.samples.length) track.skip = max(0, round((-packet.timestamp * sampleRate) / 1e6));
        track.samples.push(copy(packet));
      } catch (e) {
        problem = e;
      }
    },
  });
  try {
    encoder.configure(stereo);
    // Include silent tail samples, so encoders that trim partial units
    // still cover the last frame after the priming edit.
    const packets = ceil(sampleCount / 1024) + 3;
    for (let j = 0; j < packets; j++) {
      if (problem) throw problem;
      signal.throwIfAborted();
      const start = j * 1024;
      const data = new Float32Array(2048);
      data.set(pcm.subarray(2 * start, 2 * start + 2048));
      const frame = new AudioData({
        format: 'f32',
        numberOfChannels: 2,
        sampleRate,
        numberOfFrames: 1024,
        timestamp: round((start * 1e6) / sampleRate),
        data,
      });
      try {
        encoder.encode(frame);
      } finally {
        frame.close();
      }
      if (encoder.encodeQueueSize > 96 || j % 128 === 0) await wait(1);
    }
    await encoder.flush();
    if (problem) throw problem;
    // AAC-LC, 48 kHz, stereo. The configuration is implicit on some platforms.
    if (!track.description?.length) track.description = new Uint8Array([0x11, 0x90]);
    signal.throwIfAborted();
    track.skip = await alignSound(track, pcm);
    track.samples.length = min(track.samples.length, ceil((sampleCount + track.skip) / 1024));
    return track;
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
}

export async function record({ lang, config, signal, cuts, audio, source, progress }) {
  const { width, height } = config;
  const video = { samples: [], keys: [], width, height };
  let problem;
  const sound = await encodeSound(await audio, signal);
  await visible(signal);
  const encoder = new VideoEncoder({
    error: (e) => {
      problem = e;
    },
    output(packet, meta) {
      try {
        const index = video.samples.length;
        if (abs(packet.timestamp - (index * 1e6) / filmRate) > 750)
          throw Error('Unsupported frame reordering');
        video.description = configuration(video.description, meta?.decoderConfig?.description);
        if (packet.type === 'key') video.keys.push(index + 1);
        video.samples.push(copy(packet));
      } catch (e) {
        problem = e;
      }
    },
  });
  try {
    encoder.configure(config);
    await source(async (paint) => {
      let next = 0;
      for (let i = 0; i < totalFrames; i++) {
        await visible(signal);
        if (problem) throw problem;
        const keyFrame = i % 48 === 0 || cuts.includes(i);
        const canvas = paint(i);
        const frame = new VideoFrame(canvas, {
          timestamp: round((1e6 * i) / filmRate),
          duration: round((1e6 * (i + 1)) / filmRate) - round((1e6 * i) / filmRate),
        });
        try {
          encoder.encode(frame, { keyFrame });
        } finally {
          frame.close();
        }
        const now = performance.now();
        if (i === totalFrames - 1 || keyFrame || now >= next) {
          progress(i + 1, canvas);
          next = now + 104;
        }
        // Yield to the browser between exposures and keep the number
        // of pending full-resolution surfaces bounded.
        if (i % 2 === 0 || width * height > 3000000) await wait(1);
        const entered = performance.now();
        while (encoder.encodeQueueSize > (width * height > 3000000 ? 5 : 10)) {
          signal.throwIfAborted();
          if (problem) throw problem;
          if (performance.now() - entered > 25000) throw Error('Encoder stalled');
          await wait(8);
        }
      }
      await encoder.flush();
    });
    signal.throwIfAborted();
    if (problem) throw problem;
    return archive({ video, audio: sound, lang, seconds: filmTime });
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
}
