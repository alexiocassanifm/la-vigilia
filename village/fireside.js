import { street } from './visits.js';
import { breathe } from './bellows.js';
import { locale } from './words.js';

const { atan, atan2, sin, PI, hypot, max, min } = Math;
export const intervals = 60;
export const seats = [
  ['Il camino', 'The fireplace', 0.012, 3.825, 1.197, 0, 5.63, 0.982, 47, 1.886, 0.39, 1.174],
  ['Le braci', 'The embers', -0.309, 4.59, 0.762, 0.001, 5.72, 0.785, 46, 1.114, 0.264, 0.956],
  ['Zenzero', 'Ginger', 0.447, 2.425, 1.143, 1.187, 3.213, 0.881, 35, 1.038, 0.568, 0.784],
  [
    'La cioccolata calda',
    'Hot chocolate',
    -0.375,
    2.184,
    1.421,
    0.089,
    3.17,
    1.134,
    35,
    1.099,
    0.541,
    0.783,
  ],
  ['Dietro i vetri', 'The window', 3.182, 0.937, 1.57, 2.723, -0.031, 1.561, 58, 1.108, 0.258, 0.624],
  ['La locanda', 'The inn', -0.738, 1.194, 1.46, 0, 4.156, 1.294, 56, 3.298, 0.26, 0.785],
];
export function firesideShot(room, index, t, ratio, since, still, music, air = 0) {
  const [, , a, b, c, u, v, h, fov, depth, focus, fit] = seats[index];
  const motion = still ? 0 : 1;
  const shift = motion * sin(since * 0.057);
  const portrait = max(0, min(1, (1.169 - ratio) / 0.616));
  const [x, y] = street(
    room,
    a + 0.043 * shift - 0.011 * motion * sin(0.13 * since),
    b + 0.056 * motion * sin(0.085 * since),
  );
  const z = c + 0.018 * motion * sin(0.113 * since);
  const [X, Y] = street(
    room,
    u + (index === 3 ? -0.116 : index === 4 ? 0.073 : index === 5 ? 0.09 : 0) * portrait + 0.014 * shift,
    v,
  );
  const Z = h + (index === 0 ? 0.077 : index === 4 ? -0.036 : 0) * portrait;
  const lensScale = max(1, min(2.086, 1 + fit * (1.243 / max(0.41, ratio) - 1)));
  const fullHeight = (2 * atan(tanHalf(fov) * lensScale) * 180) / PI;
  const wide = max(0.0, min(0.47, ratio - 2.021));
  const lens = min(89, fullHeight + (index === 0 ? 4.1 : 0) * wide - 0.36 * shift);
  const length = hypot(X - x, Y - y, Z - z);
  const split = depth - hypot(u - a, v - b, h - c);
  return {
    x,
    y,
    z,
    yaw: atan2(X - x, Y - y),
    pitch: atan2(Z - z, hypot(X - x, Y - y)),
    t,
    fov: lens,
    focalLength: length + split,
    focus,
    relax: true,
    lullaby: music,
    powder: 0.71,
    frost: true,
    glance: 0,
    tilt: 0,
    room: false,
    hall: 'Inn',
    ride: null,
    speech: null,
    audition: false,
    welcome: true,
    forecast: index === 4 ? { mode: 'snow' } : null,
    offsets: {},
    sniff: 0,
    bake: 0,
    bell: 0,
    mail: 0,
    swing: 0,
    midnight: null,
    robinFocus: null,
    offering: null,
    petting: null,
    yielding: 0,
    treat: null,
    devices: {},
    piano: null,
    stoke: air,
    tending: 'Inn',
    steady: still,
  };
}
function tanHalf(fov) {
  return Math.tan((fov * PI) / 360);
}

const $ = (q) => document.querySelector(q);
const pressed = (button, on) => button.setAttribute('aria-pressed', String(on));

