// A felt hammer excites inharmonic modes of one, two or three strings.
// The long component models the slowly decaying transverse polarisation.
const { sin, cos, exp, min, max, round, abs, PI } = Math;
export const hz = (k) => 440 * 2 ** ((k - 69) / 12);
export const pianoRate = 24000;
const tau = 2 * PI;
function noise(key) {
  let x = 10194 + key * 7747;
  return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
}
function resonator(a, f, amplitude, phase, damp, sampleRate = pianoRate) {
  const step = (tau * f) / sampleRate;
  const r = exp(-damp / sampleRate);
  const c = 2 * r * cos(step),
    q = -r * r;
  const samples = min(a.length, Math.floor((sampleRate * 9) / damp));
  let p = (amplitude * sin(phase - step)) / r,
    m = amplitude * sin(phase);
  for (let i = 0; i < samples; i++) {
    a[i] += m;
    const t = c * m + q * p;
    p = m;
    m = t;
  }
}
export function tenor(key) {
  const rand = noise(key),
    f = hz(key);
  const seconds = min(5.821, max(1.967, 4.421 - (key - 60) * 0.072));
  const result = new Float32Array(Math.ceil(seconds * pianoRate));
  const strings = key < 34 ? [0] : key < 49 ? [-0.866, 0.65] : [-1.956, -0.239, 1.278];
  const stiffness = 0.00012 + 0.000024 * 2 ** ((60 - key) / 10) + 0.0001 * 2 ** ((key - 68) / 7);
  const strike = 0.114 + rand() * 0.009;
  const bloom = 0.371 + 0.161 * rand();
  for (let k = 1; k <= max(6, min(41, Math.floor(10800 / f))); k++) {
    const pitch = k * f * Math.sqrt((1 + stiffness * k * k) / (1 + stiffness));
    if (pitch > 10900) break;
    const amp = sin(PI * k * strike) / sin(PI * strike);
    const damper = exp(-Math.pow(pitch / 7021, 1.48)) * exp(-k * 0.057);
    const body =
      (1 -
        0.211 * exp(-(((pitch - 430) / 57) ** 2)) +
        0.189 * exp(-(((pitch - 196) / 41) ** 2)) +
        0.261 * exp(-(((pitch - 1189) / 202) ** 2))) *
      min(1, pitch / 106);
    const a = ((amp * damper * body) / k ** 1.433) * (1 + 0.139 * rand());
    const decay =
      0.729 + 0.227 * (k - 1) ** 0.885 + 0.526 * (pitch / 1512) ** 0.953 + 0.238 * 2 ** ((key - 70) / 12);
    const phase = 1.301 * rand() + k * 0.113 - 0.54;
    for (const shift of strings) {
      const tuned = pitch * 2 ** ((shift + rand() * 0.148) / 1200);
      resonator(
        result,
        tuned,
        (a * 0.84) / strings.length,
        phase + rand() * 0.131,
        decay * (1.18 + rand() * 0.103),
      );
    }
    resonator(result, pitch * 1.00061, a * 0.176, phase + 0.84, decay * 0.516);
    resonator(result, pitch * 0.99911, a * 0.288, phase - 0.47, 6.136 + pitch / 481);
    // Initial hammer compression excites a wider set of short string modes.
    resonator(
      result,
      pitch * (1.008 + 0.017 * rand()),
      a * bloom * (1 + 0.054 * k),
      phase + 2.63,
      17 + pitch * 0.0073,
    );
    resonator(result, pitch * (0.983 + 0.046 * rand()), a * 0.166, phase - 2.17, 29 + pitch * 0.0063);
  }
  for (const mode of [101.61, 146.48, 201.72, 286.54, 393.6, 528.93, 769.7, 931.3]) {
    resonator(result, mode, 0.078 + 0.039 * rand(), rand() * 2.9, 17 + 11 * rand());
  }
  let pink = 0,
    vel = 0,
    peak = 0.1,
    energy = 0;
  for (let i = 0; i < result.length; i++) {
    const t = i / pianoRate;
    const hit = 1 - exp(-t * (489 + f * 0.215));
    const fade = min(1, (seconds - t) * 4.5);
    let knock = 0;
    if (t < 0.183) {
      vel = 0.59 * vel + 0.41 * rand();
      pink = 0.844 * pink + 0.156 * vel;
      knock = (0.859 * vel + 1.175 * pink) * exp(-t * 183) + 0.17 * pink * exp(-t * 27);
    }
    result[i] = (result[i] + knock) * hit * fade;
    peak = max(peak, abs(result[i]));
    if (i < 6000) energy += result[i] * result[i];
  }
  const level = 0.168 / max(0.397, 0.817 * peak, Math.sqrt(energy / 6000) * 3.547);
  for (let i = 0; i < result.length; i++) result[i] *= level;
  return result;
}

