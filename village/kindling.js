// Pine crackles in short clusters. The sound of the draft, long resin
// fractures and soft hot ash use independent sources in the room.
const { floor, round, max, min, sin, cos, sqrt, exp, PI, tanh } = Math;
export const rate = 32000;
const tau = 2 * PI;
const lengths = [293731, 436343, 773353];
const pair = (n) => [new Float32Array(n), new Float32Array(n)];
function dice(seed) {
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}
function* fillAbout(wave, aim, limit) {
  let energy = 0;
  for (let j = 0; j < wave.length; j++) {
    if ((j & 32767) === 0) yield;
    energy += wave[j] * wave[j];
  }
  const boost = aim / sqrt(max(1e-14, energy / wave.length));
  for (let j = 0; j < wave.length; j++) {
    if ((j & 16383) === 0) yield;
    const v = wave[j] * boost;
    wave[j] = limit * tanh(v / limit);
  }
}
function overlap(samples, width) {
  const length = samples.length - width;
  for (let j = 0; j < width; j++) {
    const a = (0.5 * PI * j) / width;
    samples[j] = cos(a) * samples[length + j] + sin(a) * samples[j];
  }
  return samples.subarray(0, length);
}
function* draft(rng, n) {
  const extra = 5029;
  const stereo = pair(n + extra);
  let shared = 0,
    far = 0,
    strong = 0,
    high = 0;
  const low = [0, 0],
    lower = [0, 0],
    mid = [0, 0],
    wind = [0, 0],
    light = [0, 0];
  for (let j = 0; j < n + extra; j++) {
    if ((j & 8191) === 0) yield;
    const air = 2 * rng() - 1;
    shared += 0.0166 * (air - shared);
    far += 0.00541 * (air - far);
    strong += 0.00164 * (2 * rng() - 1 - strong);
    high += 0.00067 * (2 * rng() - 1 - high);
    const heat =
      1 +
      min(
        0.626,
        max(-0.563, strong * 6.67 + high * 12.44 + 0.171 * sin(0.0000561 * j) + 0.114 * sin(0.0000112 * j)),
      );
    for (let k = 0; k < 2; k++) {
      const w = 2 * rng() - 1;
      low[k] += 0.0276 * (w - low[k]);
      lower[k] += 0.00641 * (w - lower[k]);
      mid[k] += 0.126 * (w - mid[k]);
      light[k] += 0.372 * (w - light[k]);
      wind[k] += 0.000291 * (w - wind[k]);
      const breath = 1 + min(0.426, max(-0.351, 19 * wind[k]));
      const rumble = (shared - far) * 0.751 + 0.547 * (low[k] - lower[k]);
      const flame = (mid[k] - low[k]) * 0.133 + (light[k] - mid[k]) * 0.0177;
      const ash = (w - light[k]) * 0.00194;
      stereo[k][j] = heat * rumble + breath * flame + ash;
    }
  }
  const bed = stereo.map((w) => overlap(w, extra));
  for (const v of bed) yield* fillAbout(v, 0.039, 0.266);
  return bed;
}
function fracture(waves, rng, time, size, pan, grain, bark) {
  const start = floor(time * rate),
    length = waves[0].length;
  const width = grain * rate;
  const speed = tau / rate;
  const freq = bark ? 116 + 238 * rng() : 320 + 2509 * rng();
  const hard = 0.2 + 0.8 * rng(),
    timbre = 1.39 + 1.94 * rng();
  const pull = exp(-1 / width),
    edge = exp(-5.822 / width);
  const softness = 0.18 + 0.49 * rng();
  const amp = [size * sqrt(0.5 - 0.5 * pan), size * sqrt(0.5 + 0.5 * pan)];
  const offset = [max(0, round(pan * 10)), max(0, round(-pan * 10))];
  let decay = 1,
    crack = 1,
    bass = 0,
    warm = 0,
    p = 0,
    phase = 0,
    bleed = 0;
  for (let k = 0, stop = round(8 * width); k < stop; k++) {
    const input = 2 * rng() - 1;
    const prev = p;
    p += softness * (input - p);
    const high = input - p;
    warm += 0.1237 * (input - warm);
    bass += 0.0277 * (warm - bass);
    phase += speed * freq * (1 + 0.242 * crack);
    const tap = (k < 3 ? 0.87 : 1) * (p - prev * 0.44 + high * 0.228 * hard);
    const hum = sin(phase) + sin(timbre * phase) * 0.673 + sin(phase * 3.861) * 0.418;
    const signal =
      tap * (crack * 0.961 + decay * 0.41) +
      hum * 0.118 * decay +
      (warm - bass) * (0.32 + 0.45 * hard) * decay;
    bleed += 0.0147 * (signal - bleed);
    const value = signal - bleed;
    waves[0][(start + k + offset[0]) % length] += value * amp[0];
    waves[1][(start + k + offset[1]) % length] += value * amp[1];
    decay *= pull;
    crack *= edge;
  }
}
function* sparks(rng, n, bark) {
  const waves = pair(n);
  const period = n / rate;
  let t = 0.021;
  while (t < period) {
    yield;
    const pan = (2 * rng() - 1) * 0.86;
    const weight = 0.115 + 0.885 * rng() ** 2.566;
    if (bark) {
      const crack = 0.009 + 0.031 * rng();
      fracture(waves, rng, t, weight, pan, crack, true);
      if (rng() < 0.73)
        fracture(waves, rng, t + 0.0174 + 0.177 * rng(), 0.463 * weight, pan * 0.756, crack * 0.571, true);
    }
    let now = t + 0.0025;
    const count = 1 + floor(1 + 6 * rng());
    for (let j = 0; j < count; j++) {
      const strength =
        weight * (0.118 + 0.94 * rng() ** 1.93) * (1 - (0.673 * j) / count) * (bark ? 0.432 : 1);
      const side = pan * 0.81 + (rng() * 2 - 1) * 0.267;
      fracture(waves, rng, now, strength, side, 0.0013 + 0.00875 * rng(), false);
      now += 0.0039 + 0.083 * rng() ** 2;
    }
    t += bark ? 0.527 + 2.14 * rng() ** 1.094 : 0.009 + 0.51 * rng() ** 1.761;
  }
  // Diffuse reflections from the brick hearth, the hearthstone and the timber behind the armchairs.
  const output = [];
  for (let c = 0; c < 2; c++) {
    const next = new Float32Array(waves[c]);
    for (const [which, dt, gain] of [
      [c, 0.00471, 0.246],
      [1 - c, 0.00981, 0.159],
      [1 - c, 0.0147, -0.115],
      [c, 0.0226, 0.098],
      [1 - c, 0.0412, 0.079],
      [c, 0.0527, -0.063],
      [c, 0.0818, 0.047],
      [1 - c, 0.124, 0.036],
    ]) {
      const lag = round((dt + (rng() - 0.5) * dt * 0.16) * rate),
        source = waves[which];
      let value = 0;
      for (let j = 0; j < n; j++) {
        if ((j & 32767) === 0) yield;
        value += 0.52 * (source[j] - value);
        const i = j + lag;
        next[i >= n ? i - n : i] += value * gain;
      }
    }
    yield* fillAbout(next, bark ? 0.0142 : 0.0096, bark ? 0.716 : 0.517);
    output.push(next);
  }
  return output;
}
export function textures(layer, seed = 35126) {
  const rng = dice(seed + layer * 1151),
    n = lengths[layer];
  return layer === 0 ? draft(rng, n) : sparks(rng, n, layer === 2);
}

