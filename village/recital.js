import { Vector3 } from './vendor/three/three.module.js';
import { blackKey, scale, melodies } from './repertoire.js';
import { street, local } from './visits.js';
import { translate as tr } from './words.js';

export function finger(keys, x, y, narrow = false) {
  if (y < keys.front - (narrow ? 0.045 : 0.028) || y > keys.balance + 0.017) return null;
  let white = null,
    distance = keys.width * 0.514;
  for (let i = 0; i < keys.centre.length; i++) {
    const d = Math.abs(x - keys.centre[i]);
    if (blackKey(i + 21)) {
      if (y > keys.balance - 0.134 && d < 0.00742) return i + 21;
      continue;
    }
    if (d < distance) {
      white = i + 21;
      distance = d;
    }
  }
  return white;
}
export function recital(s, room, audio, canvas, view, rest) {
  const $ = (q) => document.querySelector(q);
  const panel = $('#recital'),
    toggle = $('#playSong'),
    choose = $('#song'),
    name = $('#tune');
  const bar = $('#melody'),
    feedback = $('#playing');
  const active = new Map();
  let selected = 0,
    previous,
    epoch = 0,
    head = 0,
    playback = 0;
  let feedbackAt = -1,
    side = 0,
    shift = 0,
    lastTime = 0;
  const low = $('#bass'),
    high = $('#treble');
  function slide(direction) {
    if (!s.piano) return;
    side = Math.max(-3, Math.min(3, side + direction));
  }
  low.onclick = () => slide(-1);
  high.onclick = () => slide(1);
  const keys = room.keys;
  const clock = () => (audio.context?.state === 'running' ? audio.context.currentTime : s.t);
  function show() {
    const cue = s.piano;
    if (!cue) return;
    const title = tr(melodies[selected].title);
    name.textContent = title;
    toggle.querySelector('use').setAttribute('href', cue.run ? '#pauseIcon' : '#playIcon');
    toggle.setAttribute('aria-label', tr(cue.run ? 'Pausa' : 'Ascolta'));
    toggle.setAttribute('title', tr(cue.run ? 'Pausa' : 'Ascolta'));
    choose.setAttribute('aria-label', tr('Brano successivo') + ' · ' + title);
    bar.style.setProperty('--at', (100 * cue.time) / melodies[selected].seconds + '%');
  }
  function stop() {
    if (!s.piano) return;
    audio.piano?.stop();
    active.clear();
    s.piano.manual = {};
    s.piano.run = false;
    show();
  }
  function begin() {
    const cue = s.piano;
    if (!cue) return;
    stop();
    cue.run = true;
    cue.at = s.t;
    epoch = clock();
    playback = cue.time;
    const music = melodies[selected];
    head = 0;
    while (head < music.notes.length && music.notes[head][0] < playback - 0.05) head++;
    show();
  }
  function change() {
    if (!s.piano) return;
    stop();
    selected = (selected + 1) % melodies.length;
    Object.assign(s.piano, { time: 0, score: selected });
    begin();
  }
  function play() {
    if (s.piano?.run) stop();
    else begin();
  }
  function sit() {
    if (s.piano) return;
    const { x, y, z, yaw, pitch, fov } = s;
    previous = { x, y, z, yaw, pitch, fov };
    shift = side = 0;
    lastTime = s.t;
    const [u, v] = street(room, 0, 4.954);
    Object.assign(s, {
      x: u,
      y: v,
      z: 1.507,
      yaw: -room.theta,
      pitch: -0.669,
      piano: { time: 0, manual: {}, score: selected },
    });
    document.body.classList.add('atKeys');
    panel.hidden = false;
    feedback.textContent = '';
    begin();
    tick();
    canvas.focus({ preventScroll: true });
  }
  function leave() {
    if (!s.piano) return;
    stop();
    Object.assign(s, previous);
    delete s.piano;
    if (!previous.fov) delete s.fov;
    previous = undefined;
    document.body.classList.remove('atKeys');
    panel.hidden = true;
    rest();
    canvas.focus({ preventScroll: true });
  }
  function tick() {
    const cue = s.piano;
    if (!cue) return;
    const ratio = innerWidth / innerHeight;
    s.fov = ratio < 0.79 ? 58 : ratio < 1 ? 51 : ratio > 2 ? 42 : 48;
    const extent = 0.663 * ratio * Math.tan((Math.PI * s.fov) / 360);
    const limit = Math.max(0, 0.633 - extent);
    const step = keys.width * 7;
    const octaves = Math.min(3, Math.ceil(limit / step));
    side = Math.max(-octaves, Math.min(octaves, side));
    const goal = Math.max(-limit, Math.min(limit, side * step));
    shift += (goal - shift) * (s.steady ? 1 : 1 - Math.exp(-15 * (s.t - lastTime)));
    lastTime = s.t;
    [s.x, s.y] = street(room, shift, 4.954);
    low.hidden = side <= -octaves;
    high.hidden = side >= octaves;
    if (cue.run) {
      const music = melodies[cue.score];
      const time = clock() - epoch + playback;
      cue.at = s.t;
      cue.time = time;
      while (head < music.notes.length && music.notes[head][0] < time + 0.18) {
        const [at, n, d, v] = music.notes[head++];
        if (at >= time - 0.18) audio.piano?.strike(n, v, at - time, d);
      }
      bar.style.setProperty('--at', Math.max(0, (100 * time) / music.seconds) + '%');
      if (time >= music.seconds) {
        cue.time = 0;
        stop();
      }
    }
    if (s.t - feedbackAt > 1.3 && feedback.textContent) feedback.textContent = '';
    for (const [id, n] of Object.entries(cue.manual)) if (s.t > n.end + 0.19) delete cue.manual[id];
  }
  function lift(id) {
    if (!s.piano || !active.has(id)) return;
    const key = active.get(id);
    key.release?.();
    active.delete(id);
    for (const other of active.values()) if (key.pitch === other.pitch) return;
    const stroke = s.piano.manual[key.pitch];
    if (stroke) stroke.end = Math.max(s.t, stroke.begin + 0.093);
  }
  function hit(id, pitch, v) {
    if (!s.piano || active.get(id)?.pitch === pitch) return;
    lift(id);
    if (pitch === null) return;
    const release = audio.piano?.strike(pitch, v);
    s.piano.manual[pitch] = { begin: s.t, end: Infinity };
    active.set(id, { pitch, release });
    feedbackAt = s.t;
    const notes = tr('Do Do♯ Re Re♯ Mi Fa Fa♯ Sol Sol♯ La La♯ Si').split(' ');
    feedback.textContent = notes[pitch % 12] + ' ' + (Math.floor(pitch / 12) - 1);
  }
  const ray = new Vector3(),
    point = new Vector3();
  function press(e) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.x) * 2) / rect.width - 1,
      ny = 1 - ((e.clientY - rect.y) * 2) / rect.height;
    const camera = view.camera;
    ray.set(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
    if (ray.z >= -0.05) return;
    function project(z) {
      point
        .copy(ray)
        .multiplyScalar((z - camera.position.z) / ray.z)
        .add(camera.position);
      return local(room, point.x, point.y);
    }
    const black = finger(keys, ...project(keys.level + 0.014));
    const key =
      black !== null && blackKey(black)
        ? black
        : finger(keys, ...project(keys.level), e.pointerType !== 'mouse');
    hit(e.pointerId, key, e.pointerType === 'pen' ? Math.max(0.49, e.pressure) : 0.81);
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (!s.piano || event.button !== 0) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    press(event);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (s.piano && canvas.hasPointerCapture(event.pointerId) && event.buttons) press(event);
  });
  for (const name of ['pointercancel', 'pointerup', 'lostpointercapture'])
    canvas.addEventListener(name, (e) => lift(e.pointerId));
  function key(e) {
    if (!s.piano || ['Tab', 'KeyV', 'KeyF', 'KeyL'].includes(e.code)) return false;
    const c = e.code,
      index = '1234567890'.indexOf(c.slice(-1));
    if ((c === 'Space' || c === 'Enter') && e.target.closest?.('button')) return true;
    if (e.repeat) {
      e.preventDefault();
      return true;
    }
    if (c === 'Escape' || c === 'KeyE') leave();
    else if (c === 'Space') play();
    else if (c === 'KeyT') change();
    else if (c === 'ArrowRight' || c === 'ArrowLeft') slide(c === 'ArrowRight' ? 1 : -1);
    else if (index >= 0 && /^(Numpad|Digit)/.test(c))
      hit(
        c,
        Math.min(108, scale[index] + Math.round(shift / (keys.width * 7)) * 12 + (e.shiftKey ? 12 : 0)),
        0.841,
      );
    e.preventDefault();
    return true;
  }
  addEventListener('keyup', (e) => lift(e.code));
  addEventListener('blur', () => {
    for (const code of active.keys()) lift(code);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && s.piano) stop();
  });
  toggle.onclick = play;
  choose.onclick = change;
  $('#standUp').onclick = leave;
  return { sit, leave, tick, key, show };
}
