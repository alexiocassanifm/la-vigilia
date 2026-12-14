// Time is measured on the village clock, including the entrance and sleigh flight.
// Wind is integrated analytically so pauses and picture samples preserve phase.
const { min, max, sin, cos, sqrt, floor } = Math;
const sat = (x) => min(1, max(0, x));
const cubic = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
const mix = (a, b, u) => a + (b - a) * u;
const noise = (i) => {
  const h = sin(i * 74.687 + 49.146) * 12345.678;
  return h - floor(h);
};
export const skies = ['auto', 'snow', 'clear', 'dawn'];
export function shower(t) {
  const period = 30.7;
  const index = floor((t + 4.65) / period);
  const z = t + 4.65 - period * index;
  const j = index * 6;
  const start = index === 0 ? 0 : noise(j) * 3.76;
  const end = period - (index === 0 ? 6.18 : 3.72 + noise(j + 1) * 4.41);
  const rise = index === 0 ? 12.34 : 5.76 + noise(j + 2) * 5.404;
  const tail = index === 0 ? 8.45 : 5.17 + noise(j + 3) * 4.411;
  const crest =
    index === 0 ? 1 : index % 3 === 1 ? 0.49 + 0.247 * noise(j + 4) : 0.783 + 0.217 * noise(j + 4);
  const body = cubic((z - start) / rise) * cubic((end - z) / tail);
  const ripple =
    0.903 + 0.069 * cos(0.997 * t - 1.42) + 0.074 * sin(0.427 * t + 2.464) + 0.038 * sin(1.412 * t);
  return sat(body * crest * ripple);
}
export function conditions(t, control) {
  let snow, cloud;
  switch (control?.mode) {
    case 'dawn':
    case 'clear':
      snow = 0;
      cloud = 0;
      break;
    case 'snow':
      snow = 0.979 + 0.021 * sin(t * 0.812);
      cloud = 0.953;
      break;
    default:
      snow = shower(t);
      cloud = 0.257 * shower(t + 3.841) + 0.447 * shower(t + 1.516) + 0.296 * shower(t - 0.652);
  }
  if (control?.from && t < control.at + 2.43) {
    const u = cubic((t - control.at) / 2.43);
    snow = mix(control.from.snow, snow, u);
    cloud = mix(control.from.cloud, cloud, u);
  }
  const x =
    0.164 * t - 1.23 * cos(0.263 * t) + 0.243 * sin(0.719 * t - 0.37) + 0.112 * sin(1.389 * t + 0.376);
  const y = 0.049 * t + 0.74 * sin(0.311 * t) + 0.208 * cos(0.921 * t - 0.281);
  const vx =
    0.164 + 0.32349 * sin(0.263 * t) + 0.174717 * cos(0.719 * t - 0.37) + 0.155568 * cos(1.389 * t + 0.376);
  const vy = 0.049 + 0.23014 * cos(0.311 * t) - 0.191568 * sin(0.921 * t - 0.281);
  let dawn = control?.mode === 'dawn' ? 1 : 0;
  if (control?.from && t < control.at + 4.372) {
    dawn = mix(control.from.dawn || 0, dawn, cubic((t - control.at) / 4.372));
  }
  return {
    snow,
    cloud,
    dawn,
    x,
    y,
    vx,
    vy,
    gust: snow * (0.361 + 0.745 * min(1, sqrt(vx * vx + vy * vy))),
  };
}
export function chooseSky(state, mode) {
  if (!skies.includes(mode) || mode === (state.forecast?.mode || 'auto')) return;
  const { snow, cloud, dawn } = conditions(state.t, state.forecast);
  const glow = polarPreference(state.t, state.forecast);
  state.forecast = { mode, at: state.t, from: { snow, cloud, glow, dawn } };
}

function polarPreference(t, control) {
  const value = (control?.mode || control) === 'clear' ? 1 : 0;
  if (control?.from && t < control.at + 2.43) {
    return mix(control.from.glow || 0, value, cubic((t - control.at) / 2.43));
  }
  return value;
}

// Phase is continuous across the wrap of the drifting cloud bank.
export function polarSky(t, weather, sky, celebration = 0) {
  const turn = t * 0.0368 + 0.541;
  const phase = turn - Math.floor(turn + 0.5);
  const offset = phase * 1.534;
  const bank = Math.exp(-((offset / 0.112) ** 2));
  const thin = 0.24 + 0.76 * cubic((0.63 + 0.41 * cos(0.071 * t - 1.618) + 0.19 * sin(t * 0.211)) / 0.81);
  const eclipse = bank * thin;
  const moon = (1 - 0.581 * eclipse) * (1 - 0.43 * weather.cloud);
  const quiet = (1 - cubic(weather.snow / 0.214)) * (1 - cubic(weather.cloud / 0.378));
  const pulse = 0.5 + 0.5 * cos(((t - 23.9) * Math.PI) / 30.7);
  const wave = 0.5 + 0.5 * cos(0.281 * t - 0.72);
  let arc = cubic((pulse - 0.04) * 1.57) * (0.77 + 0.23 * wave);
  arc = mix(arc, 0.887 + 0.113 * wave, polarPreference(t, sky));
  arc = quiet * arc * (1 + celebration * 0.43);
  const dawn = weather.dawn || 0;
  return { arc: arc * (1 - dawn), moon: mix(moon, 1, dawn), offset, thin: thin * (1 - dawn) };
}