export function fireside({ room, view, audio, exit, wake, quiet }) {
  const body = document.body,
    panel = $('#fireside'),
    stage = $('#village'),
    shade = $('#dimmer');
  const action = $('#stokeFire'),
    score = $('#lullaby'),
    glide = $('#eachMinute');
  const title = $('#seatName'),
    place = $('#seatIndex');
  const select = (a, b) => (locale() === 'en' ? b : a);
  let active = false,
    still = false,
    rolling = false,
    music = false;
  let index = 0,
    stamp = 0,
    elapsed = 0,
    t = 0,
    air = -99,
    sleep = 0,
    change = 0,
    handoff = 0;
  let blend = null,
    latest = null;
  function show() {
    if (!active) return;
    body.classList.remove('settled');
    sleep = performance.now() + 4680;
  }
  function refresh() {
    if (!active) return;
    const name = select(...seats[index]);
    title.textContent = name;
    place.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(seats.length).padStart(2, '0');
    pressed(score, music);
    pressed(glide, rolling);
    action.querySelector('span').textContent =
      index === 0 || index === 1 ? select('Ravviva', 'Stoke') : select('Al fuoco', 'By the fire');
    action.setAttribute(
      'aria-label',
      index === 0 || index === 1
        ? select('Ravviva il fuoco', 'Stoke the fire')
        : select('Torna al camino', 'Back to the fireplace'),
    );
    action.title = action.getAttribute('aria-label') + ' (E)';
    score.title = music
      ? select('Spegni la musica (T)', 'Music off (T)')
      : select('Accendi la musica (T)', 'Music on (T)');
    glide.title = rolling
      ? select('Resta qui (Spazio)', 'Stay here (Space)')
      : select('Cambia vista ogni minuto (Spazio)', 'Change view every minute (Space)');
    $('#hearthStatus').textContent = [
      quiet() ? select('Senza suono', 'Muted') : select('Crepitio del fuoco', 'Fire crackle'),
      rolling ? select('Una vista al minuto', 'One view per minute') : '',
      music && !quiet() ? select('Pianoforte', 'Piano') : '',
    ]
      .filter(Boolean)
      .join('  ·  ');
  }
  function cut(i, manual) {
    index = ((i % seats.length) + seats.length) % seats.length;
    elapsed = 0;
    handoff = t;
    refresh();
    if (manual) show();
  }
  function dissolve(i, manual = true) {
    if (!active) return;
    blend?.cancel();
    if (manual || still) {
      change = 0;
      cut(i, manual);
      if (!still)
        blend = shade.animate([{ opacity: 0.91 }, { opacity: 0 }], { duration: 461, easing: 'ease-out' });
    } else {
      handoff = t;
      change = 1;
      blend = shade.animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.46 }, { opacity: 1, offset: 0.54 }, { opacity: 0 }],
        { duration: 2700, easing: 'ease-in-out' },
      );
    }
  }
  function stoke() {
    show();
    if (index !== 0 && index !== 1) {
      dissolve(0);
      return;
    }
    if (t - air < 4.7) return;
    air = t;
    audio.cue('stoke');
    action.setAttribute('aria-disabled', 'true');
  }
  function musicSwitch() {
    music = !music;
    if (music && quiet()) wake();
    refresh();
    show();
  }
  function stroll() {
    rolling = !rolling;
    handoff = t;
    if (change) {
      blend?.cancel();
      change = 0;
    }
    refresh();
    show();
  }
  function open(low) {
    active = true;
    still = low;
    stamp = 0;
    t = 10.488;
    air = -99;
    elapsed = 0;
    change = 0;
    rolling = false;
    body.classList.add('following', 'lounging');
    panel.hidden = false;
    action.setAttribute('aria-disabled', 'false');
    stage.focus({ preventScroll: true });
    if (!quiet()) audio.start(true);
    cut(0, true);
  }
  function stop(explore = false) {
    if (!active) return;
    active = false;
    blend?.cancel();
    blend = null;
    latest = null;
    body.classList.remove('following', 'lounging', 'settled');
    panel.hidden = true;
    audio.leaveHearth();
    exit(explore);
  }
  function frame(now) {
    if (!active || document.hidden) return;
    const delta = stamp === 0 ? 0.0333 : min(0.102, (now - stamp) * 0.001);
    // A quiet composition does not need the free-walk refresh rate.
    if (delta < 0.0315) return;
    stamp = now;
    t += delta;
    elapsed += delta;
    if (change && blend?.currentTime >= 1320) {
      change = 0;
      cut(index + 1, false);
    }
    if (rolling && t - handoff >= intervals && !change) dissolve(index + 1, false);
    const age = t - air;
    const heat = age < 4.7 ? breathe(age).power : 0;
    if (age >= 4.7 && action.getAttribute('aria-disabled') === 'true')
      action.setAttribute('aria-disabled', 'false');
    if (
      now > sleep &&
      !body.classList.contains('settled') &&
      !document.activeElement?.matches('button:focus-visible')
    ) {
      body.classList.add('settled');
    }
    latest = firesideShot(room, index, t, innerWidth / innerHeight, elapsed, still, music, heat);
    view.render(latest, delta);
    audio.update(latest, delta, view.weather.now);
  }
  function key(e) {
    if (!active) return false;
    const code = e.code;
    show();
    if (code === 'KeyF' || code === 'KeyV') return false;
    if (code === 'Tab' || code === 'KeyL') return true;
    if (
      e.target.closest?.('button') &&
      (code === 'Enter' || (code === 'Space' && e.target.matches(':focus-visible')))
    )
      return true;
    e.preventDefault();
    if (e.repeat) return true;
    if (code === 'Escape' || code === 'KeyK') stop();
    else if (code === 'ArrowLeft') dissolve(index - 1);
    else if (code === 'ArrowRight') dissolve(index + 1);
    else if (code === 'KeyE') stoke();
    else if (code === 'Space') stroll();
    else if (code === 'KeyT') musicSwitch();
    else if (code === 'Enter') stop(true);
    else if (/^Digit[1-6]$/.test(code)) dissolve(Number(code.slice(-1)) - 1);
    return true;
  }
  for (const event of ['pointermove', 'pointerdown', 'focusin'])
    document.addEventListener(event, show, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!active) return;
    stamp = 0;
    if (document.hidden) {
      blend?.pause();
    } else {
      if (blend?.playState === 'paused') blend.play();
      show();
    }
  });
  $('#enterInn').onclick = () => stop(true);
  $('#closeHearth').onclick = () => stop();
  $('#previousSeat').onclick = () => dissolve(index - 1);
  $('#nextSeat').onclick = () => dissolve(index + 1);
  action.onclick = stoke;
  score.onclick = musicSwitch;
  glide.onclick = stroll;
  return {
    open,
    frame,
    refresh,
    key,
    get active() {
      return active;
    },
    get scene() {
      return latest;
    },
    get index() {
      return index;
    },
  };
}
