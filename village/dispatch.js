import { prelude } from './origami.js';
import { locale } from './words.js';
import { sentenceStart } from './phrasing.js';
import { atTheDesk, pickup, arrival } from './postroad.js';

const $ = (q) => document.querySelector(q);
const { abs, min, max, floor } = Math;
const say = (a, b) => (locale() === 'en' ? b : a);

export function performancePost({
  view,
  audio,
  reels,
  voices,
  postalCamera,
  ready,
  start,
  stop,
  silence,
  muted,
  steady,
  index,
}) {
  const frame = $('#postFilm'),
    line = $('#parcelLine'),
    actor = line.querySelector('b'),
    caption = line.querySelector('span');
  const pause = $('#stopCourier'),
    mute = $('#hearCourier'),
    skip = $('#skipCourier');
  const buffers = new Map();
  let t = 0,
    begin = 0,
    last = 0,
    active = false,
    running = false,
    voice = 0,
    rec = null,
    clip = null,
    current = null,
    heel = -1,
    lastCut = -1;
  let backing = null,
    score = null;
  function prepare() {
    if (!audio.context || !rec) return;
    if (!backing)
      reels
        .music()
        .then((track) => {
          backing = track;
        })
        .catch(() => {});
    for (const cue of [rec.takes[voice], rec.piazza.Nora.got]) {
      if (buffers.has(cue)) continue;
      buffers.set(cue, null);
      reels
        .get(cue)
        .then((b) => buffers.set(cue, b))
        .catch(() => buffers.delete(cue));
    }
  }
  function close(song, fade) {
    if (!song) return;
    const now = audio.context.currentTime;
    const { bus, source } = song;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0, now, fade);
    source.stop(now + fade * 6);
  }
  function stopVoice() {
    close(clip, 0.008);
    clip = null;
  }
  function stopScore(fade = 0.012) {
    close(score, fade);
    score = null;
  }
  function accompaniment(shot) {
    const ctx = audio.context;
    const at = t + prelude;
    if (
      score &&
      (!running ||
        document.hidden ||
        ctx?.state !== 'running' ||
        abs(ctx.currentTime - score.start - at) > 0.123)
    )
      stopScore();
    if (
      !score &&
      running &&
      !document.hidden &&
      ctx?.state === 'running' &&
      backing &&
      at >= 0 &&
      at < backing.duration - 0.07
    ) {
      const source = ctx.createBufferSource(),
        bus = ctx.createGain();
      source.buffer = backing;
      source.connect(bus);
      bus.connect(audio.speech);
      bus.gain.value = 0;
      bus.gain.setTargetAtTime(0.704, ctx.currentTime, 0.018);
      source.onended = () => {
        source.disconnect();
        bus.disconnect();
      };
      source.start(0, at);
      score = { source, bus, start: ctx.currentTime - at };
    }
    if (score) {
      const fade = max(0.001, min(1, (shot.end - t) / 0.442));
      score.bus.gain.setTargetAtTime(0.704 * fade, ctx.currentTime, 0.022);
    }
    return !!score;
  }
  function voiceAt(shot) {
    const who = shot.sound;
    const cue = who === 'nora' ? rec.piazza.Nora.got : who === 'santa' ? rec.takes[voice] : null;
    const ctx = audio.context;
    if (
      clip &&
      (cue !== clip.cue ||
        !running ||
        document.hidden ||
        ctx?.state !== 'running' ||
        abs(ctx.currentTime - clip.start - shot.elapsed) > 0.179)
    )
      stopVoice();
    const sound = buffers.get(cue);
    if (
      clip ||
      !running ||
      document.hidden ||
      !ctx ||
      ctx.state !== 'running' ||
      !sound ||
      shot.elapsed > sound.duration - 0.03
    )
      return;
    if (who === 'nora' && !$('#townVoices').checked) return;
    const source = ctx.createBufferSource(),
      bus = ctx.createGain();
    source.buffer = sound;
    source.connect(bus);
    bus.connect(audio.speech);
    bus.gain.value = 0;
    bus.gain.setTargetAtTime(who === 'nora' ? 0.935 : 1, ctx.currentTime, 0.0093);
    source.onended = () => {
      source.disconnect();
      bus.disconnect();
    };
    source.start(0, Math.max(0, shot.elapsed));
    clip = { cue, source, bus, start: ctx.currentTime - shot.elapsed };
  }
  function controls() {
    const a = running ? say('Pausa', 'Pause') : say('Riprendi', 'Resume');
    pause.setAttribute('aria-label', a);
    pause.title = a;
    pause.querySelector('use').setAttribute('href', running ? '#pauseIcon' : '#playIcon');
    const b = muted() ? say('Attiva suono', 'Unmute') : say('Disattiva suono', 'Mute');
    mute.setAttribute('aria-label', b);
    mute.title = b;
    mute.querySelector('use').setAttribute('href', muted() ? '#muted' : '#aud');
  }
  function language() {
    if (!active) return;
    const old = rec;
    rec = voices();
    if (rec !== old) {
      if (t >= atTheDesk && t < atTheDesk + old.takes[voice].seconds) {
        t = atTheDesk + sentenceStart(old.takes[voice], rec.takes[voice], t - atTheDesk);
      } else if (t >= pickup && t < pickup + old.piazza.Nora.got.seconds) t = pickup;
      stopVoice();
      prepare();
    }
    view.inside.note(ready());
    controls();
    last = performance.now();
    paint(last);
  }
  function foley(from, shot) {
    const stepped = (at) => from < at && t >= at;
    if (from < 0) {
      for (const at of [0.248, 0.578, 0.813, 1.14, 1.454, 1.743])
        if (stepped(at - prelude)) audio.cue('crayon');
      if (stepped(1.746 - prelude)) audio.cue('star');
      if (stepped(3.434 - prelude) || stepped(3.766 - prelude)) audio.cue('paper');
      if (stepped(4.128 - prelude)) audio.cue('fold');
    }
    if (stepped(0.077)) audio.cue('mail');
    if (stepped(3.009) || stepped(atTheDesk + 4.37) || stepped(atTheDesk + 9.416)) audio.cue('paper');
    if (stepped(arrival)) audio.cue('delivered');
    const stepNo = shot.p ? floor(shot.p.cycle * 2.0) : -1;
    if (stepNo !== heel && shot.p?.move > 0.817 && lastCut === shot.cut) audio.step(false, false);
    heel = stepNo;
  }
  function finish() {
    if (!active) return;
    stopVoice();
    stopScore(0.023);
    running = active = false;
    frame.hidden = line.hidden = true;
    document.body.classList.remove('posting');
    view.inside.note(null);
    stop();
  }
  function paint(now) {
    if (!active) return;
    const dt = running ? max(0, min(0.119, (now - last) * 0.001)) : 0;
    const from = t;
    last = now;
    if (!document.hidden) t += dt;
    const shot = postalCamera(t, innerWidth / innerHeight, steady(), voice);
    if (t >= shot.end) {
      finish();
      return;
    }
    current = shot;
    const scene = shot.scene;
    scene.conversation = !!shot.sound;
    voiceAt(shot);
    scene.liveScore = accompaniment(shot);
    if (running && !scene.liveScore) foley(from, shot);
    view.render(scene, lastCut === shot.cut ? dt : 0);
    if (running) audio.update(scene, dt, view.weather.now);
    lastCut = shot.cut;
    if (shot.message !== caption.textContent || actor.textContent !== shot.narrator) {
      actor.textContent = shot.narrator;
      caption.textContent = shot.message;
      line.hidden = !shot.message;
    }
    $('#postProgress').style.transform = 'scaleX(' + min(1, (t - begin) / (shot.end - begin)) + ')';
  }
  function play(canvas) {
    if (active) return;
    start();
    begin = steady() ? 0 : -prelude;
    t = begin;
    heel = -1;
    lastCut = -1;
    voice = max(0, index());
    rec = voices();
    prepare();
    view.inside.note(canvas);
    frame.hidden = false;
    line.hidden = true;
    caption.textContent = '';
    document.body.classList.add('posting');
    last = performance.now();
    active = running = true;
    frame.tabIndex = -1;
    frame.focus({ preventScroll: true });
    controls();
    paint(last);
  }
  function toggle() {
    if (!active) return;
    running = !running;
    if (running) audio.start();
    else stopVoice();
    audio.pause(!running, false);
    last = performance.now();
    controls();
    paint(last);
  }
  function sound() {
    silence();
    controls();
    prepare();
  }
  pause.onclick = toggle;
  mute.onclick = sound;
  skip.onclick = finish;
  function key(e) {
    if (!active) return false;
    if (e.code === 'Tab') {
      const buttons = [pause, mute, skip],
        i = buttons.indexOf(document.activeElement);
      e.preventDefault();
      buttons[i < 0 ? (e.shiftKey ? 2 : 0) : (i + (e.shiftKey ? 2 : 1)) % 3].focus();
      return true;
    }
    if (!e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) {
      if (e.code === 'Escape' || e.code === 'KeyE') finish();
      if (e.code === 'KeyV') sound();
      if (e.code === 'Space') {
        e.preventDefault();
        toggle();
      }
    }
    return true;
  }
  document.addEventListener('visibilitychange', () => {
    if (!active) return;
    if (document.hidden) {
      stopVoice();
      stopScore();
    }
    last = performance.now();
  });
  return {
    play,
    paint,
    key,
    language,
    finish,
    get time() {
      return t;
    },
    get active() {
      return active;
    },
    get playing() {
      return running;
    },
    get frame() {
      return current;
    },
    seek(at) {
      if (!active) return;
      stopVoice();
      stopScore();
      t = max(begin, at);
      last = performance.now();
      paint(last);
    },
  };
}