export function timbre(layer, seed) {
  const work = textures(layer, seed);
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}
export function stove(ctx, bus) {
  const shell = ctx.createBiquadFilter();
  shell.type = 'lowpass';
  shell.frequency.value = 14500;
  shell.Q.value = -0.34;
  const pan = ctx.createStereoPanner?.();
  if (pan) {
    shell.connect(pan);
    pan.connect(bus);
  } else shell.connect(bus);
  const volumes = [];
  let started = false;
  function prepare() {
    const work = textures(volumes.length);
    function tick() {
      const active = performance.now();
      let step;
      do {
        step = work.next();
        if (step.done) {
          attach(step.value);
          return;
        }
      } while (performance.now() - active < 2.1);
      setTimeout(tick, 5);
    }
    tick();
  }
  function attach([left, right]) {
    const sound = ctx.createBuffer(2, left.length, rate);
    sound.copyToChannel(left, 0);
    sound.copyToChannel(right, 1);
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = sound;
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(shell);
    source.loop = true;
    source.start(0, sound.duration * Math.random());
    volumes.push(gain);
    if (volumes.length < 3) setTimeout(prepare, 8);
  }
  return function listen(side, distance, stoked, close) {
    if (!started) {
      started = true;
      prepare();
    }
    const t = ctx.currentTime;
    const toward = close ? 0.46 : 0.81;
    pan?.pan.setTargetAtTime(side * toward, t, 0.096);
    shell.frequency.setTargetAtTime(13110 / (1 + max(0.0, distance - 1.144) * 0.223), t, 0.18);
    const levels = [0.813 + 0.583 * stoked, 0.866 + 0.885 * stoked, 0.746 + 0.651 * stoked];
    for (let j = 0; j < volumes.length; j++) volumes[j].gain.setTargetAtTime(levels[j], t, 0.123);
  };
}
