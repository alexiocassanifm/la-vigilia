import { rumble } from './ginger.js';
import { stove } from './kindling.js';
import { downbeats } from './bellows.js';
import { pianoBus } from './pianoforte.js';
import { bytes, clamp } from './engine.js';
import { railLine } from './procession.js';
function fileData(raw) {
  return bytes(typeof raw === 'string' ? raw.split(',')[1] : raw).buffer;
}
export function soundscape(assets) {
  let upright;
  let ctx,
    master,
    music,
    air,
    water,
    noise,
    quiet = false,
    film = false,
    overlay = false,
    duck = 0;
  let speech, fire, hearth;
  let cinema,
    syncSound,
    clip,
    screening,
    anchor = 0;
  const { abs, sin, random } = Math;
  function gain(parent, volume) {
    const n = ctx.createGain();
    n.gain.value = volume;
    n.connect(parent);
    return n;
  }
  function hush() {
    if (!ctx) return;
    master.gain.setTargetAtTime(
      quiet || film || document.hidden ? 0 : overlay ? 0.232 : 0.83,
      ctx.currentTime,
      0.042,
    );
    cinema.gain.setTargetAtTime(quiet || !film || document.hidden ? 0 : 1, ctx.currentTime, 0.016);
  }
  function output(node, pan) {
    if (ctx.createStereoPanner) {
      let p = ctx.createStereoPanner();
      p.pan.value = pan;
      node.connect(p);
      p.connect(master);
    } else node.connect(master);
  }
  function breeze(hz, width) {
    let s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const tone = ctx.createBiquadFilter();
    tone.type = 'bandpass';
    tone.frequency.value = hz;
    tone.Q.value = width;
    s.connect(tone);
    let g = gain(master, 0);
    tone.connect(g);
    s.start(0, random() * 1.7);
    return g;
  }
  async function start(hearthOnly = false) {
    try {
      if (ctx) {
        if (ctx.state === 'suspended') await ctx.resume();
        return;
      }
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ctx = new Context({ sampleRate: 48000, latencyHint: 'interactive' });
      master = gain(ctx.destination, 0);
      music = gain(master, hearthOnly ? 0 : 0.45);
      speech = gain(master, 1.21);
      cinema = gain(ctx.destination, 0);
      ctx.onstatechange = () => {
        if (ctx.state === 'running' && film) syncSound?.();
      };
      ctx.resume().catch(() => {});
      if (assets.foley) {
        ctx
          .decodeAudioData(fileData(assets.foley))
          .then((data) => {
            clip = data;
            if (film) syncSound?.();
          })
          .catch(() => {});
      }
      noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
      let data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
      fire = gain(master, 0);
      hearth = stove(ctx, fire);
      air = breeze(196, 0.73);
      water = breeze(1120, 0.62);
      hush();
      if (assets.music) {
        const src = ctx.createBufferSource();
        src.buffer = await ctx.decodeAudioData(fileData(assets.music));
        src.loop = true;
        src.connect(music);
        src.start();
      }
    } catch (e) {
      console.warn('Optional audio unavailable', e);
    }
  }
  function bind(video) {
    function stop() {
      if (screening) {
        screening.stop();
        screening.disconnect();
        screening = null;
      }
    }
    syncSound = () => {
      stop();
      if (!ctx || ctx.state !== 'running' || !clip || video.ended || video.paused || video.seeking || !film)
        return;
      const src = ctx.createBufferSource();
      src.buffer = clip;
      src.connect(cinema);
      src.playbackRate.value = video.playbackRate;
      anchor = ctx.currentTime - video.currentTime / video.playbackRate;
      src.start(0, video.currentTime);
      screening = src;
    };
    for (let evt of ['playing', 'seeked', 'ratechange']) video.addEventListener(evt, syncSound);
    for (let evt of ['pause', 'seeking', 'ended', 'waiting']) video.addEventListener(evt, stop);
    video.addEventListener('timeupdate', () => {
      if (
        screening &&
        Math.abs((ctx.currentTime - anchor) * video.playbackRate - video.currentTime) > 0.094
      )
        syncSound();
    });
  }
  function tone(time, freq, vol, length, pan = 0, attack = 0.011, endf = 1) {
    if (!ctx) return;
    const at = ctx.currentTime + time;
    const src = ctx.createOscillator(),
      amp = ctx.createGain();
    src.frequency.value = freq;
    src.frequency.exponentialRampToValueAtTime(freq * endf, at + length);
    src.connect(amp);
    output(amp, pan);
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(vol, at + attack);
    amp.gain.exponentialRampToValueAtTime(0.00001, at + length);
    src.start(at);
    src.stop(at + length + 0.02);
  }
  function gust(time, f0, f1, q, size, length, pan = 0, attack = 0.02) {
    if (!ctx || !noise) return;
    let at = ctx.currentTime + time;
    let s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    let filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(f0, at);
    filter.frequency.exponentialRampToValueAtTime(f1, at + length);
    s.connect(filter);
    let g = ctx.createGain();
    filter.connect(g);
    output(g, pan);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(size, at + attack);
    g.gain.exponentialRampToValueAtTime(0.00001, at + length);
    s.start(at, random() * 3.1);
    s.stop(at + length + 0.02);
  }
  let right = 1;
  function step(timber, fast) {
    if (!ctx || quiet) return;
    const p = 0.125 * (right *= -1),
      n = 0.916 + random() * 0.2,
      k = fast ? 1 : 0.79;
    if (timber) {
      gust(0, 680 * n, 177, 0.58, 0.21 * k, 0.263, p, 0.008);
      tone(0.006, 115 * n, 0.053 * k, 0.21, p, 0.006, 0.58);
      tone(0.013, 241 * n, 0.025 * k, 0.178, -p, 0.005, 0.916);
      gust(0.062, 620, 1480, 1.63, 0.092, 0.218, -p, 0.017);
    } else {
      gust(0, 377 * n, 127, 0.51, 0.23 * k, 0.321, p, 0.024);
      gust(0.047, 1460 * n, 3910, 0.74, 0.069 * k, 0.327, p, 0.049);
      for (let j = 0; j < 7; j++)
        gust(random() * 0.113, 600 + random() * 1830, 390, 1.37, 0.045 * k, 0.083, p, 0.004);
      tone(0.003, 90 * n, 0.037 * k, 0.19, p, 0.011, 0.64);
    }
  }
  function chime(t, n, l = 0.057, d = 2.24, pan = 0) {
    let f = 440 * 2 ** ((n - 69) / 12);
    for (const [ratio, w, decay] of [
      [1, 1, 1],
      [1.003, 0.28, 0.97],
      [2.011, 0.32, 0.6],
      [2.79, 0.084, 0.331],
      [4.01, 0.12, 0.27],
      [5.41, 0.03, 0.18],
    ]) {
      tone(t, f * ratio, w * l, d * decay, pan, 0.009);
    }
  }
  const paws = Array(8).fill(0);
  function hooves(s) {
    if (!s.grazers || s.ride) return;
    for (const [i, { body, strike }] of s.grazers.entries()) {
      const x = body.x - s.x,
        y = body.y - s.y;
      const dist = Math.hypot(x, y);
      const pan = clamp((x * Math.cos(s.yaw) - y * sin(s.yaw)) / Math.max(0.5, dist), -0.87, 0.87);
      const gain = Math.max(0, 1 - dist / 11) ** 2 * (i ? 0.53 : 1);
      const timber = body.y < -3.97 && body.y > -14.61;
      strike.forEach((v, j) => {
        const id = i * 4 + j;
        if (paws[id] > 0.049 && v <= 0.049 && gain > 0.001) {
          const h = i ? 1.314 : 1;
          tone(0, (timber ? 207 : 122) * h, 0.036 * gain, 0.079, pan, 0.005, 0.68);
          gust(0, (timber ? 841 : 419) * h, 253, 1.7, 0.161 * gain, 0.071, pan, 0.004);
          gust(
            0.009,
            2462,
            1374,
            0.783,
            gain * (timber ? 0.027 : 0.058),
            timber ? 0.063 : 0.157,
            pan,
            0.009,
          );
          if (j === 0 || j === 3)
            tone(0.017, (i ? 2911 : 2143) * (1 + random() * 0.006), 0.008 * gain, 0.263, pan, 0.006);
        }
        paws[id] = v;
      });
    }
  }
  function birdsong(start, pan) {
    // Breathy two-note whistle. Each response has its own pitch contour and decay.
    const note = (delay, length, contour, level, side, soft = 0.19) => {
      const at = ctx.currentTime + start + delay;
      const osc = ctx.createOscillator(),
        amp = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(contour[0], at);
      for (let i = 1; i < contour.length; i++)
        osc.frequency.exponentialRampToValueAtTime(contour[i], at + (length * i) / (contour.length - 1));
      osc.connect(amp);
      output(amp, side);
      amp.gain.setValueAtTime(0.00001, at);
      amp.gain.linearRampToValueAtTime(level, at + length * soft);
      amp.gain.linearRampToValueAtTime(level * 0.68, at + length * 0.73);
      amp.gain.exponentialRampToValueAtTime(0.00001, at + length);
      osc.start(at);
      osc.stop(at + length + 0.016);
    };
    note(0.017, 0.218, [741, 1132, 1396, 1474, 1458, 1473], 0.038, -0.014, 0.29);
    note(0.28, 0.224, [1712, 1698, 1371, 1118, 968], 0.037, 0.018);
    gust(0.0, 1383, 1118, 1.51, 0.037, 0.532, 0.05, 0.083);
    for (const [at, len, a, b, c] of [
      [0.478, 0.127, 2868, 3343, 2589],
      [0.629, 0.061, 2383, 2532, 2172],
      [0.708, 0.053, 2433, 3114, 2338],
      [3.116, 0.189, 2569, 3104, 2833],
      [3.331, 0.122, 2974, 2779, 1806],
      [3.515, 0.056, 2466, 2611, 2118],
      [3.581, 0.059, 2704, 2209, 1973],
      [3.657, 0.138, 2860, 2011, 1768],
      [6.231, 0.131, 2413, 2674, 2334],
      [6.399, 0.104, 2232, 2311, 1837],
    ]) {
      note(at, len, [a, a * 0.982, b, b * 1.024, c], 0.0151, at < 1 ? pan : at < 4 ? -0.036 : -pan);
      note(at + 0.003, len * 0.947, [a * 1.99, b * 2.013, c * 2], 0.0022, pan);
    }
    for (const base of [0.638, 5.017])
      for (let i = 0; i < 7; i++) {
        const p = sin((i + 0.31) * 0.448);
        gust(base + i * 0.112, 517, 1294, 0.628, 0.034 * p, 0.097, pan * (1 - 0.33 * i), 0.027);
        gust(base + i * 0.112 + 0.041, 2137, 459, 0.825, 0.021 * p, 0.079, 0.17, 0.011);
      }
    for (const at of [2.26, 2.707, 4.24]) {
      tone(at, 1744, 0.016, 0.026, -0.036, 0.003, 0.71);
      gust(at + 0.027, 2676, 956, 1.138, 0.02, 0.073, 0.02, 0.006);
    }
  }
  let kitten = null,
    purring = null;
  function cease() {
    if (!purring) return;
    const at = ctx.currentTime;
    purring.gain.gain.setTargetAtTime(0, at, 0.052);
    purring.sound.stop(at + 0.239);
    purring = null;
  }
  function cue(key) {
    if (!ctx || quiet) return;
    if (key === 'crayon') {
      gust(0, 1647 + 643 * random(), 3691, 1.31, 0.203, 0.119, -0.086, 0.034);
      gust(0.031, 2872, 1319, 0.82, 0.133, 0.09, -0.097, 0.03);
      return;
    }
    if (key === 'sticker') {
      gust(0, 2721, 536, 1.371, 0.343, 0.142, 0.118, 0.007);
      tone(0.006, 293, 0.094, 0.114, 0.163, 0.003, 0.441);
      return;
    }
    if (key === 'fold' || key === 'paper') {
      for (const t of key === 'paper' ? [0] : [0, 0.356]) {
        gust(t, 4177, 1667, 1.389, 0.287, 0.391, -0.151, 0.115);
        gust(t + 0.114, 883, 2214, 0.814, 0.308, 0.187, 0.219, 0.069);
        gust(t + 0.221, 4067, 1267, 0.378, 0.186, 0.216, 0.373, 0.024);
      }
      if (key === 'fold') {
        tone(0.973, 193, 0.339, 0.241, 0.163, 0.003, 0.264);
        gust(0.976, 1643, 241, 1.073, 0.711, 0.157, 0.038, 0.007);
        chime(1.014, 81, 0.064, 1.841, 0.038);
      }
      return;
    }
    if (key === 'star') {
      [74, 81, 86, 90, 93].forEach((n, j) => chime(0.061 + 0.191 * j, n, 0.036, 2.788, -0.447 + 0.203 * j));
      return;
    }
    if (key === 'lantern' || key === 'lower') {
      const up = key === 'lantern',
        delay = up ? 0.223 : 0.263;
      const weight = up ? 1 : 0.71;
      gust(0, up ? 326 : 1654, up ? 1443 : 467, 0.748, 0.148, 0.456, 0.354, 0.17);
      gust(delay, 4161, 1405, 1.56, 0.124 * weight, 0.099, 0.439, 0.003);
      for (const [f, v, d] of [
        [618, 0.038, 0.127],
        [1296, 0.024, 0.219],
        [2173, 0.016, 0.468],
        [3528, 0.009, 0.606],
        [4932, 0.005, 0.285],
      ]) {
        tone(delay, f, v * weight, d, 0.397, 0.002, 0.9993);
        tone(delay + 0.077, f * 0.987, v * 0.296 * weight, d * 0.74, 0.413, 0.003, 1.002);
      }
      if (up) gust(0.249, 877, 133, 0.714, 0.166, 0.781, 0.321, 0.104);
      return;
    }
    if (key === 'ginger') {
      cease();
      if (!kitten) {
        const sample = rumble(ctx.sampleRate);
        kitten = ctx.createBuffer(1, sample.length, ctx.sampleRate);
        kitten.copyToChannel(sample, 0);
      }
      const sound = ctx.createBufferSource();
      sound.buffer = kitten;
      const voice = gain(master, 0.938);
      sound.connect(voice);
      sound.start();
      purring = { sound, gain: voice };
      return;
    }
    if (key === 'platform') {
      chime(0.03, 88, 0.021, 1.3, -0.24);
      chime(0.273, 85, 0.016, 1.4, -0.23);
      gust(0.044, 550, 216, 0.63, 0.079, 0.416, 0.13, 0.024);
      duck = 2.31;
    }
    if (key === 'planetarium') {
      for (let j = 0; j < 20; j++) {
        const note = [62, 69, 76, 78, 81, 85, 86, 81, 78, 74][j % 10] + (j > 9 ? 2 : 0);
        const t = 0.156 + 0.237 * j + (j > 9 ? 1.12 : 0);
        chime(t, note, 0.016 + 0.004 * (j % 3), 2.94, 0.691 * sin(j * 0.89));
      }
      for (const hz of [146.83, 220, 329.63]) {
        tone(0.233, hz, 0.019, 7.36, 0.063, 0.982);
        tone(0.241, hz + 0.279, 0.013, 8.472, -0.281, 0.931);
      }
      gust(0.051, 584, 1637, 0.763, 0.102, 2.983, -0.23, 1.37);
    }
    if (key === 'weave') {
      for (let j = 0; j < 14; j++) {
        const s = 0.539 + j * 0.386,
          p = j % 2 ? 0.43 : -0.43;
        gust(s, 733, 531, 0.79, 0.087, 0.174, p, 0.019);
        gust(s + 0.163, 1244, 217, 1.87, 0.098, 0.094, -p, 0.003);
        tone(s + 0.142, j % 2 ? 277 : 256, 0.042, 0.062, -p, 0.002, 0.81);
        tone(s + 0.177, j % 2 ? 393 : 413, 0.023, 0.051, -p, 0.003, 0.91);
      }
    }
    if (key === 'glazePot') {
      gust(0, 431, 596, 0.74, 0.071, 4.631, 0.058, 0.69);
      for (let k = 0; k < 6; k++) {
        tone(0.461 + 0.513 * k, 383 + 19 * k, 0.013, 0.209, sin(k), 0.042, 1.31);
        gust(0.369 + 0.58 * k, 1857, 1147, 0.782, 0.054, 0.37, -0.24, 0.146);
      }
      for (const f of [987, 1318, 1567, 2348]) tone(4.128, f, 0.028, 1.36, -0.093, 0.007);
    }
    if (key === 'seeds') birdsong(0, 0.239);
    if (key === 'carrot') {
      gust(0, 1255, 1744, 0.81, 0.085, 0.561, 0.107, 0.173);
      gust(0.335, 472, 794, 0.742, 0.194, 0.739, 0.04, 0.258);
      for (const at of [0.973, 1.42, 1.918]) {
        gust(at, 3931, 1232, 0.618, 0.068, 0.084, 0.013, 0.004);
        gust(at + 0.019, 817, 312, 0.972, 0.142, 0.131, 0.014, 0.017);
        gust(at + 0.062, 4378, 1116, 1.51, 0.062, 0.192, 0.032, 0.006);
      }
      chime(2.51, 86, 0.024, 1.079, -0.027);
      chime(2.733, 93, 0.017, 0.918, 0.074);
    }
    if (key === 'stoke') {
      gust(0, 387, 118, 0.709, 0.273, 0.7, -0.14, 0.055);
      gust(0.108, 279, 95, 0.571, 0.367, 2.89, 0.084, 0.257);
      gust(0.263, 3717, 1884, 1.122, 0.094, 1.38, 0.021, 0.154);
      tone(0.02, 133, 0.046, 0.314, 0.03, 0.005, 0.77);
      for (const [j, at] of downbeats.entries()) {
        const strength = j === 2 ? 1.091 : 0.989;
        // Leather stretches first, then the short exhale crosses the coals.
        gust(at - 0.196, 1139, 561, 1.73, 0.049, 0.289, 0.368, 0.017);
        gust(at - 0.073, 618, 342, 0.81, 0.291 * strength, 0.519, 0.24, 0.082);
        gust(at - 0.012, 1341, 812, 0.96, 0.127 * strength, 0.512, 0.15, 0.058);
        tone(at + 0.159, 218, 0.019, 0.139, 0.312, 0.0035, 0.747);
        for (let k = 0; k < 11; k++) {
          const start = at + 0.035 + random() ** 2 * 0.736;
          gust(
            start,
            1631 + random() * 3921,
            519 + random() * 421,
            0.84,
            0.034 + random() * 0.115,
            0.058 + 0.155 * random(),
            random() * 0.746 - 0.373,
            0.002,
          );
        }
      }
    }
    if (key === 'delivered') {
      for (let [j, n] of [74, 78, 81, 76, 86].entries()) chime(0.258 * j, n, 0.036, 2.14, -0.38 + 0.17 * j);
      duck = 2.2;
    }
    if (key === 'shop') {
      gust(0, 231, 639, 1.22, 0.119, 0.162, 0.13, 0.017);
      gust(0.051, 873, 341, 0.54, 0.097, 0.482, 0.191, 0.117);
      chime(0.162, 83, 0.021, 1.193, 0.197);
      chime(0.326, 90, 0.018, 1.491, 0.252);
      chime(0.578, 83, 0.012, 1.31, 0.172);
    }
    if (key === 'cloth') {
      gust(0, 4370, 971, 0.843, 0.089, 0.389, -0.129, 0.105);
      gust(0.158, 1721, 5468, 0.762, 0.043, 0.249, 0.144, 0.076);
    }
    if (key === 'deskBell') {
      gust(0, 760, 1730, 0.93, 0.12, 0.08, 0.19, 0.008);
      for (const f of [1427, 1431, 2284, 3215, 4106])
        tone(0.021, f, (0.039 * 1427) / f, 1.196, 0.13, 0.005);
    }
    if (key === 'hello') {
      chime(0.045, 78, 0.021, 1.73, 0.11);
      chime(0.301, 81, 0.019, 1.42, -0.124);
    }
    if (key === 'enter') chime(0, 81, 0.021, 2.7, 0.28);
    if (key === 'bell') {
      for (let i = 0; i < 3; i++) {
        let t = i * 0.486 + 0.06;
        chime(t, 62, 0.091 / (1 + i * 0.7), 4.77, -0.227 + i * 0.18);
        tone(t + 0.009, 147, 0.082 / (1 + i * 0.6), 2.88, 0.18, 0.012);
        gust(t, 2080, 717, 1.6, 0.098, 0.179, 0.01, 0.004);
      }
      for (let j = 0; j < 5; j++)
        chime(1.46 + j * 0.14, [74, 78, 81, 86, 90][j], 0.037 - j * 0.004, 2.4, -0.54 + j * 0.213);
      duck = 3.84;
    }
    if (key === 'deer') {
      for (const at of [0.094, 0.442]) {
        gust(at, 766, 1690, 0.96, 0.234, 0.372, -0.023, 0.08);
        tone(at, 174, 0.019, 0.194, 0.04, 0.063, 1.45);
      }
      gust(0.94, 740, 367, 0.88, 0.262, 1.01, 0, 0.127);
      for (let i = 0; i < 3; i++) tone(0.93, 145 * (i + 1), 0.027 / (i + 0.83), 0.739, 0, 0.087, 0.58);
      chime(1.322, 90, 0.017, 0.93, 0.32);
      duck = 1.97;
    }
    if (key === 'bakery') {
      for (let [i, j] of [74, 78, 81, 86, 81, 78, 76, 73, 69, 71, 73, 74].entries()) {
        chime(i * 0.238, j, 0.045, 2.15, ((i % 3) - 1) * 0.224);
        tone(i * 0.238, 970, 0.01, 0.047, 0.03);
        if (!(i % 3)) chime(i * 0.238, [50, 54, 57, 55][i / 3], 0.056, 1.48, -0.129);
      }
      duck = 4.63;
    }
    if (key === 'mail') {
      gust(0.021, 4500, 840, 0.74, 0.12, 0.357, 0.24, 0.064);
      gust(0.25, 720, 2440, 0.74, 0.24, 0.914, -0.12, 0.249);
      for (let j = 0; j < 6; j++)
        chime(0.39 + j * 0.187, [69, 74, 78, 81, 85, 86][j], 0.032, 2.42, 0.51 - j * 0.161);
      duck = 2.22;
    }
    if (key === 'sleigh') {
      for (let i = 0; i < 6; i++)
        chime(i * 0.126, [81, 90, 93][i % 3], 0.026 - i * 0.002, 0.87, -0.42 + 0.163 * i);
      gust(0.06, 120, 680, 0.44, 0.173, 2.61, 0, 0.64);
    }
  }
  const rail = assets.world?.rail ? railLine(assets.world.rail) : null;
  let beat = -1;
  function wheels(s) {
    if (!rail || quiet || overlay || document.hidden || film) return;
    const t = s.t + (s.offsets?.train || 0);
    const pulse = Math.floor(t * 5.07);
    if (pulse === beat) return;
    beat = pulse;
    const engine = rail(t);
    const dx = engine.x - s.x,
      dy = engine.y - s.y;
    const d = Math.hypot(dx, dy, s.z - engine.z - 0.43);
    if (d > 7.5) return;
    const side = clamp((dx * Math.cos(s.yaw) - dy * sin(s.yaw)) / Math.max(0.69, d), -0.91, 0.91);
    const volume = (1 - d / 7.5) ** 2 * (s.conversation ? 0.263 : 1);
    const ratio = 0.987 + 0.026 * random();
    gust(0, 1255 * ratio, 287, 0.72, volume * (pulse % 2 ? 0.089 : 0.122), 0.226, side, 0.011);
    tone(0.004, 173 * ratio, volume * 0.013, 0.137, side, 0.006, 0.617);
    if (pulse % 2 === 0) {
      tone(0.079, 906 * ratio, volume * 0.009, 0.091, side, 0.003, 0.994);
      gust(0.072, 2030, 983, 1.3, volume * 0.032, 0.083, side, 0.004);
    }
    if ((pulse % 101 === 14 || pulse % 101 === 16) && !s.conversation) {
      chime(0, 86, 0.019 * volume, 0.916, side);
    }
  }
  function whistle(delay, level, side, length) {
    // A three-chime steam whistle. The columns settle at different rates.
    const time = ctx.currentTime + delay;
    gust(delay, 2296, 965, 0.59, 0.092 * level, length + 0.117, side, 0.076);
    for (const [pitch, k, factor] of [
      [349.1, 1, 0.944],
      [439.7, 0.74, 0.907],
      [524.1, 0.38, 0.96],
      [1048.1, 0.142, 0.972],
      [699.67, 0.086, 0.937],
    ]) {
      const osc = ctx.createOscillator(),
        amp = ctx.createGain();
      const f = osc.frequency;
      f.setValueAtTime(pitch * factor, time);
      f.exponentialRampToValueAtTime(pitch, time + 0.112);
      f.linearRampToValueAtTime(pitch * 1.004, time + length * 0.71);
      f.exponentialRampToValueAtTime(pitch * 0.961, time + length);
      const strength = level * k * 0.037;
      const g = amp.gain;
      g.setValueAtTime(0, time);
      g.linearRampToValueAtTime(strength, time + 0.137);
      g.linearRampToValueAtTime(strength * 0.829, time + length * 0.71);
      g.exponentialRampToValueAtTime(0.00001, time + length + 0.052);
      osc.connect(amp);
      output(amp, side);
      osc.start(time);
      osc.stop(time + length + 0.087);
    }
  }
  let piston = -1,
    railJoint = -1,
    lineTime = -12;
  function locomotive(s) {
    const engine = s.express;
    if (!engine || quiet || overlay || document.hidden || film) return;
    const dx = engine.x - s.x,
      dy = engine.y - s.y;
    const d = Math.hypot(dx, dy, engine.z + 0.936 - s.z);
    const onBoard = !!s.ride?.line;
    const level = (onBoard ? 0.628 : Math.max(0, 1 - d / 26) ** 2) * (s.conversation ? 0.14 : 1);
    const side = clamp((dx * Math.cos(s.yaw) - dy * sin(s.yaw)) / Math.max(0.69, d), -0.875, 0.875);
    const old = lineTime;
    lineTime = engine.phase;
    if (level < 0.0004) return;
    const start = engine.phase - old;
    for (const [t, length] of [
      [4.39, 0.86],
      [5.379, 0.411],
      [34.06, 1.1],
      [54.49, 0.815],
    ]) {
      if (start > 0 && start < 0.19 && old < t && lineTime >= t) {
        whistle(0, level, side, length);
        whistle(0.247, 0.187 * level, -0.61 * side, length + 0.143);
      }
    }
    const beat = Math.floor((202 * engine.d) / assets.world.line.length);
    if (piston !== beat && engine.speed > 0.1) {
      const scale = level * (0.513 + 0.107 * engine.speed) * (beat % 2 ? 0.791 : 1);
      const ratio = 0.969 + 0.062 * random();
      gust(0, 635 * ratio, 174, 0.91, 0.217 * scale, 0.351, side, 0.027);
      gust(0.009, 2051 * ratio, 857, 0.512, 0.073 * scale, 0.282, side, 0.01);
      tone(0.009, 102 * ratio, 0.023 * scale, 0.271, side, 0.019, 0.54);
    }
    piston = beat;
    const joint = Math.floor(engine.d / 4.411);
    if (joint !== railJoint && engine.speed > 0.38) {
      const m = onBoard ? 0.857 : level;
      const pan = onBoard ? -0.11 : side;
      for (const gap of [0, 0.683 / engine.speed]) {
        const scale = (gap ? 0.703 : 1) * m;
        gust(gap, 571, 197, 0.68, 0.193 * scale, 0.117, pan, 0.004);
        tone(gap + 0.002, 140, 0.029 * scale, 0.169, pan, 0.003, 0.67);
        tone(gap + 0.007, 1078 + random() * 54, 0.012 * scale, 0.162, pan, 0.003, 0.941);
      }
    }
    railJoint = joint;
  }
  let pass = null,
    cadence = -10;
  function highBells(s) {
    if (!s.midnight || s.room || s.hall || s.ride) return;
    const t = s.t - s.midnight.at;
    if (pass !== s.midnight) {
      pass = s.midnight;
      cadence = -1;
    }
    if (t < 2.71 || t > 13.117) return;
    const j = Math.floor((t - 2.71) * 4.91);
    if (j === cadence) return;
    cadence = j;
    const u = (t - 2.71) / 10.407;
    const alpha = sin(u * Math.PI) ** 1.624;
    const pan = 0.772 * Math.tanh((u - 0.424) * 4.681);
    // Opposite rows answer on alternating hoof beats.
    const f = (j % 2 ? 1241 : 1539) * (1.032 - 0.066 * u + 0.0051 * sin(6.323 * j));
    const level = 0.021 * alpha * (j % 3 === 0 ? 1 : 0.644);
    for (const [a, b] of [
      [1, 0.93],
      [1.417, 0.63],
      [2.116, 0.47],
      [3.1, 0.19],
    ]) {
      tone(0, f * a, level * b, 0.694, pan, 0.0035, 0.994);
      tone(0.063, f * a * 0.813, level * b * 0.678, 0.477, pan + 0.091, 0.004, 0.992);
    }
    gust(0.018, 2717, 5846, 2.4, 0.061 * alpha, 0.154, pan, 0.004);
    if (j % 8 === 0) chime(0.16, [78, 81, 86, 90, 93, 86, 81][j / 8], 0.026 * alpha, 2.58, pan);
  }
  let coda = null;
  function endCoda() {
    if (!coda) return;
    const { source, gain } = coda;
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.043);
    source.stop(ctx.currentTime + 0.233);
    coda = null;
  }
  function reprise(buffer, elapsed) {
    if (!ctx || ctx.state !== 'running' || !buffer || document.hidden || overlay || quiet) return;
    endCoda();
    const start = 38.968 + elapsed;
    if (start > buffer.duration - 0.32) return;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(master);
    gain.gain.setTargetAtTime(0.841, ctx.currentTime, 0.057);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (coda?.source === source) coda = null;
    };
    source.buffer = buffer;
    source.start(0, start);
    coda = { source, gain };
  }
  function leaveHearth() {
    if (!ctx || !air) return;
    for (const g of [air, water, fire, music]) g.gain.setTargetAtTime(0, ctx.currentTime, 0.088);
  }
  function update(s, dt, weather) {
    if (!s.petting && purring) cease();
    if (!ctx || !air) return;
    const t = ctx.currentTime;
    if (coda && (s.hall || s.room || s.ride || s.conversation)) endCoda();
    if (coda || s.liveScore || (s.room && s.audition && s.clean)) {
      for (const node of [air, water, fire, music]) node.gain.setTargetAtTime(0, t, 0.038);
      return;
    }
    if (s.room || s.hall) {
      const hall = assets.world.rooms?.[s.hall];
      let dx = -2.56 - s.x,
        dy = 1.42 - s.y;
      if (hall?.fire) {
        const [u, v] = hall.fire;
        const c = Math.cos(hall.theta),
          p = Math.sin(hall.theta);
        dx = hall.center[0] + u * c - v * p - s.x;
        dy = hall.center[1] + u * p + v * c - s.y;
      }
      const pan = clamp(
        (dx * Math.cos(s.yaw) - dy * Math.sin(s.yaw)) / Math.max(0.5, Math.hypot(dx, dy)),
        -0.84,
        0.84,
      );
      const f = hall && !hall.fire ? 0 : 1 / (0.4 + 0.22 * (dx ** 2 + dy ** 2));
      const listening = !!s.audition;
      air.gain.setTargetAtTime(0.006 + (listening ? 0 : 0.006 * weather.gust), t, 0.236);
      water.gain.setTargetAtTime(0, t, 0.216);
      const close = !!s.relax;
      const distance = Math.hypot(dx, dy);
      const power = s.tending === (s.room ? 'Atelier' : s.hall) ? s.stoke || 0 : 0;
      if (f > 0 && !quiet) hearth(pan, distance, power, close);
      const warm = close
        ? 0.91 - 0.078 * Math.min(3.14, distance)
        : Math.min(0.526, f * (listening ? 0.087 : 0.31));
      fire.gain.setTargetAtTime(f > 0 ? warm : 0, t, 0.174);
      if (close) {
        music.gain.setTargetAtTime(s.lullaby ? 0.327 : 0, t, 0.247);
        return;
      }
      music.gain.setTargetAtTime(
        s.piano ? 0 : s.petting ? 0.089 : listening ? 0.074 : 0.263,
        t,
        listening || s.piano ? 0.077 : 0.417,
      );
      return;
    }
    highBells(s);
    locomotive(s);
    wheels(s);
    hooves(s);
    fire.gain.setTargetAtTime(0, t, 0.4);
    const river = clamp(1 - abs(s.y + 9.2) * 0.098, 0, 1);
    air.gain.setTargetAtTime(
      0.046 + 0.013 * sin(s.t * 0.527) + 0.062 * weather.gust + clamp((s.z - 2) * 0.01, 0, 0.11),
      t,
      0.56,
    );
    water.gain.setTargetAtTime(river * 0.047, t, 0.31);
    duck = Math.max(0, duck - dt);
    music.gain.setTargetAtTime(
      s.midnight ? 0.211 : s.conversation ? 0.098 : duck > 0 ? 0.127 : 0.493,
      t,
      s.conversation ? 0.052 : duck > 0 ? 0.12 : 0.49,
    );
  }
  document.addEventListener('visibilitychange', () => {
    hush();
    if (document.hidden) endCoda();
  });
  return {
    start,
    reprise,
    endCoda,
    leaveHearth,
    step,
    cue,
    update,
    bind,
    mute(v) {
      quiet = v;
      hush();
    },
    pause(v, isFilm) {
      if (v || isFilm) endCoda();
      overlay = v;
      film = isFilm;
      hush();
    },
    get context() {
      return ctx;
    },
    get piano() {
      if (ctx && master) return (upright ??= pianoBus(ctx, master));
    },
    get speech() {
      return speech;
    },
  };
}
