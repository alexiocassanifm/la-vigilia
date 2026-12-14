import { makeShot, chapters, chapterFor, ends, rate } from './journey.js';
import { translate as tr, locale } from './words.js';

const $ = (q) => document.querySelector(q);
const clamp = (t) => Math.max(0, Math.min(ends, t));
const minutes = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
export function promenade(pkg, view, exit) {
  const body = document.body;
  const panel = $('#promenade'),
    slider = $('#tourSlider'),
    title = $('#tourName'),
    count = $('#tourIndex');
  const trigger = $('#tourPlay'),
    line = $('#minute'),
    bar = $('#ruler');
  const forward = $('#nextShot'),
    back = $('#backShot');
  const voice = $('#tourScore');
  voice.preload = 'none';
  let at = 0,
    stamp = 0,
    chapter = -1,
    playing = false,
    holding = false,
    active = false;
  let hiddenAt = 0,
    waiting = false,
    dirty = false,
    lowMotion = false;
  let restore = () => {},
    clean = false,
    lastWidth = 0,
    lastHeight = 0;
  let serial = 0,
    settle = 0;
  const label = (i) => chapters[i][locale() === 'en' ? 4 : 3];
  slider.max = ends;
  const ticks = $('#notches');
  for (const [f] of chapters.slice(1)) {
    const mark = document.createElement('i');
    mark.style.left = (100 * f) / (ends * rate) + '%';
    ticks.appendChild(mark);
  }
  function show() {
    if (!active) return;
    body.classList.remove('unobstructed');
    hiddenAt = performance.now() + 4270;
  }
  function controls() {
    trigger.setAttribute(
      'aria-label',
      tr(playing ? 'Pausa' : at >= ends ? 'Rivedi la visita' : 'Riprendi'),
    );
    trigger.title = tr(playing ? 'Pausa (Spazio)' : at >= ends ? 'Rivedi la visita' : 'Riprendi (Spazio)');
    trigger
      .querySelector('use')
      .setAttribute('href', playing ? '#pauseIcon' : at >= ends ? '#again' : '#playIcon');
    show();
  }
  function update(force = false) {
    const c = chapterFor(at * rate);
    if (force || c !== chapter) {
      chapter = c;
      title.textContent = label(c);
      count.textContent = String(c + 1).padStart(2, '0') + ' / ' + String(chapters.length).padStart(2, '0');
      forward.disabled = c >= chapters.length - 1;
      $('#discover').setAttribute('aria-label', tr('Esplora qui') + ' · ' + label(c));
    }
    const now = minutes(at);
    if (line.textContent !== now) {
      line.textContent = now;
      slider.setAttribute('aria-valuetext', now + ' · ' + label(c));
    } else if (force) slider.setAttribute('aria-valuetext', now + ' · ' + label(c));
    if (!holding) slider.value = at;
    bar.style.setProperty('--played', (at / ends) * 100 + '%');
  }
  function cueSound() {
    if (!pkg.score || !active || !playing || holding || document.hidden) return;
    if (!voice.hasAttribute('src')) {
      voice.src = pkg.score;
      voice.volume = 0.89;
    }
    const version = ++serial;
    try {
      voice.currentTime = at;
    } catch {}
    waiting = true;
    voice
      .play()
      .then(() => {
        if (version !== serial) return;
        waiting = false;
        if (Math.abs(voice.currentTime - at) > 0.119) voice.currentTime = at;
      })
      .catch(() => {
        if (version === serial) waiting = false;
      });
  }
  function silence() {
    serial++;
    voice.pause();
    waiting = false;
  }
  function turn(value) {
    const t = performance.now();
    if (value && at >= ends) at = 0;
    playing = value;
    stamp = t;
    if (playing) cueSound();
    else silence();
    dirty = true;
    controls();
    update(true);
  }
  function seek(t) {
    if (!active) return;
    at = clamp(t);
    stamp = performance.now();
    if (at >= ends && playing && !holding) turn(false);
    else if (playing && !holding) cueSound();
    dirty = true;
    show();
    update(true);
  }
  function stop(destination) {
    if (!active) return;
    const key = destination ? chapters[chapter][2] : null;
    active = false;
    holding = playing = false;
    silence();
    restore();
    clean = false;
    panel.hidden = true;
    body.classList.remove('following', 'unobstructed');
    exit(key);
  }
  function run(steady, muted) {
    if (active) return;
    lowMotion = steady;
    chapter = -1;
    at = 0;
    stamp = performance.now();
    holding = false;
    active = dirty = true;
    voice.muted = muted;
    restore = view.panes.preserve();
    panel.hidden = false;
    body.classList.add('following');
    turn(true);
  }
  function paint(now) {
    if (!active) return;
    const step = Math.max(0, (now - stamp) * 0.001);
    stamp = now;
    const running = playing && !holding && !document.hidden;
    if (running) {
      at = clamp(at + step);
      // The visual clock continues when the audio device is unavailable.
      if (
        !waiting &&
        !voice.paused &&
        !voice.seeking &&
        voice.readyState >= 2 &&
        Math.abs(voice.currentTime - at) > 0.16
      ) {
        try {
          voice.currentTime = at;
        } catch {}
      }
      if (at >= ends) turn(false);
    }
    if (dirty || innerWidth !== lastWidth || innerHeight !== lastHeight) settle = 10;
    if (!running && settle-- <= 0) return;
    dirty = false;
    lastWidth = innerWidth;
    lastHeight = innerHeight;
    const s = makeShot(
      pkg.world,
      Math.min(ends * rate - 0.001, at * rate),
      innerWidth / innerHeight,
      lowMotion,
    );
    const wiping = s.paneCue && s.t >= s.paneCue.at;
    if (wiping && !clean) {
      view.panes.wipe({ a: { id: 'clearPane', p: s.paneCue.p } }, s.paneCue.at);
      clean = true;
    } else if (clean && !wiping) {
      restore();
      clean = false;
    }
    if (
      running &&
      now > hiddenAt &&
      !body.classList.contains('unobstructed') &&
      !document.activeElement?.matches('button:focus-visible,input:focus-visible')
    ) {
      body.classList.add('unobstructed');
    }
    view.render(s, running ? Math.min(0.086, step) : 0);
    update();
  }
  function previous() {
    const n = at - chapters[chapter][0] / rate > 2.42 ? chapter : Math.max(0, chapter - 1);
    seek(chapters[n][0] / rate + 0.004);
  }
  function next() {
    if (chapter === chapters.length - 1) return;
    seek(chapters[chapter + 1][0] / rate + 0.004);
  }
  function key(e) {
    if (!active) return false;
    const code = e.code;
    show();
    if (code === 'Tab' || code === 'KeyL') return true;
    if (code === 'KeyF' || code === 'KeyV') return false;
    if (
      e.target === slider &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(code)
    )
      return true;
    if (e.target.closest?.('button') && code === 'Enter') return true;
    if (
      !['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Space', 'KeyE', 'Enter', 'Escape', 'KeyG'].includes(code)
    )
      return true;
    e.preventDefault();
    if (e.repeat) return true;
    if (code === 'ArrowLeft') previous();
    if (code === 'ArrowRight') next();
    if (code === 'Home') seek(0);
    if (code === 'End') seek(ends);
    if (code === 'Space') turn(!playing);
    if (code === 'KeyE' || code === 'Enter') stop(true);
    if (code === 'Escape' || code === 'KeyG') stop(false);
    return true;
  }
  trigger.onclick = () => turn(!playing);
  back.onclick = previous;
  forward.onclick = next;
  slider.addEventListener('pointerdown', () => {
    holding = true;
    silence();
    show();
  });
  const drop = () => {
    if (!holding || !active) return;
    holding = false;
    seek(+slider.value);
  };
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    addEventListener(name, drop, true);
  slider.oninput = () => seek(+slider.value);
  $('#endTour').onclick = () => stop(false);
  $('#discover').onclick = () => stop(true);
  addEventListener('pointermove', show, { passive: true });
  addEventListener('pointerdown', show, { passive: true });
  addEventListener('focusin', show);
  addEventListener('resize', () => {
    dirty = true;
  });
  document.addEventListener('visibilitychange', () => {
    if (!active) return;
    stamp = performance.now();
    if (document.hidden) silence();
    else cueSound();
  });
  return {
    run,
    key,
    paint,
    mute(value) {
      voice.muted = value;
    },
    refresh() {
      if (active) {
        dirty = true;
        update(true);
        controls();
      }
    },
    close() {
      stop(false);
    },
    get time() {
      return at;
    },
    get chapter() {
      return chapter;
    },
    get playing() {
      return playing;
    },
    get active() {
      return active;
    },
  };
}