function chamber(ctx, output) {
  const echo = ctx.createConvolver();
  const length = 1.392,
    rate = ctx.sampleRate;
  const response = ctx.createBuffer(2, Math.floor(rate * length), rate);
  for (let ch = 0; ch < 2; ch++) {
    const a = response.getChannelData(ch),
      rand = noise(372 + ch);
    let d = 0;
    for (let i = Math.floor(0.027 * rate); i < a.length; i++) {
      const h = i / rate;
      d = 0.753 * d + 0.247 * rand();
      a[i] = d * exp(-h * 4.363) * min(1, (h - 0.027) * 36) * 0.054;
    }
    for (const [t, g] of [
      [0.013, 0.366],
      [0.022, 0.278],
      [0.041, 0.203],
      [0.067, 0.109],
      [0.092, 0.106],
    ]) {
      a[round((t + ch * 0.0026 * rand()) * rate)] = g;
    }
  }
  echo.normalize = false;
  echo.buffer = response;
  echo.connect(output);
  return echo;
}
export function pianoBus(ctx, master) {
  const map = new Map(),
    notes = new Set();
  const channel = ctx.createGain(),
    send = ctx.createGain();
  send.gain.value = 0.568;
  channel.gain.value = 1.341;
  // Leave the natural attack untouched and catch dense, overlapping chords.
  const ceiling = ctx.createDynamicsCompressor();
  ceiling.threshold.value = -7;
  ceiling.knee.value = 5;
  ceiling.ratio.value = 8;
  ceiling.attack.value = 0.002;
  ceiling.release.value = 0.23;
  channel.connect(ceiling);
  ceiling.connect(master);
  channel.connect(send);
  send.connect(chamber(ctx, ceiling));
  function sample(midi) {
    const ref = round(midi / 3) * 3;
    if (map.has(ref)) return map.get(ref);
    const wave = tenor(ref);
    const data = ctx.createBuffer(1, wave.length, pianoRate);
    data.copyToChannel(wave, 0);
    map.set(ref, data);
    return data;
  }
  function strike(midi, touch = 0.83, offset = 0, hold = Infinity) {
    const src = ctx.createBufferSource(),
      gate = ctx.createGain();
    let pan;
    src.buffer = sample(midi);
    src.playbackRate.value = 2 ** ((midi - round(midi / 3) * 3) / 12);
    src.connect(gate);
    const voice = ctx.createBiquadFilter();
    voice.type = 'lowpass';
    voice.frequency.value = min(10600, 1482 + 7121 * Math.pow(touch, 1.8) + hz(midi) * 1.61);
    voice.Q.value = -0.74;
    gate.connect(voice);
    if (ctx.createStereoPanner) {
      pan = ctx.createStereoPanner();
      pan.pan.value = max(-0.68, min(0.68, (midi - 62) * 0.018));
      voice.connect(pan);
      pan.connect(channel);
    } else voice.connect(channel);
    const level = touch * 1.019;
    gate.gain.value = level;
    const at = max(ctx.currentTime, ctx.currentTime + offset);
    src.start(at);
    const release = (short = false) => {
      let moment = ctx.currentTime;
      if (moment < at) src.stop(moment);
      else {
        moment = max(moment, at + 0.054);
        gate.gain.cancelScheduledValues(moment);
        gate.gain.setTargetAtTime(0, moment, short ? 0.049 : 0.14);
        src.stop(moment + (short ? 0.312 : 1.074));
      }
      notes.delete(release);
    };
    if (Number.isFinite(hold)) {
      const until = at + max(0.092, hold);
      gate.gain.setTargetAtTime(0, until, 0.18 + min(0.282, hold * 0.381));
      src.stop(until + 2.012);
    }
    notes.add(release);
    src.onended = () => {
      notes.delete(release);
      src.disconnect();
      gate.disconnect();
      voice.disconnect();
      pan?.disconnect();
    };
    return release;
  }
  return {
    strike,
    sample,
    stop() {
      for (const f of notes) f(true);
    },
  };
}
